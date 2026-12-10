/* =====================================================================
   8. RÉGLAGES : nouveaux onglets
   ===================================================================== */
function xGroups() {
  const ex = ['soft', 'bubble', 'click', 'retro', 'crystal', 'wood'];
  return {
    sounds: `${xGrp('Sons', `${xSw('x_sfxOn', 'Activer les sons', 'Messages, transferts terminés et erreurs')}${xRng('x_sfxVol', 'Volume', 0, 100, ui.sfxVol, ' %')}
      <div class="xpk" id="x_packs">${ex.map(k => `<div class="xpkc" data-p="${k}"><b>${SFX_PACKS[k].name}</b><span>▶ écouter</span></div>`).join('')}</div>
      ${xSw('x_sfxSend', 'À l’envoi d’un message')}${xSw('x_sfxRecv', 'À la réception d’un message')}${xSw('x_sfxXfer', 'Fin ou échec d’un transfert')}
      <div class="row" style="margin-bottom:14px"><button class="btn sm" data-ev="send">Test envoi</button><button class="btn sm" data-ev="recv">Test réception</button><button class="btn sm" data-ev="done">Test transfert</button><button class="btn sm" data-ev="err">Test erreur</button></div>`)}`,
    dnd: `${xGrp('Ne pas déranger', `${xSw('x_dnd', 'Plage horaire silencieuse', 'Coupe les sons et les notifications Windows pendant cette période')}
      <div class="row" style="flex-wrap:nowrap;align-items:center;margin-bottom:14px;gap:10px"><input type="time" id="x_dndA"><span>→</span><input type="time" id="x_dndB"></div>`)}`,
    presence: `${xGrp('Présence', `${xRng('x_awayMin', 'Passer en « Absent » après (0 = jamais)', 0, 120, ui.awayMin, ' min')}<div class="note">Sans activité sur le PC, ton statut « En ligne » passe automatiquement à « Absent ».</div>`)}`,
    sndNote: `<div class="note">Chaque discussion peut avoir son propre son, ou être mise en sourdine : bouton « Perso » en haut de la conversation, ou clic droit dans la liste.</div>`,
    sidebar: `${xGrp('Barre latérale', `<div class="fld"><label>Position</label>${xSeg('x_sbPos', [['left', 'À gauche'], ['right', 'À droite']])}</div>${xRng('x_sbW', 'Largeur', 240, 460, ui.sbW, ' px')}
      ${xSw('x_sbMini', 'Mode compact (avatars seulement)', 'Raccourci : Ctrl + Maj + B · Ctrl + N pour ajouter un contact')}${xSw('x_sbHide', 'Masquer la liste d’amis', 'Libère toute la largeur pour la discussion. Bouton en haut de la liste, ou Ctrl + B. Le bouton ☰ la rouvre le temps de choisir une discussion')}${xSw('x_meMin', 'Réduire ma carte de profil', 'Garde seulement ton avatar et ton pseudo en haut de la liste')}<div class="note">Tu peux aussi tirer le bord de la barre avec la souris (double-clic : taille d’origine).</div>`)}`,
    header: `${xGrp('En-tête et zone d’écriture', `${xRng('x_hh', 'Hauteur de l’en-tête', 48, 84, ui.hh, ' px')}<div class="fld"><label>Style de l’en-tête</label>${xSeg('x_hdStyle', [['solid', 'Plein'], ['clear', 'Transparent']])}</div>
      <div class="fld"><label>Zone d’écriture</label>${xSeg('x_cmpStyle', [['bar', 'Barre'], ['float', 'Flottante']])}</div>
      <div class="rowsp"><div><b>Mode zen</b><div style="color:var(--muted);font-size:.9em">Masque la liste de contacts · Ctrl + Maj + F</div></div><button class="btn sm" id="x_zen">Activer</button></div>`)}`,
    bubbles: `${xGrp('Bulles et texte', `<div class="fld"><label>Style des bulles</label>${xSeg('x_bstyle', [['round', 'Classique'], ['pill', 'Très rondes'], ['sharp', 'Carrées'], ['flat', 'Plates'], ['outline', 'Contour']])}</div>
      ${xRng('x_bw', 'Largeur maximale des bulles', 45, 90, ui.bw, ' %')}${xRng('x_mgap', 'Espacement entre les messages', 2, 20, ui.mgap, ' px')}
      <div class="fld"><label>Police</label>${xSel('x_font', [['system', 'Par défaut (Segoe UI)'], ['humain', 'Trebuchet'], ['lisible', 'Verdana (très lisible)'], ['rond', 'Nirmala'], ['serif', 'Georgia (serif)'], ['mono', 'Consolas (mono)'], ['fun', 'Comic Sans']])}</div>`)}`,
    messages: `${xGrp('Mise en forme et effets', `${xSw('x_md', 'Mise en forme', '**gras** · *italique* · ~~barré~~ · `code` · ||spoiler|| · > citation')}${xSw('x_big', 'Gros emojis', 'Un à trois emojis seuls s’affichent en grand')}
      ${xSw('x_mfx', 'Effets de message', '🎉 confettis · ❤️ cœurs · ❄️ neige · ✨ étoiles · 🌸 pétales · 🔥 feu · 💥 secousse. Commandes : /confetti /coeurs /neige /etoiles /petales /feu /shake')}`)}`,
    layReset: `<button class="btn wide" id="x_layReset" style="margin-bottom:12px">Réinitialiser la mise en page</button>`,
    click: `${xGrp('Particules au clic', `<div class="fld"><label>Effet</label>${xSel('x_clickFx', CLICK_FX)}</div><div class="fld"><label>Couleurs</label>${xSeg('x_clickCol', [['accent', 'Couleur d’accent'], ['rainbow', 'Arc-en-ciel']])}</div>
      ${xRng('x_clickN', 'Intensité', 50, 200, ui.clickN, ' %')}<div class="fld"><label>Emoji de l’effet « Emoji perso »</label><input id="x_clickEmoji" maxlength="4" style="width:90px;text-align:center"></div>
      <button class="btn sm" id="x_clickTest" style="margin-bottom:14px">Tester</button>`)}`,
    cursor: `${xGrp('Curseur', `<div class="fld"><label>Style</label>${xSel('x_curs', CURS)}</div>${xRng('x_cursSz', 'Taille', 20, 48, ui.cursSz, ' px')}<div class="fld"><label>Emoji du curseur « Emoji »</label><input id="x_cursEmoji" maxlength="4" style="width:90px;text-align:center"></div>`)}`,
    mouse: `${xGrp('Effet de souris', `<div class="fld">${xSel('x_mfxm', [['none', 'Aucun'], ['ring', 'Anneau qui suit le curseur'], ['trail', 'Traînée'], ['glow', 'Halo lumineux'], ['dust', 'Poussière d’étoiles']])}</div>`)}`,
    trans: `${xGrp('Transitions entre discussions', `<div class="fld"><label>Animation</label>${xSel('x_trans', TX)}</div>${xRng('x_txd', 'Durée', 150, 900, ui.txd, ' ms')}<button class="btn sm" id="x_txTest" style="margin-bottom:14px">Tester</button>
      <div class="note">Les effets sont désactivés automatiquement si Windows demande de réduire les animations.</div>`)}`
  };
}
function xBind(m) {
  const q = s => m.querySelector(s);
  // sons
  bSw(m, 'x_sfxOn', 'sfxOn'); bSw(m, 'x_sfxSend', 'sfxSend'); bSw(m, 'x_sfxRecv', 'sfxRecv'); bSw(m, 'x_sfxXfer', 'sfxXfer'); bRng(m, 'x_sfxVol', 'sfxVol', ' %');
  const pk = () => m.querySelectorAll('#x_packs .xpkc').forEach(e => e.classList.toggle('sel', e.dataset.p === ui.sfxPack)); pk();
  q('#x_packs').onclick = e => { const c = e.target.closest('.xpkc'); if (!c) return; ui.sfxPack = c.dataset.p; saveUI(); pk(); sfx('recv', ui.sfxPack, true); setTimeout(() => sfx('send', ui.sfxPack, true), 650); };
  m.querySelectorAll('[data-ev]').forEach(b => { b.onclick = () => sfx(b.dataset.ev, null, true); });
  bRng(m, 'x_awayMin', 'awayMin', ' min', () => checkIdle());
  bSw(m, 'x_dnd', 'dnd'); bTxt(m, 'x_dndA', 'dndA'); bTxt(m, 'x_dndB', 'dndB');
  // mise en page
  bSeg(m, 'x_sbPos', 'sbPos'); bRng(m, 'x_sbW', 'sbW', ' px'); bSw(m, 'x_sbMini', 'sbMini'); bSw(m, 'x_sbHide', 'sbHide'); bSw(m, 'x_meMin', 'meMin');
  bRng(m, 'x_hh', 'hh', ' px'); bSeg(m, 'x_hdStyle', 'hdStyle'); bSeg(m, 'x_cmpStyle', 'cmpStyle');
  q('#x_zen').onclick = () => { m.closest('.overlay').remove(); toggleZen(true); };
  bSeg(m, 'x_bstyle', 'bstyle'); bRng(m, 'x_bw', 'bw', ' %'); bRng(m, 'x_mgap', 'mgap', ' px'); bSel(m, 'x_font', 'font');
  bSw(m, 'x_md', 'md', () => cur && renderMsgs()); bSw(m, 'x_big', 'big', () => cur && renderMsgs()); bSw(m, 'x_mfx', 'mfx');
  q('#x_layReset').onclick = () => {
    Object.assign(ui, { sbPos: 'left', sbW: 310, sbMini: false, sbHide: false, meMin: false, hh: 64, hdStyle: 'solid', cmpStyle: 'bar', bstyle: 'round', bw: 68, mgap: 6, font: 'system' });
    saveUI(); applyUI(); xBind(m); toast('Mise en page réinitialisée');
    for (const [id, key, u] of [['x_sbW', 'sbW', ' px'], ['x_hh', 'hh', ' px'], ['x_bw', 'bw', ' %'], ['x_mgap', 'mgap', ' px']]) { q('#' + id).value = ui[key]; q('#' + id + 'v').textContent = ui[key] + u; }
  };
  // souris
  bSel(m, 'x_clickFx', 'clickFx', () => { if (ui.clickFx !== 'none') clickBurst(innerWidth / 2, innerHeight / 2); }); bSeg(m, 'x_clickCol', 'clickCol'); bRng(m, 'x_clickN', 'clickN', ' %'); bTxt(m, 'x_clickEmoji', 'clickEmoji');
  q('#x_clickTest').onclick = () => { if (ui.clickFx === 'none') return toast('Choisis d’abord un effet'); for (let i = 0; i < 3; i++) setTimeout(() => clickBurst(xRand(innerWidth * .3, innerWidth * .7), xRand(innerHeight * .3, innerHeight * .7)), i * 220); };
  bSel(m, 'x_curs', 'curs'); bRng(m, 'x_cursSz', 'cursSz', ' px'); bTxt(m, 'x_cursEmoji', 'cursEmoji');
  bSel(m, 'x_mfxm', 'mfxm', () => { if (ui.mfxm === 'ring') { rx = mx; ry = my; } });
  bSel(m, 'x_trans', 'trans', () => txStart('down')); bRng(m, 'x_txd', 'txd', ' ms');
  q('#x_txTest').onclick = () => txStart('down');
}

