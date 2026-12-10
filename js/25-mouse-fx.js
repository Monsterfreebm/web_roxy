/* =====================================================================
   6. SOURIS : particules au clic, curseur perso, effets de souris
   ===================================================================== */
const CLICK_FX = [['none', 'Aucune'], ['sparks', 'Étincelles'], ['hearts', 'Cœurs'], ['confetti', 'Confettis'], ['stars', 'Étoiles'], ['bubbles', 'Bulles'], ['ripple', 'Ondes'], ['fireworks', 'Feu d’artifice'], ['emoji', 'Emoji perso']];
function clickBurst(x, y) {
  const k = ui.clickFx, n = ui.clickN / 100, pal = xPal(), c = () => xPick(pal);
  const rad = (cnt, f) => { for (let i = 0; i < Math.round(cnt * n); i++) { const a = xRand(0, 6.283); peAdd(f(a, i)); } };
  switch (k) {
    case 'sparks': rad(14, a => { const s = xRand(110, 300); return { x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 320, drag: .97, size: xRand(3, 6), shape: Math.random() < .6 ? 'line' : 'circle', col: c(), life: xRand(.45, .8) }; }); break;
    case 'hearts': rad(7, () => ({ x, y, vx: xRand(-70, 70), vy: -xRand(90, 190), g: 40, size: xRand(14, 26), shape: xPick(['❤️', '💖', '💗']), sway: xRand(4, 10), sf: xRand(3, 6), ph: xRand(0, 6), life: xRand(.9, 1.4), hold: .4 })); break;
    case 'confetti': rad(18, a => { const s = xRand(150, 360); return { x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 120, g: 560, drag: .985, size: xRand(7, 13), shape: 'rect', col: `hsl(${Math.floor(Math.random() * 360)},90%,60%)`, rot: xRand(0, 6), vr: xRand(-12, 12), life: xRand(1, 1.5), hold: .5 }; }); break;
    case 'stars': rad(8, a => { const s = xRand(70, 190); return { x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 90, drag: .975, size: xRand(14, 24), shape: xPick(['⭐', '✨', '🌟']), shrink: true, life: xRand(.7, 1.2), rot: xRand(-.5, .5), vr: xRand(-3, 3) }; }); break;
    case 'bubbles': rad(8, () => ({ x: x + xRand(-14, 14), y: y + xRand(-6, 6), vx: xRand(-25, 25), vy: -xRand(50, 130), size: xRand(10, 28), shape: 'bubble', col: c(), sway: xRand(4, 12), sf: xRand(2, 4), ph: xRand(0, 6), life: xRand(.9, 1.5) })); break;
    case 'ripple': peAdd({ x, y, vx: 0, vy: 0, size: 54, shape: 'ring', col: pal[0], life: .6 }); peAdd({ x, y, vx: 0, vy: 0, size: 92, shape: 'ring', col: pal[1], life: .85 }); break;
    case 'fireworks':
      peAdd({ x, y, vx: 0, vy: 0, size: 40, shape: 'ring', col: pal[3], life: .35 });
      rad(28, a => { const s = xRand(150, 400); return { x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 260, drag: .975, size: xRand(3, 6), shape: Math.random() < .55 ? 'line' : 'circle', col: `hsl(${Math.floor(Math.random() * 360)},95%,62%)`, life: xRand(.9, 1.5), hold: .3 }; }); break;
    case 'emoji': rad(8, () => ({ x, y, vx: xRand(-120, 120), vy: -xRand(150, 320), g: 520, size: xRand(18, 30), shape: ui.clickEmoji || '✨', rot: xRand(-.4, .4), vr: xRand(-3, 3), life: xRand(.9, 1.4), hold: .45 })); break;
  }
}
const CURS = [['default', 'Par défaut (Windows)'], ['arrow', 'Flèche couleur d’accent'], ['cross', 'Viseur'], ['dot', 'Point lumineux'], ['emoji', 'Emoji']];
function curSVG(kind, active) {
  const col = okCol(profile.color) ? profile.color : '#7c5cff', sz = ui.cursSz, k = sz / 32; let body = '', hx = 4, hy = 3;
  if (kind === 'arrow') body = `<path d="M5 3 L5 25 L11 19.5 L15.5 29 L19.5 27 L15 18 L23.5 18 Z" fill="${active ? '#fff' : col}" stroke="${active ? col : '#fff'}" stroke-width="2.2" stroke-linejoin="round"/>`;
  else if (kind === 'cross') { body = `<circle cx="16" cy="16" r="${active ? 9 : 11}" fill="none" stroke="${col}" stroke-width="2"/><path d="M16 2v8M16 22v8M2 16h8M22 16h8" stroke="${col}" stroke-width="2" stroke-linecap="round"/><circle cx="16" cy="16" r="2" fill="#fff" stroke="${col}"/>`; hx = hy = 16; }
  else if (kind === 'dot') { body = `<circle cx="16" cy="16" r="${active ? 14 : 11}" fill="${col}" opacity=".25"/><circle cx="16" cy="16" r="${active ? 8 : 6}" fill="${col}" stroke="#fff" stroke-width="2"/>`; hx = hy = 16; }
  else if (kind === 'emoji') { body = `<text x="16" y="25" font-size="${active ? 27 : 24}" text-anchor="middle" font-family="Segoe UI Emoji,Apple Color Emoji,sans-serif">${esc(ui.cursEmoji || '⭐')}</text>`; hx = hy = 16; }
  const svgs = `<svg xmlns="http://www.w3.org/2000/svg" width="${sz}" height="${sz}" viewBox="0 0 32 32">${body}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svgs)}") ${Math.round(hx * k)} ${Math.round(hy * k)}, auto`;
}
function applyCursor() {
  const r = document.documentElement.style, on = ui.curs && ui.curs !== 'default';
  document.body.classList.toggle('curs', on);
  if (on) { r.setProperty('--cur', curSVG(ui.curs, false)); r.setProperty('--curp', curSVG(ui.curs, true)); } else { r.removeProperty('--cur'); r.removeProperty('--curp'); }
}
let mx = -100, my = -100, rx = -100, ry = -100, mTrailT = 0, ringRaf = 0;
function ringLoop() {
  const r = $('#mring'); if (!r || ui.mfxm !== 'ring') { ringRaf = 0; return; }
  rx += (mx - rx) * .2; ry += (my - ry) * .2; r.style.transform = `translate(${rx - 16}px,${ry - 16}px)`;
  ringRaf = requestAnimationFrame(ringLoop);
}
function applyMouseFx() {
  const bc = document.body.classList;
  for (const k of ['ring', 'glow']) bc.toggle('mfx-' + k, ui.mfxm === k);
  if (ui.mfxm === 'ring' && !ringRaf) ringRaf = requestAnimationFrame(ringLoop);
}
function mouseTrail(kind) {
  const pal = xPal();
  if (kind === 'trail') peAdd({ x: mx, y: my, vx: 0, vy: 0, size: 11, shape: 'circle', col: xPick(pal), shrink: true, life: .5 });
  else peAdd({ x: mx + xRand(-6, 6), y: my + xRand(-6, 6), vx: xRand(-30, 30), vy: xRand(10, 50), g: 80, size: xRand(3, 6), shape: Math.random() < .3 ? '✦' : 'circle', col: xPick(pal), life: xRand(.6, 1) });
}

