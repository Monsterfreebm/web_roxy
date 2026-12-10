/* =====================================================================
   4. PROFIL : statut perso, activité, cadres, disposition, teinte, badges
   ===================================================================== */
const LAYS = ['classic', 'center', 'compact', 'wide'];
const AFR = { gold: 'Or', neon: 'Néon', ice: 'Glace', rainbow: 'Arc-en-ciel', flame: 'Flamme', emerald: 'Émeraude', crown: 'Couronne', ears: 'Oreilles', halo: 'Halo', stars: 'Étoiles', leaf: 'Feuillage', heart: 'Cœur', pixel: 'Pixel' };
const BADGES = {
  game: ['🎮', 'Gamer'], music: ['🎧', 'Mélomane'], dev: ['💻', 'Développeur·se'], art: ['🎨', 'Artiste'], book: ['📚', 'Lecteur·rice'], sport: ['⚽', 'Sportif·ve'],
  movie: ['🍿', 'Cinéphile'], night: ['🌙', 'Couche-tard'], early: ['☀️', 'Lève-tôt'], cat: ['🐱', 'Team chat'], dog: ['🐶', 'Team chien'], coffee: ['☕', 'Accro au café'],
  rocket: ['🚀', 'Explorateur·rice'], fire: ['🔥', 'Passionné·e'], rainbow: ['🌈', 'Fier·e'], brain: ['🧠', 'Curieux·se'], travel: ['✈️', 'Voyageur·se'],
  food: ['🍕', 'Gourmand·e'], photo: ['📷', 'Photographe'], plant: ['🌱', 'Main verte']
};
const xBadgeList = p => Array.isArray(p && p.badges) ? [...new Set(p.badges.filter(k => typeof k === 'string' && Object.prototype.hasOwnProperty.call(BADGES, k)))].slice(0, 5) : [];
const xCustom = p => p && p.cst && (!p.cexp || p.cexp > Date.now()) ? { e: '', t: p.cst } : null;
const xAct = () => null; // personnalisation d’activité retirée
const xFr = p => p && p.frame && AFR[p.frame] ? `<i class="afr afr-${p.frame}"></i><i class="afd afd-${p.frame}"></i>` : '';
const xLay = p => p && LAYS.includes(p.lay) && p.lay !== 'classic' ? ' pc-lay-' + p.lay : '';
function xClean(p) {
  p = p || {};
  const cs = String(p.cst || '').trim().slice(0, 40), exp = Number.isFinite(p.cexp) && p.cexp > Date.now() ? p.cexp : null;
  return {
    cst: cs || null, cse: cs ? String(p.cse || '').slice(0, 8) || null : null, cexp: cs ? exp : null,
    
    frame: Object.prototype.hasOwnProperty.call(AFR, p.frame) ? p.frame : null, lay: LAYS.includes(p.lay) ? p.lay : null,
    tint: okCol(p.tint) ? p.tint : null, badges: xBadgeList(p), pron: String(p.pron || '').trim().slice(0, 20) || null
  };
}
function xCardExtra(p) {
  let h = '';
  const cs = xCustom(p), a = xAct(p), bd = xBadgeList(p);
  if (cs) h += `<div class="pc-cs">${esc(cs.t)}</div>`;
  if (a) h += `<div class="pc-act"><b>${a.l}</b> ${esc(a.t)}</div>`;
  if (bd.length) h += `<div class="pc-bds">${bd.map(k => `<span title="${esc(BADGES[k][1])}">${esc(BADGES[k][1])}</span>`).join('')}</div>`;
  return h;
}
const xPron = p => p && p.pron ? `<span class="pc-pron">${esc(p.pron)}</span>` : '';
const xMeLine = p => { const cs = xCustom(p), a = xAct(p); return cs ? `<span class="mecs">${esc(cs.e)} ${esc(cs.t)}</span>` : a ? `<span class="mecs">${a.l} ${esc(a.t)}</span>` : ''; };
const xSubExtra = c => { const cs = xCustom(c), a = xAct(c); return cs ? ` · ${cs.e} ${cs.t}` : a ? ` · ${a.l} ${a.t}` : ''; };
function xTick() {
  if (profile.cexp && profile.cexp <= Date.now()) { profile.cst = null; profile.cse = null; profile.cexp = null; saveProfile(); renderMe(); broadcastProfile(); }
}
function xDomColor(src) {
  return new Promise(res => {
    const im = new Image();
    im.onload = () => {
      try {
        const c = document.createElement('canvas'); c.width = c.height = 24; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 24, 24);
        const d = x.getImageData(0, 0, 24, 24).data; let r = 0, g = 0, b = 0, n = 0;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] < 128) continue;
          const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]), w = 1 + (mx - mn) / 48;
          r += d[i] * w; g += d[i + 1] * w; b += d[i + 2] * w; n += w;
        }
        if (!n) return res(null);
        const h = v => Math.round(v / n).toString(16).padStart(2, '0'); res('#' + h(r) + h(g) + h(b));
      } catch { res(null); }
    };
    im.onerror = () => res(null); im.src = src;
  });
}
function xProfileHTML() {
  const frames = [['', 'Aucun'], ...Object.entries(AFR)];
  return {
    status: `${xGrp('Statut personnalisé', `<div class="row" style="flex-wrap:nowrap;margin-bottom:12px"><input id="x_cse" type="hidden"><input id="x_cst" maxlength="40" placeholder="Ex : en pleine révision, de retour à 18 h…"></div>
      <div class="fld"><label>Effacer après</label>${xSel('x_cexp', [['0', 'Ne pas effacer'], ['30', '30 minutes'], ['60', '1 heure'], ['240', '4 heures'], ['today', 'Aujourd’hui'], ['tomorrow', 'Demain']])}</div>`)}`,
    frame: `${xGrp('Cadre d’avatar', `<div class="xfr" id="x_frames">${frames.map(([k, l]) => `<div class="xfrc" data-f="${k}">${av({ emoji: profile.emoji, color: profile.color, frame: k || null }, 46)}<span>${l}</span></div>`).join('')}</div>`)}`,
    card: `${xGrp('Carte de profil', `<div class="fld"><label>Disposition</label>${xSeg('x_lay', [['classic', 'Classique'], ['center', 'Centrée'], ['compact', 'Compacte'], ['wide', 'Grande bannière']])}</div>
      <div class="fld"><label>Teinte de la carte</label><div class="row"><input type="color" id="x_tint" style="width:34px;height:34px;border:none;background:none;cursor:pointer"><button class="btn sm" id="x_tauto">Auto (depuis ma photo)</button><button class="btn sm" id="x_tno">Retirer</button></div></div>
      <div class="fld"><label>Pronoms</label><input id="x_pron" maxlength="20" placeholder="Ex : il/lui, elle, iel…"></div>`)}`,
    theme: xGrp('Partager mon thème', `<div class="row" style="margin-bottom:10px"><button class="btn sm primary" id="thx_exp">Exporter (copier le code)</button><button class="btn sm" id="thx_imp">Importer un code</button></div>
      <input id="thx_in" class="mono" placeholder="Colle ici un code de thème (RT1.…)" autocomplete="off" style="margin-bottom:10px">
      <div class="row"><button class="btn sm" id="thx_fexp">Enregistrer en fichier</button><button class="btn sm" id="thx_fimp">Ouvrir un fichier</button></div>
      <div class="note">Couleurs et style seulement, sans image ni donnée personnelle. Le code est court : tu peux le coller dans un message. « Importer » lit le champ, ou le presse-papiers s’il est vide.</div>`),
    badges: `${xGrp('Badges', `<div class="xbd" id="x_bd">${Object.entries(BADGES).map(([k, [e, l]]) => `<i data-b="${k}">${l}</i>`).join('')}</div><div class="note">5 badges maximum, visibles sur ta carte de profil.</div>`)}`
  };
}
function xBindProfile(q, qa, save, sync) {
  const cexpOf = k => { const n = Date.now(); if (k === 'today') { const d = new Date(); d.setHours(23, 59, 59, 999); return +d; } if (k === 'tomorrow') { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(23, 59, 59, 999); return +d; } return +k > 0 ? n + +k * 60000 : null; };
  q('#x_cse').value = profile.cse || ''; q('#x_cst').value = profile.cst || ''; q('#x_cexp').value = profile.cexpK || '0';
  const setCs = () => { profile.cse = q('#x_cse').value.trim().slice(0, 8) || null; profile.cst = q('#x_cst').value.trim().slice(0, 40) || null; profile.cexpK = q('#x_cexp').value; profile.cexp = profile.cst ? cexpOf(profile.cexpK) : null; save(); sync(); };
  q('#x_cse').oninput = setCs; q('#x_cst').oninput = setCs; q('#x_cexp').onchange = setCs;
  const frSync = () => qa('.xfrc').forEach(e => e.classList.toggle('sel', (e.dataset.f || null) === (profile.frame || null)));
  q('#x_frames').onclick = e => { const x = e.target.closest('.xfrc'); if (!x) return; profile.frame = x.dataset.f || null; save(); sync(); frSync(); };
  const lySync = () => qa('#x_lay button').forEach(b => b.classList.toggle('sel', b.dataset.v === (profile.lay || 'classic')));
  q('#x_lay').onclick = e => { const b = e.target.closest('button'); if (!b) return; profile.lay = b.dataset.v === 'classic' ? null : b.dataset.v; save(); sync(); lySync(); };
  q('#x_tint').value = profile.tint || '#7c5cff';
  q('#x_tint').oninput = e => { profile.tint = e.target.value; save(); sync(); };
  q('#x_tno').onclick = () => { profile.tint = null; save(); sync(); };
  q('#x_tauto').onclick = async () => {
    if (!profile.image) return toast('Importe d’abord une photo de profil');
    const c = await xDomColor(profile.image); if (!c) return toast('Couleur introuvable');
    profile.tint = c; q('#x_tint').value = c; save(); sync();
  };
  q('#x_pron').value = profile.pron || ''; q('#x_pron').oninput = e => { profile.pron = e.target.value.trim().slice(0, 20) || null; save(); sync(); };
  const bdSync = () => qa('#x_bd i').forEach(e => e.classList.toggle('sel', xBadgeList(profile).includes(e.dataset.b)));
  q('#x_bd').onclick = e => {
    const x = e.target.closest('i'); if (!x) return; const l = xBadgeList(profile), k = x.dataset.b;
    if (l.includes(k)) profile.badges = l.filter(b => b !== k); else if (l.length >= 5) return toast('5 badges maximum'); else profile.badges = [...l, k];
    save(); sync(); bdSync();
  };
  frSync(); lySync(); bdSync();
  const thIn = q('#thx_in');
  q('#thx_exp').onclick = () => { const c = themeCode(); navigator.clipboard.writeText(c); thIn.value = c; toast('Code du thème copié : partage-le'); };
  q('#thx_imp').onclick = async () => {
    let t = thIn.value.trim(); if (!t) { try { t = (await navigator.clipboard.readText()).trim(); } catch {} }
    if (!applyThemeData(themeFromCode(t))) return toast('Code de thème invalide');
    thIn.value = ''; toast('Thème importé'); sync();
  };
  q('#thx_fexp').onclick = exportTheme; q('#thx_fimp').onclick = () => importTheme(sync);
}

