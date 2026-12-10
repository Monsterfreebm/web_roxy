/* ---------- liste d'amis masquable, profil réduit, reconnexion ---------- */
if (ui.drawer) { delete ui.drawer; saveUI(); }   // ancien réglage « tiroir »
// à chaque lancement : liste ouverte, mode complet et carte de profil dépliée (la largeur choisie est gardée)
ui.sbHide = false; ui.sbMini = false; ui.meMin = false;
function toggleSb(hide) { ui.sbHide = hide === undefined ? !ui.sbHide : hide; saveUI(); applyLayout(); }
const closeDrawer = () => {};   // appelée par openChat() : la liste ne se ferme plus toute seule
function sbShortcut() { toggleSb(); }   // Ctrl + B
document.body.insertAdjacentHTML('beforeend', '<button id="drBtn" type="button" title="Afficher la liste d’amis (Ctrl + B)"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button>');
$('#drBtn').onclick = () => toggleSb(false);
$('#sbHide').title = 'Fermer la liste d’amis (Ctrl + B)';
$('#sbHide').onclick = () => toggleSb(true);
$('#meTog').onclick = () => { ui.meMin = !ui.meMin; saveUI(); applyLayout(); };

// reconnexion : recrée la connexion au serveur de mise en relation et relance les contacts
let recAt = 0;
function reconnectAll(silent) {
  if (Date.now() - recAt < 2500) return;
  recAt = Date.now();
  if (!silent) toast('Reconnexion…');
  const b = $('#sRec'); if (b) { b.classList.add('spin'); setTimeout(() => b.classList.remove('spin'), 1600); }
  pending.clear();
  startPeer();   // détruit l'ancien Peer (les transferts en cours se mettent en pause puis reprennent) et relance connectAll() à l'ouverture
  let n = 0;
  const t = setInterval(() => {
    if (netOk) { clearInterval(t); if (!silent) toast('Reconnecté'); setTimeout(() => { if (cur && contacts[cur]) connect(cur); }, 1200); }
    else if (++n > 30) clearInterval(t);
  }, 500);
}
$('#sRec').onclick = () => reconnectAll();
addEventListener('online', () => { if (!netOk) reconnectAll(true); });   // le réseau revient : on se reconnecte seul
