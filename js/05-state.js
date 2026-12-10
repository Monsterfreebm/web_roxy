/* ---------- état ---------- */
const PDEF = { name: 'Utilisateur ' + rid(3).toUpperCase(), bio: '', emoji: '😎', image: null, color: '#7c5cff', banner: 0, bannerCol: null, bannerImg: null, bgImg: null, status: 'online', dl: null, fxAv: null, fxBan: null, fxTag: null, fxCt: null, fxNm: null, tags: ['rookie'], tag: 'rookie' };
let profile = { ...PDEF, ...store.get('profile', {}) };
profile.id = MYID; store.set('profile', profile);
const accRestorePending = () => !!profile.restore && Date.now() - profile.restore < 600000;   // compte restauré depuis un code : profil à récupérer auprès d'un contact (10 min)
const UDEF = { theme: 'sombre', density: 'cozy', fs: 14, radius: 16, avatar: 'round', dim: 30, blur: 0, anim: 'soft', msgAnim: 'slide', glass: false, glassBlur: 22, panelOp: 100, appBlur: 0, appDim: 25, pauseBg: true, fxDr: {}, cfx: null, sfxOn: true, sfxVol: 60, sfxPack: 'soft', sfxSend: true, sfxRecv: true, sfxXfer: true, dnd: false, dndA: '22:00', dndB: '08:00', awayMin: 5, sbPos: 'left', sbW: 310, sbMini: false, hh: 64, hdStyle: 'solid', cmpStyle: 'bar', bstyle: 'round', bw: 68, mgap: 6, font: 'system', md: true, big: true, mfx: true, clickFx: 'none', clickCol: 'accent', clickN: 100, clickEmoji: '✨', curs: 'default', cursEmoji: '⭐', cursSz: 28, mfxm: 'none', trans: 'fade', txd: 380 };
let ui = { ...UDEF, ...(store.get('ui', null) || { theme: profile.theme === 'light' ? 'clair' : 'sombre' }) };
// thème importé : chaque valeur est revérifiée (le fichier vient peut-être de quelqu'un d'autre)
const THEME_COLS = ['bg', 'panel', 'panel2', 'text', 'muted', 'line', 'bubble', 'accent'];
function cleanTheme(t) {
  if (!t || typeof t !== 'object' || !THEME_COLS.every(k => typeof t[k] === 'string' && /^#[0-9a-f]{6}$/i.test(t[k]))) return null;
  const name = String(t.name || 'Perso').replace(/[<>&"'`]/g, '').trim().slice(0, 24) || 'Perso';
  return T(name, t.dark ? 1 : 0, ...THEME_COLS.map(k => t[k]));
}
{ const t = cleanTheme(store.get('customTheme', null)); if (t) THEMES.perso = t; }
if (!THEMES[ui.theme]) ui.theme = 'sombre';
let wall = store.get('wall', null);
let appWall = store.get('appwall', null);
let contacts = store.get('contacts', {});
for (const id in contacts) if (!ID_RE.test(id)) delete contacts[id];
let groups = store.get('groups', {});
const msgs = {};
for (const id of [...Object.keys(contacts), ...Object.keys(groups)]) {
  msgs[id] = store.get('msgs:' + id, []);
  msgs[id].forEach(r => { if (r.kind === 'tr' && ['active', 'waiting', 'queued', 'offered'].includes(r.state)) r.state = 'interrupted'; });
}
const conns = new Map(), pending = new Set(), live = {}, typingUntil = {};
let peer = null, cur = null, netOk = false, lastTyping = 0;
const saveProfile = () => store.set('profile', profile);
const saveUI = () => store.set('ui', ui);
const saveContacts = () => store.set('contacts', contacts);
const saveGroups = () => store.set('groups', groups);
const saveMsgs = id => store.set('msgs:' + id, (msgs[id] || []).filter((m, i, l) => m.pinned || i >= l.length - 400).map(m => m.gif && m.gif.startsWith('data:') ? { ...m, gif: null, gifLost: true } : m));
const isOn = c => !!(conns.get(c.id) && conns.get(c.id).open);
const stOf = c => isOn(c) ? (c.status || 'online') : 'off';
const nameOf = id => id === MYID ? 'Toi' : (contacts[id] ? (cvOf(id).nick || contacts[id].name) : 'Contact ' + id);
const nameColor = id => COLORS[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];

