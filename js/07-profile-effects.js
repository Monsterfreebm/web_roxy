const av = (p, sz = 40, st) => `<div class="av" style="width:${sz}px;height:${sz}px;font-size:${Math.round(sz * .5)}px;background:${p.image ? 'none' : `linear-gradient(135deg,${esc(p.color || '#7c5cff')},color-mix(in srgb,${esc(p.color || '#7c5cff')} 55%,#000))`}">${p.image ? `<img src="${esc(p.image)}">` : esc(p.emoji || '🙂')}${xFr(p)}${st ? `<i class="dot ${st}"></i>` : ''}</div>`;
/* effets de profil */
const FX = { neon: 'Aura néon', rainbow: 'Anneau arc-en-ciel', sparkle: 'Étincelles', border: 'Bordure animée', hearts: 'Pluie de cœurs', snow: 'Neige', fire: 'Flammes', glitch: 'Glitch', shine: 'Reflet', galaxy: 'Galaxie', pulse: 'Onde radar', orbit: 'Satellite', gold: 'Anneau doré', electric: 'Électrique', aurora: 'Aurore', bubbles: 'Bulles', matrix: 'Matrix', rain: 'Pluie', confetti: 'Confettis', lightning: 'Éclairs', frost: 'Givre', lava: 'Lave', sakura: 'Pétales', fireflies: 'Lucioles', holo: 'Hologramme', crown: 'Couronne', heartbeat: 'Battement', shootstar: 'Étoiles filantes', waves: 'Vagues', campfire: 'Feu de camp', sandstorm: 'Tempête de sable', daynight: 'Jour et nuit', clouds: 'Nuages', terminal: 'Terminal', wind: 'Vent', abyss: 'Abysses', synthwave: 'Synthwave', fog: 'Brouillard', pixels: 'Pixels', disco: 'Disco' };
FX.patch = 'Patch'; FX.sus = 'Sus';
const FXP_CATS = [ // profil : avatar + carte
  { id: 'light', name: 'Lumière', ids: ['neon', 'rainbow', 'border', 'shine', 'holo'] },
  { id: 'prestige', name: 'Prestige', ids: ['gold', 'crown', 'sparkle', 'orbit', 'heartbeat'] },
  { id: 'nature', name: 'Nature', ids: ['rain', 'bubbles', 'sakura', 'fireflies', 'frost'] },
  { id: 'energy', name: 'Énergie', ids: ['electric', 'pulse', 'lava', 'hearts', 'confetti'] }
], FXP_IDS = [...FXP_CATS.flatMap(c => c.ids), 'patch'];
const FXB_CATS = [ // bannière
  { id: 'sky', name: 'Ciel', ids: ['daynight', 'clouds', 'wind', 'fog', 'lightning'] },
  { id: 'elem', name: 'Éléments', ids: ['snow', 'fire', 'campfire', 'waves', 'sandstorm'] },
  { id: 'night', name: 'Nuit', ids: ['galaxy', 'aurora', 'shootstar', 'abyss', 'disco'] },
  { id: 'digital', name: 'Numérique', ids: ['matrix', 'terminal', 'pixels', 'synthwave', 'glitch'] }
], FXB_IDS = [...FXB_CATS.flatMap(c => c.ids), 'sus'];
/* effets exclusifs : débloqués avec un code (Paramètres → Sécurité et codes), rangés dans la catégorie « Exclusif » */
const FX_EXCL = { patch: { slot: 'fxAv', name: 'Patch' }, sus: { slot: 'fxBan', name: 'Sus' } };
const FX_CODES = { patch: 'patch', sus: 'sus' };   // code saisi → effet
const fxOwned = id => Array.isArray(profile.fxOwn) && profile.fxOwn.includes(id);
const fxLocked = sl => Object.entries(FX_EXCL).filter(([id, e]) => e.slot === sl.key && !fxOwned(id)).length;
function fxSyncExcl() {
  for (const [key, cats] of [['fxAv', FXP_CATS], ['fxBan', FXB_CATS]]) {
    const i = cats.findIndex(c => c.id === 'excl'); if (i >= 0) cats.splice(i, 1);
    const ids = Object.keys(FX_EXCL).filter(id => FX_EXCL[id].slot === key && fxOwned(id));
    if (ids.length) cats.push({ id: 'excl', name: 'Exclusif', ids });
  }
}
function fxUnlock(id) {
  if (!FX_EXCL[id] || fxOwned(id)) return false;
  profile.fxOwn = [...(Array.isArray(profile.fxOwn) ? profile.fxOwn : []), id];
  saveProfile(); fxSyncExcl(); return true;
}
const FXT = { shine: 'Reflet', rainbow: 'Arc-en-ciel', pulse: 'Pulsation', neon: 'Néon', float: 'Flottement', sparkle: 'Brillance', typewriter: 'Machine à écrire', neonspin: 'Contour néon', goldmetal: 'Or métallique', glitch: 'Glitch', flames: 'Flammes', wave: 'Onde', shake: 'Tremblement', bounce: 'Rebond', hearts: 'Cœurs', aurora: 'Aurore', lava: 'Lave', ghost: 'Fantôme', holo: 'Hologramme', frost: 'Givre' }, FXT_IDS = Object.keys(FXT); // étiquette
const CT_CATS = [ // contact : ta ligne dans la liste de tes amis, 4 catégories
  { id: 'glow', name: 'Lueur', ids: ['glowline', 'neonedge', 'rainbowedge', 'shimmer', 'breathe'] },
  { id: 'nature', name: 'Nature', ids: ['snow', 'rain', 'leaves', 'sakura', 'fireflies'] },
  { id: 'cosmos', name: 'Cosmos', ids: ['stars', 'galaxy', 'aurora', 'comet', 'nebula'] },
  { id: 'energy', name: 'Énergie', ids: ['electric', 'scan', 'matrix', 'fire', 'holo'] }
];
const FXC = { glowline: 'Liseré', neonedge: 'Néon', rainbowedge: 'Arc-en-ciel', shimmer: 'Reflet', breathe: 'Respiration', snow: 'Neige', rain: 'Pluie', leaves: 'Feuilles', sakura: 'Sakura', fireflies: 'Lucioles', stars: 'Étoiles', galaxy: 'Galaxie', aurora: 'Aurore', comet: 'Comète', nebula: 'Nébuleuse', electric: 'Électrique', scan: 'Scanner', matrix: 'Matrix', fire: 'Flammes', holo: 'Hologramme' };
const FXC_IDS = CT_CATS.flatMap(c => c.ids);
const fxCtOf = p => p && FXC_IDS.includes(p.fxCt) ? p.fxCt : null;
const CF = ['#ff4d6d', '#ffd23f', '#3bceac', '#4cc9f0', '#b983ff', '#ff9f1c'], MX = 'ｱｲｳｴｵｶｷｸｹｺ0123456789';
const fxAvOf = p => p && FXP_IDS.includes(p.fxAv) ? p.fxAv : null, fxBanOf = p => p && FXB_IDS.includes(p.fxBan) ? p.fxBan : null, fxTagOf = p => p && FXT_IDS.includes(p.fxTag) ? p.fxTag : null;
const fxCls = p => { const a = fxAvOf(p), b = fxBanOf(p); return a || b ? ' fx' + (a ? ' fx-' + a : '') + (b ? ' fx-' + b : '') : ''; };
const fxN = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const FXI = {
  sparkle: () => fxN(12, i => `<i style="left:${(i * 37 + 8) % 90}%;top:${(i * 53 + 6) % 84}%;--d:${(i % 6) * .45}s;--s:${9 + (i % 3) * 4}px"></i>`),
  hearts: () => fxN(10, i => `<i style="left:${(i * 29 + 5) % 90}%;--d:${((i * 7) % 6).toFixed(1)}s;--t:${5 + (i % 4)}s;--s:${10 + (i % 3) * 4}px;--r:${-(.2 + (i % 5) * .16).toFixed(2)}">♥</i>`),
  snow: () => fxN(16, i => `<i style="left:${(i * 23 + 4) % 96}%;--d:${((i * 5) % 5).toFixed(1)}s;--t:${(3.5 + (i % 4) * .8).toFixed(1)}s;--s:${3 + (i % 3)}px;--r:${(.1 + (i % 6) * .15).toFixed(2)}"></i>`),
  fire: () => fxN(7, i => `<i style="left:${i * 15 - 4}%;--d:${(i % 4) * .25}s;--t:${(.9 + (i % 3) * .3).toFixed(1)}s"></i>`),
  glitch: () => '<i></i><i></i><i></i>',
  galaxy: () => fxN(12, i => `<i style="left:${(i * 31 + 7) % 94}%;top:${(i * 47 + 9) % 88}%;--d:${(i % 5) * .6}s;--t:${(2 + (i % 4) * .7).toFixed(1)}s;--s:${i % 4 === 0 ? 3 : 2}px"></i>`) + '<b style="--x:8%;--y:10%;--d:0s"></b><b style="--x:45%;--y:4%;--d:2.5s"></b>',
  border: () => '<i></i>',
  shine: () => '<i></i>',
  bubbles: () => fxN(9, i => `<i style="left:${(i * 31 + 6) % 88}%;--d:${((i * 7) % 6).toFixed(1)}s;--t:${5 + (i % 4)}s;--s:${6 + (i % 4) * 3}px;--r:${-(.2 + (i % 5) * .16).toFixed(2)}"></i>`),
  rain: () => fxN(18, i => `<i style="left:${(i * 17 + 3) % 98}%;--d:${(((i * 3) % 7) * .15).toFixed(2)}s;--t:${(.9 + (i % 4) * .25).toFixed(2)}s;--s:${10 + (i % 3) * 5}px;--r:${(.2 + (i % 5) * .15).toFixed(2)}"></i>`),
  confetti: () => fxN(16, i => `<i style="left:${(i * 23 + 5) % 94}%;--d:${((i * 5) % 6).toFixed(1)}s;--t:${(2.8 + (i % 4) * .7).toFixed(1)}s;--s:${4 + (i % 3)}px;--c:${CF[i % 6]};--dx:${(i % 2 ? 1 : -1) * (6 + (i % 4) * 4)}px;--r:${(.2 + (i % 5) * .15).toFixed(2)}"></i>`),
  aurora: () => '<i style="--c:#34d399;--x:-10%;--d:0s"></i><i style="--c:#a78bfa;--x:25%;--d:-3s"></i><i style="--c:#22d3ee;--x:55%;--d:-6s"></i>',
  matrix: () => fxN(10, i => `<i style="left:${i * 10 + 1}%;--d:${((i * 7) % 5) * .5}s;--t:${(1.6 + (i % 4) * .5).toFixed(1)}s">${Array.from({ length: 7 }, (_, k) => MX[(i * 7 + k * 3) % MX.length]).join('')}</i>`),
  lightning: () => '<i></i><b style="--x:22%;--d:0s"></b><b style="--x:68%;--d:-2.3s"></b>',
  sakura: () => fxN(10, i => `<i style="left:${(i * 27 + 4) % 92}%;--d:${(i * 5) % 7}s;--t:${(4 + (i % 4) * .8).toFixed(1)}s;--s:${6 + (i % 3) * 2}px;--r:${(.2 + (i % 5) * .15).toFixed(2)}"></i>`),
  fireflies: () => fxN(9, i => `<i style="left:${(i * 29 + 6) % 88}%;top:${(i * 41 + 10) % 76}%;--d:${(i % 6) * .7}s;--t:${3 + (i % 4)}s;--dx:${(i % 2 ? 1 : -1) * (8 + (i % 3) * 4)}px;--dy:${(i % 2 ? -1 : 1) * (6 + (i % 4) * 3)}px"></i>`),
  holo: () => '<i></i><b></b>',
  shootstar: () => fxN(5, i => `<i style="top:${(i * 23 + 4) % 60}%;left:${(i * 37 + 10) % 70}%;--d:${i * 1.1}s;--t:${(2.4 + (i % 3) * .6).toFixed(1)}s"></i>`),
  waves: () => '<i style="--y:48%;--c:rgba(186,230,253,.5);--t:9s"></i><i style="--y:60%;--c:rgba(56,189,248,.45);--t:7s"></i><i style="--y:72%;--c:rgba(2,132,199,.55);--t:5.5s"></i>',
  campfire: () => fxN(10, i => `<i style="left:${(i * 9 + 5) % 92}%;--d:${(i * .37).toFixed(2)}s;--t:${(1.4 + (i % 4) * .4).toFixed(1)}s;--s:${2 + (i % 3)}px;--dx:${(i % 2 ? 1 : -1) * (4 + (i % 3) * 5)}px"></i>`),
  sandstorm: () => fxN(22, i => `<i style="left:${(i * 13) % 96}%;top:${(i * 19 + 3) % 96}%;--d:${((i * 7) % 10) * .2}s;--t:${(.9 + (i % 4) * .3).toFixed(1)}s;--s:${1 + (i % 3)}px"></i>`),
  daynight: () => '<i></i><b></b>',
  clouds: () => '<i style="--y:8%;--s:1;--t:20s;--d:0s;--sx:30px"></i><i style="--y:38%;--s:.7;--t:26s;--d:9s;--sx:150px"></i><i style="--y:20%;--s:1.2;--t:32s;--d:17s;--sx:90px"></i><i style="--y:55%;--s:.85;--t:23s;--d:5s;--sx:220px"></i>',
  terminal: () => ['$ roxy --connect', '# chiffrement ok', '$ ping 12 ms', '# transfert 100%', '$ whoami', '# connecté'].map((t, i) => `<i style="top:${i * 16 + 3}%;--d:${(i * .55).toFixed(2)}s">${t}</i>`).join('') ,
  wind: () => fxN(9, i => `<i style="top:${(i * 13 + 6) % 90}%;--d:${(i % 5) * .4}s;--t:${(1.1 + (i % 4) * .35).toFixed(2)}s;--w:${30 + (i % 3) * 18}%"></i>`),
  abyss: () => fxN(4, i => `<i style="--x:${i * 26 - 2}%;--d:${(i * 1.3).toFixed(1)}s;--t:${(5 + i * 1.2).toFixed(1)}s"></i>`),
  synthwave: () => '<i></i><b></b>',
  fog: () => fxN(5, i => `<i style="--y:${i * 20 - 10}%;--d:${(i * 2.2).toFixed(1)}s;--t:${14 + i * 3}s;--s:${(.8 + (i % 3) * .4).toFixed(1)}"></i>`),
  pixels: () => fxN(16, i => `<i style="left:${(i * 29 + 7) % 94}%;top:${(i * 43 + 11) % 84}%;--d:${((i % 7) * .4).toFixed(1)}s;--t:${(2 + (i % 4) * .6).toFixed(1)}s;--c:${CF[i % 6]}"></i>`),
  disco: () => ['#ff4d6d', '#4cc9f0', '#ffd23f', '#b983ff'].map((c, i) => `<i style="--x:${i * 22 - 4}%;--c:${c};--d:${(i * .8).toFixed(1)}s;--t:${(2.2 + i * .5).toFixed(1)}s"></i>`).join('')
};
const SUS_C = [['#c51111', '#7a0a0a'], ['#132ed1', '#0a1a7a'], ['#117f2d', '#0a4d1b'], ['#ed54ba', '#a02a7d'], ['#ef7d0d', '#a14d05'], ['#f5f557', '#a3a31f'], ['#38fedc', '#1f9b86'], ['#50ef39', '#2c9a1d']];
const susSvg = (c, d) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 38"><rect x="3" y="13" width="7" height="14" rx="3" fill="${d}" stroke="#111" stroke-width="1.6"/><path d="M9 12C9 6 12.5 2.5 17 2.5S25 6 25 12v18.5c0 1-.8 1.8-1.8 1.8H19c-1 0-1.6-.7-1.6-1.6V28h-2.8v2.7c0 .9-.7 1.6-1.6 1.6H10.8c-1 0-1.8-.8-1.8-1.8z" fill="${c}" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/><rect x="14" y="8" width="13" height="8.5" rx="4.2" fill="#a8dcf2" stroke="#111" stroke-width="1.6"/><path d="M17 10.5h5" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/></svg>`);
Object.assign(FXI, {
  patch: () => '<b class="pt-st"></b>' + fxN(8, i => `<i style="left:${(i * 37 + 6) % 88}%;top:${(i * 53 + 10) % 76}%;--d:${(i * .55).toFixed(2)}s;--t:${(3 + (i % 4) * .7).toFixed(1)}s;--c:${CF[i % 6]};--s:${10 + (i % 3) * 4}px"></i>`),
  sus: () => fxN(5, i => { const [c, d] = SUS_C[(i * 3) % 8]; return `<i style="--bg:url('${susSvg(c, d)}');top:${[8, 30, 14, 38, 22][i]}%;--d:${(-i * 1.7).toFixed(1)}s;--t:${(5.5 + i * .9).toFixed(1)}s;--f:${i % 2 ? -1 : 1};--run:${i % 2 ? 'xSusRunL' : 'xSusRun'}"></i>`; }) + '<b class="ss-t">ඞ sus</b><b class="ss-t ss-t2">ඞ sus</b>'
});
const fxLayerOf = id => id && FXI[id] ? `<div class="fxl fxl-${id}" aria-hidden="true">${FXI[id]()}</div>` : '';
const FXNM = { rainbow: 'Arc-en-ciel', sunset: 'Coucher de soleil', ocean: 'Océan', aurora: 'Aurore', candy: 'Bonbon', gold: 'Or', silver: 'Argent', shine: 'Reflet', holo: 'Hologramme', sparkle: 'Étincelles', neon: 'Néon', cyber: 'Cyber', glitch: 'Glitch', matrix: 'Matrix', terminal: 'Terminal', wave: 'Onde', pulse: 'Pulsation', float: 'Flottement', fire: 'Flammes', ice: 'Glace' };
const FXNM_CATS = [ // pseudo : ton nom affiché partout
  { id: 'color', name: 'Couleurs', ids: ['rainbow', 'sunset', 'ocean', 'aurora', 'candy'] },
  { id: 'metal', name: 'Métal', ids: ['gold', 'silver', 'shine', 'holo', 'sparkle'] },
  { id: 'neon', name: 'Néon', ids: ['neon', 'cyber', 'glitch', 'matrix', 'terminal'] },
  { id: 'move', name: 'Mouvement', ids: ['wave', 'pulse', 'float', 'fire', 'ice'] }
], FXNM_IDS = FXNM_CATS.flatMap(c => c.ids);
const fxNmOf = p => p && FXNM_IDS.includes(p.fxNm) ? p.fxNm : null;
const nameHTML = (p, name) => {
  const f = fxNmOf(p), t = String(name ?? (p && p.name) ?? '');
  if (!f) return esc(t);
  const inner = f === 'wave' ? [...t].map((c, i) => c === ' ' ? ' ' : `<span style="--i:${i}">${esc(c)}</span>`).join('') : esc(t);
  return `<span class="unm unm-${f}"${f === 'glitch' ? ` data-nt="${esc(t)}"` : ''}>${inner}</span>`;
};
const FXT_CATS = [ // étiquette
  { id: 'move', name: 'Mouvement', ids: ['float', 'bounce', 'shake', 'wave', 'pulse'] },
  { id: 'shine', name: 'Brillance', ids: ['shine', 'sparkle', 'goldmetal', 'hearts', 'frost'] },
  { id: 'color', name: 'Couleurs', ids: ['rainbow', 'aurora', 'holo', 'lava', 'flames'] },
  { id: 'tech', name: 'Techno', ids: ['neon', 'neonspin', 'glitch', 'typewriter', 'ghost'] }
];
const FX_SLOTS = [
  { key: 'fxAv', short: 'Profil', desc: 'Avatar et carte', ids: FXP_IDS, names: FX, cats: FXP_CATS },
  { key: 'fxBan', short: 'Bannière', desc: 'Bannière de ta carte', ids: FXB_IDS, names: FX, cats: FXB_CATS },
  { key: 'fxNm', short: 'Pseudo', desc: 'Ton nom, partout dans l’app', ids: FXNM_IDS, names: FXNM, cats: FXNM_CATS },
  { key: 'fxTag', short: 'Étiquette', desc: 'Vue par tes amis', ids: FXT_IDS, names: FXT, cats: FXT_CATS },
  { key: 'fxCt', short: 'Contact', desc: 'Ta ligne dans la liste d’amis', ids: FXC_IDS, names: FXC, cats: CT_CATS }
];
const FXN = 4; // effets affichés d'emblée ; le reste se charge avec « Voir plus »
const fxThumb = (key, id) => {
  if (key === 'fxBd') return fxBdThumb(id);
  if (key === 'fxNm') return `<div class="fxt fxt-pn"><b>${nameHTML({ fxNm: id || null }, String(profile.name || 'Pseudo').slice(0, 14))}</b></div>`;
  if (key === 'fxTag') { return `<div class="fxt fxt-tag">${tagHTML({ tag: tagOf(profile) || 'rookie', fxTag: id || null })}</div>`; }
  if (key === 'fxCt') return `<div class="fxt fxt-ct"><div class="ct${id ? ' ctfx ctfx-' + id : ''}"><div class="av"></div><div class="ctx"><b>Nom</b></div></div></div>`;
  const a = key === 'fxAv' ? id : null, b = key === 'fxBan' ? id : null;
  return `<div class="fxt${fxCls({ fxAv: a, fxBan: b })}">${fxLayerOf(a)}<div class="fxt-ban">${fxLayerOf(b)}</div><div class="fxt-av"><div class="av"></div></div><span class="fxt-nm"${b === 'glitch' ? ' data-t="Nom"' : ''}>Nom</span></div>`;
};
const fxItem = (sl, id) => `<div class="fxc" data-s="${sl.key}" data-fx="${id}">${fxThumb(sl.key, id)}${id ? sl.names[id] : 'Aucun'}</div>`;
const fxCat = {}; // catégorie affichée pour chaque rubrique qui en a
const slotList = sl => {
  if (!sl.cats) return sl.ids;
  const c = sl.cats.find(x => x.id === fxCat[sl.key]) || sl.cats.find(x => x.ids.includes(profile[sl.key])) || sl.cats[0];
  fxCat[sl.key] = c.id; return c.ids;
};
const fxDrOpen = k => !!(ui.fxDr && ui.fxDr[k]);
const fxCurLabel = sl => (profile[sl.key] && sl.names[profile[sl.key]]) || '';
const fxSlotHTML = sl => {
  const chips = `<div class="fxcats">${sl.cats.map(c => `<button class="fxcat${c.id === fxCat[sl.key] ? ' sel' : ''}" data-s="${sl.key}" data-c="${c.id}">${c.name}</button>`).join('')}</div>`;
  return `${chips}<div class="fxg" data-s="${sl.key}">${['', ...slotList(sl)].map(id => fxItem(sl, id)).join('')}</div>`;
};
// un tiroir par rubrique d'effets (état mémorisé dans ui.fxDr)
const fxDrawer = sl => {
  const o = fxDrOpen(sl.key), cur = fxCurLabel(sl);
  return `<div class="fxdr${o ? ' open' : ''}" data-d="${sl.key}"><button type="button" class="fxdr-h" data-d="${sl.key}" aria-expanded="${o}"><span class="fxdr-t"><b>${sl.short}</b><small>${sl.desc} · ${sl.ids.length - fxLocked(sl)} effets</small></span><span class="fxdr-n${cur ? '' : ' none'}" data-cur="${sl.key}">${esc(cur || 'Aucun')}</span><span class="fxdr-c">${svg('<path d="m6 9 6 6 6-6"/>', 16)}</span></button><div class="fxdr-b"><div class="fxdr-in"><div class="fxdr-pad"><div class="fxs" data-s="${sl.key}">${(slotList(sl), fxSlotHTML(sl))}</div></div></div></div></div>`;
};
const fxGrid = () => `<div class="fxbar"><span>${FX_SLOTS.length} rubriques · ${FX_SLOTS[0].ids.length - fxLocked(FX_SLOTS[0])} effets chacune</span><button type="button" class="btn sm" id="fxAll">Tout ouvrir</button></div>` + FX_SLOTS.map(fxDrawer).join('');
const ctRowHTML = (p, cls = '') => { const f = fxCtOf(p); return `<div class="ct${f ? ' ctfx ctfx-' + f : ''}${cls}" style="--ca:${okCol(p.color) ? p.color : '#7c5cff'}">${av(p, 42, p.status)}<div class="ctx"><div class="r1"><b>${nameHTML(p)}${tagHTML(p, true)}</b><span class="tm">${fmtTime(Date.now())}</span></div><div class="r2"><span>${esc(STATUS[p.status] || '')}</span></div></div></div>`; };
const miniCard = p => { const b = fxBanOf(p); return `<div class="pvm${fxCls(p)}" style="background:${cardBg(p)}">${fxLayerOf(fxAvOf(p))}<div class="ban" style="background:${bannerBg(p)}">${fxLayerOf(b)}</div><div class="mebody">${av(p, 58, p.status)}<div class="nm"><b${b === 'glitch' ? ` data-t="${esc(p.name)}"` : ''}>${nameHTML(p)}${tagHTML(p, true)}</b><span class="mest ${p.status}"><i></i>${STATUS[p.status]}</span></div></div></div>`; };
// pause quand l'app est en arrière-plan (réglage ui.pauseBg) et animations réduites
const fxPause = () => document.body.classList.toggle('fxp', idle && !!ui.pauseBg);
const rmq = matchMedia('(prefers-reduced-motion: reduce)');
const fxRM = () => document.body.classList.toggle('fxrm', rmq.matches);
fxRM(); rmq.addEventListener('change', fxRM);
/* fin effets de profil */
/* effets de fond de conversation (10) */
const CFX = { aurora: 'Aurore', snow: 'Neige', rain: 'Pluie', stars: 'Étoiles', bubbles: 'Bulles', fireflies: 'Lucioles', petals: 'Pétales', matrix: 'Matrix', waves: 'Vagues', flow: 'Dégradé fluide' };
const CFX_IDS = Object.keys(CFX);
const cfxNd = (i, k, m) => (-((i * k) % m)).toFixed(1) + 's';
const CFXI = {
  aurora: () => '<i style="--c:#34d399;--x:-10%;--y:-15%;--t:14s"></i><i style="--c:#a78bfa;--x:35%;--y:10%;--t:18s"></i><i style="--c:#22d3ee;--x:15%;--y:45%;--t:16s"></i>',
  snow: () => fxN(26, i => `<i style="left:${(i * 37 + 5) % 97}%;--s:${3 + i % 4}px;--t:${(7 + i % 5 * 1.6).toFixed(1)}s;--d:${cfxNd(i, 1.7, 9)}"></i>`),
  rain: () => fxN(30, i => `<i style="left:${(i * 17 + 3) % 98}%;--s:${12 + i % 3 * 7}px;--t:${(.8 + i % 4 * .2).toFixed(1)}s;--d:${cfxNd(i, .37, 1)}"></i>`),
  stars: () => fxN(40, i => `<i style="left:${(i * 31 + 7) % 96}%;top:${(i * 47 + 9) % 94}%;--s:${1 + i % 3}px;--t:${(2 + i % 4 * .9).toFixed(1)}s;--d:${cfxNd(i, .9, 5)}"></i>`),
  bubbles: () => fxN(14, i => `<i style="left:${(i * 29 + 6) % 92}%;--s:${8 + i % 5 * 5}px;--t:${(9 + i % 4 * 2.2).toFixed(1)}s;--d:${cfxNd(i, 1.9, 12)}"></i>`),
  fireflies: () => fxN(14, i => `<i style="left:${(i * 29 + 6) % 92}%;top:${(i * 41 + 10) % 84}%;--t:${(4 + i % 4 * 1.3).toFixed(1)}s;--d:${cfxNd(i, .8, 6)};--dx:${(i % 2 ? 1 : -1) * (14 + i % 3 * 10)}px;--dy:${(i % 2 ? -1 : 1) * (10 + i % 4 * 6)}px"></i>`),
  petals: () => fxN(14, i => `<i style="left:${(i * 27 + 4) % 94}%;--s:${8 + i % 3 * 2}px;--t:${(8 + i % 4 * 1.6).toFixed(1)}s;--d:${cfxNd(i, 1.3, 11)};--dx:${(i % 2 ? 1 : -1) * (40 + i % 3 * 20)}px"></i>`),
  matrix: () => fxN(14, i => `<i style="left:${i * 7 + 2}%;--t:${(4 + i % 4 * 1.4).toFixed(1)}s;--d:${cfxNd(i, 1.1, 7)}">${Array.from({ length: 8 }, (_, k) => MX[(i * 5 + k * 3) % MX.length]).join('')}</i>`),
  waves: () => '<i style="--y:80%;--c:rgba(186,230,253,.16);--t:16s"></i><i style="--y:86%;--c:rgba(56,189,248,.16);--t:12s"></i><i style="--y:92%;--c:rgba(2,132,199,.2);--t:9s"></i>',
  flow: () => '<i></i>'
};
const cfxLayer = id => id && CFXI[id] ? `<div class="cfxl cfxl-${id}" aria-hidden="true">${CFXI[id]()}</div>` : '';
function applyCfx() {
  const w = $('#wall'); if (!w) return;
  w.querySelectorAll('.cfxl').forEach(x => x.remove());
  const cf = cfxFor(cur); if (cf && CFXI[cf]) w.insertAdjacentHTML('beforeend', cfxLayer(cf));
}
const cfxBox = () => `<div class="cfxg" id="cfxg">${['', ...CFX_IDS].map(id => `<div class="cfxc${(id || null) === ui.cfx ? ' sel' : ''}" data-cf="${id}"><div class="cfxth">${cfxLayer(id)}</div><span>${id ? CFX[id] : 'Aucun'}</span></div>`).join('')}</div>`;
function bindCfx(el) {
  el.onclick = e => {
    const c = e.target.closest('.cfxc'); if (!c) return;
    const id = c.dataset.cf;
    ui.cfx = id && id !== ui.cfx && CFX_IDS.includes(id) ? id : null;
    saveUI(); applyCfx();
    el.querySelectorAll('.cfxc').forEach(x => x.classList.toggle('sel', (x.dataset.cf || null) === ui.cfx));
  };
}
(() => {
  const st = document.createElement('style');
  st.textContent = `.cfxl{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:0}.cfxl i,.cfxl b{position:absolute;display:block}
.cfxg{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:10px;margin-bottom:10px}
.cfxc{cursor:pointer;border:2px solid var(--line);border-radius:12px;padding:6px;font-size:.85em;text-align:center;background:var(--panel2)}
.cfxc:hover{border-color:var(--muted)}.cfxc.sel{border-color:var(--accent)}.cfxc span{display:block;margin-top:5px}
.cfxth{position:relative;height:62px;border-radius:8px;overflow:hidden;background:var(--bg)}
body.fxp .cfxl *{animation-play-state:paused!important}body.fxrm .cfxl{display:none}
@keyframes cfxFall{from{top:-8%}to{top:106%}}@keyframes cfxRise{from{top:108%}to{top:-14%}}
@keyframes cfxSway{from{transform:translateX(-9px)}to{transform:translateX(9px)}}
@keyframes cfxTw{0%,100%{opacity:.15;transform:scale(.7)}50%{opacity:1;transform:scale(1.25)}}
@keyframes cfxFf{0%,100%{transform:translate(0,0);opacity:.15}50%{transform:translate(var(--dx),var(--dy));opacity:1}}
@keyframes cfxPetal{from{transform:translateX(0) rotate(0)}to{transform:translateX(var(--dx)) rotate(360deg)}}
@keyframes cfxW{to{transform:rotate(360deg)}}
@keyframes cfxDrift{from{transform:translate(-8%,-6%) scale(1)}to{transform:translate(10%,8%) scale(1.15)}}
@keyframes cfxGrad{0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%}}
.cfxl-aurora i{width:70%;height:60%;left:var(--x);top:var(--y);border-radius:50%;background:var(--c);opacity:.3;filter:blur(40px);animation:cfxDrift var(--t) ease-in-out infinite alternate}
.cfxl-snow i{top:-8%;margin-top:-10px;width:var(--s);height:var(--s);border-radius:50%;background:var(--cfp);opacity:.85;animation:cfxFall var(--t) linear var(--d) infinite,cfxSway 3s ease-in-out var(--d) infinite alternate}
.cfxl-rain i{top:-8%;margin-top:-30px;width:1.5px;height:var(--s);background:linear-gradient(transparent,rgba(120,180,255,.75));animation:cfxFall var(--t) linear var(--d) infinite}
.cfxl-stars i{width:var(--s);height:var(--s);border-radius:50%;background:var(--cfp);box-shadow:0 0 6px 1px var(--cfp);animation:cfxTw var(--t) ease-in-out var(--d) infinite}
.cfxl-bubbles i{top:108%;width:var(--s);height:var(--s);border-radius:50%;border:1px solid var(--cfp);background:radial-gradient(circle at 30% 30%,rgba(255,255,255,.35),transparent 60%);opacity:.7;animation:cfxRise var(--t) linear var(--d) infinite,cfxSway 3.5s ease-in-out var(--d) infinite alternate}
.cfxl-fireflies i{width:5px;height:5px;border-radius:50%;background:#fde68a;box-shadow:0 0 8px 3px rgba(253,230,138,.8);animation:cfxFf var(--t) ease-in-out var(--d) infinite}
.cfxl-petals i{top:-8%;margin-top:-12px;width:var(--s);height:calc(var(--s)*.7);border-radius:150% 0 150% 0;background:#f9a8d4;opacity:.85;animation:cfxFall var(--t) linear var(--d) infinite,cfxPetal 5s ease-in-out var(--d) infinite alternate}
.cfxl-matrix i{top:-8%;margin-top:-110px;width:12px;text-align:center;word-break:break-all;font:12px/1.15 monospace;color:#22ff88;text-shadow:0 0 6px #22ff88;opacity:.7;animation:cfxFall var(--t) linear var(--d) infinite}
.cfxl-waves i{left:-60%;width:220%;height:220%;top:var(--y);border-radius:42%;background:var(--c);animation:cfxW var(--t) linear infinite}
.cfxl-flow i{inset:0;background:linear-gradient(120deg,rgba(124,92,255,.3),rgba(236,72,153,.28),rgba(34,211,238,.28),rgba(124,92,255,.3));background-size:300% 300%;animation:cfxGrad 14s ease infinite}`;
  document.head.append(st);
})();
/* fin effets de fond de conversation */
/* tags de profil (débloqués avec un code d'échange) */
const TAGS = { rookie: { label: 'Rookie' }, admin: { label: 'Admin' }, roxy: { label: 'Roxy' }, femboy: { label: 'Femboy' } };
const TAG_IDS = Object.keys(TAGS);
const CODES = { roxyfondateur: 'admin', roxy: 'roxy', fem: 'femboy' };
/* effets exclusifs « Patch » (avatar + carte) et « Sus » (bannière) */
(() => {
  const st = document.createElement('style');
  st.textContent = `.fxl.fxl-patch,.fxl.fxl-sus{position:absolute;inset:0;overflow:hidden;pointer-events:none;border-radius:inherit}
.fxl-patch .pt-st{position:absolute;inset:4px;border:2px dashed var(--accent);border-radius:14px;opacity:.8;animation:xPtGlow 2.4s ease-in-out infinite alternate}
.fxl.fxl-patch i{position:absolute;width:var(--s);height:var(--s);background:var(--c);border:1.5px dashed rgba(255,255,255,.9);border-radius:3px;box-shadow:0 1px 3px rgba(0,0,0,.4);opacity:0;animation:xPtFloat var(--t) ease-in-out var(--d) infinite}
.fxl.fxl-patch i::after{content:'+';position:absolute;inset:0;display:grid;place-items:center;color:#fff;font:700 9px/1 system-ui}
@keyframes xPtGlow{from{opacity:.45}to{opacity:.95}}
@keyframes xPtFloat{0%{opacity:0;transform:translateY(8px) rotate(-8deg) scale(.7)}20%,65%{opacity:.95}100%{opacity:0;transform:translateY(-26px) rotate(10deg) scale(1)}}
.fxl.fxl-sus i{position:absolute;height:58%;aspect-ratio:32/38;background:var(--bg) center/contain no-repeat;scale:var(--f,1) 1;filter:drop-shadow(0 1px 2px rgba(0,0,0,.4));animation:var(--run) var(--t) linear var(--d) infinite,xSusBob .42s ease-in-out infinite alternate}
.fxl-sus .ss-t{position:absolute;right:8%;top:10%;font:900 .8em/1 system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#ff4d4d;text-shadow:0 0 6px rgba(255,0,0,.6),0 1px 0 #000;opacity:0;animation:xSusTxt 3.6s ease-in-out infinite}
.fxl-sus .ss-t2{right:auto;left:10%;top:auto;bottom:10%;animation-delay:-1.8s}
@keyframes xSusRun{from{left:-16%}to{left:104%}}@keyframes xSusRunL{from{left:104%}to{left:-16%}}
@keyframes xSusBob{from{transform:translateY(0) rotate(-3deg)}to{transform:translateY(-6%) rotate(3deg)}}
@keyframes xSusTxt{0%,55%,100%{opacity:0;transform:scale(.7)}65%,85%{opacity:1;transform:scale(1)}}
body.fxp .fxl-patch *,body.fxp .fxl-sus *{animation-play-state:paused!important}body.fxrm .fxl-patch,body.fxrm .fxl-sus{display:none}`;
  document.head.append(st);
})();
/*RB-EFFETS-PLUS*/
/* effets plus : +20 effets par rubrique (profil, bannière, pseudo, étiquette, contact) = 40 chacune.
   Couleurs : var(--accent) du thème actif. Générateur unique de particules (transform + opacity seulement). */
(() => {
  const R = (i, a, m = 97) => ((i * a + a) % m) / m;                       // pseudo-aléatoire stable (0..1)
  const A = 'color-mix(in srgb,var(--accent) 65%,#fff)', A2 = 'color-mix(in srgb,var(--accent) 30%,#fff)', A3 = 'color-mix(in srgb,var(--accent) 60%,#000)';
  const mix = (c, p) => `color-mix(in srgb,${c} ${p}%,transparent)`;
  const gw = (k, st = '') => `<b class="gw gw-${k}" style="${st}"></b>`;
  // gp : n particules. k forme · a animation (mv|tw|ping) · at départ (rise|fall|left|mid|any) · s taille · t durée · dx px · dy × hauteur · dyp px · rot °
  const gp = o => fxN(Math.ceil(o.n * 1.4), i => {
    const x = Math.round(R(i, 37) * 92 + 3), y = Math.round(R(i, 53) * 80 + 6), sg = i % 2 ? 1 : -1;
    const pos = { rise: `left:${x}%;bottom:-14px`, fall: `left:${x}%;top:-14px`, left: `left:-12%;top:${y}%`, mid: `left:${38 + i * 6}%;top:${24 + i * 5}%` }[o.at] || `left:${x}%;top:${y}%`;
    const K = { blob: 1.5, ring: 1.8, tx: 1.6, ln: 2.2, hz: 2.2, leaf: 2.4, star: 2.4, dia: 2.4, bird: 2.4 }[o.k] || 2.6, s = ((o.s[0] + (o.s[1] - o.s[0]) * R(i, 29)) * K).toFixed(1), t = +(o.t[0] + (o.t[1] - o.t[0]) * R(i, 19)).toFixed(1);
    const dx = o.dx ? `${Math.round((o.pos ? 1 : sg) * o.dx * (.5 + R(i, 7) * .5))}px` : '0px';
    const dy = o.dy != null ? `calc(var(--h) * ${o.dy})` : o.dyp ? `${Math.round(-sg * o.dyp * (.5 + R(i, 11) * .5))}px` : '0px';
    return `<i class="g g-${o.k} g-${o.a || 'mv'}" style="${pos};--xs:${x}%;--ys:${y}%;--s:${s}px;--t:${t}s;--d:${(R(i, 13) * t).toFixed(2)}s;--dx:${dx};--dy:${dy};--c:${o.c[i % o.c.length]};--e:${o.e || 1};--o:${o.o || 1};--rot:${o.rot ? Math.round((o.rs ? 1 : sg) * o.rot) : 0}deg"${o.ch ? ` data-ch="${o.ch[i % o.ch.length]}"` : ''}></i>`;
  });
  const SVGL = 'url(data:image/svg+xml,' + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 80' preserveAspectRatio='none'><polyline points='8,62 44,30 92,48 134,14 186,42' fill='none' stroke='white' stroke-opacity='.4' stroke-width='.8'/></svg>").replace(/'/g, '%27') + ')';

  // [id, nom, générateur de calque (null = anneau d'avatar en CSS seulement)]
  const AV = {   // rubrique « Profil » : avatar + carte
    light: [
      ['halo', 'Halo', null],
      ['dashring', 'Anneau pointillé', null],
      ['prism', 'Prisme', () => gw('sweep', '--t:4.2s;background:linear-gradient(100deg,transparent,rgba(255,80,120,.75),rgba(255,220,80,.75),rgba(80,255,170,.75),rgba(80,160,255,.75),transparent)') + gw('sweep', '--t:4.2s;animation-delay:-2.1s;background:linear-gradient(100deg,transparent,rgba(160,100,255,.6),rgba(80,200,255,.6),transparent)')],
      ['spotlight', 'Projecteur', () => gw('spot', `--c:${mix(A2, 85)};--t:6s`)],
      ['scan', 'Scanner', () => gw('scan', `--c:${A2};--t:2.6s`)],
      ['sunbeam', 'Rayon de soleil', () => gw('rays', `--c:${A2};--t:40s`)],
      ['glint', 'Éclats de lumière', () => gp({ n: 8, k: 'star', a: 'tw', at: 'any', s: [8, 12], t: [1.4, 2.4], c: ['#fff', A2], e: 1.3 })]
    ],
    prestige: [
      ['diamond', 'Diamants', () => gp({ n: 9, k: 'dia', at: 'rise', s: [5, 9], t: [3.5, 6], dy: -.7, dx: 10, c: [A2, '#fff', A] })],
      ['royal', 'Anneau royal', null],
      ['stardust', 'Poussière d’étoiles', () => gp({ n: 16, k: 'dot', a: 'tw', at: 'any', s: [1.5, 3], t: [1.6, 3.4], c: ['#fff', A2, '#ffe9a6'], e: 1.5 })],
      ['medal', 'Médaille', () => gw('sweep', '--t:3.4s;background:linear-gradient(100deg,transparent,rgba(255,215,100,.55),transparent)')],
      ['glam', 'Paillettes', () => gp({ n: 10, k: 'star', a: 'tw', at: 'any', s: [7, 13], t: [1.8, 3], c: [A2, '#fff', '#ffd9f0'], e: 1.3 })]
    ],
    nature: [
      ['leaves', 'Feuilles', () => gp({ n: 10, k: 'leaf', at: 'fall', s: [6, 10], t: [5, 8], dy: 1.05, dx: 26, rot: 240, c: ['#4ade80', '#86efac', '#bef264', 'color-mix(in srgb,var(--accent) 50%,#4ade80)'] })],
      ['ripple', 'Ondulations', () => gp({ n: 5, k: 'ring', a: 'ping', at: 'any', s: [14, 22], t: [3, 4.6], e: 3.2, c: [A2, A] })],
      ['pollen', 'Pollen', () => gp({ n: 14, k: 'glow', at: 'any', s: [2, 4], t: [4, 7], dx: 24, dyp: 14, c: ['#fde68a', '#fef08a', '#fff'] })],
      ['dew', 'Rosée', () => gp({ n: 12, k: 'glow', a: 'tw', at: 'any', s: [2, 4], t: [2, 3.6], c: ['rgba(186,230,253,.95)', '#fff', A2], e: 1.3 })],
      ['mist', 'Brume', () => gw('fill', 'background:linear-gradient(0deg,rgba(255,255,255,.14),transparent 60%)') + gp({ n: 4, k: 'blob', at: 'any', s: [40, 70], t: [8, 13], dx: 40, c: ['rgba(255,255,255,.5)', mix(A2, 50)], o: .75, e: 1.3 })]
    ],
    energy: [
      ['spark', 'Éclats', () => gp({ n: 10, k: 'ln', at: 'rise', s: [3, 5], t: [.9, 1.6], dy: -.9, dx: 8, c: [A2, '#fff', '#ffd166'] })],
      ['plasma', 'Plasma', () => gp({ n: 5, k: 'blob', a: 'tw', at: 'any', s: [28, 50], t: [2.6, 4.4], c: [A, A2, '#ff4ecd'], o: .9, e: 1.35 })],
      ['shockwave', 'Onde de choc', () => gp({ n: 3, k: 'ring', a: 'ping', at: 'mid', s: [24, 24], t: [2.6, 3.2], e: 6, c: [A, A2] })],
      ['ember', 'Braises', () => gp({ n: 12, k: 'glow', at: 'rise', s: [2, 4], t: [1.6, 3], dy: -.85, dx: 12, c: ['#ff9a3c', '#ffd166', '#ff5a2c'] })],
      ['comet', 'Comète', () => gp({ n: 3, k: 'hz', at: 'left', s: [4, 6], t: [2.2, 3.6], dx: 360, pos: 1, dy: .35, c: ['#fff', A2] })]
    ]
  };
  const BAN = {  // rubrique « Bannière »
    sky: [
      ['sunrays', 'Rayons de soleil', () => gw('rays', `--c:color-mix(in srgb,var(--accent) 38%,#ffe9a6);--t:30s`)],
      ['birds', 'Oiseaux', () => gp({ n: 4, k: 'bird', at: 'left', s: [7, 11], t: [6, 10], dx: 330, pos: 1, c: ['#fff', 'rgba(255,255,255,.85)'] })],
      ['rainbowarc', 'Arc-en-ciel', () => gw('fill', 'background:radial-gradient(ellipse at 50% 125%,transparent 52%,rgba(255,60,60,.38) 53%,rgba(255,170,60,.38) 57%,rgba(255,235,70,.38) 61%,rgba(80,220,120,.38) 65%,rgba(80,170,255,.38) 69%,rgba(150,100,255,.38) 73%,transparent 75%);animation:x2Breath 5s ease-in-out infinite')],
      ['balloons', 'Ballons', () => gp({ n: 7, k: 'dot', at: 'rise', s: [8, 14], t: [5, 9], dy: -1.1, dx: 10, c: [A, '#ff6b8b', '#ffd23f', '#4cc9f0', '#b983ff'] })],
      ['storm', 'Orage', () => gw('fill', 'background:rgba(10,12,30,.35)') + gw('flash') + gp({ n: 12, k: 'ln', at: 'fall', s: [3, 5], t: [.7, 1.1], dy: 1.05, dx: 10, c: ['rgba(170,200,255,.7)'] })]
    ],
    elem: [
      ['blizzard', 'Blizzard', () => gp({ n: 18, k: 'dot', at: 'fall', s: [2, 4], t: [1.2, 2.2], dy: 1.05, dx: 60, c: ['#fff'] })],
      ['ash', 'Cendres', () => gp({ n: 14, k: 'dot', at: 'fall', s: [2, 3.5], t: [4, 7], dy: 1.05, dx: 16, c: ['rgba(200,200,210,.8)', 'rgba(130,130,140,.8)'] })],
      ['smoke', 'Fumée', () => gp({ n: 5, k: 'blob', at: 'rise', s: [40, 70], t: [5, 8], dy: -.9, dx: 14, c: ['rgba(150,150,160,.5)', 'rgba(110,110,120,.5)'], o: .85, e: 1.6 })],
      ['geyser', 'Geyser', () => gw('fill', 'background:linear-gradient(0deg,rgba(56,189,248,.3),transparent 55%)') + gp({ n: 14, k: 'glow', at: 'rise', s: [3, 7], t: [1.4, 2.6], dy: -1, dx: 12, c: ['#bae6fd', '#7dd3fc', '#fff'] })],
      ['shards', 'Éclats de glace', () => gp({ n: 9, k: 'dia', at: 'fall', s: [5, 9], t: [3, 5.5], dy: 1.05, dx: 12, rot: 180, c: ['#e0f7ff', '#a5f3fc', '#fff'] })]
    ],
    night: [
      ['moon', 'Lune', () => gw('moon', `--c:color-mix(in srgb,var(--accent) 25%,#fff7d6)`) + gp({ n: 10, k: 'dot', a: 'tw', at: 'any', s: [1.5, 3], t: [1.6, 3.4], c: ['#fff', A2], e: 1.5 })],
      ['nebula', 'Nébuleuse', () => gp({ n: 5, k: 'blob', at: 'any', s: [60, 100], t: [9, 15], dx: 30, dyp: 14, c: [A, '#ff4ecd', '#4cc9f0', A2, '#a78bfa'], o: .85, e: 1.25 })],
      ['constellation', 'Constellation', () => gw('fill', `background:${SVGL} 0 0/100% 100% no-repeat`) + gp({ n: 9, k: 'glow', a: 'tw', at: 'any', s: [2, 3.5], t: [2, 3.6], c: ['#fff', A2], e: 1.4 })],
      ['starfield', 'Champ d’étoiles', () => gp({ n: 22, k: 'dot', a: 'tw', at: 'any', s: [1, 2.5], t: [1.4, 3.2], c: ['#fff', A2], e: 1.5 })],
      ['eclipse', 'Éclipse', () => gw('moon', `--c:#05040a;box-shadow:0 0 0 2px ${A2},0 0 18px 6px ${mix(A, 70)}`)]
    ],
    digital: [
      ['circuit', 'Circuit', () => gp({ n: 6, k: 'hz', at: 'left', s: [5, 9], t: [1.6, 3], dx: 420, pos: 1, c: [A2, A] })],
      ['binary', 'Binaire', () => gp({ n: 12, k: 'tx', at: 'fall', s: [9, 12], t: [2.4, 4], dy: 1.05, ch: '01', c: [A2, '#22ff88'], o: .8 })],
      ['crt', 'Écran CRT', () => gw('crt') + gw('scan', `--c:${mix(A2, 95)};--t:4s`)],
      ['radar', 'Radar', () => gw('radar', `--c:${mix(A2, 90)}`)],
      ['datastream', 'Flux de données', () => gp({ n: 10, k: 'hz', at: 'left', s: [3, 6], t: [.9, 1.8], dx: 420, pos: 1, c: [A2, '#fff'] })]
    ]
  };

  // ----- branchement sur les listes existantes (tableaux modifiés en place : FX_SLOTS les référence) -----
  const reg = (data, cats, ids, names) => {
    for (const [cid, list] of Object.entries(data)) {
      const cat = cats.find(c => c.id === cid); if (!cat) continue;
      for (const [id, name, gen] of list) {
        if (ids.includes(id)) continue;
        names[id] = name; ids.push(id); cat.ids.push(id);
        if (gen) FXI[id] = gen;
      }
    }
  };
  reg(AV, FXP_CATS, FXP_IDS, FX);
  reg(BAN, FXB_CATS, FXB_IDS, FX);

  // pseudo, étiquette, contact : effets 100 % CSS (classes unm-*, utag-fx-*, ctfx-*)
  const regCss = (data, cats, ids, names) => {
    for (const [cid, list] of Object.entries(data)) {
      const cat = cats.find(c => c.id === cid); if (!cat) continue;
      for (const [id, name] of list) { if (ids.includes(id)) continue; names[id] = name; ids.push(id); cat.ids.push(id); }
    }
  };
  regCss({
    color: [['tropical', 'Tropical'], ['lavender', 'Lavande'], ['mint', 'Menthe'], ['cosmic', 'Cosmique'], ['themeflow', 'Couleurs du thème']],
    metal: [['bronze', 'Bronze'], ['copper', 'Cuivre'], ['platinum', 'Platine'], ['rosegold', 'Or rose'], ['chrome', 'Chrome']],
    neon: [['neonpink', 'Néon rose'], ['neonblue', 'Néon bleu'], ['neongreen', 'Néon vert'], ['accentglow', 'Lueur du thème'], ['retro', 'Rétro']],
    move: [['bounce', 'Rebond'], ['swing', 'Balancier'], ['flicker', 'Scintillement'], ['jelly', 'Gélatine'], ['breathe', 'Respiration']]
  }, FXNM_CATS, FXNM_IDS, FXNM);
  regCss({
    move: [['swing', 'Balancier'], ['jelly', 'Gélatine'], ['hop', 'Saut'], ['drift', 'Dérive'], ['tilt', 'Inclinaison']],
    shine: [['diamond', 'Diamant'], ['pearl', 'Perle'], ['glow', 'Lueur'], ['twinkle', 'Scintillement'], ['silk', 'Soie']],
    color: [['sunset', 'Coucher de soleil'], ['ocean', 'Océan'], ['candy', 'Bonbon'], ['mint', 'Menthe'], ['royal', 'Royal']],
    tech: [['scan', 'Scanner'], ['binary', 'Binaire'], ['pixel', 'Pixel'], ['terminal', 'Terminal'], ['circuit', 'Circuit']]
  }, FXT_CATS, FXT_IDS, FXT);
  regCss({
    glow: [['accentbar', 'Barre du thème'], ['pulsering', 'Anneau pulsé'], ['duoedge', 'Double liseré'], ['spotlight', 'Projecteur'], ['halo', 'Halo']],
    nature: [['petals', 'Pétales'], ['dandelion', 'Pissenlit'], ['mist', 'Brume'], ['rainfall', 'Averse'], ['pollen', 'Pollen']],
    cosmos: [['starfall', 'Pluie d’étoiles'], ['moonlight', 'Clair de lune'], ['nebulae', 'Nuage cosmique'], ['pulsar', 'Pulsar'], ['orbitrow', 'Orbite']],
    energy: [['spark', 'Étincelles'], ['plasma', 'Plasma'], ['pulsebar', 'Battement'], ['voltage', 'Tension'], ['ignite', 'Embrasement']]
  }, CT_CATS, FXC_IDS, FXC);

  // ----- reclassement : Hologramme et Reflet quittent « Profil » ; Battement ↔ Confettis (Prestige / Énergie) -----
  const catOf = (cats, id) => cats.find(c => c.id === id);
  const rm = (cat, id) => { const i = cat.ids.indexOf(id); if (i >= 0) cat.ids.splice(i, 1); };
  for (const id of ['holo', 'shine']) { rm(catOf(FXP_CATS, 'light'), id); const i = FXP_IDS.indexOf(id); if (i >= 0) FXP_IDS.splice(i, 1); }
  rm(catOf(FXP_CATS, 'prestige'), 'heartbeat'); catOf(FXP_CATS, 'energy').ids.push('heartbeat');
  rm(catOf(FXP_CATS, 'energy'), 'confetti'); catOf(FXP_CATS, 'prestige').ids.push('confetti');

  // ----- nouvelle rubrique « Sous-bannière » : le rectangle (badges, description). 4 catégories × 10 -----
  const BD = [
    ['surface', 'Surface', [['holo', 'Hologramme'], ['shine', 'Reflet'], ['glass', 'Verre'], ['pearl', 'Nacre'], ['brushed', 'Métal brossé'], ['silk', 'Soie'], ['neonglass', 'Verre néon'], ['carbon', 'Carbone'], ['gradflow', 'Dégradé fluide'], ['prismatic', 'Prismatique']]],
    ['edge', 'Bordures', [['neonedge', 'Liseré néon'], ['rainbowedge', 'Contour arc-en-ciel'], ['marching', 'Pointillés'], ['corners', 'Coins lumineux'], ['goldframe', 'Cadre doré'], ['doubleedge', 'Double contour'], ['pulsebd', 'Contour pulsé'], ['topline', 'Barre lumineuse'], ['sideglow', 'Lueurs latérales'], ['circuit', 'Circuit']]],
    ['bg', 'Fonds animés', [['bdaurora', 'Aurore'], ['bdnebula', 'Nébuleuse'], ['bdwaves', 'Vagues'], ['bdrain', 'Pluie'], ['bdsnow', 'Neige'], ['bdstars', 'Étoiles'], ['bdfireflies', 'Lucioles'], ['bdsakura', 'Pétales'], ['bdembers', 'Braises'], ['bdmatrix', 'Matrix']]],
    ['react', 'Réactifs', [['bdspot', 'Projecteur'], ['hoverglow', 'Lueur au survol'], ['bdripple', 'Ondes'], ['bdbeat', 'Battement'], ['bdscan', 'Scanner'], ['bdzap', 'Électrique'], ['bdlava', 'Lave'], ['bdfrost', 'Givre'], ['bdsparkle', 'Paillettes'], ['bdbreath', 'Respiration']]]
  ];
  const FXBD = {}, FXBD_CATS = BD.map(([id, name, l]) => ({ id, name, ids: l.map(x => (FXBD[x[0]] = x[1], x[0])) })), FXBD_IDS = FXBD_CATS.flatMap(c => c.ids);
  globalThis.FXBD_IDS = FXBD_IDS; globalThis.FXBD = FXBD;
  globalThis.fxBdOf = p => p && FXBD_IDS.includes(p.fxBd) ? p.fxBd : null;
  globalThis.fxBdLayer = id => id ? '<div class="bdl" aria-hidden="true"><i></i><b></b></div>' : '';
  globalThis.fxBdThumb = id => `<div class="fxt fxt-bd"><div class="pc-body fxbd fxbd-${id}">${fxBdLayer(id)}<span>Nom</span></div></div>`;
  FX_SLOTS.splice(2, 0, { key: 'fxBd', short: 'Sous-bannière', desc: 'Rectangle des badges et de la bio', ids: FXBD_IDS, names: FXBD, cats: FXBD_CATS });
  if (['holo', 'shine'].includes(profile.fxAv)) { profile.fxBd = profile.fxAv; profile.fxAv = null; saveProfile(); }   // ancien choix conservé

  // ----- chaque effet de profil / bannière teinte aussi le rectangle (s'intensifie au survol) -----
  const TG = {
    '#ff7a2c': 'fire lava campfire ember ignite sandstorm sunrays spark', '#f5d76e': 'gold crown medal royal diamond glam sparkle glint sunbeam',
    '#ff6fa5': 'hearts sakura heartbeat balloons rainbowarc confetti disco', '#34d399': 'fireflies leaves matrix pollen aurora binary terminal',
    '#4cc9f0': 'rain bubbles waves geyser ripple frost snow blizzard shards dew daynight clouds wind fog mist storm abyss',
    '#a78bfa': 'galaxy nebula moon eclipse starfield constellation shootstar stardust orbit plasma comet', '#22d3ee': 'electric pulse shockwave lightning radar circuit datastream crt scan'
  };
  const tint = Object.entries(TG).flatMap(([c, l]) => l.split(' ').map(id => `.pc.fx-${id} .pc-body{--bt:${c}}`)).join('');
  const st = document.createElement('style'); st.textContent = tint; document.head.append(st);
})();

/*FIN-RB-EFFETS-PLUS*/
fxSyncExcl();
