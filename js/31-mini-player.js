/* ---------- mini-lecteur flottant ----------
   Un son ou une vidéo du chat sort de l'écran pendant la lecture : il passe dans une petite « île » en haut
   du chat (son) ou une mini-fenêtre (vidéo), avec précédent / −10 s / pause / +10 s / suivant / fermer.
   Quand tu remontes à son message, la lecture reprend à sa place. Le son continue aussi si tu changes de discussion. */
const MP = { el: null, clone: null, row: null, shown: false, detached: false, playing: false, kind: 'audio', title: '' };
const MP_SEL = '#msgs audio, #msgs video';
const mpRun = () => MP.clone || MP.el;
const mpFmt = s => (!isFinite(s) || s < 0) ? '0:00' : Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const MP_I = {
  prev: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M6 6h2v12H6zM20 6v12L9.5 12z"/></svg>',
  next: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M16 6h2v12h-2zM4 6v12l10.5-6z"/></svg>',
  play: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>',
  close: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>'
};
function mpTitle(el) {
  const row = el.closest('.m'), ts = row && row.querySelector('.ts');
  if (ts && row.classList.contains('tr')) return ts.textContent.split(' · ')[0] || 'Lecture';
  try { return decodeURIComponent(new URL(el.currentSrc || el.src).pathname.split('/').pop()) || 'Lecture'; } catch { return 'Lecture'; }
}
function mpBuild() {
  let m = document.getElementById('mini'); if (m) return m;
  m = document.createElement('div'); m.id = 'mini';
  m.innerHTML = `<div class="mini-vid" data-m="play"></div><div class="mini-bar"><span class="mini-ic">🎵</span><div class="mini-t"><b class="mini-name"></b><small class="mini-time"></small></div>
    <div class="mini-btns"><button data-m="prev" title="Précédent">${MP_I.prev}</button><button data-m="back" title="Reculer de 10 s"><span class="sk">−10</span></button><button data-m="play" class="mini-pp" title="Lecture / pause">${MP_I.pause}</button><button data-m="fwd" title="Avancer de 10 s"><span class="sk">+10</span></button><button data-m="next" title="Suivant">${MP_I.next}</button><button data-m="close" title="Fermer">${MP_I.close}</button></div></div>
    <div class="mini-prog"><i></i></div>`;
  m.addEventListener('click', e => {
    const b = e.target.closest('[data-m]'); if (b) return mpCmd(b.dataset.m);
    const pr = e.target.closest('.mini-prog'), a = mpRun();
    if (pr && a && isFinite(a.duration)) { const r = pr.getBoundingClientRect(); a.currentTime = (e.clientX - r.left) / r.width * a.duration; mpPaint(); }
  });
  document.body.append(m); return m;
}
function mpCmd(c) {
  const a = mpRun();
  if (c === 'close') return mpClose();
  if (!a) return;
  if (c === 'play') a.paused ? a.play().catch(() => {}) : a.pause();
  else if (c === 'back') a.currentTime = Math.max(0, a.currentTime - 10);
  else if (c === 'fwd') a.currentTime = Math.min(isFinite(a.duration) ? a.duration : 1e9, a.currentTime + 10);
  else if (c === 'prev') mpStep(-1);
  else if (c === 'next') mpStep(1);
  mpPaint();
}
function mpStep(dir) {
  const a = mpRun(); if (!a) return;
  if (dir < 0 && a.currentTime > 3) { a.currentTime = 0; return; }
  if (MP.detached) { dir > 0 ? mpClose() : (a.currentTime = 0); return; }
  const list = [...document.querySelectorAll(MP_SEL)].filter(x => x.tagName === MP.el.tagName), t = list[list.indexOf(MP.el) + dir];
  if (!t) { dir > 0 ? mpClose() : (a.currentTime = 0); return; }
  if (MP.clone) mpDropClone(false);
  if (MP.el !== t) MP.el.pause();
  t.currentTime = 0; t.play().catch(() => {});   // l'événement « play » prend le relais
}
function mpMakeClone() {
  const o = MP.el, c = document.createElement('video'), t = o.currentTime, was = !o.paused;
  c.src = o.currentSrc || o.src; c.playsInline = true; c.preload = 'auto';
  c.addEventListener('loadedmetadata', () => { c.currentTime = t; if (was) c.play().catch(() => {}); }, { once: true });
  o.pause(); MP.clone = c; mpBuild().querySelector('.mini-vid').replaceChildren(c);
}
function mpDropClone(sync) {
  const c = MP.clone, o = MP.el; if (!c) return;
  const was = !c.paused, t = c.currentTime;
  MP.clone = null; c.pause(); c.removeAttribute('src'); c.load(); c.remove();
  if (sync && o && o.isConnected) { try { o.currentTime = t; } catch {} if (was) o.play().catch(() => {}); }
}
function mpShow() {
  if (MP.shown) return;
  const m = mpBuild(); MP.shown = true;
  m.classList.toggle('vid', MP.kind === 'video'); m.classList.toggle('aud', MP.kind !== 'video');
  if (MP.kind === 'video' && !MP.detached && !MP.clone) mpMakeClone();
  mpPlace(); mpPaint(); requestAnimationFrame(() => m.classList.add('on'));
}
function mpHide(sync) {
  MP.shown = false;
  const m = document.getElementById('mini'); if (m) m.classList.remove('on');
  if (MP.clone) mpDropClone(sync);
}
function mpClose() {
  if (MP.clone) mpDropClone(false);
  try { if (MP.el) { MP.el.pause(); if (MP.detached) { MP.el.removeAttribute('src'); MP.el.load(); } } } catch {}
  MP.el = null; MP.row = null; MP.detached = false; MP.playing = false;
  mpHide(false);
}
// le son passe dans un lecteur indépendant du chat : il continue si tu changes de discussion
function mpAdopt() {
  const o = MP.el, a = new Audio(), t = o.currentTime;
  a.preload = 'auto'; a.src = o.src;
  a.addEventListener('loadedmetadata', () => { a.currentTime = t; a.play().catch(() => {}); }, { once: true });
  a.addEventListener('ended', mpClose);
  MP.el = a; MP.detached = true; MP.row = null; MP.playing = true;
  mpShow();
}
function mpPlace() {
  const m = document.getElementById('mini'), mn = $('#main'); if (!m || !mn) return;
  const r = mn.getBoundingClientRect(), hd = mn.querySelector('.hd');
  m.style.top = ((hd ? hd.getBoundingClientRect().bottom : r.top + 8) + 8) + 'px';
  if (m.classList.contains('vid')) { m.style.left = 'auto'; m.style.right = Math.max(10, innerWidth - r.right + 16) + 'px'; }
  else { m.style.right = 'auto'; m.style.left = Math.round(r.left + r.width / 2) + 'px'; }
}
function mpPaint() {
  const m = document.getElementById('mini'), a = mpRun(); if (!m || !a) return;
  const q = s => m.querySelector(s);
  q('.mini-name').textContent = MP.title || 'Lecture';
  q('.mini-time').textContent = mpFmt(a.currentTime) + ' / ' + mpFmt(a.duration);
  q('.mini-prog i').style.width = (a.duration ? Math.min(100, a.currentTime / a.duration * 100) : 0) + '%';
  const pp = q('.mini-pp'), st = a.paused ? 'play' : 'pause';
  if (pp.dataset.s !== st) { pp.dataset.s = st; pp.innerHTML = MP_I[st]; }
  m.classList.toggle('playing', !a.paused);
  const ic = MP.kind === 'video' ? '🎬' : '🎵'; if (q('.mini-ic').textContent !== ic) q('.mini-ic').textContent = ic;
  q('[data-m=prev]').style.display = q('[data-m=next]').style.display = MP.detached ? 'none' : '';
}
function mpRowVisible() {
  const box = $('#msgs'); if (!MP.row || !box || !MP.row.isConnected) return null;
  const a = MP.row.getBoundingClientRect(), b = box.getBoundingClientRect();
  return a.bottom > b.top + 8 && a.top < b.bottom - 8;
}
function mpTick() {
  if (!MP.el) return;
  if (!MP.detached && !MP.el.isConnected) { MP.kind === 'audio' && MP.playing ? mpAdopt() : mpClose(); return; }
  if (MP.detached) mpShow();
  else {
    const v = mpRowVisible();
    if (v === false && (MP.playing || MP.shown)) mpShow();
    else if (v === true && MP.shown) mpHide(true);   // tu es revenu à son message : il reprend la main
  }
  if (MP.shown) { mpPaint(); mpPlace(); }
}
function mpOnPlay(e) {
  const t = e.target;
  if (!t || !/^(AUDIO|VIDEO)$/.test(t.tagName) || !t.closest || !t.closest('#msgs')) return;
  if (MP.detached && MP.el) { try { MP.el.pause(); } catch {} MP.el = null; MP.detached = false; }
  if (MP.clone && t !== MP.el) mpDropClone(false);
  document.querySelectorAll(MP_SEL).forEach(x => { if (x !== t && !x.paused) x.pause(); });
  const prev = MP.kind;
  MP.el = t; MP.row = t.closest('.m'); MP.kind = t.tagName === 'VIDEO' ? 'video' : 'audio'; MP.playing = true; MP.title = mpTitle(t);
  if (MP.shown && prev !== MP.kind) mpHide(false);
}
document.addEventListener('play', mpOnPlay, true);
document.addEventListener('pause', e => { if (e.target === MP.el) MP.playing = !e.target.isConnected && MP.playing; }, true);
document.addEventListener('ended', e => { if (e.target === mpRun() && MP.shown) { MP.playing = false; mpStep(1); } }, true);
let mpRaf = 0;
document.addEventListener('scroll', () => { if (!MP.el || mpRaf) return; mpRaf = requestAnimationFrame(() => { mpRaf = 0; mpTick(); }); }, true);
addEventListener('resize', () => { if (MP.shown) mpPlace(); });
setInterval(mpTick, 250);
