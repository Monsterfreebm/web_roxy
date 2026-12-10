/* ---------- recherche, épingles, code de sécurité, thèmes, présence ---------- */

/* ----- recherche et messages épinglés (locaux : ton contact ne voit pas tes épingles) ----- */
const PIN_MAX = 50;
const IC_FIND = svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>');
const IC_PIN = svg('<path d="M12 17v5M9 3h6l-1 6 3 3v2H7v-2l3-3z"/>');
const pinsOf = id => (msgs[id] || []).filter(r => r.pinned && !r.sys);
const xHdBtns = () => `<button class="act xico" id="bFind" title="Rechercher dans la discussion (Ctrl + F)">${IC_FIND}</button><button class="act xico" id="bPins" title="Messages épinglés">${IC_PIN}<b id="pinN">${pinsOf(cur).length || ''}</b></button>`;
function xBindHdBtns() {
  const f = $('#bFind'), p = $('#bPins');
  if (f) f.onclick = () => openPanel('find');
  if (p) p.onclick = () => openPanel('pins');
}
const xNorm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const xLabel = r => r.kind === 'game' ? '🎮 ' + ((typeof GAMES !== 'undefined' && GAMES[r.game] || {}).name || 'Jeu') : r.kind === 'tr' ? '📦 ' + r.name : r.text || (r.stk ? '🏷 Sticker' : r.gif ? '🎞 GIF' : 'Message');
const closePanel = () => { const x = $('#xpanel'); if (x) x.remove(); };
function jumpTo(mid) {
  const el = document.querySelector(`#msgs [data-mid="${mid}"]`);
  if (!el) return toast('Message introuvable');
  closePanel(); chatStick = false; chatUser = true;
  el.scrollIntoView({ block: 'center' });
  el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1600);
}
function openPanel(kind) {
  const old = $('#xpanel'), same = old && old.dataset.k === kind;
  closePanel(); if (same || !cur) return;
  const p = document.createElement('div'); p.id = 'xpanel'; p.dataset.k = kind;
  p.innerHTML = `<div class="xp-h">${kind === 'find' ? '<input id="xq" placeholder="Rechercher dans cette discussion…" autocomplete="off">' : '<b>Messages épinglés</b>'}<button class="ico" id="xpx" title="Fermer">✕</button></div><div class="xp-l"></div>`;
  $('#main').append(p);
  $('#xpx').onclick = closePanel;
  p.onclick = e => { const x = e.target.closest('[data-go]'); if (x) jumpTo(x.dataset.go); };
  drawPanel();
  const q = $('#xq'); if (q) { q.oninput = drawPanel; q.focus(); }
}
function drawPanel() {
  const p = $('#xpanel'); if (!p) return;
  const find = p.dataset.k === 'find', q = find ? xNorm($('#xq').value.trim()) : '';
  const all = find ? (q ? (msgs[cur] || []).filter(r => !r.sys && xNorm(r.kind === 'tr' ? r.name : r.text).includes(q)) : []) : pinsOf(cur);
  const list = all.slice().reverse().slice(0, 100);
  const empty = find ? (q ? 'Aucun résultat.' : 'Tape un mot. Seul l’historique gardé sur ce PC est fouillé.') : 'Aucun message épinglé.<br>Clic droit sur un message → Épingler.';
  p.querySelector('.xp-l').innerHTML = (find && q ? `<small>${all.length} résultat(s)${all.length > 100 ? ', 100 affichés' : ''}</small>` : '') + (list.length ? list.map(r => `<button class="xp-r" data-go="${esc(r.id)}"><small>${esc(r.me ? 'Toi' : nameOf(r.from || cur))} · ${new Date(r.ts).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}</small><span>${esc(xLabel(r).slice(0, 160))}</span></button>`).join('') : `<div class="empty-s">${empty}</div>`);
}
function togglePin(rec) {
  if (!rec.pinned && pinsOf(cur).length >= PIN_MAX) return toast(PIN_MAX + ' épingles maximum par discussion');
  if (rec.pinned) delete rec.pinned; else rec.pinned = true;
  saveMsgs(cur); const n = $('#pinN'); if (n) n.textContent = pinsOf(cur).length || '';
  drawPanel(); toast(rec.pinned ? 'Message épinglé' : 'Message désépinglé');
}
addEventListener('keydown', e => {
  if (e.key === 'Escape') closePanel();
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'f' && cur && !$('.overlay')) { e.preventDefault(); if (!$('#xq')) openPanel('find'); else $('#xq').focus(); }
});

/* ----- code de sécurité : calculé à partir des DEUX clés publiques complètes ----- */
function safetyCode(a, b) {
  const h = C.createHash('sha512').update('roxy-safety-v1|' + [a, b].sort().join('|')).digest();
  const g = []; for (let i = 0; i < 12; i++) { let n = 0; for (let j = 0; j < 5; j++) n = n * 256 + h[i * 5 + j]; g.push(String(n % 100000).padStart(5, '0')); }
  return g.join(' ');
}
function xSafetyHTML(c) {
  if (!c.idpub) return '<div class="note"><b>Code de sécurité indisponible.</b> Connectez-vous une fois à ce contact pour l’afficher.</div>';
  const ok = c.verified === c.idpub;
  return `<div class="note"><b>Code de sécurité — ${ok ? '✅ marqué comme vérifié' : '⚠ non vérifié'}</b><div class="mono xsafe">${safetyCode(keys.pub, c.idpub)}</div>
  Ton contact doit voir exactement les mêmes chiffres. Comparez-les en entier, en personne ou en appel où tu reconnais sa voix, <b>pas par ce chat</b>.
  <div class="row" style="margin-top:10px"><button class="btn sm" id="xver">${ok ? 'Retirer la vérification' : 'Les codes sont identiques'}</button></div></div>`;
}
function xBindSafety(m, id, close) {
  const b = m.querySelector('#xver'); if (!b) return;
  b.onclick = () => {
    const c = contacts[id];
    if (c.verified === c.idpub) delete c.verified; else c.verified = c.idpub;
    saveContacts(); close(); openContactProfile(id); updateSub();
  };
}

/* ----- export / import de thèmes ----- */
const TH_ENUM = { density: ['cozy', 'compact'], avatar: ['round', 'soft', 'square'], bstyle: ['round', 'pill', 'sharp', 'flat', 'outline'], hdStyle: ['solid', 'clear'], cmpStyle: ['bar', 'float'], anim: ['off', 'soft', 'lively'], msgAnim: ['slide', 'pop', 'fade'], font: Object.keys(FONTS) };
const TH_NUM = { fs: [12, 18], radius: [4, 26], bw: [45, 90], mgap: [2, 20], glassBlur: [4, 40], panelOp: [30, 100] };
function themeData() {
  const t = THEMES[ui.theme], colors = {};
  for (const k of THEME_COLS) colors[k] = t[k];
  colors.accent = okCol(profile.color) ? profile.color : t.accent;
  const look = { glass: !!ui.glass, cfx: ui.cfx };
  for (const k of [...Object.keys(TH_ENUM), ...Object.keys(TH_NUM)]) look[k] = ui[k];
  return { type: 'roxy-theme', v: 1, theme: { name: t.name, dark: !!t.dark, ...colors }, look };
}
function exportTheme() {
  const a = document.createElement('a'), u = URL.createObjectURL(new Blob([JSON.stringify(themeData(), null, 2)], { type: 'application/json' }));
  a.href = u; a.download = 'theme-roxy.json'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
}
function applyThemeData(d) {
  const t = d && d.type === 'roxy-theme' && d.v === 1 ? cleanTheme(d.theme) : null;
  if (!t) return false;
  THEMES.perso = t; store.set('customTheme', t); ui.theme = 'perso'; profile.color = t.accent;
  const l = d.look && typeof d.look === 'object' ? d.look : {};
  for (const [k, v] of Object.entries(TH_ENUM)) if (v.includes(l[k])) ui[k] = l[k];
  for (const [k, [a, b]] of Object.entries(TH_NUM)) if (Number.isFinite(l[k])) ui[k] = Math.round(Math.max(a, Math.min(b, l[k])));
  if (typeof l.glass === 'boolean') ui.glass = l.glass;
  if (l.cfx === null || CFX_IDS.includes(l.cfx)) ui.cfx = l.cfx;
  saveUI(); saveProfile(); applyUI(); renderMe(); broadcastProfile();
  return true;
}
function importTheme(done) {
  const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
  i.onchange = async () => {
    const f = i.files[0]; if (!f) return;
    let d = null; try { if (f.size <= 20000) d = JSON.parse(await f.text()); } catch {}
    if (!applyThemeData(d)) return toast('Fichier de thème invalide');
    toast('Thème importé'); done && done();
  };
  i.click();
}

/* ----- code de thème court (RT1.…) : se colle dans un message, se partage sans fichier ----- */
function themeCode() {
  const d = themeData(), t = d.theme, l = d.look;
  const hex = THEME_COLS.map(k => String(t[k]).slice(1).toLowerCase()).join('');
  const en = Object.keys(TH_ENUM).map(k => Math.max(0, TH_ENUM[k].indexOf(l[k]))).join('');
  const nums = Object.keys(TH_NUM).map(k => l[k]).join('-');
  const name = String(t.name || 'Perso').replace(/[.\s]+/g, ' ').trim().slice(0, 24) || 'Perso';
  return ['RT1', hex, (t.dark ? 1 : 0) + '' + (l.glass ? 1 : 0), l.cfx && !String(l.cfx).includes('.') ? l.cfx : '-', en, nums, name].join('.');
}
function themeFromCode(txt) {
  const p = String(txt || '').trim().split('.');
  if (p.length < 6 || p.length > 7 || p[0] !== 'RT1') return null;
  const [, hex, fl, cfx, en, nums, name = 'Perso'] = p;
  if (!/^[0-9a-f]{48}$/i.test(hex) || !/^[01]{2}$/.test(fl) || !/^\d{8}$/.test(en)) return null;
  const col = {}; THEME_COLS.forEach((k, i) => { col[k] = '#' + hex.slice(i * 6, i * 6 + 6); });
  const look = { glass: fl[1] === '1', cfx: cfx === '-' ? null : cfx };
  Object.keys(TH_ENUM).forEach((k, i) => { look[k] = TH_ENUM[k][+en[i]]; });
  const nn = nums.split('-').map(Number); Object.keys(TH_NUM).forEach((k, i) => { look[k] = nn[i]; });
  return { type: 'roxy-theme', v: 1, theme: { name, dark: fl[0] === '1', ...col }, look };
}

/* ----- présence ----- */
const awayAfter = () => { const m = Number(ui.awayMin); return (Number.isFinite(m) ? Math.max(0, Math.min(120, m)) : 5) * 60; };   // secondes sans activité sur le PC ; 0 = jamais
let autoAway = false;
const myStatus = () => autoAway && profile.status === 'online' ? 'away' : profile.status;
async function checkIdle() {
  let s; try { s = await rbIpc.invoke('idle-time'); } catch { return; }   // canal indisponible : pas d'absence automatique
  const lim = awayAfter(), v = lim > 0 && Number.isFinite(s) && s >= lim;
  if (v !== autoAway) { autoAway = v; if (profile.status === 'online') { renderMe(); broadcastProfile(); } }
}
function xSeen(c) {
  if (!c || !c.seen || isOn(c)) return '';
  const d = new Date(c.seen), t = fmtTime(c.seen);
  return ' · vu ' + (d.toDateString() === new Date().toDateString() ? 'à ' + t : 'le ' + d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }) + ' à ' + t);
}
function xMarkSeen(id) { if (contacts[id]) { contacts[id].seen = Date.now(); saveContacts(); } }
const typingIn = {};   // { discussion : { contact : fin } }
function xTypingText(key) {
  const who = Object.entries(typingIn[key] || {}).filter(([, t]) => t > Date.now()).map(([id]) => id);
  if (!who.length) return '';
  if (!groups[key]) return '✍ est en train d’écrire…';
  return '✍ ' + who.map(nameOf).join(', ') + (who.length > 1 ? ' écrivent…' : ' écrit…');
}
function xOnTyping(cid, gid) {
  if (gid !== undefined && !(typeof gid === 'string' && groups[gid] && groups[gid].members.includes(cid))) return;
  const key = gid || cid;
  (typingIn[key] = typingIn[key] || {})[cid] = Date.now() + 3000;
  const draw = () => { renderContacts(); updateSub(); };
  draw(); setTimeout(draw, 3100);
}
function xSendTyping() {
  if (!cur || !$('#inp').value || Date.now() - lastTyping <= 2000) return;
  lastTyping = Date.now();
  if (groups[cur]) groups[cur].members.forEach(m => { if (m !== MYID) sec(m, { t: 'typing', gid: cur }); });
  else sec(cur, { t: 'typing' });
}

/* ----- ancienne clé GIPHY livrée avec l'appli : effacée du stockage (comparaison par empreinte) ----- */
function dropOldGiphyKey() {
  const k = store.get('giphyKey', '');
  if (k && C.createHash('sha256').update(String(k)).digest('hex') === '37df3c7ef6b1b6f6e69a135831d113420269e99bfaaad7f860fafb3f36c1182c') localStorage.removeItem('giphyKey');
  localStorage.removeItem('giphySeeded');
}

function initExtras() {
  checkIdle(); setInterval(checkIdle, 15000);
  setInterval(() => { let n = 0; for (const id in contacts) if (isOn(contacts[id])) { contacts[id].seen = Date.now(); n++; } if (n) saveContacts(); }, 60000);
}
