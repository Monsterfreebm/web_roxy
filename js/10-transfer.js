/* ---------- réglages de transfert, reprise après coupure ---------- */
const xfer = { limit: 0, noSleep: true, maxSend: 2, ...store.get('xfer', {}) };
const saveXfer = () => store.set('xfer', xfer);
let nextSend = 0;
// limite d'envoi (Mo/s), partagée entre tous les envois en cours ; 0 = illimité
async function throttle(n) {
  const lim = (+xfer.limit || 0) * 1048576;
  if (!lim) { nextSend = 0; return; }
  const now = Date.now(); if (nextSend < now) nextSend = now;
  nextSend += n / lim * 1000;
  const wait = nextSend - now - 100;
  if (wait > 0) await sleep(wait);
}
const hashFile = p => new Promise((res, rej) => { const h = C.createHash('sha256'); const s = fs.createReadStream(p); s.on('data', x => h.update(x)); s.on('end', () => res(h.digest('hex'))); s.on('error', rej); });
const canResume = tr => tr.rec.me ? !!tr.rec.began : !!tr.base; // le transfert a réellement démarré
const RS_MAX = 3000; // au-delà, la reprise ne survit pas à un redémarrage (la liste serait trop lourde à stocker)
function persistRs(tr, save = true) {
  const r = tr.rec;
  if (r.me) { if (tr.files && tr.files.length <= RS_MAX) r.rs = { files: tr.files }; }
  else if (tr.meta && tr.meta.length <= RS_MAX) r.rs = { meta: tr.meta, roots: tr.roots || {}, base: tr.base, okAll: tr.okAll !== false, fdone: tr.fdone || 0 };
  if (save) saveMsgs(tr.rec.gid || tr.cid);
}
const rsTimers = {};
function persistSoon(tr) { if (rsTimers[tr.tid]) return; rsTimers[tr.tid] = setTimeout(() => { delete rsTimers[tr.tid]; if (['active', 'interrupted'].includes(tr.rec.state)) persistRs(tr); }, 3000); }
// Reprise (côté destinataire) : on regarde ce qui est déjà sur le disque
function calcResume(tr) {
  try {
    const meta = tr.meta; if (!tr.roots) tr.roots = {};
    let i0 = 0, partial = 0;
    for (; i0 < meta.length; i0++) {
      const sz = +meta[i0].size || 0; let have = -1;
      try { have = fs.statSync(destFor(tr, meta[i0].rel)).size; } catch {}
      if (have === sz) continue;
      if (have > 0 && have < sz) partial = have;
      break;
    }
    let i = i0, off = partial;
    const fd = Math.min(tr.fdone || 0, i0);
    if (fd < i0) { i = fd; off = +meta[fd].size || 0; } // fichier complet mais pas encore vérifié : on le revérifie
    const bytes = meta.slice(0, i).reduce((a, f) => a + (+f.size || 0), 0) + off;
    return { i, off, bytes };
  } catch { return null; }
}
function doResume(tr, c) {
  const p = calcResume(tr);
  if (!p) return setState(tr, 'error', 'Reprise impossible (dossier de réception inaccessible)');
  tr.cancel = false; tr.paused = false; tr.cur = null; tr.fin = false; tr.gotSignal = false;
  tr.bytes = p.bytes; tr.lb = tr.bytes; tr.lt = Date.now(); tr.fdone = p.i;
  setState(tr, 'active');
  sendSec(c, { t: 'resume', tid: tr.tid, i: p.i, off: p.off });
  toast('Reprise du transfert : ' + tr.rec.name);
  clearTimeout(tr.rwd);
  tr.rwd = setTimeout(() => { if (tr.rec.state === 'active' && !tr.gotSignal) stopTransfer(tr, 'interrupted'); }, 20000); // l'autre côté ne répond pas
}
function resumeTransfer(tr, manual) {
  if (tr.rec.state !== 'interrupted' || !canResume(tr)) return;
  const c = conns.get(tr.cid);
  if (!c || !c.open || !c._key) { if (manual) { toast('Contact hors ligne : reprise automatique dès son retour'); connect(tr.cid); } return; }
  if (tr.rec.me) { // l'envoyeur demande au destinataire de relancer
    setState(tr, 'waiting'); sendSec(c, { t: 'wantresume', tid: tr.tid });
    setTimeout(() => { if (tr.rec.state === 'waiting' && !tr.running) { setState(tr, 'interrupted'); toast('Le destinataire ne répond pas à la reprise'); } }, 15000);
  } else doResume(tr, c);
}
function autoResume(cid) {
  const c = conns.get(cid); if (!c || !c.open || !c._key) return;
  for (const t in live) { const tr = live[t]; if (tr.cid === cid && !tr.rec.me && tr.rec.state === 'interrupted') resumeTransfer(tr, false); }
}
// au démarrage : on reconstruit les transferts interrompus pour pouvoir les reprendre
function restoreLive() {
  for (const cid in msgs) for (const r of msgs[cid]) {
    if (r.kind !== 'tr' || r.state !== 'interrupted' || !r.rs || r.media || live[r.tid]) continue;
    const base = { tid: r.tid, cid: r.cid || cid, rec: r, bytes: r.pb || 0, paused: false, cancel: true, spd: 0, lb: 0, lt: Date.now(), cur: null };
    if (r.me) { if (r.began && Array.isArray(r.rs.files)) live[r.tid] = { ...base, files: r.rs.files }; }
    else if (r.rs.base && Array.isArray(r.rs.meta)) {
      const tr = live[r.tid] = { ...base, meta: r.rs.meta, roots: r.rs.roots || {}, base: r.rs.base, okAll: r.rs.okAll !== false, fdone: r.rs.fdone || 0 };
      const p = calcResume(tr); if (p) tr.bytes = p.bytes;
    }
  }
}
// empêche la mise en veille + progression sur l'icône de la barre des tâches
let lastBusy = false, lastProg = -2;
function syncBusy() {
  let n = 0, b = 0, t = 0;
  for (const k in live) { const tr = live[k]; if (tr.rec.state === 'active') { n++; b += tr.bytes || 0; t += tr.rec.total || 0; } }
  const want = n > 0 && !!xfer.noSleep;
  if (want !== lastBusy) { lastBusy = want; rbIpc.invoke('busy', want).catch(() => {}); }
  const p = n > 0 && t > 0 ? Math.min(1, b / t) : -1, q = p < 0 ? -1 : Math.round(p * 100);
  if (q !== lastProg) { lastProg = q; rbIpc.invoke('progress', p).catch(() => {}); }
}

/* ---------- file d'attente d'envoi ---------- */
// au plus xfer.maxSend gros transferts en même temps (0 = illimité) ; les autres attendent leur tour.
// Les médias du chat (images, GIF, vidéos, vocaux <= 100 Mo) ne font jamais la queue.
const sendQ = [];
const sendActive = () => { let n = 0; for (const k in live) { const t = live[k]; if (t.rec.me && !t.rec.media && (t.running || t.rec.state === 'active')) n++; } return n; };
function queueSend(tr) {
  const max = +xfer.maxSend || 0;
  if (tr.rec.media || !max || sendActive() < max) return runSend(tr);
  if (!sendQ.includes(tr)) sendQ.push(tr);
  setState(tr, 'queued'); sec(tr.cid, { t: 'queued', tid: tr.tid, v: true });
  toast(`Envoi mis en file d’attente (n°${sendQ.length}) : ${tr.rec.name}`);
}
function sendNext() {
  const max = +xfer.maxSend || 0;
  while (sendQ.length && (!max || sendActive() < max)) {
    const tr = sendQ.shift();
    if (tr.rec.state !== 'queued') continue;
    const c = conns.get(tr.cid);
    if (!c || !c.open || !c._key) { tr.cancel = true; setState(tr, 'interrupted'); continue; }   // contact parti pendant l'attente : reprise à son retour
    sec(tr.cid, { t: 'queued', tid: tr.tid, v: false });
    runSend(tr);
  }
  sendQ.forEach(q => refreshTr(q.rec));
}
function qFirst(tr) { const i = sendQ.indexOf(tr); if (i > 0) { sendQ.splice(i, 1); sendQ.unshift(tr); sendQ.forEach(q => refreshTr(q.rec)); } }

/* ---------- cartes de transfert ---------- */
const TST = { offered: 'Fichiers proposés', waiting: 'En attente du destinataire…', queued: 'En file d’attente', active: 'Transfert en cours', paused: 'En pause', done: 'Terminé ✓', error: 'Échec', declined: 'Refusé', cancelled: 'Annulé', interrupted: 'Interrompu' };
function trHTML(r) {
  if (r.media && r.state === 'done') return mediaHTML(r);
  const tr = live[r.tid]; const paused = tr && tr.paused && r.state === 'active';
  const st = paused ? 'paused' : r.state;
  const bytes = tr ? tr.bytes : (r.state === 'done' ? r.total : 0);
  const pct = r.total ? Math.min(100, Math.floor(bytes / r.total * 100)) : 100;
  let info = TST[st] || st;
  if (st === 'queued') info = `En file d’attente · n°${sendQ.indexOf(tr) + 1} · démarre dès qu’un envoi se termine`;
  else if (st === 'active' && tr && tr.qd && !tr.bytes) info = 'En file d’attente chez l’expéditeur…';
  else if (st === 'active' && tr) info = (tr.fin ? 'Vérification…' : `${pct}% · ${fmtSize(tr.spd || 0)}/s · reste ${fmtDur(tr.spd > 0 ? (r.total - bytes) / tr.spd : Infinity)}`);
  else if (st === 'error' && r.err) info = '⚠ ' + r.err;
  else if (st === 'interrupted') info = `Interrompu · ${pct}% · reprise automatique dès que le contact est en ligne`;
  const b = [];
  if (r.state === 'offered') b.push(['accept', 'Accepter', 'primary'], ['decline', 'Refuser', '']);
  if (r.state === 'active') b.push(['pause', paused ? 'Reprendre' : 'Pause', ''], ['cancel', 'Annuler', 'danger']);
  if (r.state === 'waiting') b.push(['cancel', 'Annuler', 'danger']);
  if (r.state === 'queued') { if (live[r.tid] && sendQ.indexOf(live[r.tid]) > 0) b.push(['qup', 'Passer en premier', '']); b.push(['cancel', 'Annuler', 'danger']); }
  if (r.state === 'interrupted' && live[r.tid] && canResume(live[r.tid])) b.push(['resume', 'Reprendre', 'primary'], ['cancel', 'Annuler', 'danger']);
  if (r.state === 'done' && !r.me && r.dest) b.push(['reveal', 'Ouvrir l’emplacement', '']);
  return `<div class="m tr ${r.me ? 'me' : 'th'}" data-tid="${r.tid}" data-mid="${r.id}"><div class="tc"><div class="tt"><div class="tic">${r.isDir ? SV.folder : r.media ? (r.media.startsWith('audio/') ? SV.music : SV.image) : SV.file}</div><div style="min-width:0"><b title="${esc(r.name)}">${esc(r.name)}</b><small>${r.count} fichier${r.count > 1 ? 's' : ''} · ${fmtSize(r.total)} · ${r.me ? 'envoyé' : 'reçu'} ${fmtTime(r.ts)} · 🔒</small></div></div>
  <div class="bar ${r.state === 'error' ? 'err' : r.state === 'done' ? 'ok' : ''}"><i style="width:${pct}%"></i></div><div class="tst"><span>${esc(info)}</span><span>${fmtSize(bytes)} / ${fmtSize(r.total)}</span></div>
  ${b.length ? `<div class="tbt">${b.map(x => `<button class="btn sm ${x[2]}" data-act="${x[0]}" data-tid="${r.tid}">${x[1]}</button>`).join('')}</div>` : ''}</div></div>`;
}
function mediaHTML(r) {
  const vid = r.media.startsWith('video/'), ok = r.dest && fs.existsSync(r.dest);
  let body;
  if (!ok) body = `<div class="mgone">${SV.image}<span>${r.me ? 'Fichier d’origine introuvable' : 'Média expiré : le stockage est temporaire'}</span></div>`;
  else {
    const u = esc(fileURL(r.dest));
    body = r.media.startsWith('audio/') ? `<div class="ap"><button class="ap-play" data-act="aplay" title="Lecture">▶</button><div class="ap-mid"><canvas class="ap-wave" width="240" height="36"></canvas><div class="ap-t"><span class="ap-cur">0:00</span><span class="ap-dur">–:––</span></div></div><audio src="${u}" preload="metadata"></audio><button class="ap-dl" data-act="msave" data-tid="${r.tid}" title="Télécharger">${SV.save}</button></div>` : `<div class="mwrap">${vid ? `<video class="mv" src="${u}" controls preload="metadata"></video><button class="mdl mex" data-act="lbv" style="right:auto;left:8px" title="Agrandir">⛶</button>` : `<img class="mimg${r.media === 'image/gif' ? ' agif' : ''}" src="${u}" data-o="${u}" decoding="async">`}<button class="mdl" data-act="msave" data-tid="${r.tid}" title="Télécharger">${SV.save}</button></div>`;
  }
  return `<div class="m tr ${r.me ? 'me' : 'th'}" data-tid="${r.tid}" data-mid="${r.id}"><div class="b mediab">${body}<span class="ts">${esc(r.name)} · ${fmtSize(r.total)} · ${fmtTime(r.ts)}</span></div></div>`;
}
function lbCss() {
  if (document.getElementById('lbCss')) return;
  const s = document.createElement('style'); s.id = 'lbCss';
  s.textContent = '.lb{display:flex;align-items:center;justify-content:center;flex-direction:column;background:rgba(0,0,0,.88);backdrop-filter:blur(6px);z-index:9999}.lb .lbs{flex:1;width:100%;min-height:0;display:flex;align-items:center;justify-content:center;overflow:auto;padding:56px 72px 24px;box-sizing:border-box}.lb .lbs>img,.lb .lbs>video{max-width:100%;max-height:100%;object-fit:contain;border-radius:10px;box-shadow:0 10px 40px rgba(0,0,0,.5);background:#000}.lb .lbs>img{cursor:zoom-in}.lb .lbs.z>img{max-width:none;max-height:none;cursor:zoom-out;margin:auto}.lb .lbs>video{outline:0}.lb .lbtop{position:absolute;top:0;left:0;right:0;display:flex;align-items:center;gap:8px;padding:12px 16px;color:#fff;font-size:.9em;pointer-events:none}.lb .lbtop>*{pointer-events:auto}.lb .lbtop .lbn{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:.8;pointer-events:none}.lb button{background:rgba(255,255,255,.12);color:#fff;border:0;border-radius:10px;padding:8px 12px;cursor:pointer;display:inline-flex;align-items:center;gap:6px;font:inherit}.lb button:hover{background:rgba(255,255,255,.24)}.lb .lbnav{position:absolute;top:50%;transform:translateY(-50%);width:44px;height:44px;padding:0;justify-content:center;font-size:22px;border-radius:50%}.lb .lbp{left:14px}.lb .lbx{right:14px}.lb .lbgone{color:#fff;opacity:.8}';
  document.head.append(s);
}
function lightbox(src, orig) {
  lbCss();
  document.querySelectorAll('.overlay').forEach(x => x.remove());
  const srcOf = el => el.dataset.fz || el.currentSrc || el.src;
  let list = [...document.querySelectorAll('#msgs .mimg,#msgs .gif,#msgs .mv')];
  let i = list.findIndex(el => srcOf(el) === src); if (i < 0) list = [];
  const o = document.createElement('div'); o.className = 'overlay lb';
  o.innerHTML = `<div class="lbtop"><span class="lbn"></span><button class="lbdl" title="Télécharger">${SV.save}<span>Télécharger</span></button><button class="lbc" title="Fermer (Échap)">✕</button></div><div class="lbs"></div>${list.length > 1 ? '<button class="lbnav lbp" title="Précédent (←)">‹</button><button class="lbnav lbx" title="Suivant (→)">›</button>' : ''}`;
  const stage = o.querySelector('.lbs'), nm = o.querySelector('.lbn');
  let curOrig = orig || src;
  const stop = () => stage.querySelectorAll('video').forEach(v => { try { v.pause(); } catch {} });
  const show = () => {
    stop(); stage.classList.remove('z'); stage.textContent = '';
    const el = list[i], s = el ? srcOf(el) : src, vid = el ? el.tagName === 'VIDEO' : false;
    curOrig = el ? (el.dataset.o || s) : (orig || src);
    const m = document.createElement(vid ? 'video' : 'img');
    if (vid) { m.controls = true; m.autoplay = true; m.playsInline = true; } else m.onclick = () => stage.classList.toggle('z');
    m.onerror = () => { stage.textContent = ''; stage.append(Object.assign(document.createElement('div'), { className: 'lbgone', textContent: 'Aperçu impossible (format non pris en charge)' })); };
    m.src = s; stage.append(m);
    const cap = el && el.closest('.m') && el.closest('.m').querySelector('.ts');
    nm.textContent = (list.length > 1 ? (i + 1) + ' / ' + list.length + (cap ? ' · ' : '') : '') + (cap ? cap.textContent : '');
  };
  const go = d => { if (list.length > 1) { i = (i + d + list.length) % list.length; show(); } };
  const close = () => { stop(); o.remove(); document.removeEventListener('keydown', key, true); };
  const key = e => {
    if (!o.isConnected) return document.removeEventListener('keydown', key, true);
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
  };
  document.addEventListener('keydown', key, true);
  o.onmousedown = e => { if (e.target === o || e.target === stage) close(); };
  o.querySelector('.lbc').onclick = close;
  o.querySelector('.lbdl').onclick = () => saveMedia(curOrig);
  const p = o.querySelector('.lbp'), n = o.querySelector('.lbx'); if (p) { p.onclick = () => go(-1); n.onclick = () => go(1); }
  show(); document.body.append(o);
}
function refreshTr(r) { const el = document.querySelector(`.m.tr[data-tid="${r.tid}"]`); if (el && (r.gid || r.cid) === cur) el.outerHTML = trHTML(r); }
function setState(tr, state, err) {
  tr.rec.state = state; if (err) tr.rec.err = err;
  if (state === 'interrupted') { tr.rec.pb = tr.bytes; persistRs(tr, false); }
  else if (['done', 'error', 'cancelled', 'declined'].includes(state)) { delete tr.rec.rs; delete tr.rec.pb; delete tr.rec.began; }
  xfSfx(tr, state);
  saveMsgs(tr.rec.gid || tr.cid); refreshTr(tr.rec); renderContacts();
  if (['done', 'error', 'cancelled', 'declined', 'interrupted'].includes(state)) setTimeout(sendNext, 0);   // une place se libère : au suivant
}
function onMsgClick(e) {
  const wv = e.target.closest('.ap-wave');
  if (wv) { const a = wv.closest('.ap').querySelector('audio'); if (a.duration) a.currentTime = e.offsetX / wv.clientWidth * a.duration; return; }
  const im = e.target.closest('.mimg,.gif'); if (im) return lightbox(im.dataset.fz || im.src, im.dataset.o);
  const b = e.target.closest('[data-act]'); if (!b) return;
  if (b.dataset.act === 'react') { reactTo(b.dataset.mid, b.dataset.e); return; }
  if (b.dataset.act === 'aplay') { const a = b.closest('.ap').querySelector('audio'); a.paused ? a.play().catch(() => {}) : a.pause(); return; }
  if (b.dataset.act === 'lbv') { const v = b.parentElement.querySelector('video'); if (v) { v.pause(); lightbox(v.currentSrc || v.src); } return; }
  if (b.dataset.act === 'dlimg') { const i = b.parentElement.querySelector('img'); if (i) saveMedia(i.dataset.o || i.src); return; }
  const tr = live[b.dataset.tid]; const act = b.dataset.act;
  if (act === 'reveal') { const r = (msgs[cur] || []).find(x => x.tid === b.dataset.tid); if (r) rbIpc.invoke('reveal', r.dest); return; }
  if (act === 'msave') {
    const r = (msgs[cur] || []).find(x => x.tid === b.dataset.tid);
    if (!r || !r.dest || !fs.existsSync(r.dest)) return toast('Média expiré');
    saveMedia(fileURL(r.dest));
    return;
  }
  if (!tr) return;
  if (act === 'resume') return resumeTransfer(tr, true);
  if (act === 'qup') return qFirst(tr);
  if (act === 'accept') acceptOffer(tr);
  if (act === 'decline') { sec(tr.cid, { t: 'decline', tid: tr.tid }); setState(tr, 'declined'); }
  if (act === 'pause') { tr.paused = !tr.paused; sec(tr.cid, { t: 'pause', tid: tr.tid, v: tr.paused }); refreshTr(tr.rec); }
  if (act === 'cancel') { sec(tr.cid, { t: 'cancel', tid: tr.tid }); stopTransfer(tr, 'cancelled'); }
}
function stopTransfer(tr, state, err) {
  const qi = sendQ.indexOf(tr); if (qi >= 0) sendQ.splice(qi, 1);
  tr.cancel = true;
  if (tr.cur) { try { tr.cur.ws.destroy(); } catch {} tr.cur = null; }
  clearTimeout(tr.rwd);
  if (['active', 'waiting', 'queued', 'offered', 'interrupted'].includes(tr.rec.state)) setState(tr, state, err);
}
function failTransfers(cid) {
  let n = 0, nm = '';
  for (const t in live) if (live[t].cid === cid && ['active', 'waiting', 'queued', 'offered'].includes(live[t].rec.state)) { if (live[t].rec.state === 'active') { n++; nm = live[t].rec.name; } stopTransfer(live[t], 'interrupted'); }
  if (n) notify('Transfert interrompu', `${nm} : il reprendra automatiquement à la reconnexion`);
}

/* ---------- envoi ---------- */
// images / GIF / vidéos <= 100 Mo : envoyés comme médias affichés dans le chat ; le reste : transfert classique
function sendSmart(cid, paths) {
  if (!spamCheck()) return;
  const media = [], rest = [];
  for (const p of paths) {
    let st; try { st = fs.statSync(p); } catch { continue; }
    if (st.isFile() && mediaMime(p) && st.size <= MEDIA_MAX) media.push(p); else rest.push(p);
  }
  media.forEach(p => sendPaths(cid, [p], true));
  if (rest.length) sendPaths(cid, rest);
}
async function sendPaths(cid, paths, media) {
  const gid = groups[cid] ? cid : null;   // groupe : un transfert privé par membre en ligne, affiché une seule fois dans le groupe
  const targets = gid ? groups[gid].members.filter(m => m !== MYID) : [cid];
  const ready = targets.filter(m => { const c = conns.get(m); return c && c.open && c._key; });
  if (!ready.length) { toast(gid ? 'Aucun membre en ligne : envoi de fichiers impossible' : 'Contact hors ligne ou canal sécurisé pas prêt'); targets.forEach(m => connect(m)); return; }
  if (gid && ready.length < targets.length) toast('Membre(s) hors ligne : ils ne recevront pas ce fichier');
  const { files, isDir } = N.walk(paths); /*RB*/
  if (!files.length) { toast('Rien à envoyer (dossier vide ?)'); return; }
  const total = files.reduce((a, f) => a + f.size, 0);
  const name = paths.length === 1 ? path.basename(paths[0]) : `${path.basename(paths[0])} + ${paths.length - 1} autre(s)`;
  const asMedia = media && files.length === 1 && !isDir && total <= MEDIA_MAX ? mediaMime(files[0].abs) : null;
  ready.forEach((m, k) => {
    const c = conns.get(m), tid = rid(8);
    const rec = { id: rid(10), me: true, kind: 'tr', tid, cid: m, name, count: files.length, total, isDir, state: 'waiting', ts: Date.now(), media: asMedia || false };
    if (gid) rec.gid = gid;
    if (asMedia) rec.dest = files[0].abs;
    live[tid] = { tid, cid: m, rec, files, bytes: 0, paused: false, cancel: false, spd: 0, lb: 0, lt: Date.now() };
    persistRs(live[tid], false);
    const o = { t: 'offer', tid, name, count: files.length, total, isDir, files: files.map(f => ({ rel: f.rel, size: f.size })), media: !!asMedia };
    if (gid) o.gid = gid;
    sendSec(c, o);
    if (k === 0) addMsg(gid || m, rec);   // groupe : seul le 1er transfert est affiché, les autres partent en silence
  });
}
async function runSend(tr, startI = 0, startOff = 0) {
  const c = conns.get(tr.cid); const dc = c.dataChannel || c._dc;
  const run = tr.run = (tr.run || 0) + 1; tr.running = true; tr.started = true;
  tr.rec.began = true;
  setState(tr, 'active'); tr.lt = Date.now();
  tr.bytes = tr.files.slice(0, startI).reduce((a, f) => a + f.size, 0) + startOff; tr.lb = tr.bytes;
  const buf = B.allocUnsafe(CH * 8); // lecture par blocs de 2 Mo : 8 fois moins d’appels au disque
  const stop = () => { if (tr.run !== run) throw new Error('superseded'); if (tr.cancel || !c.open) throw new Error('stop'); };
  try {
    for (let i = startI; i < tr.files.length; i++) {
      const f = tr.files[i], off = i === startI ? startOff : 0;
      sendSec(c, { t: 'fs', tid: tr.tid, i, off });
      const h = C.createHash('sha256');
      const fd = await fs.promises.open(f.abs, 'r');
      try {
        let pos = 0;
        while (pos < off) { // reprise : on relit la partie déjà reçue pour garder le hash complet du fichier
          stop();
          const { bytesRead } = await fd.read(buf, 0, Math.min(CH, off - pos), pos);
          if (!bytesRead) throw new Error('Fichier modifié depuis le début du transfert');
          h.update(buf.subarray(0, bytesRead)); pos += bytesRead;
        }
        let have = 0, at = 0;
        while (true) {
          while (tr.paused && !tr.cancel) await sleep(150);
          stop();
          while (dc && (dc.bufferedAmount > 8e6 || c.bufferSize > 80 || ((c._encodingQueue && c._encodingQueue.size) || 0) > 40)) { await sleep(2); stop(); }
          if (at >= have) { have = (await fd.read(buf, 0, buf.length, pos)).bytesRead; at = 0; if (!have) break; pos += have; }
          const plain = buf.subarray(at, Math.min(at + CH, have)), n = plain.length;
          at += n;
          h.update(plain);
          await throttle(n); stop();
          const ct = await encFast(c._key, plain); stop();
          const out = new Uint8Array(8 + ct.length);
          for (let k = 0; k < 8; k++) out[k] = tr.tid.charCodeAt(k);
          out.set(ct, 8);
          c.send(out.buffer);
          tr.bytes += n;
        }
      } finally { await fd.close(); }
      sendSec(c, { t: 'fe', tid: tr.tid, i, h: h.digest('hex') });
    }
    tr.fin = true; sendSec(c, { t: 'done', tid: tr.tid });
  } catch (e) {
    if (e.message === 'superseded') return;
    if (e.message === 'stop') { if (!tr.cancel && tr.rec.state === 'active') { tr.cancel = true; setState(tr, 'interrupted'); } }
    else if (!tr.cancel && tr.rec.state === 'active') setState(tr, 'error', 'Lecture impossible : ' + e.message);
  } finally { if (tr.run === run) tr.running = false; }
}

/* ---------- réception ---------- */
function acceptOffer(tr) {
  const c = conns.get(tr.cid); if (!c || !c.open) return toast('Contact hors ligne');
  tr.base = tr.rec.media ? MEDIA_DIR : profile.dl;
  try { fs.mkdirSync(tr.base, { recursive: true }); } catch { return toast('Dossier de réception inaccessible'); }
  tr.lt = Date.now(); tr.roots = {}; tr.okAll = true; tr.fdone = 0;
  persistRs(tr, false);
  setState(tr, 'active'); sendSec(c, { t: 'accept', tid: tr.tid });
}
function uniqRoot(base, name) {
  if (!fs.existsSync(path.join(base, name))) return name;
  const p = path.parse(name); let n = 1;
  while (fs.existsSync(path.join(base, `${p.name} (${n})${p.ext}`))) n++;
  return `${p.name} (${n})${p.ext}`;
}
function destFor(tr, rel) {
  const segs = String(rel).split('/').filter(s => s && s !== '.' && s !== '..').map(s => s.replace(/[<>:"|?*\\\x00-\x1f]/g, '_'));
  if (!segs.length) throw new Error('chemin invalide');
  if (!(segs[0] in tr.roots)) tr.roots[segs[0]] = uniqRoot(tr.base, segs[0]);
  segs[0] = tr.roots[segs[0]];
  const base = path.resolve(tr.base), full = path.resolve(base, ...segs);
  if (!full.startsWith(base + path.sep)) throw new Error('chemin refusé');
  return full;
}
function onChunk(d, c, ready) {
  const u = d instanceof ArrayBuffer ? new Uint8Array(d) : new Uint8Array(d.buffer, d.byteOffset, d.byteLength);
  if (u.length < 8 + 28 || !c._key) return;
  const tr = live[String.fromCharCode(...u.subarray(0, 8))];
  if (!tr || !tr.cur || tr.cancel || tr.cid !== c.peer.slice(PFX.length)) return;
  try {
    if (!ready) throw new Error('chiffrement');
    const plain = ready;
    tr.cur.ws.write(plain); tr.cur.h.update(plain); tr.bytes += plain.length;
    if (tr.rec.media && tr.bytes > MEDIA_MAX) { sendSec(c, { t: 'cancel', tid: tr.tid }); stopTransfer(tr, 'error', 'Média trop lourd (100 Mo max)'); }
  } catch { sendSec(c, { t: 'cancel', tid: tr.tid }); stopTransfer(tr, 'error', 'Données altérées (déchiffrement impossible)'); }
}

