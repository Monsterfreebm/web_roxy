/* ---------- mini-jeux à deux (discussion privée ou groupe) ----------
   Jeux : Morpion, Puissance 4, Othello, Pierre-feuille-ciseaux, Jeu de Nim.
   Une partie est un « message » : une carte jouable (plein écran possible). Seuls les coups circulent (chiffrés comme les messages) ;
   chaque côté rejoue la partie et vérifie chaque coup. Dans un groupe, la partie ne concerne que 2 membres (les autres ne la voient pas).
   Protocole : gnew (invitation) → gans (accepté / refusé) → gmove… ; gquit (abandon ou invitation annulée). Revanche = nouvelle invitation. */
const GM_PEND_MAX = 3;
const RPS_I = ['✊', '✋', '✌️'], NIM0 = 15;
/* ----- règles : chaque jeu rejoue la liste de coups et renvoie un état ----- */
const TTT_L = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const REV_D = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
function revFlips(b, i, p) {
  if (b[i] >= 0) return [];
  const r = i >> 3, c = i & 7, out = [];
  for (const [dr, dc] of REV_D) {
    const t = []; let rr = r + dr, cc = c + dc;
    while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === 1 - p) { t.push(rr * 8 + cc); rr += dr; cc += dc; }
    if (t.length && rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === p) out.push(...t);
  }
  return out;
}
const revHas = (b, p) => { for (let i = 0; i < 64; i++) if (revFlips(b, i, p).length) return true; return false; };
const GAMES = {
  ttt: {
    name: 'Morpion', ico: '❌⭕',
    state(mv) {
      const n = mv.length, b = Array(9).fill(-1);
      mv.forEach((c, i) => { if (Number.isInteger(c) && c >= 0 && c < 9) b[c] = i % 2; });
      for (const L of TTT_L) if (b[L[0]] >= 0 && b[L[0]] === b[L[1]] && b[L[1]] === b[L[2]]) return { b, turn: n % 2, over: true, winner: b[L[0]], line: L };
      return { b, turn: n % 2, over: n >= 9, winner: null, line: null };
    },
    valid: (st, m) => Number.isInteger(m) && m >= 0 && m < 9 && st.b[m] < 0,
    sym: i => `<b class="${i ? 'o' : 'x'}">${i ? '◯' : '✕'}</b>`,
    board(st, mine) {
      const win = new Set(st.line || []);
      return `<div class="gtt">${st.b.map((v, i) => `<button type="button" class="gcell${v === 0 ? ' x' : v === 1 ? ' o' : ''}${win.has(i) ? ' win' : ''}${v >= 0 || !mine ? ' dis' : ''}" data-gm="mv" data-m="${i}">${v === 0 ? '✕' : v === 1 ? '◯' : ''}</button>`).join('')}</div>`;
    }
  },
  c4: {
    name: 'Puissance 4', ico: '🔴🟡',
    state(mv) {
      const n = mv.length, g = Array(42).fill(-1), h = Array(7).fill(0);   // g[ligne * 7 + colonne], ligne 0 = en bas
      mv.forEach((c, i) => { if (Number.isInteger(c) && c >= 0 && c < 7 && h[c] < 6) g[h[c]++ * 7 + c] = i % 2; });
      for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) {
        const v = g[r * 7 + c]; if (v < 0) continue;
        for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
          const L = []; for (let k = 0; k < 4; k++) { const rr = r + dr * k, cc = c + dc * k; if (rr < 0 || rr > 5 || cc < 0 || cc > 6 || g[rr * 7 + cc] !== v) break; L.push(rr * 7 + cc); }
          if (L.length === 4) return { g, turn: n % 2, over: true, winner: v, line: L };
        }
      }
      return { g, turn: n % 2, over: n >= 42, winner: null, line: null };
    },
    valid: (st, m) => Number.isInteger(m) && m >= 0 && m < 7 && st.g[35 + m] < 0,
    sym: i => `<i class="dot p${i}"></i>`,
    board(st, mine) {
      const win = new Set(st.line || []); let cells = '';
      for (let r = 5; r >= 0; r--) for (let c = 0; c < 7; c++) { const i = r * 7 + c, v = st.g[i]; cells += `<div class="c4c${v >= 0 ? ' p' + v : ''}${win.has(i) ? ' win' : ''}${mine ? ' go' : ''}" data-gm="mv" data-m="${c}"></div>`; }
      return `<div class="c4">${cells}</div>`;
    }
  },
  rev: {
    name: 'Othello', ico: '⚫⚪',
    state(mv) {
      const b = Array(64).fill(-1); b[27] = 1; b[36] = 1; b[28] = 0; b[35] = 0;
      let p = 0;   // le joueur sans coup passe automatiquement son tour
      for (const m of mv) {
        if (p < 0 || !Number.isInteger(m) || m < 0 || m > 63) break;
        const f = revFlips(b, m, p); if (!f.length) break;
        b[m] = p; f.forEach(x => { b[x] = p; });
        p = revHas(b, 1 - p) ? 1 - p : revHas(b, p) ? p : -1;
      }
      const n = [b.filter(v => v === 0).length, b.filter(v => v === 1).length];
      if (p < 0) return { b, n, turn: 0, over: true, winner: n[0] === n[1] ? null : n[0] > n[1] ? 0 : 1 };
      return { b, n, turn: p, over: false, winner: null };
    },
    valid: (st, m) => Number.isInteger(m) && m >= 0 && m < 64 && revFlips(st.b, m, st.turn).length > 0,
    sym: i => `<i class="dot rd${i}"></i>`,
    score: (st, i) => st.n[i],
    board(st, mine) {
      const ok = new Set(); if (mine) for (let i = 0; i < 64; i++) if (revFlips(st.b, i, st.turn).length) ok.add(i);
      return `<div class="rv">${st.b.map((v, i) => `<div class="rvc${ok.has(i) ? ' go' : ''}" data-gm="mv" data-m="${i}">${v >= 0 ? `<i class="rvd rd${v}"></i>` : ''}</div>`).join('')}</div>`;
    }
  },
  rps: {
    name: 'Pierre-feuille-ciseaux', ico: '✊✋', simul: true,   // simultané : coup = joueur * 3 + choix (0 pierre, 1 feuille, 2 ciseaux) ; premier à 3 manches
    state(mv) {
      let cur = [null, null], w = [0, 0], last = null, over = false;
      for (const m of mv) {
        if (over || !Number.isInteger(m) || m < 0 || m > 5) continue;
        const pi = m >= 3 ? 1 : 0; if (cur[pi] !== null) continue;
        cur[pi] = m % 3;
        if (cur[0] !== null && cur[1] !== null) {
          const d = (cur[0] - cur[1] + 3) % 3, win = d === 0 ? null : d === 1 ? 0 : 1;
          if (win !== null) w[win]++;
          last = { c: cur, w: win }; cur = [null, null];
          if (w[0] >= 3 || w[1] >= 3) over = true;
        }
      }
      return { cur, w, last, over, winner: over ? (w[0] > w[1] ? 0 : 1) : null, can: [!over && cur[0] === null, !over && cur[1] === null] };
    },
    valid: (st, m) => Number.isInteger(m) && m >= 0 && m < 6 && st.can[m >= 3 ? 1 : 0],
    sym: () => '',
    score: (st, i) => st.w[i],
    board(st, mine, me) {
      const lr = st.last ? `<div class="rpsr">${RPS_I[st.last.c[me]]} <small>${st.last.w === null ? 'manche nulle' : st.last.w === me ? 'manche gagnée' : 'manche perdue'}</small> ${RPS_I[st.last.c[1 - me]]}</div>` : '<div class="rpsr"><small>Premier à 3 manches</small></div>';
      const mc = st.cur[me], oc = st.cur[1 - me];
      return `${lr}<div class="rpsb">${RPS_I.map((e, k) => `<button type="button" class="gcell${mc === k ? ' x' : ''}${mine ? '' : ' dis'}" data-gm="mv" data-m="${k}">${e}</button>`).join('')}</div>
        <div class="rpsr"><small>${st.over ? '' : mc === null ? 'Choisis ton coup' : 'Ton choix est fait'} · ${oc === null ? 'adversaire : il réfléchit…' : 'adversaire : il a joué ✔'}</small></div>`;
    }
  },
  nim: {
    name: 'Jeu de Nim', ico: '🔥',   // 15 allumettes, on en prend 1 à 3 ; celui qui prend la dernière perd
    state(mv) {
      let left = NIM0, n = 0;
      for (const m of mv) { if (left <= 0 || !Number.isInteger(m) || m < 1 || m > 3 || m > left) break; left -= m; n++; }
      return { left, turn: n % 2, over: left <= 0, winner: left <= 0 ? n % 2 : null };
    },
    valid: (st, m) => Number.isInteger(m) && m >= 1 && m <= 3 && m <= st.left,
    sym: () => '',
    board: (st, mine) => `<div class="nim">${'<i class="nst"></i>'.repeat(st.left)}</div><div class="rpsr"><small>${st.left} allumette${st.left > 1 ? 's' : ''} · celui qui prend la dernière perd</small></div>
      <div class="rpsb">${[1, 2, 3].map(k => `<button type="button" class="gcell${mine && k <= st.left ? '' : ' dis'}" data-gm="mv" data-m="${k}">−${k}</button>`).join('')}</div>`
  }
};
const gmCan = (G, st, pi) => pi >= 0 && !st.over && (G.simul ? st.can[pi] : st.turn === pi);
const gmFind = (key, id) => (msgs[key] || []).find(x => x.id === id && x.kind === 'game');
const gmOpp = rec => rec.players.find(p => p !== MYID) || rec.players[1];
const gsend = (key, rec, o) => sec(gmOpp(rec), groups[key] ? { ...o, gid: key } : o);
/* ----- affichage ----- */
function gmHTML(rec, key) {
  const G = GAMES[rec.game] || GAMES.ttt, me = rec.players.indexOf(MYID), opp = gmOpp(rec), stt = rec.status || 'play', on = nameOf(opp);
  const head = `<div class="gh"><b>${G.ico} ${esc(G.name)}</b><span>contre ${esc(on)}</span>${stt === 'play' ? '<button type="button" class="gbtn" data-gm="fs" title="Plein écran">⛶</button>' : ''}</div>`;
  const btn = (a, t, c = '') => `<button type="button" class="btn sm ${c}" data-gm="${a}">${t}</button>`;
  if (stt === 'invite') {
    const mineInv = rec.from === MYID;
    return `${head}<div class="gst">${mineInv ? `En attente de la réponse de ${esc(on)}…` : `${esc(on)} te défie ! 🎮`}</div><div class="grow">${mineInv ? btn('cancel', 'Annuler') : btn('acc', 'Accepter', 'primary') + btn('dec', 'Refuser')}</div>`;
  }
  if (stt === 'declined') return `${head}<div class="gst">${rec.by === MYID ? 'Tu as refusé la partie' : esc(on) + ' a refusé la partie'}</div>`;
  if (stt === 'cancelled') return `${head}<div class="gst">Invitation annulée</div>`;
  const st = G.state(rec.moves || []), quit = stt === 'quit', over = st.over || quit;
  const winner = quit ? 1 - rec.players.indexOf(rec.by) : st.winner, mine = !over && gmCan(G, st, me);
  const status = quit ? (rec.by === MYID ? 'Tu as abandonné' : esc(nameOf(rec.by)) + ' a abandonné : tu gagnes 🎉')
    : st.over ? (winner === null ? 'Égalité 🤝' : winner === me ? 'Tu as gagné 🎉' : esc(nameOf(rec.players[winner])) + ' a gagné')
    : G.simul ? (st.can[me] ? 'À toi de jouer' : 'En attente de ' + esc(on)) : (mine ? 'À toi de jouer' : 'Tour de ' + esc(nameOf(rec.players[st.turn])));
  const foot = [0, 1].map(i => `<span>${G.sym(i)} ${esc(nameOf(rec.players[i]))}${G.score ? ` <b>${G.score(st, i)}</b>` : ''}</span>`).join('');
  return `${head}<div class="gst">${status}</div>${G.board(st, mine, me)}<div class="gft">${foot}</div>
    ${over ? (rec.rematch ? '<div class="gst"><small>Revanche proposée…</small></div>' : `<div class="grow">${btn('again', 'Proposer une revanche', 'primary')}</div>`) : `<div class="grow">${btn('quit', 'Abandonner')}</div>`}`;
}
function gameCardHTML(rec, key) { return `<div class="m gm" data-mid="${esc(rec.id)}"><div class="gcard" data-gid="${esc(rec.id)}" data-cid="${esc(key)}">${gmHTML(rec, key)}</div></div>`; }
function gmRefresh(key, rec) {
  document.querySelectorAll(`.gcard[data-gid="${rec.id}"]`).forEach(el => { if (el.dataset.cid === key) el.innerHTML = gmHTML(rec, key); });
}
function gmAfter(key, rec, mine) {
  saveMsgs(key); gmRefresh(key, rec); renderContacts();
  const G = GAMES[rec.game], st = G.state(rec.moves || []), me = rec.players.indexOf(MYID);
  if (st.over) sfx(st.winner === me ? 'done' : st.winner === null ? 'recv' : 'err');
  else if (!mine) { sfx('recv'); if (key !== cur) msgAlert(key, groups[key] ? groups[key].name + ' · ' + nameOf(gmOpp(rec)) : nameOf(key), '🎮 À toi de jouer'); }
}
/* ----- actions locales ----- */
function gmPlay(key, rec, m) {
  if ((rec.status || 'play') !== 'play') return;
  const G = GAMES[rec.game], st = G.state(rec.moves || []), me = rec.players.indexOf(MYID);
  if (st.over) return;
  if (!gmCan(G, st, me)) return toast(G.simul ? 'Tu as déjà choisi' : 'Ce n’est pas ton tour');
  const mm = G.simul ? me * 3 + m : m;
  if (!G.valid(st, mm)) return;
  if (!gsend(key, rec, { t: 'gmove', mid: rec.id, m: mm })) return toast('Contact hors ligne : coup impossible');
  (rec.moves = rec.moves || []).push(mm); gmAfter(key, rec, true);
}
function gmNew(key, game, opp, p0) {
  if (!GAMES[game] || !opp || !contacts[opp]) return false;
  if (groups[key] ? !groups[key].members.includes(opp) || opp === MYID : key !== opp) return false;
  if (!spamCheck()) return false;
  const c = conns.get(opp);
  if (!c || !c.open || !c._key) { toast(nameOf(opp) + ' est hors ligne : impossible de lancer une partie'); connect(opp); return false; }
  if ((msgs[key] || []).filter(x => x.kind === 'game' && x.status === 'invite' && x.from === MYID).length >= GM_PEND_MAX) { toast('Trop d’invitations en attente'); return false; }
  p0 = p0 || (Math.random() < .5 ? MYID : opp);
  const mid = rid(10), o = { t: 'gnew', mid, game, p0 }; if (groups[key]) o.gid = key;
  sec(opp, o);
  addMsg(key, { id: mid, kind: 'game', game, players: [p0, p0 === MYID ? opp : MYID], moves: [], me: true, ts: Date.now(), status: 'invite', from: MYID });
  return true;
}
function gmAnswer(key, rec, ok) {
  if (rec.status !== 'invite' || rec.from === MYID) return;
  if (ok && !gsend(key, rec, { t: 'gans', mid: rec.id, ok: true })) { connect(gmOpp(rec)); return toast('Contact hors ligne : impossible d’accepter maintenant'); }
  if (!ok) gsend(key, rec, { t: 'gans', mid: rec.id, ok: false });
  rec.status = ok ? 'play' : 'declined'; rec.by = MYID; gmAfter(key, rec, true);
}
/* ----- réception ----- */
function gmKey(cid, d) {
  if (d.gid === undefined || d.gid === null) return cid;
  const g = typeof d.gid === 'string' ? groups[d.gid] : null;
  return g && g.members.includes(cid) && g.members.includes(MYID) ? d.gid : null;
}
function gameOnSecure(cid, d) {
  if (!contacts[cid]) return;
  const key = gmKey(cid, d); if (!key) return;
  if (d.t === 'gnew') {
    if (!/^[a-z0-9]{10}$/.test(String(d.mid)) || !GAMES[d.game] || (msgs[key] || []).some(x => x.id === d.mid)) return;
    if ((msgs[key] || []).filter(x => x.kind === 'game' && x.status === 'invite' && x.from === cid).length >= GM_PEND_MAX) return;
    const p0 = d.p0 === MYID ? MYID : cid;
    addMsg(key, { id: d.mid, kind: 'game', game: d.game, players: [p0, p0 === cid ? MYID : cid], moves: [], me: false, ts: Date.now(), status: 'invite', from: cid });
    msgAlert(key, groups[key] ? groups[key].name + ' · ' + nameOf(cid) : nameOf(cid), '🎮 Te défie au ' + GAMES[d.game].name);
    return;
  }
  const rec = gmFind(key, d.mid); if (!rec || !rec.players.includes(cid)) return;
  const stt = rec.status || 'play';
  if (d.t === 'gans') {
    if (stt !== 'invite' || rec.from !== MYID) return;
    rec.status = d.ok ? 'play' : 'declined'; rec.by = cid; gmAfter(key, rec, d.ok !== true);
    if (d.ok) sfx('recv'); else toast(nameOf(cid) + ' a refusé la partie');
  } else if (d.t === 'gquit') {
    if (stt === 'invite' && rec.from === cid) { rec.status = 'cancelled'; rec.by = cid; saveMsgs(key); gmRefresh(key, rec); renderContacts(); }
    else if (stt === 'play' && !GAMES[rec.game].state(rec.moves || []).over) { rec.status = 'quit'; rec.by = cid; gmAfter(key, rec, true); }
  } else if (d.t === 'gmove') {
    if (stt !== 'play') return;
    const G = GAMES[rec.game], st = G.state(rec.moves || []), pi = rec.players.indexOf(cid);
    if (!gmCan(G, st, pi) || !G.valid(st, d.m) || (G.simul && Math.floor(d.m / 3) !== pi)) return;
    (rec.moves = rec.moves || []).push(d.m); gmAfter(key, rec, false);
  }
}
/* ----- plein écran (couvre la fenêtre, sous la barre de titre) ----- */
function gmCloseFs() { const o = $('#gmfs'); if (o) o.remove(); }
function gmOpenFs(key, id) {
  const rec = gmFind(key, id); if (!rec) return;
  gmCloseFs();
  const o = document.createElement('div'); o.id = 'gmfs';
  const w = $('#wMin'); o.style.top = (w ? Math.round(w.getBoundingClientRect().bottom + 6) : 34) + 'px';
  o.innerHTML = `<button type="button" class="gmx" data-gm="close" title="Fermer (Échap)">✕</button><div class="gcard big" data-gid="${esc(id)}" data-cid="${esc(key)}">${gmHTML(rec, key)}</div>`;
  const fb = o.querySelector('[data-gm="fs"]'); if (fb) fb.textContent = '✕';
  document.body.append(o);
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-gm]'); if (!b) return;
  if (b.dataset.gm === 'close') return gmCloseFs();
  const card = b.closest('.gcard'); if (!card) return;
  const key = card.dataset.cid, rec = gmFind(key, card.dataset.gid); if (!rec) return gmCloseFs();
  e.preventDefault(); e.stopPropagation();
  const a = b.dataset.gm;
  if (a === 'mv') gmPlay(key, rec, +b.dataset.m);
  else if (a === 'fs') card.classList.contains('big') ? gmCloseFs() : gmOpenFs(key, rec.id);
  else if (a === 'acc') gmAnswer(key, rec, true);
  else if (a === 'dec') gmAnswer(key, rec, false);
  else if (a === 'cancel') { if (rec.status === 'invite' && rec.from === MYID) { gsend(key, rec, { t: 'gquit', mid: rec.id }); rec.status = 'cancelled'; rec.by = MYID; saveMsgs(key); gmRefresh(key, rec); } }
  else if (a === 'quit') {
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Confirmer ?'; return; }
    if ((rec.status || 'play') !== 'play') return;
    gsend(key, rec, { t: 'gquit', mid: rec.id }); rec.status = 'quit'; rec.by = MYID; gmAfter(key, rec, true);
  }
  else if (a === 'again') { if (!rec.rematch && gmNew(key, rec.game, gmOpp(rec), rec.players[1])) { rec.rematch = true; saveMsgs(key); gmRefresh(key, rec); } }   // l'autre joueur commence ; l'adversaire doit accepter
}, true);
addEventListener('keydown', e => { if (e.key === 'Escape' && $('#gmfs')) { e.stopPropagation(); gmCloseFs(); } }, true);
/* ----- choix du jeu (onglet « Jeux » du sélecteur) ----- */
function gmWho(key, game) {
  const mem = groups[key] ? groups[key].members.filter(m => m !== MYID && contacts[m]) : [];
  if (!mem.length) return toast('Aucun autre membre dans ce groupe');
  const G = GAMES[game];
  modal(`<div class="mh"><h3>${G.ico} ${esc(G.name)} : avec qui ?</h3></div><div class="mb"><div class="gst" style="margin-bottom:8px"><small>Partie à 2 : les autres membres ne la voient pas.</small></div>${mem.map(id => { const c = contacts[id]; return `<div class="mem fw" data-id="${id}" style="cursor:pointer">${av(c, 34, stOf(c))}<span>${esc(nameOf(id))}</span></div>`; }).join('')}</div>`, (m, close) => {
    m.onclick = e => { const x = e.target.closest('.fw'); if (x) { close(); gmNew(key, game, x.dataset.id); } };
  });
}
function pkGame() {
  const body = $('#pkb'); if (!body) return;
  const g = !!groups[cur];
  body.innerHTML = `<div class="pk-bar"><span>${g ? 'Choisis un jeu, puis ton adversaire (partie à 2).' : 'Défie ton contact : il devra accepter la partie.'}</span></div>
  <div class="gpick">${Object.entries(GAMES).map(([k, G]) => `<button type="button" class="gpk" data-g="${k}"><span>${G.ico}</span><b>${G.name}</b></button>`).join('')}</div>`;
  body.querySelector('.gpick').onclick = e => {
    const b = e.target.closest('.gpk'); if (!b) return; $('#picker') && $('#picker').remove();
    if (groups[cur]) gmWho(cur, b.dataset.g); else gmNew(cur, b.dataset.g, cur);
  };
}
(() => {
  const st = document.createElement('style');
  st.textContent = `.m.gm{display:flex!important;justify-content:center;align-self:stretch;width:100%;max-width:100%!important;padding:6px 0}
.gcard{width:min(340px,88%);display:flex;flex-direction:column;gap:10px;padding:12px;background:var(--panel2);border:1px solid var(--line);border-radius:var(--r,16px);box-shadow:var(--shadow);user-select:none;color:var(--text)}
.gh{display:flex;align-items:center;gap:8px}.gh b{flex:1}.gh span{color:var(--muted);font-size:.9em}
.gbtn{border:0;background:var(--panel);color:var(--text);border-radius:8px;padding:4px 9px;cursor:pointer}.gbtn:hover{background:var(--line)}
.gst{text-align:center;font-weight:600}.gst small{font-weight:400;color:var(--muted)}.gft{display:flex;justify-content:space-between;color:var(--muted);font-size:.9em}.gft b.x,.gft b.o{font-weight:800}
.grow{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
.gtt{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;aspect-ratio:1}
.gcell{border:0;border-radius:12px;background:var(--panel);color:var(--text);font-family:inherit;font-weight:800;font-size:clamp(28px,10vw,64px);line-height:1;cursor:pointer;display:grid;place-items:center;padding:0}
.gcell:not(.dis):hover{background:var(--line)}.gcell.dis{cursor:default}.gcell.x,.gft b.x{color:var(--accent)}.gcell.o,.gft b.o{color:#f59e0b}.gcell.win{background:color-mix(in srgb,var(--accent) 28%,transparent)}
.c4{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;padding:8px;border-radius:14px;background:#1d4ed8}
.c4c{aspect-ratio:1;border-radius:50%;background:var(--bg)}.c4c.go{cursor:pointer}.c4c.go:hover{filter:brightness(1.4)}
.c4c.p0,.gcard .dot.p0{background:#ef4444}.c4c.p1,.gcard .dot.p1{background:#facc15}.c4c.win{box-shadow:0 0 0 3px #fff inset}
.gcard .dot{display:inline-block;position:static;width:.8em;height:.8em;border:0;border-radius:50%;vertical-align:-.05em}
.gcard .dot.rd0{background:#111;border:1px solid var(--muted)}.gcard .dot.rd1{background:#f5f5f5}
.rv{display:grid;grid-template-columns:repeat(8,1fr);gap:2px;padding:4px;border-radius:10px;background:#166534;aspect-ratio:1}
.rvc{background:#15803d;border-radius:4px;display:grid;place-items:center}.rvc.go{cursor:pointer}.rvc.go::after{content:"";width:28%;height:28%;border-radius:50%;background:rgba(255,255,255,.45)}.rvc.go:hover{background:#16a34a}
.rvd{width:82%;aspect-ratio:1;border-radius:50%;box-shadow:0 1px 3px rgba(0,0,0,.5)}.rvd.rd0{background:#111}.rvd.rd1{background:#f5f5f5}
.rpsb{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.rpsb .gcell{aspect-ratio:1;font-size:clamp(24px,8vw,48px)}.rpsr{text-align:center;font-size:clamp(22px,7vw,40px)}.rpsr small{font-size:.8rem;color:var(--muted)}
.nim{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;padding:6px 0;min-height:48px}.nst{width:8px;height:44px;border-radius:4px;background:linear-gradient(#f59e0b 0 20%,#d6b98c 20%)}
#gmfs{position:fixed;left:0;right:0;bottom:0;z-index:9000;display:grid;place-items:center;background:var(--bg)}
#gmfs .gcard.big{width:min(92vw,76vh,760px);font-size:1.25em;box-shadow:none}
.gmx{position:absolute;top:10px;right:14px;border:0;border-radius:10px;background:var(--panel2);color:var(--text);width:38px;height:38px;font-size:18px;cursor:pointer}
.gpick{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:6px}
.gpk{display:flex;flex-direction:column;align-items:center;gap:8px;padding:18px 10px;border:1px solid var(--line);border-radius:14px;background:var(--panel2);color:var(--text);cursor:pointer;font-family:inherit}.gpk span{font-size:28px}.gpk:hover{border-color:var(--accent)}`;
  document.head.append(st);
})();
