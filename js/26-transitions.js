/* =====================================================================
   7. TRANSITIONS ENTRE DISCUSSIONS
   ===================================================================== */
const TX = [['none', 'Aucune'], ['fade', 'Fondu'], ['slide', 'Glissement'], ['vertical', 'Vertical (selon la liste)'], ['zoom', 'Zoom'], ['blur', 'Flou'], ['wipe', 'Volet'], ['flip', 'Retournement 3D']];
function txStart(dir) {
  const m = $('#main'); if (!m) return;
  m.classList.remove('tx', ...TX.map(x => 'tx-' + x[0]), 'txd-up', 'txd-down');
  const k = ui.trans; if (!k || k === 'none' || peOff()) return;
  void m.offsetWidth;
  m.classList.add('tx', 'tx-' + k, dir === 'up' ? 'txd-up' : 'txd-down');
  clearTimeout(m._tx); m._tx = setTimeout(() => m.classList.remove('tx', ...TX.map(x => 'tx-' + x[0]), 'txd-up', 'txd-down'), ui.txd + 300);
}

