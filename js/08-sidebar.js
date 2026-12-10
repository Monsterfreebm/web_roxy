const ownedTags = () => (profile.tags = [...new Set(['rookie', ...(Array.isArray(profile.tags) ? profile.tags : [])])].filter(t => TAG_IDS.includes(t)));
const tagListHTML = () => { const eq = tagOf(profile); return ownedTags().map(k => `<div class="rowsp tagrow"><div>${tagHTML({ tag: k })}</div><button class="btn sm ${eq === k ? '' : 'primary'}" data-t="${k}">${eq === k ? 'Retirer' : 'Équiper'}</button></div>`).join(''); };
const bindTags = (el, onChange) => { el.onclick = e => { const b = e.target.closest('button[data-t]'); if (!b || !TAG_IDS.includes(b.dataset.t)) return; profile.tag = tagOf(profile) === b.dataset.t ? null : b.dataset.t; onChange(); }; };
const tagOf = p => p && TAG_IDS.includes(p.tag) ? p.tag : null;
const tagHTML = (p, sm) => { const t = tagOf(p), f = fxTagOf(p); if (!t) return ''; const lb = TAGS[t].label; return `<span class="utag utag-${t}${f ? ' utag-fx-' + f : ''}${sm ? ' sm' : ''}"${f === 'glitch' ? ` data-t="${esc(lb)}"` : ''}>${f === 'wave' ? [...lb].map((c, i) => `<span style="--i:${i}">${esc(c)}</span>`).join('') : esc(lb)}</span>`; };
const profileCard = (p, st, extra = '') => {
  const s = st || 'off', fa = fxAvOf(p), fb = fxBanOf(p);
  return `<div class="pc${fxCls(p)}${xLay(p)}" style="background:${cardBg(p)}">${fxLayerOf(fa)}<div class="pc-ban" style="background:${bannerBg(p)}">${fxLayerOf(fb)}<span class="pc-st ${s}"><i></i>${STATUS[s]}</span></div>
  <div class="pc-av">${av(p, 92, s)}</div>
  <div class="pc-body${fxBdOf(p) ? ' fxbd fxbd-' + fxBdOf(p) : ''}">${fxBdLayer(fxBdOf(p))}<div class="pc-name"${fb === 'glitch' ? ` data-t="${esc(p.name)}"` : ''}>${nameHTML(p)}</div>${tagHTML(p)}${p.id && p.id !== MYID ? `<span class="pc-tag">#${esc(p.id)}</span>` : ''}${xPron(p)}${xCardExtra(p)}
  <div class="pc-about"><h5>À propos de moi</h5><p>${esc(p.bio || 'Aucune bio pour l’instant.')}</p></div>${extra}</div></div>`;
};

// ---------- code masqué : clic = copier, œil = afficher ---------- /*RB-DESIGN*/
let rbShowCode = false;
const RB_EYE = '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>';
const codeText = () => rbShowCode ? MYID : '•'.repeat(MYID.length);
const codeHTML = () => `<span class="rbcode"><button type="button" class="rbc-v" title="Copier mon code">${esc(codeText())}</button><button type="button" class="rbc-eye${rbShowCode ? ' on' : ''}" title="Afficher / masquer">${svg(RB_EYE, 15)}</button></span>`;
document.addEventListener('click', e => {
  const v = e.target.closest('.rbc-v'), eye = e.target.closest('.rbc-eye');
  if (!v && !eye) return;
  e.preventDefault(); e.stopPropagation();
  if (v) { navigator.clipboard.writeText(MYID); return toast('Code copié'); }
  rbShowCode = !rbShowCode;
  document.querySelectorAll('.rbc-v').forEach(x => { x.textContent = codeText(); });
  document.querySelectorAll('.rbc-eye').forEach(x => x.classList.toggle('on', rbShowCode));
}, true);

function renderMe() {
  const st = myStatus(), fa = fxAvOf(profile), fb = fxBanOf(profile);
  $('#me').style.background = cardBg(profile);
  $('#me').className = fxCls(profile).trim();
  $('#me').innerHTML = `${fxLayerOf(fa)}<div class="ban" style="background:${bannerBg(profile)}">${fxLayerOf(fb)}</div>
  <div class="mebody">${av(profile, 58, st)}<div class="nm"><b${fb === 'glitch' ? ` data-t="${esc(profile.name)}"` : ''}>${nameHTML(profile)}${tagHTML(profile, true)}</b><span class="mest ${st}"><i></i>${STATUS[st]}</span>${xMeLine(profile)}</div></div>
  <div class="mefoot">${codeHTML()}<span class="net"><i class="nd ${netOk ? 'on' : ''}"></i>${netOk ? 'Connecté' : 'Hors ligne'} · ${SV.lock}</span></div>`;
  $('#me').onclick = () => openSettings('profile');
  $('#me').title = 'Modifier mon profil';
}
const lastMsg = id => (msgs[id] || []).slice(-1)[0];
let ctFilter = 'all';
const CT_SEC = { pin: 'Épinglés', on: 'En ligne', off: 'Hors ligne' };
function renderContacts() {
  const q = $('#search').value.trim().toLowerCase();
  const items = [
    ...Object.values(contacts).map(c => ({ ...c, g: false, on: isOn(c) })),
    ...Object.values(groups).map(g => ({ ...g, g: true, on: g.members.some(m => m !== MYID && contacts[m] && isOn(contacts[m])) }))
  ].filter(x => !q || x.name.toLowerCase().includes(q) || (cvOf(x.id || x.gid).nick || '').toLowerCase().includes(q))
    .filter(x => ctFilter === 'all' || (ctFilter === 'on' && x.on) || (ctFilter === 'unread' && x.unread) || (ctFilter === 'group' && x.g))
    .sort((a, b) => (!!cvOf(b.id || b.gid).pin - !!cvOf(a.id || a.gid).pin) || (b.on - a.on) || ((lastMsg(b.id || b.gid)?.ts || 0) - (lastMsg(a.id || a.gid)?.ts || 0)));
  let lastSk = ''; const cnt = {}, skOf = x => cvOf(x.id || x.gid).pin ? 'pin' : x.on ? 'on' : 'off';
  items.forEach(x => { const k = skOf(x); cnt[k] = (cnt[k] || 0) + 1; });
  $('#contacts').innerHTML = items.length ? items.map(x => {
    const id = x.g ? x.gid : x.id, m = lastMsg(id);
    const sk = skOf(x), hdr = sk !== lastSk ? (lastSk = sk, `<div class="ctsec">${CT_SEC[sk]}<i>${cnt[sk]}</i></div>`) : '';
    let pv = x.g ? `${x.members.length} membres` : STATUS[stOf(x)];
    if (m) pv = m.sys ? m.text : m.kind === 'game' ? 'Jeu : ' + ((typeof GAMES !== 'undefined' && GAMES[m.game] || {}).name || 'Jeu') : m.kind === 'tr' ? (m.media ? (m.media.startsWith('audio/') ? 'Audio : ' : 'Image : ') : 'Fichier : ') + m.name : (m.me ? 'Toi : ' : (x.g && m.from ? nameOf(m.from) + ' : ' : '')) + (m.text || (m.stk ? 'Sticker' : 'GIF'));
    const typ = xTypingText(id); if (typ) pv = typ; else if (!m && !x.g) pv += xSeen(x);
    return hdr + `<div class="ct ${id === cur ? 'on' : ''}${!x.g && fxCtOf(x) ? ' ctfx ctfx-' + fxCtOf(x) : ''}" data-id="${id}"${!x.g && fxCtOf(x) ? ` style="--ca:${okCol(x.color) ? x.color : '#7c5cff'}"` : ''}>${av(x, 42, x.g ? (x.on ? 'online' : 'off') : stOf(x))}<div class="ctx"><div class="r1"><b>${x.g ? esc(dc(x).name) : nameHTML(dc(x))}${tagHTML(x, true)}</b><span class="tm">${xIcons(id)}${m ? fmtTime(m.ts) : ''}</span></div><div class="r2"><span>${esc(pv)}</span>${x.unread ? `<em class="bd">${x.unread}</em>` : ''}</div></div></div>`;
  }).join('') : (q || ctFilter !== 'all' ? '<div class="empty-s">Aucun résultat.</div>' : '<div class="empty-s">Aucun contact.<br>Ajoute-en un avec son code.</div>');
  const un = [...Object.values(contacts), ...Object.values(groups)].reduce((a, o) => a + (o.unread ? 1 : 0), 0), ub = $('#ctChips [data-f="unread"]');
  if (ub) ub.textContent = un ? 'Non lus · ' + un : 'Non lus';
}
$('#contacts').addEventListener('click', e => { const t = e.target.closest('.ct'); if (t) openChat(t.dataset.id); });
$('#search').addEventListener('input', renderContacts);
$('#ctChips').addEventListener('click', e => {
  const b = e.target.closest('button[data-f]'); if (!b) return;
  ctFilter = b.dataset.f; document.querySelectorAll('#ctChips button').forEach(x => x.classList.toggle('on', x === b)); renderContacts();
});

