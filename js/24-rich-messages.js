/* =====================================================================
   5. MESSAGES : mise en forme, effets, stickers, réponses, réactions perso
   ===================================================================== */
// les liens sont mis de côté avant la mise en forme (sinon « _ », « * » ou « :nom: » les abîment)
const LINK_OR_CODE = /(`[^`\n]+`)|(https?:\/\/[^\s<>"'`]+)/gi;
function linkCut(url) {   // sépare la ponctuation de fin ; une « ) » ouverte dans le lien est gardée
  let end = url.length;
  while (end) {
    const c = url[end - 1], s = url.slice(0, end);
    if (/[.,;:!?*~|\]}»]/.test(c) || (c === ')' && s.split(')').length > s.split('(').length)) end--; else break;
  }
  return [url.slice(0, end), url.slice(end)];
}
const linkHTML = u => `<span class="lnk" role="link" tabindex="0" data-url="${esc(u)}" title="${ytMode() !== 'youtube' && ytOf(u) ? 'Lire dans l’application' : 'Ouvrir dans le navigateur : ' + esc(linkTarget(u))}">${esc(u)}</span>`;
function rich(text, ce) {
  const links = [];
  const kept = String(text).replace(/[\u0001-\u0004]/g, '').replace(LINK_OR_CODE, (m, code, url) => {
    if (code) return code;
    const [u, tail] = linkCut(url);
    if (!/^https?:\/\/[^/]/i.test(u)) return m;
    links.push(u); return '\u0003' + (links.length - 1) + '\u0004' + tail;
  });
  return richText(kept, ce).replace(/\u0003(\d+)\u0004/g, (m, i) => linkHTML(links[+i]));
}
function richText(text, ce) {
  const emo = s => s.replace(/:([a-z0-9_]{2,20}):/g, (m, n) => { const src = (ce && ce[n]) || myEmojis[n]; return src ? `<img class="cem" src="${esc(src)}" title=":${n}:">` : m; });
  if (!ui.md) return emo(esc(text).replace(/\n/g, '<br>'));
  const codes = [];
  const s = esc(text).replace(/`([^`\n]+)`/g, (m, c) => { codes.push(c); return '\u0001' + (codes.length - 1) + '\u0002'; });
  const inline = l => l
    .replace(/\|\|(.+?)\|\|/g, '<span class="sp" title="Cliquer pour révéler">$1</span>')
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/(^|[^*\w])\*([^*\n]+?)\*(?![*\w])/g, '$1<i>$2</i>')
    .replace(/(^|[^_\w])_([^_\n]+?)_(?![_\w])/g, '$1<i>$2</i>')
    .replace(/~~(.+?)~~/g, '<s>$1</s>');
  let out = '', q = [], prev = '';
  const flush = () => { if (q.length) { out += `<blockquote class="bq">${q.map(inline).join('<br>')}</blockquote>`; q = []; prev = 'q'; } };
  for (const l of s.split('\n')) {
    const m = /^&gt;\s?(.*)$/.exec(l);
    if (m) { q.push(m[1]); continue; }
    flush();
    out += (out && prev !== 'q' ? '<br>' : '') + inline(l); prev = 't';
  }
  flush();
  return emo(out).replace(/\u0001(\d+)\u0002/g, (m, i) => `<code class="ic">${codes[+i]}</code>`);
}
const BIG_RE = /^(?:\p{Extended_Pictographic}[\uFE0F\u{1F3FB}-\u{1F3FF}]*(?:\u200D\p{Extended_Pictographic}[\uFE0F\u{1F3FB}-\u{1F3FF}]*)*\s*){1,3}$/u;
const isBig = r => !!(ui.big && r.text && !r.gif && !r.stk && r.text.length < 40 && BIG_RE.test(r.text.trim()));

/* -- moteur de particules partagé (clic, effets de message, souris) -- */
const PE = { cv: null, cx: null, ps: [], raf: 0, last: 0 };
function peInit() {
  if (PE.cv) return;
  const c = PE.cv = document.createElement('canvas'); c.id = 'pcv'; document.body.append(c); PE.cx = c.getContext('2d');
  const rs = () => { const d = devicePixelRatio || 1; c.width = innerWidth * d; c.height = innerHeight * d; };
  rs(); addEventListener('resize', rs);
}
function peAdd(p) {
  peInit(); p.age = 0; if (PE.ps.length > 1200) PE.ps.shift(); PE.ps.push(p);
  if (!PE.raf) { PE.last = performance.now(); PE.raf = requestAnimationFrame(peLoop); }
}
function peLoop(t) {
  const dt = Math.min(.05, (t - PE.last) / 1000); PE.last = t;
  const cx = PE.cx, d = devicePixelRatio || 1;
  cx.setTransform(d, 0, 0, d, 0, 0); cx.clearRect(0, 0, innerWidth, innerHeight);
  PE.ps = PE.ps.filter(p => (p.age += dt) < p.life);
  for (const p of PE.ps) {
    p.vy += (p.g || 0) * dt; if (p.drag) { p.vx *= p.drag; p.vy *= p.drag; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.rot = (p.rot || 0) + (p.vr || 0) * dt;
    const k = p.age / p.life;
    let a = p.hold ? (k < p.hold ? 1 : 1 - (k - p.hold) / (1 - p.hold)) : 1 - k;
    if (p.fadeIn && k < .12) a = Math.min(a, k / .12);
    cx.save(); cx.globalAlpha = Math.max(0, Math.min(1, a));
    cx.translate(p.x + (p.sway ? Math.sin(p.age * p.sf + p.ph) * p.sway : 0), p.y); cx.rotate(p.rot || 0);
    const s = p.size * (p.shrink ? 1 - k * .75 : 1);
    switch (p.shape) {
      case 'rect': cx.fillStyle = p.col; cx.fillRect(-s / 2, -s / 4, s, s / 2); break;
      case 'circle': cx.fillStyle = p.col; cx.beginPath(); cx.arc(0, 0, Math.max(.5, s / 2), 0, 7); cx.fill(); break;
      case 'ring': cx.strokeStyle = p.col; cx.lineWidth = 2; cx.beginPath(); cx.arc(0, 0, p.size * (.12 + k * .88), 0, 7); cx.stroke(); break;
      case 'bubble': cx.strokeStyle = p.col; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(0, 0, s / 2, 0, 7); cx.stroke(); cx.globalAlpha *= .18; cx.fillStyle = p.col; cx.fill(); break;
      case 'line': cx.rotate(-(p.rot || 0)); cx.strokeStyle = p.col; cx.lineWidth = 2; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(-p.vx * .045, -p.vy * .045); cx.stroke(); break;
      default: { const ai = typeof aemImg === 'function' ? aemImg(p.shape) : null, sz = Math.max(4, s); if (ai) { cx.drawImage(ai, -sz * .6, -sz * .6, sz * 1.2, sz * 1.2); break; } cx.font = sz + 'px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(p.shape, 0, 0); }
    }
    cx.restore();
  }
  if (PE.ps.length) PE.raf = requestAnimationFrame(peLoop); else { PE.raf = 0; cx.clearRect(0, 0, innerWidth, innerHeight); }
}
const peOff = () => document.body.classList.contains('fxrm');

/* -- effets déclenchés par les messages -- */
const MFX_CMD = { confetti: 'confetti', fete: 'confetti', fête: 'confetti', coeurs: 'hearts', hearts: 'hearts', love: 'hearts', neige: 'snow', snow: 'snow', etoiles: 'stars', étoiles: 'stars', stars: 'stars', petales: 'petals', pétales: 'petals', fleurs: 'petals', feu: 'fire', fire: 'fire', shake: 'shake', tremble: 'shake' };
const MFX_EMO = [[/🎉|🎊|🥳|🎂/, 'confetti'], [/❤|💕|💖|😍|🥰|💗|💘/, 'hearts'], [/❄|⛄|☃|🥶/, 'snow'], [/✨|🌟|⭐/, 'stars'], [/🌸|🌺/, 'petals'], [/🔥/, 'fire'], [/💥|🤯/, 'shake']];
let lastMfx = 0;
function msgFxCheck(r) {
  if (!ui.mfx || r.sys || !r.text || peOff() || Date.now() - lastMfx < 3500) return;
  let k = null; const cm = /^\/(\S+)/.exec(r.text.trim());
  if (cm && MFX_CMD[cm[1].toLowerCase()]) k = MFX_CMD[cm[1].toLowerCase()];
  else for (const [re, f] of MFX_EMO) if (re.test(r.text)) { k = f; break; }
  if (k) { lastMfx = Date.now(); msgEffect(k); }
}
function msgEffect(kind) {
  const W = innerWidth, H = innerHeight, rain = (n, f) => { for (let i = 0; i < n; i++) peAdd(f(i)); };
  const hue = () => `hsl(${Math.floor(Math.random() * 360)},90%,60%)`;
  switch (kind) {
    case 'confetti': rain(120, () => ({ x: xRand(0, W), y: -xRand(10, 160), vx: xRand(-90, 90), vy: xRand(120, 340), g: 240, drag: .996, size: xRand(8, 16), shape: 'rect', col: hue(), rot: xRand(0, 6), vr: xRand(-9, 9), life: xRand(2.6, 3.8), hold: .65 })); break;
    case 'hearts': rain(38, () => ({ x: xRand(0, W), y: H + 30, vx: xRand(-25, 25), vy: -xRand(90, 240), size: xRand(20, 38), shape: xPick(['❤️', '💖', '💗', '💕']), sway: xRand(14, 30), sf: xRand(2, 4), ph: xRand(0, 6), life: xRand(3, 4.4), hold: .5 })); break;
    case 'snow': rain(100, () => ({ x: xRand(0, W), y: -xRand(10, H * .8), vx: xRand(-12, 12), vy: xRand(45, 120), size: xRand(10, 22), shape: Math.random() < .5 ? '❄️' : 'circle', col: '#ffffff', sway: xRand(14, 34), sf: xRand(1, 2.4), ph: xRand(0, 6), life: xRand(4.5, 6.5), hold: .7 })); break;
    case 'stars': rain(46, () => ({ x: xRand(0, W), y: xRand(0, H), vx: 0, vy: -xRand(8, 30), size: xRand(16, 32), shape: xPick(['✨', '⭐', '🌟']), fadeIn: true, life: xRand(1.6, 2.8), hold: .5, rot: xRand(-.4, .4), vr: xRand(-.8, .8) })); break;
    case 'petals': rain(60, () => ({ x: xRand(-60, W), y: -xRand(10, H * .5), vx: xRand(20, 70), vy: xRand(55, 125), size: xRand(16, 28), shape: xPick(['🌸', '🌸', '🌺']), rot: xRand(0, 6), vr: xRand(-2, 2), sway: xRand(18, 40), sf: xRand(1, 2.4), ph: xRand(0, 6), life: xRand(4, 6), hold: .65 })); break;
    case 'fire': rain(48, () => ({ x: xRand(0, W), y: H + 20, vx: xRand(-30, 30), vy: -xRand(140, 320), size: xRand(20, 34), shape: '🔥', sway: xRand(10, 24), sf: xRand(3, 6), ph: xRand(0, 6), life: xRand(1.8, 2.8), hold: .35 })); break;
    case 'shake': { const a = $('#app'); if (a) { a.classList.remove('xshake'); void a.offsetWidth; a.classList.add('xshake'); setTimeout(() => a.classList.remove('xshake'), 600); } break; }
  }
}

/* -- stickers -- */
const cleanStk = s => typeof s === 'string' && s.length < 130000 && /^data:image\/(webp|png);base64,[A-Za-z0-9+/=]+$/.test(s) ? s : null;
function stickerFrom(file) {
  return new Promise(res => {
    const rd = new FileReader();
    rd.onload = () => {
      const im = new Image();
      im.onload = () => {
        for (const sz of [192, 160, 128, 96]) {
          const cv = document.createElement('canvas'), k = Math.min(sz / im.width, sz / im.height, 1); cv.width = Math.max(1, Math.round(im.width * k)); cv.height = Math.max(1, Math.round(im.height * k));
          cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
          for (const q of [.9, .75, .6]) { const d = cv.toDataURL('image/webp', q); if (cleanStk(d) && d.length < 110000) return res(d); }
        }
        res(null);
      };
      im.onerror = () => res(null); im.src = rd.result;
    };
    rd.onerror = () => res(null); rd.readAsDataURL(file);
  });
}
function addStickerData(d) {
  const st = store.get('stickers', []); if (st.includes(d)) return toast('Déjà dans tes stickers');
  if (st.length >= 60) return toast('60 stickers maximum');
  st.unshift(d); store.set('stickers', st); toast('Sticker ajouté'); if (pickTab === 'stk' && $('#pkb')) pkStk();
}
async function addSticker() {
  const f = await new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.onchange = () => res(i.files[0] || null); i.click(); });
  if (!f) return;
  const d = await stickerFrom(f); if (!d) return toast('Image illisible ou trop lourde');
  addStickerData(d);
}
function pkStk() {
  const body = $('#pkb'), st = store.get('stickers', []); if (!body) return;
  body.innerHTML = `<div class="pk-bar"><button class="btn sm primary" id="skAdd">＋ Ajouter un sticker</button><span>Clic droit : supprimer</span></div>
  <div class="pk-grid stkg">${st.length ? st.map((s, i) => `<button data-i="${i}"><img class="stkp" src="${esc(s)}"></button>`).join('') : '<div class="empty-s" style="grid-column:1/-1">Aucun sticker.<br>Ajoute une image (PNG transparent conseillé).</div>'}</div>`;
  body.querySelector('#skAdd').onclick = addSticker;
  const g = body.querySelector('.pk-grid');
  g.onclick = e => { const b = e.target.closest('button[data-i]'); if (!b) return; const s = st[+b.dataset.i]; if (s && dispatchMsg('', null, s)) { const p = $('#picker'); p && p.remove(); } };
  g.oncontextmenu = e => { const b = e.target.closest('button[data-i]'); if (!b) return; e.preventDefault(); st.splice(+b.dataset.i, 1); store.set('stickers', st); pkStk(); };
}

/* -- réponses -- */
let replyTo = null;
const cleanRp = rp => rp && typeof rp === 'object' && /^[a-z0-9]{10}$/.test(String(rp.mid)) && (rp.from == null || ID_RE.test(String(rp.from))) && typeof rp.t === 'string' ? { mid: rp.mid, from: rp.from || null, t: rp.t.slice(0, 100) } : null;
const xRpHTML = rp => `<div class="rpq" data-mid="${esc(rp.mid)}"><b>${esc(rp.from ? nameOf(rp.from) : 'Message')}</b><span>${esc(rp.t)}</span></div>`;
function startReply(rec) {
  const from = rec.me ? MYID : (rec.from || cur);
  replyTo = { mid: rec.id, from, t: rec.text ? rec.text.replace(/\s+/g, ' ').slice(0, 100) : rec.stk ? '🏷 Sticker' : '🎞 GIF' };
  drawReply(); const i = $('#inp'); i && i.focus();
}
function drawReply() {
  let b = $('#rpbar');
  if (!replyTo) { b && b.remove(); return; }
  if (!b) { const c = $('.cmp'); if (!c) return; b = document.createElement('div'); b.id = 'rpbar'; c.before(b); }
  b.innerHTML = `<div class="rpi"><span>↩ Réponse à <b>${esc(nameOf(replyTo.from))}</b></span><em>${esc(replyTo.t)}</em></div><button class="ico" id="rpx" title="Annuler">✕</button>`;
  $('#rpx').onclick = () => { replyTo = null; drawReply(); };
}
const clearReply = () => { replyTo = null; drawReply(); };

/* -- réactions avec emojis perso -- */
const rxFace = (e, rce) => {
  const m = /^:([a-z0-9_]{2,20}):$/.exec(e); if (!m) return esc(e);
  const src = (rce && rce[m[1]]) || myEmojis[m[1]]; return src ? `<img class="cem" src="${esc(src)}">` : esc(e);
};
const customReacts = () => Object.keys(myEmojis).slice(0, 4).map(n => ':' + n + ':');
const rxCe = e => { const m = /^:([a-z0-9_]{2,20}):$/.exec(e); return m && myEmojis[m[1]] ? { [m[1]]: myEmojis[m[1]] } : undefined; };
function okReact(e, ce, rec) {
  if (/^:[a-z0-9_]{2,20}:$/.test(e)) {
    const n = e.slice(1, -1), src = ce && typeof ce === 'object' ? ce[n] : null;
    if (!okEmoji(src)) return false;
    rec.rce = rec.rce || {}; if (!rec.rce[n] && Object.keys(rec.rce).length >= 8) return false; rec.rce[n] = src; return true;
  }
  return e.length <= 12 && /^\p{Extended_Pictographic}[\p{Extended_Pictographic}\uFE0F\u200D]*$/u.test(e);
}

