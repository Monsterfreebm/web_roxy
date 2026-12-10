/* ---------- téléchargement, pause en arrière-plan, collage, raccourcis ---------- */
const urlToPath = u => N.urlToPath(u); /*RB*/
async function saveMedia(src) {
  try {
    if (!profile.dl) throw new Error('dl');
    fs.mkdirSync(profile.dl, { recursive: true });
    let name, buf = null, from = null;
    if (N.isFileUrl(src)) { from = urlToPath(src); if (!fs.existsSync(from)) return toast('Média expiré'); name = path.basename(from); }
    else if (/^data:/i.test(src)) {
      const m = /^data:(?:image|video)\/([a-z0-9+.-]+);base64,(.+)$/i.exec(src); if (!m) throw new Error('data');
      buf = B.from(m[2], 'base64'); name = 'image-' + rid(4) + '.' + m[1].replace('jpeg', 'jpg').replace(/\+.*/, '');
    } else if (/^https:\/\/[a-z0-9.-]*giphy\.com\//i.test(src)) {
      const rs = await fetch(src); if (!rs.ok) throw new Error('http');
      buf = B.from(await rs.arrayBuffer()); name = 'giphy-' + rid(4) + '.gif';
    } else return toast('Téléchargement impossible pour ce média');
    const nm = uniqRoot(profile.dl, name);
    if (from) fs.copyFileSync(from, path.join(profile.dl, nm)); else fs.writeFileSync(path.join(profile.dl, nm), buf);
    toast('Enregistré : ' + nm);
  } catch { toast('Téléchargement impossible'); }
}
rbIpc.on('ctx-save', (e, u) => saveMedia(u));

// GIF : figés hors écran (option ui.gifVis) ; vidéos et GIF : figés quand l'app est en arrière-plan (ui.pauseBg)
let idle = false;
const GIFRE = /^data:image\/gif|\.gif(\?|$)|giphy\.com/i;
const GIF_SEL = 'img.gif,img.agif,img.cem,img.embimg,.gifg img';
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
function gifRestore(i) {
  if (!i.dataset.fz) return;
  const src = i.dataset.fz; delete i.dataset.fz; i._fzm = null;
  i.style.width = i.style.height = i.style.visibility = '';
  i.src = src;
}
// décide de l'état d'une image : 'off' = hors écran, 'still' = image fixe (arrière-plan), null = animée
function gifSync(i) {
  const want = ui.gifVis !== false && i._off ? 'off' : idle && ui.pauseBg ? 'still' : null;
  if (!want) return gifRestore(i);
  if (i.dataset.fz) {
    if (i._fzm === 'off' && want === 'still') gifRestore(i);   // revient à l'écran en arrière-plan : refigée après chargement
    return;
  }
  const s = i.getAttribute('src');
  if (!s || !GIFRE.test(s) || !i.complete || !i.naturalWidth || !i.offsetWidth) return;   // pas prête : on réessaie au chargement
  const w = i.offsetWidth, h = i.offsetHeight;
  let still = BLANK;   // hors écran : image vide, rien à dessiner
  if (want === 'still') {
    try {
      const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight;
      c.getContext('2d').drawImage(i, 0, 0); still = c.toDataURL('image/png');
    } catch { i.style.visibility = 'hidden'; }
  }
  i.style.width = w + 'px'; i.style.height = h + 'px';   // garde la place : le défilement ne saute pas
  i.dataset.fz = s; i._fzm = want; i.src = still;
}
const gifIO = new IntersectionObserver(list => {
  for (const e of list) { e.target._off = !e.isIntersecting; gifSync(e.target); }
});
const gifEach = (n, fn) => { if (n.nodeType !== 1) return; if (n.matches(GIF_SEL)) fn(n); n.querySelectorAll(GIF_SEL).forEach(fn); };
new MutationObserver(list => {
  for (const m of list) {
    m.removedNodes.forEach(n => gifEach(n, i => { if (!i.isConnected) gifIO.unobserve(i); }));
    m.addedNodes.forEach(n => gifEach(n, i => { if (i.isConnected) gifIO.observe(i); }));
  }
}).observe(document.body, { childList: true, subtree: true });
document.addEventListener('load', e => { const i = e.target; if (i.matches && i.matches(GIF_SEL)) gifSync(i); }, true);
const gifSyncAll = () => document.querySelectorAll(GIF_SEL).forEach(gifSync);
function freezeMedia(on) {
  document.querySelectorAll('video').forEach(v => {
    if (on) { if (!v.paused && !v.ended) { v.pause(); v._auto = true; } }
    else if (v._auto) { v._auto = false; v.play().catch(() => {}); }
  });
  gifSyncAll();
}
function setIdle(v) { if (v === idle) return; idle = v; fxPause(); if (!v || ui.pauseBg) freezeMedia(v); }
addEventListener('blur', () => setIdle(true));
addEventListener('focus', () => setIdle(false));
document.addEventListener('visibilitychange', () => setIdle(document.hidden || !document.hasFocus()));
setInterval(() => { if (idle && ui.pauseBg) freezeMedia(true); }, 1500);

// Ctrl+V : coller une image / des fichiers dans la discussion
/* ---------- validation avant envoi ---------- */
const RISKY_RE = /\.(exe|msi|bat|cmd|com|scr|pif|ps1|vbs|vbe|jse?|wsf|jar|lnk|dll|reg|hta)$/i;
const SCAN_MAX = 50000, BIG_SEND = 4 * 1024 ** 3;
function scanPaths(paths) { return N.scan(paths); } /*RB*/
// mode « smart » : médias affichés dans le chat ; mode « raw » : transfert classique (boutons Fichiers / Dossier)
function confirmSend(paths, mode = 'smart') {
  const id = cur; if (!id || !paths.length) return;
  const allMedia = mode === 'smart' && paths.every(p => { try { const st = fs.statSync(p); return st.isFile() && mediaMime(p) && st.size <= MEDIA_MAX; } catch { return false; } });
  if (allMedia && ui.skipMediaConfirm) return sendSmart(id, paths);
  const sc = scanPaths(paths);
  const pick = pre => paths.find(p => (mediaMime(p) || '').startsWith(pre));
  const img = pick('image/'), vid = pick('video/'), snd = paths.find(isAudio);
  const rows = sc.top.slice(0, 6).map(t => `<div class="cfr"><span>${t.dir ? SV.folder : SV.file}</span><b>${esc(t.name)}</b><i>${t.bad ? 'illisible' : t.dir ? 'dossier' : fmtSize(t.size)}</i></div>`).join('') + (sc.top.length > 6 ? `<div class="cfr"><i>… +${sc.top.length - 6} autre(s)</i></div>` : '');
  modal(`<div class="mh"><h3>Envoyer à ${esc(nameOf(id))} ?</h3></div><div class="mb">
    ${snd ? `<audio controls preload="metadata" src="${esc(fileURL(snd))}" style="width:100%;margin-bottom:12px"></audio>` : ''}
    ${vid ? `<video controls preload="metadata" src="${esc(fileURL(vid))}" style="max-width:100%;max-height:220px;border-radius:12px;margin-bottom:12px;display:block"></video>` : ''}
    ${img && !vid ? `<div class="mwrap" style="margin-bottom:12px;display:inline-block"><img class="mimg" style="cursor:default;max-height:220px" src="${esc(fileURL(img))}"></div>` : ''}
    <div class="cfsum"><b>${sc.files}</b> fichier${sc.files > 1 ? 's' : ''}${sc.dirs ? ` dans <b>${sc.dirs}</b> dossier${sc.dirs > 1 ? 's' : ''}` : ''} · <b>${fmtSize(sc.total)}</b></div>
    <div class="cflist">${rows}</div>
    <div class="cfw" id="cfw"></div>
    ${allMedia ? '<label class="cfskip"><input type="checkbox" id="cfskip"> Ne plus demander pour les images, vidéos et sons</label>' : ''}
    <div class="row" style="justify-content:flex-end"><button class="btn" id="no">Annuler</button><button class="btn primary" id="ok">Envoyer</button></div></div>`, (m, close) => {
    const ok = m.querySelector('#ok'), box = m.querySelector('#cfw');
    const back = () => { const i = $('#inp'); i && i.focus(); };
    m.querySelectorAll('img,video,audio').forEach(el => el.addEventListener('error', () => el.remove()));
    let asked = false;
    const check = () => {
      const peers = groups[id] ? groups[id].members.filter(x => x !== MYID) : [id], online = peers.some(x => { const c = conns.get(x); return !!(c && c.open && c._key); }), w = [];
      if (!sc.files) w.push(['err', 'Rien à envoyer : dossier vide ou fichiers inaccessibles.']);
      if (!online) { w.push(['err', 'Contact hors ligne : l’envoi de fichiers demande qu’il soit connecté. Le bouton s’activera à son retour.']); if (!asked) { asked = true; peers.forEach(x => connect(x)); } }
      if (sc.risky.length) w.push(['warn', `Fichiers exécutables ou scripts (${sc.risky.map(esc).join(', ')}) : envoie-les seulement si ton contact les attend.`]);
      if (sc.empty) w.push(['warn', `${sc.empty} fichier${sc.empty > 1 ? 's' : ''} vide${sc.empty > 1 ? 's' : ''} (0 octet).`]);
      if (sc.bad) w.push(['warn', `${sc.bad} élément${sc.bad > 1 ? 's' : ''} illisible${sc.bad > 1 ? 's' : ''} : ignoré${sc.bad > 1 ? 's' : ''}.`]);
      if (sc.capped) w.push(['warn', `Plus de ${SCAN_MAX.toLocaleString('fr-FR')} éléments : l’analyse s’est arrêtée, la taille réelle sera plus grande.`]);
      if (sc.total > BIG_SEND) w.push(['info', `Gros envoi (${fmtSize(sc.total)}) : garde l’application ouverte. Il reprendra après une coupure.`]);
      box.innerHTML = w.map(([k, t]) => `<div class="cf-${k}">${t}</div>`).join('');
      ok.disabled = w.some(x => x[0] === 'err');
    };
    check();
    const iv = setInterval(() => { if (!m.isConnected) clearInterval(iv); else check(); }, 1000);
    m.querySelector('#no').onclick = () => { close(); back(); };
    ok.onclick = () => {
      if (ok.disabled) return;
      const sk = m.querySelector('#cfskip'); if (sk && sk.checked) { ui.skipMediaConfirm = true; saveUI(); }
      close(); back();
      if (mode === 'raw') { if (spamCheck()) sendPaths(id, paths); } else sendSmart(id, paths);
    };
    ok.focus();
  });
}
document.addEventListener('paste', async e => {
  const fl = [...((e.clipboardData && e.clipboardData.files) || [])];
  if (!fl.length || !cur || (!contacts[cur] && !groups[cur]) || document.querySelector('.overlay')) return;
  e.preventDefault();
  const paths = [];
  for (const f of fl) {
    let p = ''; try { p = N.pathFor(f) || ''; } catch {}
    if (!p) {
      if (!f.type.startsWith('image/') || !MEDIA_DIR) continue;
      const ext = (f.type.split('/')[1] || 'png').replace('jpeg', 'jpg').replace(/[^a-z0-9]/g, '') || 'png';
      p = path.join(MEDIA_DIR, `capture-${Date.now()}-${rid(3)}.${ext}`);
      try { fs.mkdirSync(MEDIA_DIR, { recursive: true }); fs.writeFileSync(p, B.from(await f.arrayBuffer())); } catch { continue; }
    }
    paths.push(p);
  }
  if (paths.length) confirmSend(paths);
});

// raccourcis clavier
let hov = null;
document.addEventListener('mouseover', e => { hov = e.target.closest ? e.target.closest('img.gif,img.mimg,.lb img') : null; });
addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeMenu(); if (editing) { editing = null; const i = $('#inp'); if (i) { i.value = ''; i.placeholder = phText(); } } }
  if (e.key === 'F11') { e.preventDefault(); return rbIpc.invoke('win', 'full'); }
  if (e.key === 'F12' || (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'i')) { e.preventDefault(); return rbIpc.invoke('devtools'); }
  const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
  const ae = document.activeElement, typing = !!ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName);
  if (e.altKey && !mod && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
    const l = [...document.querySelectorAll('#contacts .ct')]; if (!l.length) return; e.preventDefault();
    const i = l.findIndex(x => x.classList.contains('on'));
    l[Math.min(l.length - 1, Math.max(0, i < 0 ? 0 : i + (e.key === 'ArrowDown' ? 1 : -1)))].click(); return;
  }
  if (!mod) return;
  if (k === 'c' && !e.shiftKey && !typing && hov && !String(getSelection())) {
    e.preventDefault(); const b = hov.getBoundingClientRect();
    rbIpc.invoke('copy-img', Math.round(b.left + b.width / 2), Math.round(b.top + b.height / 2)); toast('Image copiée'); return;
  }
  if (k === 'q') { e.preventDefault(); return rbIpc.invoke('quit'); }
  if (document.querySelector('.overlay')) return;
  const go = f => { e.preventDefault(); f(); };
  if (k === 'k') return go(() => { $('#search').focus(); $('#search').select(); });
  if (k === 'n') return go(() => (e.shiftKey ? $('#grpBtn') : $('#addBtn')).click());
  if (k === ',') return go(() => openSettings('settings'));
  if (k === 'p' && !e.shiftKey) return go(() => openSettings('profile'));
  if (k === 'e' && cur) return go(() => { const b = $('#bE'); b && b.click(); });
  if (k === 'o' && cur) return go(() => { const b = e.shiftKey ? $('#bD') : $('#bF'); b && b.click(); });
  if (k === 'u' && cur) return go(() => { const b = $('#bM'); b && b.click(); });
  if (k === 'l' && cur) return go(() => { const i = $('#inp'); i && i.focus(); });
  if (/^[1-9]$/.test(e.key)) return go(() => { const t = document.querySelectorAll('#contacts .ct')[+e.key - 1]; t && t.click(); });
});

