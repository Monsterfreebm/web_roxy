/* =====================================================================
   3. MISE EN PAGE
   ===================================================================== */
let zen = false;
const FONTS = { system: null, humain: "'Trebuchet MS','Segoe UI',sans-serif", lisible: "Verdana,'Segoe UI',sans-serif", serif: "Georgia,'Times New Roman',serif", mono: "Consolas,'Cascadia Mono',monospace", fun: "'Comic Sans MS','Segoe Print',cursive", rond: "'Nirmala UI','Segoe UI',sans-serif" };
function applyLayout() {
  const bc = document.body.classList, r = document.documentElement.style;
  bc.toggle('sb-right', ui.sbPos === 'right'); bc.toggle('sb-mini', !!ui.sbMini); bc.toggle('sb-off', !!ui.sbHide); bc.toggle('me-min', !!ui.meMin); bc.toggle('cmp-float', ui.cmpStyle === 'float');
  bc.toggle('hd-clear', ui.hdStyle === 'clear'); bc.toggle('zen', zen);
  r.setProperty('--sw', ui.sbW + 'px'); r.setProperty('--hh', ui.hh + 'px'); r.setProperty('--bw', ui.bw + '%'); r.setProperty('--mg', ui.mgap + 'px');
  for (const b of ['pill', 'sharp', 'flat', 'outline']) bc.toggle('bs-' + b, ui.bstyle === b);
  const f = FONTS[ui.font]; bc.toggle('ft', !!f); if (f) r.setProperty('--font', f); else r.removeProperty('--font');
}
function toggleZen(v) { zen = v === undefined ? !zen : v; applyLayout(); if (zen) toast('Mode zen — Ctrl + Maj + F pour revenir'); }
function initSidebarResizer() {
  const side = $('#side'); if (!side || $('#sbrs')) return;
  const h = document.createElement('div'); h.id = 'sbrs'; h.title = 'Glisse pour redimensionner · double-clic : taille d’origine'; side.append(h);
  h.addEventListener('pointerdown', e => {
    if (ui.sbMini) return; e.preventDefault(); h.setPointerCapture(e.pointerId);
    const x0 = e.clientX, w0 = side.getBoundingClientRect().width, dir = ui.sbPos === 'right' ? -1 : 1;
    document.body.classList.add('rsz');
    const mv = ev => { ui.sbW = Math.max(240, Math.min(460, Math.round(w0 + (ev.clientX - x0) * dir))); document.documentElement.style.setProperty('--sw', ui.sbW + 'px'); };
    const up = () => { h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); document.body.classList.remove('rsz'); saveUI(); };
    h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up);
  });
  h.addEventListener('dblclick', () => { ui.sbW = 310; saveUI(); applyLayout(); });
}

