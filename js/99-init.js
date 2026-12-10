/* =====================================================================
   9. INITIALISATION
   ===================================================================== */
function xInit() {
  initSidebarResizer();
  for (const id of ['mring', 'mglow']) if (!$('#' + id)) { const e = document.createElement('div'); e.id = id; document.body.append(e); }
  document.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    document.body.classList.add('mdown');
    if (ui.clickFx && ui.clickFx !== 'none' && !peOff() && !idle) clickBurst(e.clientX, e.clientY);
  }, true);
  document.addEventListener('pointerup', () => document.body.classList.remove('mdown'), true);
  document.addEventListener('pointermove', e => {
    mx = e.clientX; my = e.clientY;
    const k = ui.mfxm; if (!k || k === 'none' || k === 'ring') return;
    if (k === 'glow') { const g = $('#mglow'); if (g) g.style.transform = `translate(${mx - 150}px,${my - 150}px)`; return; }
    if (peOff()) return;
    const now = performance.now(); if (now - mTrailT < (k === 'trail' ? 14 : 42)) return; mTrailT = now; mouseTrail(k);
  }, { passive: true });
  document.addEventListener('click', e => {
    const sp = e.target.closest('.sp'); if (sp) { sp.classList.toggle('rev'); return; }
    const rq = e.target.closest('.rpq');
    if (rq) {
      const t = document.querySelector(`#msgs [data-mid="${rq.dataset.mid}"]`);
      if (!t) return toast('Message d’origine introuvable (supprimé ou trop ancien)');
      t.scrollIntoView({ block: 'center', behavior: 'smooth' }); t.classList.remove('flash'); void t.offsetWidth; t.classList.add('flash'); setTimeout(() => t.classList.remove('flash'), 1600);
    }
  });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && replyTo && !$('.overlay') && !$('#picker')) clearReply();
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    if (!e.shiftKey && e.key.toLowerCase() === 'b') { e.preventDefault(); sbShortcut(); }
    else if (e.shiftKey && e.key.toLowerCase() === 'b') { e.preventDefault(); ui.sbMini = !ui.sbMini; saveUI(); applyLayout(); }
    else if (e.shiftKey && e.key.toLowerCase() === 'f') { e.preventDefault(); toggleZen(); }
  });
  setInterval(xTick, 30000);
  applyLayout(); applyCursor(); applyMouseFx();
}

/* ---------- démarrage ---------- */
(async () => {
  if (!profile.dl) { profile.dl = await rbIpc.invoke('dl'); saveProfile(); }
  try { MEDIA_DIR = await rbIpc.invoke('media-dir'); } catch {}
  dropOldGiphyKey();   // plus aucune clé fournie avec l’appli : chacun saisit la sienne
  restoreLive();
  const mig = o => { if (o && o.fx) { if (FXB_IDS.includes(o.fx)) o.fxBan = o.fxBan || o.fx; else if (FXP_IDS.includes(o.fx)) o.fxAv = o.fxAv || o.fx; delete o.fx; } };
  mig(profile); Object.values(contacts).forEach(mig); saveContacts();
  ownedTags(); if (!profile.rookieSeeded) { profile.rookieSeeded = true; if (!profile.tag) profile.tag = 'rookie'; }
  saveProfile();
  xInit(); initExtras(); applyUI(); renderMe(); renderContacts(); renderMain(); startPeer();
})();
