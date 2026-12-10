/* ---------- emojis, GIF, emojis perso ---------- */
let myEmojis = store.get('emojis', {});
const NAME_RE = /^[a-z0-9_]{2,20}$/;
const okEmoji = s => typeof s === 'string' && s.length < 120000 && /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(s);
function cleanGif(g) {
  if (typeof g !== 'string') return null;
  if (/^https:\/\/media\d*\.giphy\.com\/[A-Za-z0-9_\-./]+$/.test(g) && g.length < 400) return g;
  if (g.length < 3000000 && /^data:image\/gif;base64,[A-Za-z0-9+/=]+$/.test(g)) return g;
  return null;
}
function cleanCe(ce) {
  const o = {}; if (!ce || typeof ce !== 'object') return o; let n = 0;
  for (const k of Object.keys(ce)) { if (n >= 8) break; if (NAME_RE.test(k) && okEmoji(ce[k])) { o[k] = ce[k]; n++; } }
  return o;
}
function usedCustom(text) {
  const ce = {}; let n = 0;
  for (const m of String(text).matchAll(/:([a-z0-9_]{2,20}):/g)) if (myEmojis[m[1]] && !ce[m[1]] && n < 8) { ce[m[1]] = myEmojis[m[1]]; n++; }
  return ce;
}
function buildEmoji() {
  const seen = new Set();
  const R = (...rs) => {
    const o = [];
    for (const [a, b] of rs) for (let c = a; c <= b; c++) {
      const s = String.fromCodePoint(c);
      if (!/\p{Emoji}/u.test(s)) continue;
      const v = /\p{Emoji_Presentation}/u.test(s) ? s : s + '\uFE0F';
      if (!seen.has(v)) { seen.add(v); o.push(v); }
    }
    return o;
  };
  return [
    ['😀', 'Visages', R([0x1F600, 0x1F644], [0x1F910, 0x1F92F], [0x1F970, 0x1F97A], [0x1F9D0, 0x1F9D0])],
    ['👋', 'Gestes et personnes', R([0x1F446, 0x1F450], [0x1F64C, 0x1F64F], [0x1F466, 0x1F487], [0x1F645, 0x1F64B], [0x1F930, 0x1F93F], [0x1F9B0, 0x1F9B9], [0x1F9D1, 0x1F9DF], [0x1F574, 0x1F57A])],
    ['🐶', 'Animaux et nature', R([0x1F400, 0x1F43F], [0x1F980, 0x1F9AE], [0x1F330, 0x1F344], [0x1F490, 0x1F490], [0x1F4A7, 0x1F4A9], [0x1F300, 0x1F32F])],
    ['🍕', 'Nourriture', R([0x1F345, 0x1F37F], [0x1F950, 0x1F96F], [0x1F9C0, 0x1F9CB])],
    ['⚽', 'Activités', R([0x1F380, 0x1F393], [0x1F3A0, 0x1F3CA], [0x1F3CF, 0x1F3D3], [0x1F3F8, 0x1F3F9], [0x1F93A, 0x1F94F], [0x26BD, 0x26BE], [0x26F3, 0x26F4])],
    ['🚗', 'Voyages', R([0x1F680, 0x1F6FF], [0x1F3D4, 0x1F3DF], [0x1F3E0, 0x1F3F0], [0x1F30D, 0x1F320])],
    ['💡', 'Objets', R([0x1F4A1, 0x1F4FF], [0x1F507, 0x1F53D], [0x1F5A5, 0x1F5FF], [0x231A, 0x23FF])],
    ['❤️', 'Symboles', R([0x1F493, 0x1F49F], [0x1F90D, 0x1F90E], [0x2764, 0x2764], [0x1F5A4, 0x1F5A4], [0x2600, 0x27BF], [0x2B50, 0x2B55], [0x1F550, 0x1F567], [0x1F7E0, 0x1F7EB])]
  ];
}
const EMO_CATS = buildEmoji();
let pickTab = 'emoji', emojiCat = '😀', gifQ = '', gifOff = 0, gifLoading = false, gifEnd = false, gifTimer = null;
function togglePicker() {
  const ex = $('#picker'); if (ex) { ex.remove(); return; }
  const p = document.createElement('div'); p.id = 'picker'; $('#main').append(p); renderPicker();
}
document.addEventListener('mousedown', e => { const p = $('#picker'); if (p && !p.contains(e.target) && !e.target.closest('#bE')) p.remove(); });
addEventListener('keydown', e => { if (e.key === 'Escape') { const p = $('#picker'); p && p.remove(); document.querySelectorAll('.overlay').forEach(x => x.remove()); } });
function renderPicker() {
  const p = $('#picker'); if (!p) return;
  p.innerHTML = `<div class="pk-tabs">${[['emoji', '😊 Emojis'], ['gif', '🎞 GIF'], ['stk', '🏷 Stickers'], ['mine', '⭐ Mes emojis'], ['game', '🎮 Jeux']].map(([k, l]) => `<button data-k="${k}" class="${pickTab === k ? 'sel' : ''}">${l}</button>`).join('')}</div><div class="pk-body" id="pkb"></div>`;
  p.querySelector('.pk-tabs').onclick = e => { const b = e.target.closest('button'); if (b) { pickTab = b.dataset.k; renderPicker(); } };
  if (pickTab === 'emoji') pkEmoji(); else if (pickTab === 'gif') pkGif(); else if (pickTab === 'stk') pkStk(); else if (pickTab === 'game') pkGame(); else pkMine();
}
function insertText(t) {
  const i = $('#inp'); if (!i) return;
  const s = i.selectionStart, e = i.selectionEnd;
  i.value = i.value.slice(0, s) + t + i.value.slice(e);
  i.selectionStart = i.selectionEnd = s + t.length; i.focus(); i.dispatchEvent(new Event('input'));
}
function pkEmoji() {
  const body = $('#pkb'), recent = store.get('recentEmoji', []);
  const cats = [['🕘', 'Récents', recent], ...EMO_CATS];
  const ct = cats.find(c => c[0] === emojiCat) || cats[1];
  body.innerHTML = `<div class="pk-cats">${cats.map(c => `<button data-c="${c[0]}" title="${c[1]}" class="${c[0] === ct[0] ? 'sel' : ''}">${c[0]}</button>`).join('')}</div>
  <div class="pk-grid">${ct[2].length ? ct[2].map(e => `<button data-e="${e}">${e}</button>`).join('') : '<div class="empty-s" style="grid-column:1/-1">Rien ici pour l’instant</div>'}</div>`;
  body.querySelector('.pk-cats').onclick = e => { const b = e.target.closest('button'); if (b) { emojiCat = b.dataset.c; pkEmoji(); } };
  body.querySelector('.pk-grid').onclick = e => {
    const b = e.target.closest('button'); if (!b || !b.dataset.e) return;
    insertText(b.dataset.e);
    store.set('recentEmoji', [b.dataset.e, ...recent.filter(x => x !== b.dataset.e)].slice(0, 32));
  };
}
function pkMine() {
  const body = $('#pkb'), names = Object.keys(myEmojis);
  body.innerHTML = `<div class="pk-bar"><button class="btn sm primary" id="mk">＋ Créer un emoji</button><span>Clic droit : supprimer</span></div>
  <div class="pk-grid">${names.length ? names.map(n => `<button data-n="${n}" title=":${n}:"><img class="cem2" src="${esc(myEmojis[n])}"></button>`).join('') : '<div class="empty-s" style="grid-column:1/-1">Aucun emoji perso.<br>Crée-en un à partir d’une image ou d’un GIF.</div>'}</div>`;
  body.querySelector('#mk').onclick = openEmojiMaker;
  const g = body.querySelector('.pk-grid');
  g.onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.n) insertText(':' + b.dataset.n + ':'); };
  g.oncontextmenu = e => {
    const b = e.target.closest('button'); if (!b || !b.dataset.n) return; e.preventDefault();
    if (confirm(`Supprimer l’emoji :${b.dataset.n}: ?`)) { delete myEmojis[b.dataset.n]; store.set('emojis', myEmojis); pkMine(); }
  };
}
function imgPng(file, s) {
  return new Promise((res, rej) => {
    const rd = new FileReader();
    rd.onload = () => {
      const im = new Image();
      im.onload = () => {
        const cv = document.createElement('canvas'); cv.width = cv.height = s;
        const x = cv.getContext('2d'), k = Math.min(s / im.width, s / im.height), w = im.width * k, h = im.height * k;
        x.drawImage(im, (s - w) / 2, (s - h) / 2, w, h); res(cv.toDataURL('image/png'));
      };
      im.onerror = rej; im.src = rd.result;
    };
    rd.onerror = rej; rd.readAsDataURL(file);
  });
}
const readDataURL = f => new Promise((res, rej) => { const rd = new FileReader(); rd.onload = () => res(rd.result); rd.onerror = rej; rd.readAsDataURL(f); });
function openEmojiMaker() {
  let data = null;
  modal(`<div class="mh"><h3>Créer un emoji</h3></div><div class="mb">
  <div class="note">Choisis une image (PNG, JPG, GIF…). Elle est réduite en 64×64 ; un GIF léger (80 Ko max) reste animé. Tes contacts le verront dans tes messages.</div>
  <div class="row" style="margin-bottom:12px"><button class="btn" id="ef">🖼 Choisir une image</button><div id="ep" style="width:64px;height:64px;border-radius:12px;background:var(--panel2);display:grid;place-items:center;overflow:hidden">?</div></div>
  <div class="fld"><label>Nom (lettres minuscules, chiffres, _)</label><input id="en" maxlength="20" placeholder="ex : chat_content"></div>
  <button class="btn primary wide" id="ok">Ajouter</button></div>`, (m, close) => {
    const q = s => m.querySelector(s);
    q('#ef').onclick = () => {
      const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*';
      i.onchange = async () => {
        const f = i.files[0]; if (!f) return;
        try { data = (f.type === 'image/gif' && f.size <= 80 * 1024) ? await readDataURL(f) : await imgPng(f, 64); }
        catch { return toast('Image illisible'); }
        q('#ep').innerHTML = `<img src="${esc(data)}" style="width:64px;height:64px;object-fit:contain">`;
        if (!q('#en').value) q('#en').value = f.name.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 20);
      };
      i.click();
    };
    q('#ok').onclick = () => {
      const n = q('#en').value.trim().toLowerCase();
      if (!data) return toast('Choisis une image');
      if (!NAME_RE.test(n)) return toast('Nom invalide (2 à 20 caractères : a-z, 0-9, _)');
      if (!okEmoji(data)) return toast('Image trop lourde');
      if (!myEmojis[n] && Object.keys(myEmojis).length >= 100) return toast('100 emojis maximum');
      myEmojis[n] = data; store.set('emojis', myEmojis); close(); toast(`Emoji :${n}: ajouté`);
      if ($('#picker')) { pickTab = 'mine'; renderPicker(); }
    };
  });
}
// GIF via ton relais privé (giphy-worker.js, hébergé gratuitement) : la clé GIPHY reste sur le relais, jamais dans l'appli.
// Colle ici l'adresse du relais, par exemple 'https://gif-roxy.ton-compte.workers.dev'. Vide = chacun saisit sa propre clé.
const GIF_PROXY = '';
// Clé GIPHY intégrée : tous les utilisateurs de l'appli l'utilisent, sans rien saisir. Vide = chacun saisit la sienne.
const GIF_KEY = 'ibOUwpxudZegzujh9WCTiAz5KGY74O9s';
function pkGif() {
  const body = $('#pkb'), key = GIF_PROXY ? 'relais' : (GIF_KEY || store.get('giphyKey', ''));
  if (!key) {
    body.innerHTML = `<div class="pk-key"><div class="note">Les GIF viennent de la bibliothèque <b>GIPHY</b> (des millions de GIF). Il faut une clé API gratuite : crée un compte développeur, « Create an App », choisis « API », puis colle la clé ici (une seule fois).</div>
    <div class="row" style="flex-wrap:nowrap"><input id="gk" placeholder="Clé API GIPHY"><button class="btn sm primary" id="gks">Valider</button></div>
    <button class="btn sm" id="gget">Obtenir une clé gratuite ↗</button><button class="btn sm" id="gup">📁 Envoyer un GIF depuis mon PC</button></div>`;
    body.querySelector('#gget').onclick = () => rbIpc.invoke('open-url', 'https://developers.giphy.com/dashboard/');
    body.querySelector('#gks').onclick = () => { const k = body.querySelector('#gk').value.trim(); if (!/^[A-Za-z0-9]{16,64}$/.test(k)) return toast('Clé invalide'); store.set('giphyKey', k); pkGif(); };
    body.querySelector('#gup').onclick = uploadGif;
    return;
  }
  body.innerHTML = `<div class="pk-bar"><input id="gq" placeholder="Rechercher un GIF…" value="${esc(gifQ)}"><button class="btn sm" id="gup" title="Envoyer un GIF depuis mon PC">📁</button></div>
  <div class="gifg" id="gg"></div><div class="pk-foot"><span>Powered by GIPHY</span>${GIF_PROXY || GIF_KEY ? '' : '<a id="gkc">changer la clé</a>'}</div>`;
  body.querySelector('#gup').onclick = uploadGif;
  const gkc = body.querySelector('#gkc'); if (gkc) gkc.onclick = () => { localStorage.removeItem('giphyKey'); pkGif(); };
  body.querySelector('#gq').oninput = e => { clearTimeout(gifTimer); gifTimer = setTimeout(() => { gifQ = e.target.value.trim(); gifLoad(true); }, 400); };
  const g = body.querySelector('#gg');
  g.onscroll = () => { if (g.scrollTop + g.clientHeight > g.scrollHeight - 100) gifLoad(); };
  g.onclick = e => { const i = e.target.closest('img'); if (i && i.dataset.u) { const u = i.dataset.u; const p = $('#picker'); if (dispatchMsg('', u)) p && p.remove(); } };
  gifLoad(true);
}
async function gifLoad(reset) {
  const g = $('#gg'), key = GIF_PROXY ? 'relais' : (GIF_KEY || store.get('giphyKey', '')); if (!g) return;
  if (reset) { gifOff = 0; gifEnd = false; g.innerHTML = ''; }
  if (gifLoading || gifEnd) return;
  gifLoading = true;
  try {
    const base = GIF_PROXY ? `${GIF_PROXY.replace(/\/+$/, '')}/${gifQ ? 'search?q=' + encodeURIComponent(gifQ) + '&lang=fr&' : 'trending?'}`
      : gifQ ? `https://api.giphy.com/v1/gifs/search?q=${encodeURIComponent(gifQ)}&lang=fr&` : 'https://api.giphy.com/v1/gifs/trending?';
    const r = await fetch(`${base}${GIF_PROXY ? '' : 'api_key=' + encodeURIComponent(key) + '&'}limit=24&offset=${gifOff}&rating=pg-13`);
    if (!r.ok) throw new Error(r.status === 401 || r.status === 403 ? 'clé refusée' : 'HTTP ' + r.status);
    const items = (await r.json()).data || [];
    if (items.length < 24) gifEnd = true;
    gifOff += items.length;
    if (!$('#gg')) return;
    g.insertAdjacentHTML('beforeend', items.map(it => {
      const im = it.images || {}, sm = (im.fixed_width_small || im.fixed_width || {}).url, full = (im.fixed_width || {}).url;
      return cleanGif(sm) && cleanGif(full) ? `<img src="${esc(sm)}" data-u="${esc(full)}" loading="lazy">` : '';
    }).join(''));
    if (!g.children.length) g.innerHTML = '<div class="empty-s">Aucun résultat</div>';
  } catch (e) {
    if ($('#gg')) $('#gg').insertAdjacentHTML('beforeend', `<div class="empty-s">Erreur GIPHY (${esc(e.message)}).<br>Vérifie ta connexion ou ta clé.</div>`);
    gifEnd = true;
  }
  gifLoading = false;
}
function uploadGif() {
  const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/gif';
  i.onchange = async () => {
    const f = i.files[0]; if (!f) return;
    if (f.size > 1.4 * 1024 * 1024) return toast('GIF trop lourd (1,4 Mo maximum)');
    const d = await readDataURL(f);
    const p = $('#picker'); if (dispatchMsg('', d)) p && p.remove();
  };
  i.click();
}

