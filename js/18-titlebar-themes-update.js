/* ---------- barre de titre intégrée ---------- */
const IC = {
  min: '<svg width="12" height="12" viewBox="0 0 12 12"><path d="M2 6h8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  max: '<svg width="12" height="12" viewBox="0 0 12 12"><rect x="2" y="2" width="8" height="8" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
  res: '<svg width="12" height="12" viewBox="0 0 12 12"><rect x="1.8" y="3.6" width="6.6" height="6.6" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M4 3.6V3a1.4 1.4 0 0 1 1.4-1.4H9A1.4 1.4 0 0 1 10.4 3v3.6A1.4 1.4 0 0 1 9 8H8.4" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
  cls: '<svg width="12" height="12" viewBox="0 0 12 12"><path d="M2.5 2.5l7 7M9.5 2.5l-7 7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>'
};
$('#wMin').innerHTML = IC.min; $('#wMax').innerHTML = IC.max; $('#wClose').innerHTML = IC.cls;
$('#sSet').onclick = () => openSettings('settings');

// ---- bouton Thème : tous les thèmes + effets de fond de conversation ----
function openThemes() {
  const old = $('.overlay[data-k="themes"]'); if (old) { old.remove(); return; }
  let t;
  modal(`<div class="mh"><h3>Thèmes et effets</h3><button class="ico" id="x">✕</button></div><div class="mb">
    <div class="grp"><h4>Thème</h4><div class="thg" id="thg" style="margin-bottom:12px">${Object.entries(THEMES).map(([k, v]) => `<div class="thc${k === ui.theme ? ' sel' : ''}" data-k="${k}"><div class="s2"><i style="background:${v.bg}"></i><i style="background:${v.panel}"></i><i style="background:${v.bubble}"></i><i style="background:${v.accent}"></i></div>${v.name}</div>`).join('')}</div></div>
    <div class="grp"><h4>Partager un thème</h4><div class="row" style="margin-bottom:8px"><button class="btn sm" id="thExp">Exporter mon thème</button><button class="btn sm" id="thImp">Importer un thème</button></div><div class="note">Couleurs et style, sans images ni données personnelles. Un seul thème importé à la fois : le nouveau remplace l’ancien.</div></div>
    <div class="grp"><h4>Effet de fond de conversation</h4>${cfxBox()}<div class="note">Clique sur un effet pour l’équiper, un deuxième clic le retire. Ouvre une discussion pour le voir en direct.</div></div></div>`, (m, close) => {
    m.querySelector('#x').onclick = close;
    m.querySelector('#thg').onclick = e => {
      const x = e.target.closest('.thc'); if (!x) return;
      ui.theme = x.dataset.k; profile.color = THEMES[ui.theme].accent; saveUI(); applyUI(); saveProfile(); renderMe();
      clearTimeout(t); t = setTimeout(broadcastProfile, 800);
      m.querySelectorAll('.thc').forEach(y => y.classList.toggle('sel', y === x));
    };
    bindCfx(m.querySelector('#cfxg'));
    m.querySelector('#thExp').onclick = exportTheme;
    m.querySelector('#thImp').onclick = () => importTheme(() => { close(); openThemes(); });
  }, 'wide', 'themes');
}
(() => {
  const s = $('#sSet'), b = s.cloneNode(false);
  b.id = 'sTheme'; b.title = 'Thèmes et effets';
  b.innerHTML = svg('<circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.5-.7 1.5-1.5 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.8.7-1.5 1.5-1.5H16c3.3 0 6-2.7 6-6 0-4.9-4.5-9-10-9z"/>', 18) + '<span>Thème</span>';
  b.onclick = openThemes;
  s.before(b);
})();

// ---- bouton de mise à jour : une simple icône, dans le bloc des boutons de fenêtre, visible seulement quand une mise à jour existe ----
(() => {
  const wMin = $('#wMin'), b = document.createElement('button');
  const st = document.createElement('style');
  st.textContent = '#updBtn{-webkit-app-region:no-drag;color:#fff;background:linear-gradient(135deg,#10b981,#3b82f6);cursor:pointer;animation:updPulse 2s ease-in-out infinite}#updBtn:hover{filter:brightness(1.12)}#updBtn:disabled{animation:none;opacity:.7;cursor:default}@keyframes updPulse{0%,100%{box-shadow:0 0 0 0 rgba(16,185,129,.5)}50%{box-shadow:0 0 0 5px rgba(16,185,129,0)}}';
  document.head.append(st);
  b.id = 'updBtn'; b.className = wMin.className;   // mêmes taille et forme que Réduire / Agrandir / Fermer : le bloc s'agrandit avec
  b.type = 'button'; b.style.display = 'none';
  b.innerHTML = svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>', 14);
  b.setAttribute('aria-label', 'Mettre à jour');
  b.onclick = () => {
    if (b.disabled) return;
    if (!confirm('Installer la mise à jour maintenant ?\nL’application va se fermer puis se relancer.\n(Les transferts en cours reprendront automatiquement ensuite.)')) return;
    rbIpc.invoke('install-update');
  };
  wMin.before(b);
  const shown = () => getComputedStyle(wMin).display;   // même mode d'affichage que les autres boutons du bloc
  let ready = false;
  const show = v => { ready = true; b.disabled = false; b.style.display = shown(); b.title = 'Mettre à jour' + (typeof v === 'string' ? ' (version ' + v + ')' : '') + ' : installer et relancer'; };
  rbIpc.on('update-progress', (e, p) => { if (ready) return; b.style.display = shown(); b.disabled = true; b.title = 'Téléchargement de la mise à jour… ' + p + ' %'; });
  rbIpc.on('update-ready', (e, v) => show(v));
  rbIpc.invoke('get-update').then(v => { if (v) show(v); }).catch(() => {});
})();
$('#wMin').onclick = () => rbIpc.invoke('win', 'min');
$('#wMax').onclick = () => rbIpc.invoke('win', 'max');
$('#wClose').onclick = () => rbIpc.invoke('win', 'close');
rbIpc.on('maxstate', (e, m) => { $('#wMax').innerHTML = m ? IC.res : IC.max; });

// ---- alignement : le bloc Réduire / Agrandir / Fermer (+ icône de mise à jour) se cale sur la même ligne que les boutons de l'en-tête du chat ----
// (décalage vertical mesuré en direct : suit la hauteur d'en-tête réglée, le redimensionnement et l'ouverture d'une discussion)
let wcBox = null, wcRaf = 0;
function wcFind() {   // le plus grand parent encore « de la taille d'un bloc de boutons » : le bloc lui-même, pas toute la barre de titre
  let w = $('#wMin'); if (!w) return null;
  while (w.parentElement && w.parentElement !== document.body && w.parentElement.getBoundingClientRect().width <= 260) w = w.parentElement;
  return w;
}
function wcAlign() {
  wcRaf = 0;
  const w = wcBox && wcBox.isConnected ? wcBox : (wcBox = wcFind()); if (!w) return;
  const cur = w._dy || 0, row = document.querySelector('#hd .row');
  let nd = 0;   // pas de discussion ouverte : position d'origine
  if (row) {
    const a = row.getBoundingClientRect(), b = w.getBoundingClientRect();
    nd = cur + Math.round((a.top + a.height / 2) - (b.top + b.height / 2));   // b tient déjà compte du décalage actuel
    if (Math.abs(nd) > 80) nd = 0;
  }
  if (nd !== cur) { w._dy = nd; w.style.translate = nd ? '0 ' + nd + 'px' : ''; }   // n'écrit que si ça change : pas de boucle
}
const wcSoon = () => { if (!wcRaf) wcRaf = requestAnimationFrame(wcAlign); };
addEventListener('resize', wcSoon);
new MutationObserver(wcSoon).observe($('#main'), { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
new MutationObserver(wcSoon).observe(document.body, { attributes: true, attributeFilter: ['class'] });
new MutationObserver(wcSoon).observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });   // --hh (hauteur d'en-tête)
setInterval(wcSoon, 1500);
setTimeout(wcSoon, 300);

/* ---------- Nouveautés : fenêtre affichée UNE fois, au premier lancement après une mise à jour ----------
   publier.ps1 écrit lui-même l'entrée de chaque version dans WN_LOG (à la main : v = numéro de package.json, entrée EN HAUT). */
const WN_LOG = [
  // publier.ps1 ajoute ici, automatiquement, les notes de chaque version (ne pas supprimer la ligne suivante)
  // @@NOUVELLE-ENTREE@@
  { v: '6.0.14', d: '2026-12-08',
    add: [],
    fix: ['Gros bug fix'],
    improve: [] },
  { v: '6.0.13', d: '2026-12-05',
    add: ['coco'],
    fix: [],
    improve: [] },
  { v: '6.0.11', d: '2026-12-04',
    add: ['caca'],
    fix: [],
    improve: [] },
  { v: '6.0.10', d: '2026-12-04',
    add: ['jpe'],
    fix: [],
    improve: [] },
  { v: '6.0.9', d: '2026-12-04',
    add: ['Effet'],
    fix: [],
    improve: [] },
  { v: '6.0.8', d: '2026-12-04',
    add: ['Profil remodlage'],
    fix: ['caca'],
    improve: ['caca'] },
  { v: '6.0.7', d: '2026-12-04',
    add: ['Test de la maj auto , profil changer'],
    fix: ['bug'],
    improve: [] },
  { v: '6.0.6', d: '2026-12-04',
    add: ['Maj auto'],
    fix: [],
    improve: [] },
  { v: '6.0.5', d: '2026-12-04',
    add: ['Maj auto'],
    fix: [],
    improve: [] },
  { v: '6.0.4', d: '2026-12-04',
    add: ['maj auto'],
    fix: [],
    improve: [] },
  { v: '6.0.3', d: '2026-12-04',
    add: ['Maj auto'],
    fix: [],
    improve: [] },
  { v: '6.0.2', d: '2026-12-04',
    add: ['Perf +opti + augmentation de la vitess'],
    fix: ['bug avec le profil'],
    improve: ['caca'] },
  { v: '6.0.1', d: '2026-12-04',
    add: ['Amelioration des perfs'],
    fix: ['bug de connection'],
    improve: ['toute lapp'] },
  { v: '6.0.0', d: '2026-12-04',
    add: ['Randement sur rust'],
    fix: ['tous les bug'],
    improve: ['tous'] },
  { v: '4.0.1', d: '2026-12-01',
    add: ['nothing'],
    fix: ['bug avec l\'uptade'],
    improve: [] },
  { v: '4.0.0', d: '2026-11-29',
    add: ['Messages vocaux', 'File d\'attente de transferts'],
    fix: ['bug avec code de compte au moment de la generation'],
    improve: ['le chat sera plus simple a utiliser'] },
  { v: '3.0.19', d: '2026-11-29',
    add: ['fix des ajout'],
    fix: ['fix de bug'],
    improve: ['rendment'] },
  { v: '3.0.18', d: '2026-11-29',
    add: ['Mini jeux', 'Nouveau emoji'],
    fix: ['fix bug youtube'],
    improve: ['opti'] },
  { v: '3.0.17', d: '2026-11-29',
    add: ['fix'],
    fix: ['fix'],
    improve: ['bouton maj'] },
];
const wnList = (t, a, ic) => a && a.length ? `<h4 style="margin:12px 0 6px">${t}</h4>${a.map(x => `<div style="display:flex;gap:8px;margin:4px 0"><span>${ic}</span><span>${esc(x)}</span></div>`).join('')}` : '';
const wnDate = d => { const t = new Date(d + 'T12:00:00'); return isNaN(t) ? '' : t.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }); };
const wnBody = e => wnList('Ajouté', e.add, '•') + wnList('Corrigé', e.fix, '•') + wnList('Amélioré', e.improve, '•');
function openWhatsNew(ver) {
  const e = WN_LOG.find(x => x.v === ver) || WN_LOG[0]; if (!e) return toast('Aucune note de version');
  const older = WN_LOG.filter(x => x !== e);
  modal(`<div class="mh"><h3>Quoi de neuf ?</h3><button class="ico" id="wnx">✕</button></div><div class="mb">
    <div style="color:var(--muted);margin-bottom:4px">Version <b>${esc(ver || e.v)}</b>${e.d ? ' · ' + esc(wnDate(e.d)) : ''}${e.v !== ver && ver ? ' · notes de la ' + esc(e.v) : ''}</div>
    ${wnBody(e)}
    ${older.length ? `<button class="btn sm" id="wnh" style="margin-top:14px">Historique (${older.length})</button><div id="wnhl" style="display:none;margin-top:8px;max-height:240px;overflow:auto">${older.map(o => `<div style="border-top:1px solid var(--line);padding-top:8px;margin-top:8px"><b>Version ${esc(o.v)}</b> <span style="color:var(--muted)">${esc(wnDate(o.d))}</span>${wnBody(o)}</div>`).join('')}</div>` : ''}
    <label class="cfskip" style="margin-top:14px"><input type="checkbox" id="wnoff"> Ne plus afficher cette fenêtre après une mise à jour</label>
    <div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn primary" id="wnok">Compris</button></div></div>`, (m, close) => {
    const q = s => m.querySelector(s);
    q('#wnx').onclick = q('#wnok').onclick = close;
    q('#wnoff').checked = ui.whatsNew === false;
    q('#wnoff').onchange = ev => { ui.whatsNew = !ev.target.checked; saveUI(); };
    const h = q('#wnh'); if (h) h.onclick = () => { const l = q('#wnhl'), on = l.style.display === 'none'; l.style.display = on ? 'block' : 'none'; h.textContent = (on ? 'Masquer l’historique (' : 'Historique (') + older.length + ')'; };
  }, '', 'whatsnew');
}
// la version vue est mémorisée même si la fenêtre est désactivée : elle ne réapparaît donc jamais pour une version déjà passée
async function wnCheck() {
  let v; try { v = (await rbIpc.invoke('upd-info')).version; } catch { return; }
  if (!v) return;
  const last = store.get('lastVer', null);
  if (last === v) return;
  store.set('lastVer', v);
  if (!last || ui.whatsNew === false) return;   // premier lancement avec cette fonction : rien à montrer
  if (WN_LOG.some(x => x.v === v)) openWhatsNew(v);   // pas de notes écrites pour cette version : pas de fenêtre
}
setTimeout(wnCheck, 2500);
