/* ---------- aperçus de liens : YouTube, Vimeo, vidéos / sons / images / GIF directs, GIPHY ----------
   ui.linkPrev : 'click' (défaut : vignette puis lecteur au clic), 'auto' (chargé à la réception), 'off'. */
const URL_RE = /https?:\/\/[^\s<>"'`]+/gi;
const YT_ID = /^[\w-]{11}$/;
function ytStart(u) {
  const t = u.searchParams.get('t') || u.searchParams.get('start'); if (!t) return 0;
  if (/^\d+$/.test(t)) return +t;
  const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(t);
  return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0;
}
function parseEmbed(raw) {
  let u; try { u = new URL(raw.replace(/[).,;!?]+$/, '')); } catch { return null; }
  if (u.protocol !== 'https:') return null;
  const h = u.hostname.toLowerCase().replace(/^(www|m|music)\./, ''), p = u.pathname; let m, id = null;
  if (h === 'youtu.be') id = p.slice(1).split('/')[0];
  else if (h === 'youtube.com' || h === 'yout-ube.com' || h === 'youtube-nocookie.com') {
    if (p === '/watch') id = u.searchParams.get('v');
    else if ((m = /^\/(shorts|embed|live|v)\/([\w-]{11})/.exec(p))) id = m[2];
  }
  if (id && YT_ID.test(id)) return { kind: 'yt', id, start: ytStart(u), short: p.startsWith('/shorts') };
  if (h === 'vimeo.com' && (m = /^\/(\d{5,12})(?:\/|$)/.exec(p))) return { kind: 'vm', id: m[1] };
  if (h === 'giphy.com' && (m = /\/gifs\/(?:[^/]*-)?([A-Za-z0-9]+)$/.exec(p))) return { kind: 'img', src: `https://media.giphy.com/media/${m[1]}/giphy.gif`, name: 'GIF GIPHY' };
  const name = decodeURIComponent(p.split('/').pop() || '');
  if (/\.(mp4|m4v|webm|mov|ogv)$/i.test(p)) return { kind: 'video', src: u.href, name, host: h };
  if (/\.(mp3|wav|ogg|oga|opus|m4a|aac|flac)$/i.test(p)) return { kind: 'audio', src: u.href, name, host: h };
  if (/\.(gif|png|jpe?g|webp|avif)$/i.test(p)) return { kind: 'img', src: u.href, name, host: h };
  return null;
}
const embSrc = e => e.kind === 'yt' ? `https://www.youtube-nocookie.com/embed/${e.id}?rel=0&modestbranding=1${e.start ? '&start=' + e.start : ''}`
  : e.kind === 'vm' ? `https://player.vimeo.com/video/${e.id}` : e.src;
const FRAME_ATTR = 'allow="fullscreen; picture-in-picture; encrypted-media" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-presentation"';
const EFS_BTN = '<button type="button" class="efsb" data-efs title="Plein écran">⛶</button>';
function embLive(kind, src, play) {
  const s = esc(src);
  if (kind === 'yt' || kind === 'vm') return `<iframe src="${esc(play ? src + (src.includes('?') ? '&' : '?') + 'autoplay=1' : src)}" ${FRAME_ATTR}></iframe>${EFS_BTN}`;
  if (kind === 'video') return `<video class="embv" controls ${play ? 'autoplay' : ''} preload="metadata" src="${s}"></video>${EFS_BTN}`;
  if (kind === 'audio') return `<audio class="embv" controls ${play ? 'autoplay' : ''} preload="metadata" src="${s}"></audio>`;
  return `<img class="embimg" src="${s}" loading="lazy" draggable="false">`;
}
// lecture YouTube (ui.ytPlay) : 'hyphen' (défaut : yout-ube.com dans l’application), 'app' (lecteur YouTube intégré), 'youtube' (navigateur)
const ytMode = () => ui.ytPlay === 'app' || ui.ytPlay === 'youtube' ? ui.ytPlay : 'hyphen';
const ytHyphen = e => `https://www.yout-ube.com/watch?v=${e.id}${e.start ? '&t=' + e.start : ''}`;
const ytWeb = e => `https://www.youtube.com/watch?v=${e.id}${e.start ? '&t=' + e.start : ''}`;
const ytOf = u => { const e = parseEmbed(u.replace(/^http:/i, 'https:')); return e && e.kind === 'yt' ? e : null; };
function linkTarget(u) {   // adresse ouverte dans le navigateur (choix « youtube.com »)
  const e = ytMode() === 'youtube' && ytOf(u);
  return e ? ytWeb(e) : u;
}
function ytHTML(e, mode) {
  const sz = ` yt${e.short ? ' short' : ''}`, th = `<img class="embth" src="https://i.ytimg.com/vi/${e.id}/hqdefault.jpg" loading="lazy" draggable="false">`;
  const card = label => `<div class="embcard"><span class="embplay">▶</span><span class="embl">${label}</span></div>`;
  if (ytMode() === 'youtube') {
    const to = esc(ytWeb(e));
    return `<div class="emb fac${sz}" data-yt="${e.id}" data-open="${to}" role="link" tabindex="0" title="Ouvrir dans le navigateur : ${to}">${th}${card('youtube.com ↗')}</div>`;
  }
  const hy = ytMode() === 'hyphen', src = esc(hy ? ytHyphen(e) : embSrc(e));
  const alt = hy ? `<button type="button" class="ytalt" data-alt="${esc(embSrc(e))}">La vidéo ne s’affiche pas ? Utiliser le lecteur YouTube</button>` : '';
  if (mode === 'auto') return `<div class="emb${sz}" data-yt="${e.id}">${embLive('yt', hy ? ytHyphen(e) : embSrc(e))}</div>${alt}`;
  return `<div class="emb fac${sz}" data-yt="${e.id}" data-act="embplay" data-k="yt" data-src="${src}" title="Cliquer pour lire">${th}${card(hy ? 'yout-ube.com' : 'YouTube')}</div>${alt}`;
}
function playInApp(link, e) {   // clic sur un lien YouTube : la vidéo se lit dans un 2e message sous le message
  const row = link.closest('.m'); if (!row) return;
  const rows = row.dataset.mid ? [...document.querySelectorAll('#msgs [data-mid="' + row.dataset.mid + '"]')] : [row];
  let box = null; for (const r of rows) box = box || r.querySelector(`.emb[data-yt="${e.id}"]`);
  if (!box) {
    const last = rows[rows.length - 1];
    last.insertAdjacentHTML('afterend', `<div class="${row.className.replace(/\s*\b(in|flash|gcont|gnext)\b/g, '')} emb2" data-mid="${esc(row.dataset.mid || '')}"><div class="b gifb embb">${ytHTML(e, 'click')}</div></div>`);
    box = last.nextElementSibling.querySelector(`.emb[data-yt="${e.id}"]`);
  }
  if (box.classList.contains('fac')) box.click();
  box.scrollIntoView({ block: 'nearest' });
}
document.addEventListener('click', ev => {
  const b = ev.target.closest('.ytalt'); if (!b) return;
  ev.preventDefault(); ev.stopPropagation();
  const box = b.previousElementSibling, src = b.dataset.alt || '';
  if (!box || !/^https:\/\/www\.youtube-nocookie\.com\/embed\//.test(src)) return;
  box.classList.remove('fac'); box.removeAttribute('data-act'); box.innerHTML = embLive('yt', src, true); b.remove();
}, true);
function embHTML(e, mode) {
  if (e.kind === 'yt') return ytHTML(e, mode);
  const src = embSrc(e), sz = e.kind === 'yt' || e.kind === 'vm' ? ` ${e.kind}${e.short ? ' short' : ''}` : '';
  if (mode === 'auto') return `<div class="emb${sz}">${embLive(e.kind, src)}</div>`;
  const ico = { yt: '▶', vm: '▶', video: '🎬', audio: '🎵', img: '🖼' }[e.kind];
  const label = e.kind === 'yt' ? 'YouTube' : e.kind === 'vm' ? 'Vimeo' : esc((e.name || '') + (e.host ? ' · ' + e.host : ''));
  const th = e.kind === 'yt' ? `<img class="embth" src="https://i.ytimg.com/vi/${e.id}/hqdefault.jpg" loading="lazy" draggable="false">` : '';
  return `<div class="emb fac${sz}" data-act="embplay" data-k="${e.kind}" data-src="${esc(src)}" title="Cliquer pour lire">${th}<div class="embcard"><span class="embplay">${ico}</span><span class="embl">${label}</span></div></div>`;
}
// → { html } ou null : les aperçus sont placés sous le message, qui garde ses liens
function embedsOf(text) {
  const mode = ui.linkPrev || 'click', web = ui.webPrev === true; if (mode === 'off' && !web) return null;
  let html = '', n = 0;
  // pas d'aperçu pour un lien masqué (||spoiler||) ou écrit comme du code
  for (const u of (ui.md ? text.replace(/\|\|.+?\|\||`[^`\n]+`/g, ' ') : text).match(URL_RE) || []) {
    if (n >= 3) break;
    const e = parseEmbed(u);
    if (e) { if (mode !== 'off') { html += embHTML(e, mode); n++; } continue; }
    const w = web && webTarget(u);
    if (w) { html += webHTML(w); n++; }
  }
  return n ? { html } : null;
}
// clic sur une vignette : le lecteur remplace la vignette (hôtes et schéma revérifiés)
document.addEventListener('click', ev => {
  const f = ev.target.closest('.emb.fac'); if (!f) return;
  ev.preventDefault(); ev.stopPropagation();
  if (f.dataset.open) return openLink(f.dataset.open);
  const k = f.dataset.k, src = f.dataset.src || '';
  if (!/^https:\/\//.test(src)) return;
  if ((k === 'yt' || k === 'vm') && !/^https:\/\/(www\.youtube-nocookie\.com\/embed\/|www\.yout-ube\.com\/watch\?v=|player\.vimeo\.com\/video\/)/.test(src)) return;
  f.classList.remove('fac'); f.removeAttribute('data-act'); f.innerHTML = embLive(k, src, true);
}, true);
// média distant illisible : message discret à la place
document.addEventListener('error', ev => {
  const t = ev.target; if (!t || !t.matches || !t.matches('.emb video,.emb audio,.emb img.embimg')) return;
  (t.closest('.emb') || t).replaceWith(Object.assign(document.createElement('div'), { className: 'mgone', textContent: 'Lecture impossible (lien expiré, hôte injoignable ou format non pris en charge)' }));
}, true);

/* ----- sites et produits (option ui.webPrev) : titre et image, chargés quand la carte est visible ----- */
function webTarget(raw) {
  let u; try { u = new URL(raw.replace(/[).,;!?]+$/, '')); } catch { return null; }
  if (!/^https?:$/.test(u.protocol)) return null;
  if (/\.(gif|png|jpe?g|webp|avif|bmp|mp3|wav|ogg|oga|opus|m4a|aac|flac|weba|mp4|m4v|webm|mov|ogv)$/i.test(u.pathname) || /(^|\.)giphy\.com$/i.test(u.hostname)) return null;
  u.protocol = 'https:';
  return u;
}
const webHTML = u => `<div class="emb embweb" data-url="${esc(u.href)}" title="Ouvrir dans le navigateur : ${esc(u.href)}" role="link" tabindex="0"><div class="ew-t"><small>${esc(u.hostname.replace(/^www\./, ''))}</small><b>Chargement de l’aperçu…</b></div></div>`;
function webOpen(ev) {
  const c = ev.target.closest && ev.target.closest('.embweb'); if (!c || (ev.type === 'keydown' && ev.key !== 'Enter')) return;
  ev.preventDefault(); ev.stopPropagation(); openLink(c.dataset.url);
}
const openLink = u => rbIpc.invoke('open-link', linkTarget(u)).then(r => { if (r === false) toast('Adresse non ouverte (locale ou non autorisée)'); }).catch(() => toast('Impossible d’ouvrir le lien'));
function linkClick(ev) {
  const a = ev.target.closest && ev.target.closest('.lnk'); if (!a || (ev.type === 'keydown' && ev.key !== 'Enter')) return;
  if (a.closest('.sp:not(.rev)')) return;   // spoiler : le premier clic le révèle
  if (String(getSelection())) return;      // sélection de texte en cours
  ev.preventDefault(); ev.stopPropagation();
  const yt = ytMode() !== 'youtube' && ytOf(a.dataset.url);
  if (yt) playInApp(a, yt); else openLink(a.dataset.url);
}
document.addEventListener('keydown', ev => { const f = ev.key === 'Enter' && ev.target.closest && ev.target.closest('.emb[data-open]'); if (f) openLink(f.dataset.open); }, true);
document.addEventListener('click', linkClick, true);
document.addEventListener('keydown', linkClick, true);
document.addEventListener('click', webOpen, true);
document.addEventListener('keydown', webOpen, true);
const webCache = new Map();
function webMeta(url) {
  if (!webCache.has(url)) {
    if (webCache.size >= 200) webCache.delete(webCache.keys().next().value);
    webCache.set(url, rbIpc.invoke('link-meta', url).catch(() => null).then(d => { if (!d) setTimeout(() => webCache.delete(url), 60000); return d; }));
  }
  return webCache.get(url);
}
async function webFill(el) {
  const d = await webMeta(el.dataset.url);
  if (!el.isConnected) return;
  const t = el.querySelector('b');
  if (!d) { t.textContent = 'Aperçu indisponible pour ce site'; return; }
  t.textContent = d.title || d.site;
  el.querySelector('small').textContent = d.site;
  if (d.image && /^https:\/\//.test(d.image)) {
    const i = new Image(); i.className = 'ew-img'; i.alt = ''; i.referrerPolicy = 'no-referrer'; i.draggable = false;
    i.onerror = () => i.remove(); i.src = d.image; el.prepend(i);
  }
}
const webIO = new IntersectionObserver(list => { for (const e of list) if (e.isIntersecting) { webIO.unobserve(e.target); webFill(e.target); } });
new MutationObserver(list => {
  for (const m of list) m.addedNodes.forEach(n => {
    if (n.nodeType !== 1) return;
    if (n.matches('.embweb')) webIO.observe(n);
    n.querySelectorAll('.embweb').forEach(x => webIO.observe(x));
  });
}).observe(document.body, { childList: true, subtree: true });

/* ----- plein écran des vidéos (YouTube, Vimeo, vidéos directes) -----
   1) plein écran natif de la fenêtre si Electron l'autorise ; 2) sinon le lecteur couvre toute la fenêtre (sous la barre de titre).
   Les parents qui créent un « bloc de positionnement » (transform, filter, backdrop-filter…) sont neutralisés le temps du plein écran. */
(() => {
  const st = document.createElement('style');
  st.textContent = `.emb{position:relative}.efsb{position:absolute;top:6px;right:6px;z-index:3;width:30px;height:30px;border:0;border-radius:8px;background:rgba(0,0,0,.6);color:#fff;font-size:16px;line-height:1;cursor:pointer;opacity:0;transition:opacity .15s}
.emb:hover .efsb,.emb.efs .efsb,.efsb:focus-visible{opacity:1}
.emb.efs{position:fixed!important;left:0;right:0;bottom:0;top:var(--efs-top,34px);z-index:9000;width:auto!important;height:auto!important;max-width:none!important;max-height:none!important;aspect-ratio:auto!important;margin:0!important;border-radius:0!important;background:#000}
.emb.efs iframe,.emb.efs video{width:100%;height:100%;border:0}`;
  document.head.append(st);
  let cur = null, saved = [];
  const needsFree = cs => cs.transform !== 'none' || cs.filter !== 'none' || (cs.backdropFilter && cs.backdropFilter !== 'none') || cs.perspective !== 'none' || /layout|paint|strict|content/.test(cs.contain) || /transform|filter|perspective/.test(cs.willChange);
  function free(box) {
    saved = [];
    for (let p = box.parentElement; p && p !== document.documentElement; p = p.parentElement) {
      if (!needsFree(getComputedStyle(p))) continue;
      saved.push([p, p.getAttribute('style')]);
      for (const k of ['transform', 'filter', 'backdrop-filter', 'perspective', 'contain', 'will-change']) p.style.setProperty(k, k === 'contain' || k === 'will-change' ? (k === 'contain' ? 'none' : 'auto') : 'none', 'important');
    }
  }
  function exit() {
    if (!cur) return;
    const b = cur; cur = null;
    b.classList.remove('efs'); b.style.removeProperty('--efs-top');
    const bt = b.querySelector('.efsb'); if (bt) bt.textContent = '⛶';
    for (const [p, s] of saved) { if (s === null) p.removeAttribute('style'); else p.setAttribute('style', s); }
    saved = [];
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }
  function enter(box) {
    exit(); cur = box;
    const w = $('#wMin'), top = w ? Math.round(w.getBoundingClientRect().bottom + 6) : 34;
    box.style.setProperty('--efs-top', top + 'px');
    free(box); box.classList.add('efs');
    const bt = box.querySelector('.efsb'); if (bt) bt.textContent = '✕';
    try { const r = box.requestFullscreen && box.requestFullscreen(); if (r && r.then) r.then(() => { box._nat = true; }, () => {}); } catch {}
  }
  document.addEventListener('click', ev => {
    const b = ev.target.closest && ev.target.closest('[data-efs]'); if (!b) return;
    ev.preventDefault(); ev.stopPropagation();
    const box = b.closest('.emb'); if (!box) return;
    box.classList.contains('efs') ? exit() : enter(box);
  }, true);
  document.addEventListener('fullscreenchange', () => { if (cur && cur._nat && !document.fullscreenElement) { cur._nat = false; exit(); } });   // Échap en plein écran natif : on sort aussi du mode fenêtre
  addEventListener('keydown', e => { if (e.key === 'Escape' && cur) { e.stopPropagation(); exit(); } }, true);
})();

// aperçu = 2e message : sa largeur suit l'espace disponible (et non celle du texte au-dessus)
(() => { const st = document.createElement('style'); st.textContent = '.m.emb2 .b.embb{width:min(440px,100%);max-width:100%;box-sizing:border-box}.m.emb2 .embb .emb,.m.emb2 .embb .emb video,.m.emb2 .embb .emb iframe,.m.emb2 .embb .embimg{max-width:100%}'; document.head.append(st); })();
