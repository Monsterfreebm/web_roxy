/* =====================================================================
   2. PERSONNALISATION PAR DISCUSSION
   ===================================================================== */
let convo = store.get('convo', {});
const saveConvo = () => store.set('convo', convo);
const cvOf = id => (id && convo[id]) || {};
function cvSet(id, patch) {
  const o = { ...(convo[id] || {}), ...patch };
  for (const k of Object.keys(o)) if (o[k] === undefined || o[k] === null || o[k] === '' || o[k] === false) delete o[k];
  if (Object.keys(o).length) convo[id] = o; else delete convo[id];
  saveConvo();
}
const cwCache = {};
const cwGet = id => { if (!id || !cvOf(id).wall) return null; if (!(id in cwCache)) cwCache[id] = store.get('cw:' + id, null); return cwCache[id]; };
function cwSet(id, d) { if (d) { store.set('cw:' + id, d); cwCache[id] = d; } else { try { localStorage.removeItem('cw:' + id); } catch {} delete cwCache[id]; } }
function convoDrop(id) { delete convo[id]; saveConvo(); cwSet(id, null); }
const dc = o => { const n = o && cvOf(o.id || o.gid).nick; return n ? { ...o, name: n } : o; };
const xIcons = id => (cvOf(id).pin ? '<span title="Épinglée">📌</span> ' : '') + (cvOf(id).mute ? '<span title="Notifications coupées">🔕</span> ' : '');
const cfxFor = id => { const c = cvOf(id).cfx; return c === 'none' ? null : (CFX_IDS.includes(c) ? c : ui.cfx); };
const SVC = svg('<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>', 18);
const xBtnC = () => `<button class="act" id="bC" title="Personnaliser cette discussion">${SVC}<span>Perso</span></button>`;
function applyConvo() {
  const m = $('#main'); if (!m) return;
  const cv = cvOf(cur), s = m.style;
  if (cv.acc && okCol(cv.acc)) s.setProperty('--accent', cv.acc); else s.removeProperty('--accent');
  if (cv.bub && okCol(cv.bub)) s.setProperty('--bubble', cv.bub); else s.removeProperty('--bubble');
}
function xCtxItems(id) {
  const cv = cvOf(id);
  return [
    { label: 'Personnaliser…', fn: () => { openChat(id); openConvoCfg(id); } },
    { label: cv.pin ? 'Désépingler' : 'Épingler en haut', fn: () => { cvSet(id, { pin: !cv.pin }); renderContacts(); } },
    { label: cv.mute ? 'Réactiver les notifications' : 'Couper les notifications', fn: () => { cvSet(id, { mute: !cv.mute }); renderContacts(); } },
    ...(contacts[id] ? [{ label: 'Supprimer le contact', fn: () => askDelContact(id) }] : [])
  ];
}
const bubDef = () => { const v = getComputedStyle(document.documentElement).getPropertyValue('--bubble').trim(); return okCol(v) ? v : '#222738'; };
function openConvoCfg(id) {
  const g = groups[id], o = g || contacts[id]; if (!o) return;
  const cv = () => cvOf(id);
  const refresh = () => { renderContacts(); applyConvo(); applyWall(); if (cur === id) updateHeader(); };
  modal(`<div class="mh"><h3>Personnaliser · ${esc(dc(o).name)}</h3><button class="ico" id="x">✕</button></div><div class="mb">
    <div class="note">Ces réglages ne concernent que toi : ton contact ne voit rien de tout ça.</div>
    ${xGrp('Surnom', `<div class="fld"><input id="cvn" maxlength="30" placeholder="${esc(o.name)}" autocomplete="off"></div>`)}
    ${xGrp('Couleurs de cette discussion', `<div class="fld"><label>Couleur d’accent (tes bulles, boutons)</label><div class="row" id="cvc">${COLORS.map(c => `<div class="sw" data-c="${c}" style="background:${c}"></div>`).join('')}<input type="color" id="cva" style="width:34px;height:34px;border:none;background:none;cursor:pointer"><button class="btn sm" id="cvar">Par défaut</button></div></div>
      <div class="fld"><label>Couleur des bulles reçues</label><div class="row"><input type="color" id="cvb" style="width:34px;height:34px;border:none;background:none;cursor:pointer"><button class="btn sm" id="cvbr">Par défaut</button></div></div>`)}
    ${xGrp('Fond de cette discussion', `<div class="row" style="margin-bottom:12px"><button class="btn sm" id="cvw">Importer un fond</button><button class="btn sm" id="cvnw">Retirer</button></div>
      ${xRng('cvd', 'Assombrissement', 0, 80, cv().wdim ?? ui.dim, ' %')}${xRng('cvl', 'Flou', 0, 14, cv().wblur ?? ui.blur, ' px')}
      <div class="fld"><label>Effet animé</label><select id="cvx"><option value="">Comme les réglages généraux</option><option value="none">Aucun</option>${CFX_IDS.map(k => `<option value="${k}">${esc(CFX[k])}</option>`).join('')}</select></div>`)}
    ${xGrp('Sons et notifications', `<div class="fld"><label>Son de réception</label><select id="cvs"><option value="">Par défaut (${esc(SFX_PACKS[ui.sfxPack].name)})</option>${Object.entries(SFX_PACKS).map(([k, v]) => `<option value="${k}">${v.name}</option>`).join('')}</select></div>
      ${xSw('cvm', 'Couper les notifications et les sons', 'Les messages arrivent quand même, sans bruit')}${xSw('cvp', 'Épingler en haut de la liste')}`)}
    <button class="btn danger wide" id="cvr">Tout réinitialiser pour cette discussion</button></div>`, (m, close) => {
    const q = s => m.querySelector(s);
    q('#x').onclick = close;
    q('#cvn').value = cv().nick || '';
    q('#cvn').oninput = e => { cvSet(id, { nick: e.target.value.trim().slice(0, 30) }); refresh(); };
    const sy = () => { m.querySelectorAll('#cvc .sw').forEach(e => e.classList.toggle('sel', e.dataset.c === cv().acc)); q('#cva').value = cv().acc || profile.color; q('#cvb').value = cv().bub || bubDef(); };
    q('#cvc').onclick = e => { const x = e.target.closest('.sw'); if (x) { cvSet(id, { acc: x.dataset.c }); sy(); refresh(); } };
    q('#cva').oninput = e => { cvSet(id, { acc: e.target.value }); sy(); refresh(); };
    q('#cvar').onclick = () => { cvSet(id, { acc: null }); sy(); refresh(); };
    q('#cvb').oninput = e => { cvSet(id, { bub: e.target.value }); refresh(); };
    q('#cvbr').onclick = () => { cvSet(id, { bub: null }); sy(); refresh(); };
    q('#cvw').onclick = async () => { const d = await pickImg(1280, 720, .62); if (!d) return; cwSet(id, d); cvSet(id, { wall: true }); refresh(); };
    q('#cvnw').onclick = () => { cwSet(id, null); cvSet(id, { wall: null, wdim: null, wblur: null }); refresh(); };
    q('#cvd').oninput = e => { q('#cvdv').textContent = e.target.value + ' %'; cvSet(id, { wdim: +e.target.value }); applyWall(); };
    q('#cvl').oninput = e => { q('#cvlv').textContent = e.target.value + ' px'; cvSet(id, { wblur: +e.target.value }); applyWall(); };
    q('#cvx').value = cv().cfx || '';
    q('#cvx').onchange = e => { cvSet(id, { cfx: e.target.value }); applyCfx(); };
    q('#cvs').value = cv().snd || '';
    q('#cvs').onchange = e => { cvSet(id, { snd: e.target.value }); if (e.target.value) sfx('recv', e.target.value, true); };
    q('#cvm').checked = !!cv().mute; q('#cvm').onchange = e => { cvSet(id, { mute: e.target.checked }); renderContacts(); };
    q('#cvp').checked = !!cv().pin; q('#cvp').onchange = e => { cvSet(id, { pin: e.target.checked }); renderContacts(); };
    q('#cvr').onclick = () => { convoDrop(id); refresh(); close(); toast('Discussion réinitialisée'); };
    sy();
  }, 'wide', 'convo');
}
