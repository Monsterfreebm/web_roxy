/* =====================================================================
   1. SONS
   ===================================================================== */
let _ac = null;
const xAC = () => { try { return _ac || (_ac = new (window.AudioContext || window.webkitAudioContext)()); } catch { return null; } };
// note : [fréq. début, fréq. fin, départ (s), durée (s), forme d'onde ('n' = bruit filtré), gain]
const SFX_PACKS = {
  soft: { name: 'Doux', send: [[660, 880, 0, .12, 'sine', .5]], recv: [[784, 784, 0, .14, 'sine', .5], [988, 988, .12, .22, 'sine', .5]], done: [[523, 523, 0, .12, 'sine', .5], [659, 659, .1, .12, 'sine', .5], [784, 784, .2, .3, 'sine', .5]], err: [[330, 220, 0, .35, 'sine', .5]] },
  bubble: { name: 'Bulle', send: [[300, 900, 0, .1, 'sine', .6]], recv: [[500, 1200, 0, .09, 'sine', .6], [700, 1500, .1, .1, 'sine', .5]], done: [[400, 1000, 0, .08, 'sine', .6], [600, 1400, .09, .08, 'sine', .6], [800, 1800, .18, .14, 'sine', .6]], err: [[600, 200, 0, .28, 'sine', .6]] },
  click: { name: 'Clavier', send: [[2600, 2600, 0, .05, 'n', .9]], recv: [[1800, 1800, 0, .05, 'n', .8], [2400, 2400, .09, .05, 'n', .8]], done: [[1500, 1500, 0, .05, 'n', .8], [2000, 2000, .08, .05, 'n', .8], [2800, 2800, .16, .08, 'n', .9]], err: [[500, 500, 0, .16, 'n', 1]] },
  retro: { name: 'Rétro 8-bit', send: [[880, 880, 0, .06, 'square', .25], [1320, 1320, .06, .08, 'square', .25]], recv: [[660, 660, 0, .07, 'square', .25], [880, 880, .08, .07, 'square', .25], [1100, 1100, .16, .1, 'square', .25]], done: [[523, 523, 0, .08, 'square', .25], [659, 659, .08, .08, 'square', .25], [784, 784, .16, .08, 'square', .25], [1046, 1046, .24, .18, 'square', .25]], err: [[220, 110, 0, .3, 'square', .25]] },
  crystal: { name: 'Cristal', send: [[1568, 1568, 0, .35, 'triangle', .4]], recv: [[1318, 1318, 0, .4, 'triangle', .4], [1760, 1760, .1, .5, 'triangle', .35]], done: [[1046, 1046, 0, .3, 'triangle', .4], [1318, 1318, .1, .3, 'triangle', .4], [1568, 1568, .2, .3, 'triangle', .4], [2093, 2093, .3, .6, 'triangle', .35]], err: [[440, 415, 0, .5, 'triangle', .4]] },
  wood: { name: 'Bois', send: [[330, 250, 0, .1, 'sine', .8]], recv: [[400, 300, 0, .1, 'sine', .8], [500, 380, .13, .1, 'sine', .7]], done: [[300, 230, 0, .1, 'sine', .8], [380, 290, .12, .1, 'sine', .8], [480, 360, .24, .16, 'sine', .8]], err: [[200, 140, 0, .22, 'sine', .9]] }
};
function playNotes(notes, vol) {
  const ac = xAC(); if (!ac) return;
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  const t0 = ac.currentTime + .01, master = ac.createGain();
  master.gain.value = Math.max(0, Math.min(1, vol / 100)) * .35; master.connect(ac.destination);
  for (const [f0, f1, st, d, type, g] of notes) {
    const gn = ac.createGain(), t = t0 + st; gn.connect(master);
    gn.gain.setValueAtTime(.0001, t); gn.gain.exponentialRampToValueAtTime(g, t + .008); gn.gain.exponentialRampToValueAtTime(.0001, t + d);
    if (type === 'n') {
      const len = Math.max(1, Math.floor(ac.sampleRate * d)), buf = ac.createBuffer(1, len, ac.sampleRate), ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const s = ac.createBufferSource(), bp = ac.createBiquadFilter(); s.buffer = buf; bp.type = 'bandpass'; bp.frequency.value = f0; bp.Q.value = 2.5;
      s.connect(bp); bp.connect(gn); s.start(t); s.stop(t + d + .02);
    } else {
      const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t);
      if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + d);
      o.connect(gn); o.start(t); o.stop(t + d + .02);
    }
  }
}
const dndNow = () => {
  if (!ui.dnd) return false;
  const m = s => { const [h, mi] = String(s).split(':').map(Number); return (h || 0) * 60 + (mi || 0); };
  const n = new Date(), c = n.getHours() * 60 + n.getMinutes(), a = m(ui.dndA), b = m(ui.dndB);
  if (a === b) return false;
  return a < b ? (c >= a && c < b) : (c >= a || c < b);
};
function sfx(ev, pack, force) {
  if (!force && (!ui.sfxOn || dndNow())) return;
  const p = SFX_PACKS[pack && SFX_PACKS[pack] ? pack : ui.sfxPack] || SFX_PACKS.soft;
  if (p[ev]) playNotes(p[ev], ui.sfxVol);
}
function sfxMsg(id, r) {
  if (!r || r.sys) return;
  if (r.me) { if (ui.sfxSend) sfx('send'); return; }
  const cv = cvOf(id); if (cv.mute || !ui.sfxRecv) return;
  sfx('recv', cv.snd);
}
function xfSfx(tr, state) {
  if (!ui.sfxXfer || cvOf(tr.cid).mute) return;
  if (state === 'done') sfx('done', cvOf(tr.cid).snd); else if (state === 'error') sfx('err');
}
function msgAlert(id, title, body) { if (cvOf(id).mute) return; notify(title, body); }

