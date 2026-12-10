/* ---------- apparence ---------- */
function applyUI() {
  const th = THEMES[ui.theme], r = document.documentElement.style;
  for (const k of ['bg', 'panel', 'panel2', 'text', 'muted', 'line', 'bubble']) r.setProperty('--' + k, th[k]);
  r.setProperty('--shadow', th.dark ? '0 10px 40px rgba(0,0,0,.5)' : '0 10px 40px rgba(30,40,80,.18)');
  r.setProperty('--accent', profile.color); r.colorScheme = th.dark ? 'dark' : 'light';
  r.setProperty('--fs', ui.fs + 'px'); r.setProperty('--rb', ui.radius + 'px'); r.setProperty('--r', (ui.radius * .75 + 4) + 'px');
  r.setProperty('--ar', { round: '50%', soft: '30%', square: '10%' }[ui.avatar]);
  const bc = document.body.classList;
  bc.toggle('compact', ui.density === 'compact');
  bc.toggle('glass', !!ui.glass); bc.toggle('hasbg', !!(appWall || ui.glass));
  for (const a of ['off', 'soft', 'lively']) bc.toggle('an-' + a, ui.anim === a);
  r.setProperty('--dur', { off: '0ms', soft: '190ms', lively: '340ms' }[ui.anim]);
  r.setProperty('--ease', ui.anim === 'lively' ? 'cubic-bezier(.34,1.56,.64,1)' : 'ease');
  r.setProperty('--ma', { slide: 'mSlide', pop: 'mPop', fade: 'mFade' }[ui.msgAnim] || 'mSlide');
  r.setProperty('--pa', ui.panelOp + '%'); r.setProperty('--pm', Math.min(100, ui.panelOp + 28) + '%');
  r.setProperty('--gb', ui.glassBlur + 'px');
  r.setProperty('--cfp', th.dark ? '#ffffff' : '#7a8bb5');
  if (!CFX_IDS.includes(ui.cfx)) ui.cfx = null;
  rbIpc.invoke('bg', th.bg);
  applyLayout(); applyCursor(); applyMouseFx();
  applyWall(); applyAppBg();
}
function applyAppBg() {
  const e = $('#appbg'); if (!e) return;
  if (appWall) { e.className = ''; e.style.backgroundImage = `url('${appWall}')`; e.style.filter = `blur(${ui.appBlur}px) brightness(${1 - ui.appDim / 100})`; e.style.transform = 'scale(1.08)'; }
  else { e.style.backgroundImage = ''; e.style.filter = ''; e.style.transform = ''; e.className = ui.glass ? 'orbs' : ''; }
}
function applyWall() {
  const w = $('#wall'); if (!w) return;
  const cv = cvOf(cur), cw = cwGet(cur), img = cw || wall;
  const dim = cw && cv.wdim != null ? cv.wdim : ui.dim, bl = cw && cv.wblur != null ? cv.wblur : ui.blur;
  w.style.backgroundImage = img ? `url('${img}')` : 'none';
  w.style.filter = `blur(${bl}px) brightness(${1 - dim / 100})`;
  applyCfx();
}
const bannerBg = p => p.bannerImg ? `center/cover no-repeat url('${esc(p.bannerImg)}')` : (p.bannerCol || BANNERS[p.banner] || BANNERS[0]);
const cardBg = p => {
  const t = okCol(p.tint) ? `linear-gradient(color-mix(in srgb,${p.tint} 24%,transparent),color-mix(in srgb,${p.tint} 24%,transparent)),` : '';
  return p.bgImg ? `${t}linear-gradient(color-mix(in srgb,var(--panel2) 72%,transparent),color-mix(in srgb,var(--panel2) 72%,transparent)),center/cover no-repeat url('${esc(p.bgImg)}')` : (t ? `${t}var(--panel2)` : 'var(--panel2)');
};
