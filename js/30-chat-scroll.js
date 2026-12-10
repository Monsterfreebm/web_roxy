/* ---------- défilement du chat ----------
   • tu es près du bas (ou c'est toi qui envoies) : le chat reste collé au dernier message, même quand
     une image, un GIF, un sticker, une vidéo ou une carte de transfert finit de se charger ;
   • tu es remonté loin : le chat ne bouge pas et un bouton « Redescendre au plus récent » apparaît. */
const SC_END = 24, SC_FAR = 360;   // SC_END : distance du bas à laquelle le chat se recolle
let chatStick = true, chatAway = 0, chatMo = null, chatLock = 0, chatUser = false, chatTop = 0;
// la position a-t-elle été remontée depuis la dernière fois ? (barre de défilement, clavier…)
const scWentUp = b => b.scrollTop < chatTop - 1 && scDist(b) > 2;
const scDist = b => b.scrollHeight - b.scrollTop - b.clientHeight;
function chatEnd(smooth) { const b = $('#msgs'); if (b) b.scrollTo({ top: b.scrollHeight, behavior: smooth ? 'smooth' : 'auto' }); }
// à l'ouverture d'une discussion : on reste collé en bas pendant que tout se met en place
// (images, GIF, vidéos, polices…), jusqu'à ce que tu fasses défiler toi-même
const chatPinned = () => chatStick || (Date.now() < chatLock && !chatUser);
function chatOpened() {
  const b = $('#msgs'); if (!b) return;
  markGroups();
  chatStick = true; chatAway = 0; chatUser = false; chatLock = Date.now() + 2500;
  b.scrollTop = b.scrollHeight;
  requestAnimationFrame(() => { if (chatPinned()) b.scrollTop = b.scrollHeight; });
  for (const t of [50, 150, 350, 700, 1200, 2000]) setTimeout(() => { const x = $('#msgs'); if (x === b && chatPinned()) { x.scrollTop = x.scrollHeight; paintJump(); } }, t);
}
function paintJump() {
  const b = $('#msgs'), j = $('#jump'); if (!b || !j) return;
  j.classList.toggle('on', scDist(b) > SC_FAR);
  j.classList.toggle('has', !!chatAway);
  j.querySelector('.jn').textContent = chatAway ? chatAway + (chatAway > 1 ? ' nouveaux' : ' nouveau') : '';
  const cmp = $('.cmp'), mn = $('#main');
  if (cmp && mn) j.style.bottom = Math.max(70, Math.round(mn.getBoundingClientRect().bottom - cmp.getBoundingClientRect().top + 12)) + 'px';
}
function chatArrive(r) {
  const b = $('#msgs'); if (!b) return;
  if (r.me || chatStick) {
    chatStick = true; chatAway = 0; chatUser = false; b.scrollTop = b.scrollHeight;
    requestAnimationFrame(() => { if (chatStick) b.scrollTop = b.scrollHeight; paintJump(); });
  } else if (!r.me && !r.sys) chatAway++;
  paintJump();
}
function bindChatScroll() {
  const b = $('#msgs'), mn = $('#main'); if (!b || !mn) return;
  chatStick = true; chatAway = 0; chatTop = 0;
  if (chatMo) chatMo.disconnect();
  for (const ev of ['wheel', 'touchstart', 'keydown']) b.addEventListener(ev, () => { chatUser = true; }, { passive: true });
  // molette vers le haut : on décroche tout de suite, avant qu'un chargement puisse ramener en bas
  b.addEventListener('wheel', e => { if (e.deltaY < 0 && b.scrollTop > 0) chatStick = false; }, { passive: true });
  b.addEventListener('pointerdown', e => { if (e.target === b) chatUser = true; });   // barre de défilement
  mn.insertAdjacentHTML('beforeend', '<button id="jump" type="button" title="Redescendre au plus récent"><span class="jar">↓</span><span class="jt">Redescendre au plus récent</span><span class="jn"></span></button>');
  $('#jump').onclick = () => { chatStick = true; chatAway = 0; chatEnd(true); paintJump(); };
  b.addEventListener('scroll', () => {
    if (Date.now() < chatLock && !chatUser) { chatStick = true; b.scrollTop = b.scrollHeight; chatTop = b.scrollTop; paintJump(); return; }
    const up = scWentUp(b), down = b.scrollTop > chatTop;
    chatTop = b.scrollTop;
    if (up) chatStick = false;                                    // tu remontes : le chat ne te retient plus
    else if (down && scDist(b) < SC_END) chatStick = true;        // tu es revenu tout en bas : il se recolle
    if (chatStick) chatAway = 0; paintJump();
  }, { passive: true });
  const pin = () => {
    if (scWentUp(b) && !(Date.now() < chatLock && !chatUser)) chatStick = false;   // remontée pas encore signalée par « scroll »
    if (chatPinned()) { b.scrollTop = b.scrollHeight; chatTop = b.scrollTop; }
  };
  for (const ev of ['load', 'loadedmetadata', 'loadeddata', 'animationend', 'transitionend']) b.addEventListener(ev, pin, true);   // médias qui finissent de charger
  chatMo = new MutationObserver(() => { pin(); paintJump(); markGroupsSoon(); });                                     // cartes de transfert, aperçus, réactions
  chatMo.observe(b, { childList: true, subtree: true });
  paintJump();
}

/* ---------- messages regroupés : plusieurs messages d'affilée du même auteur (moins de 5 min) se resserrent ---------- */
let mgRaf = 0;
const markGroupsSoon = () => { if (!mgRaf) mgRaf = requestAnimationFrame(() => { mgRaf = 0; markGroups(); }); };
function markGroups() {
  const box = $('#msgs'); if (!box || !cur) return;
  const byId = new Map((msgs[cur] || []).map(r => [r.id, r]));
  const els = [...box.querySelectorAll('.m[data-mid]')];
  const same = (a, b) => a && b && !a.sys && !b.sys && a.kind !== 'tr' && b.kind !== 'tr' && !!a.me === !!b.me && (a.from || '') === (b.from || '')
    && Math.abs(b.ts - a.ts) < 300000 && new Date(a.ts).toDateString() === new Date(b.ts).toDateString();
  let prev = null, prevEl = null;
  for (const el of els) {
    const r = byId.get(el.dataset.mid), g = same(prev, r);
    el.classList.toggle('gcont', g);
    if (prevEl) prevEl.classList.toggle('gnext', g);
    prev = r; prevEl = el;
  }
  if (prevEl) prevEl.classList.remove('gnext');
}
