/* ---------- réseau ---------- */
function startPeer() {
  try { peer && peer.destroy(); } catch {}
  peer = new Peer(PFX + MYID, { config: { iceServers: (window.RB_ICE || [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }]) } });
  peer.on('open', () => { netOk = true; renderMe(); connectAll(); });
  peer.on('connection', setupConn);
  peer.on('disconnected', () => { netOk = false; renderMe(); setTimeout(() => { try { peer.reconnect(); } catch {} }, 3000); });
  peer.on('error', e => {
    if (e.type === 'unavailable-id') setTimeout(startPeer, 5000);
    else if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) { netOk = false; renderMe(); }
  });
}
function connect(id) {
  if (!ID_RE.test(id) || !peer || !peer.open || pending.has(id) || (conns.get(id) && conns.get(id).open)) return;
  pending.add(id); setTimeout(() => pending.delete(id), 8000);
  setupConn(peer.connect(PFX + id, { reliable: true, serialization: 'binary' }));
}
// seul le plus petit code initie automatiquement (évite les doubles connexions)
function connectAll() { if (peer && peer.open) { const mg = migPending(); for (const id in contacts) if (mg || MYID < id) connect(id); } }   // certificat de migration à remettre : personne d'autre ne connaît mon nouvel identifiant, donc j'initie vers tous
const pubProfile = () => ({ name: profile.name, bio: profile.bio, emoji: profile.emoji, image: profile.image, color: profile.color, banner: profile.banner, bannerCol: profile.bannerCol, bannerImg: profile.bannerImg, bgImg: profile.bgImg, status: myStatus(), fxAv: fxAvOf(profile), fxBan: fxBanOf(profile), fxTag: fxTagOf(profile), fxCt: fxCtOf(profile), fxNm: fxNmOf(profile), fxBd: fxBdOf(profile), tag: tagOf(profile), ...xClean(profile) });
function broadcastProfile() { if (accRestorePending()) return; for (const c of conns.values()) sendSec(c, { t: 'profile', p: pubProfile() }); }
function cleanProfile(p, old) {
  p = p || {};
  return {
    name: String(p.name || old.name).slice(0, 40), bio: String(p.bio || '').slice(0, 120),
    emoji: String(p.emoji || '🙂').slice(0, 8), image: okImg(p.image) ? p.image : null,
    color: okCol(p.color) ? p.color : '#7c5cff', banner: Number.isInteger(p.banner) && p.banner >= 0 && p.banner < BANNERS.length ? p.banner : 0,
    bannerCol: okCol(p.bannerCol) ? p.bannerCol : null, bannerImg: okImg(p.bannerImg) ? p.bannerImg : null, bgImg: okImg(p.bgImg) ? p.bgImg : null,
    status: ['online', 'busy', 'away'].includes(p.status) ? p.status : 'online',
    fxAv: FXP_IDS.includes(p.fxAv) ? p.fxAv : null, fxBan: FXB_IDS.includes(p.fxBan) ? p.fxBan : null, fxTag: FXT_IDS.includes(p.fxTag) ? p.fxTag : null, fxCt: FXC_IDS.includes(p.fxCt) ? p.fxCt : null, fxNm: FXNM_IDS.includes(p.fxNm) ? p.fxNm : null, fxBd: FXBD_IDS.includes(p.fxBd) ? p.fxBd : null,
    tag: TAG_IDS.includes(p.tag) ? p.tag : null, ...xClean(p)
  };
}
function setupConn(c) {
  const id = c.peer.slice(PFX.length);
  c.on('open', () => {
    const old = conns.get(id);
    if (old && old !== c && old.open && old._key) { c.close(); return; }
    if (old && old !== c && old.open) { try { old.close(); } catch {} }
    conns.set(id, c); pending.delete(id);
    const e = C.generateKeyPairSync('x25519');
    c._eph = e.privateKey; c._epub = e.publicKey.export({ type: 'spki', format: 'der' }).toString('base64');
    c.send({ t: 'hello', idpub: keys.pub, epub: c._epub, sig: C.sign(null, B.from(`p2pshare1|${c._epub}|${MYID}|${id}`), idPriv).toString('base64') });
    renderContacts();
  });
  // déchiffrement lancé dès la réception, mais messages traités strictement dans l'ordre /*RB-DEBIT*/
  let queue = Promise.resolve();
  c.on('data', d => {
    const bin = d instanceof ArrayBuffer || ArrayBuffer.isView(d) || d instanceof Blob;
    const job = !bin ? null : (async () => {
      const x = d instanceof Blob ? await d.arrayBuffer() : d;
      const u = x instanceof ArrayBuffer ? new Uint8Array(x) : new Uint8Array(x.buffer, x.byteOffset, x.byteLength);
      return { u, plain: c._key && u.length >= 36 ? await decFast(c._key, u.subarray(8)).catch(() => null) : null };
    })();
    queue = queue.then(async () => {
      if (!job) return onData(id, c, d);
      const r = await job; onChunk(r.u, c, r.plain);
    }).catch(e => console.error(e));
  });
  c.on('close', () => { if (conns.get(id) === c) { if (c._key) xMarkSeen(id); conns.delete(id); failTransfers(id); } renderContacts(); updateSub(); });
  c.on('error', () => {});
}
function onHello(cid, c, d) {
  if (c._key || c._bad) return;
  try {
    if (codeOf(d.idpub) !== cid) throw new Error('id');
    const pub = C.createPublicKey({ key: B.from(d.idpub, 'base64'), format: 'der', type: 'spki' });
    if (!C.verify(null, B.from(`p2pshare1|${d.epub}|${cid}|${MYID}`), pub, B.from(d.sig, 'base64'))) throw new Error('sig');
    const pe = C.createPublicKey({ key: B.from(d.epub, 'base64'), format: 'der', type: 'spki' });
    const shared = C.diffieHellman({ privateKey: c._eph, publicKey: pe });
    c._key = B.from(C.hkdfSync('sha256', shared, B.from([MYID, cid].sort().join('|')), B.from('p2pshare-v1'), 32));
    // clé mémorisée : un même code présenté avec une autre clé est refusé
    if (contacts[cid] && contacts[cid].idpub && contacts[cid].idpub !== d.idpub) throw new Error('pin');
  } catch (err) { c._key = null; c._bad = true; toast(err.message === 'pin' ? '⚠ Connexion refusée : la clé de ce contact a changé' : 'Connexion refusée : identité invalide'); try { c.close(); } catch {} return; }
  if (!contacts[cid]) { contacts[cid] = { id: cid, name: 'Contact ' + cid, emoji: '🙂', color: '#7c5cff', banner: 0 }; msgs[cid] = []; saveContacts(); }
  contacts[cid].idpub = d.idpub; contacts[cid].seen = Date.now(); saveContacts();
  const mg = migPending(); if (mg) sendSec(c, { t: 'mig', old: mg.old, oldPub: mg.oldPub, sig: mg.sig });   // avant le profil : le contact fusionne l'ancienne fiche, puis applique mon profil par-dessus
  if (accRestorePending()) sendSec(c, { t: 'prof-req' }); else sendSec(c, { t: 'profile', p: pubProfile() });   // compte restauré : on récupère d'abord son profil, on n'écrase pas celui que le contact a gardé
  for (const g of Object.values(groups)) if (g.owner === MYID && g.members.includes(cid)) sendSec(c, { t: 'ginvite', g: pubGroup(g) });
  renderContacts(); updateSub();
  obFlush(cid);
  setTimeout(() => autoResume(cid), 800);
}
const pubGroup = g => ({ gid: g.gid, name: g.name, emoji: g.emoji, color: g.color, owner: g.owner, members: g.members });
function onData(cid, c, d) {
  if (d instanceof ArrayBuffer || ArrayBuffer.isView(d)) return onChunk(d, c);
  if (d instanceof Blob) return d.arrayBuffer().then(x => onChunk(x, c));
  if (!d || typeof d.t !== 'string') return;
  if (d.t === 'hello') return onHello(cid, c, d);
  if (d.t === 'e' && c._key && typeof d.d === 'string') {
    let o; try { o = JSON.parse(dec(c._key, B.from(d.d, 'base64')).toString()); } catch { return; }
    if (o && typeof o.t === 'string') onSecure(cid, c, o);
  }
}
function onSecure(cid, c, d) {
  const tr = typeof d.tid === 'string' ? live[d.tid] : null;
  if (tr && tr.cid !== cid) return;
  if ((d.t === 'msg' || d.t === 'gmsg' || d.t === 'offer') && floodIn(cid)) return;
  // messages rejoués depuis la file d'attente : accusé de réception, et doublons ignorés
  if (typeof d.q === 'string' && /^[a-z0-9]{10}$/.test(d.q) && ['msg', 'gmsg', 'del', 'edit'].includes(d.t)) {
    sendSec(c, { t: 'ack', q: d.q });
    if ((d.t === 'msg' || d.t === 'gmsg') && (msgs[d.gid || cid] || []).some(x => x.id === d.mid)) return;
  }
  switch (d.t) {
    case 'ack': obAck(cid, d.q); break;
    case 'profile': {
      const ct = contacts[cid]; if (!ct) return;
      Object.assign(ct, cleanProfile(d.p, ct));
      saveContacts(); renderContacts(); updateHeader(); break;
    }
    case 'mig': migAccept(cid, d); break;
    case 'typing': xOnTyping(cid, d.gid); break;
    case 'prof-req': { const ct = contacts[cid]; if (!ct || !ct.idpub) return; const { id, idpub, verified, seen, unread, status, ...pp } = ct; sendSec(c, { t: 'prof-res', p: pp }); break; }
    case 'prof-res': profRestore(cid, d.p); break;
    case 'gnew': case 'gans': case 'gmove': case 'gquit': gameOnSecure(cid, d); break;
    case 'msg': {
      const text = String(d.text || '').slice(0, 8000), gif = cleanGif(d.gif), stk = cleanStk(d.stk);
      if (!text && !gif && !stk) return;
      addMsg(cid, { id: midOf(d.mid, cid), me: false, text, gif, stk, rp: cleanRp(d.rp), ce: cleanCe(d.ce), ts: Date.now() });
      msgAlert(cid, nameOf(cid), text || (stk ? '🏷 Sticker' : '🎞 GIF')); break;
    }
    case 'ginvite': {
      const g = d.g; if (!g || !GID_RE.test(g.gid) || !Array.isArray(g.members) || g.owner !== cid) return;
      const mem = [...new Set(g.members.filter(x => ID_RE.test(x)))].slice(0, GROUP_MAX);
      if (!mem.includes(MYID) || !mem.includes(cid)) return;
      const ex = groups[g.gid]; if (ex && ex.owner !== cid) return;
      groups[g.gid] = { gid: g.gid, name: String(g.name || 'Groupe').slice(0, 40), emoji: String(g.emoji || '👥').slice(0, 8), color: okCol(g.color) ? g.color : '#7c5cff', owner: cid, members: mem, unread: ex ? ex.unread : 0 };
      for (const m of mem) if (m !== MYID && !contacts[m]) contacts[m] = { id: m, name: 'Contact ' + m, emoji: '🙂', color: '#7c5cff', banner: 0 };
      saveContacts(); saveGroups();
      if (!msgs[g.gid]) { msgs[g.gid] = []; addMsg(g.gid, { id: rid(10), sys: true, text: `${nameOf(cid)} t’a ajouté au groupe « ${groups[g.gid].name} »`, ts: Date.now() }); notify('Nouveau groupe', groups[g.gid].name); }
      connectAll(); renderContacts(); updateHeader(); break;
    }
    case 'gmsg': {
      const g = groups[d.gid]; if (!g || !g.members.includes(cid)) return;
      const text = String(d.text || '').slice(0, 8000), gif = cleanGif(d.gif), stk = cleanStk(d.stk);
      if (!text && !gif && !stk) return;
      addMsg(g.gid, { id: midOf(d.mid, g.gid), me: false, text, gif, stk, rp: cleanRp(d.rp), ce: cleanCe(d.ce), ts: Date.now(), from: cid });
      msgAlert(g.gid, nameOf(g.gid) === g.name ? (cvOf(g.gid).nick || g.name) + ' · ' + nameOf(cid) : g.name, text || (stk ? '🏷 Sticker' : '🎞 GIF')); break;
    }
    case 'gleave': {
      const g = groups[d.gid]; if (!g || !g.members.includes(cid)) return;
      g.members = g.members.filter(m => m !== cid); saveGroups();
      addMsg(g.gid, { id: rid(10), sys: true, text: `${nameOf(cid)} a quitté le groupe`, ts: Date.now() }); updateHeader(); break;
    }
    case 'offer': {
      const rec = { id: rid(10), me: false, kind: 'tr', tid: d.tid, cid, name: String(d.name).slice(0, 200), count: +d.count || 0, total: +d.total || 0, isDir: !!d.isDir, state: 'offered', ts: Date.now() };
      const gid = typeof d.gid === 'string' && groups[d.gid] && groups[d.gid].members.includes(cid) ? d.gid : null;
      if (d.gid && !gid) return;
      if (gid) rec.gid = gid;
      if (!Array.isArray(d.files) || live[d.tid] || !/^[a-z0-9]{8}$/.test(String(d.tid))) return;
      live[d.tid] = { tid: d.tid, cid, rec, meta: d.files, bytes: 0, paused: false, cancel: false, spd: 0, lb: 0, lt: Date.now(), cur: null };
      const f0 = d.files[0], mt = d.media && d.files.length === 1 && !rec.isDir && f0 && mediaMime(f0.rel);
      if (mt && rec.total <= MEDIA_MAX && +f0.size <= MEDIA_MAX && MEDIA_DIR) rec.media = mt; // média : réception automatique en stockage temporaire
      addMsg(gid || cid, rec);
      if (rec.media) acceptOffer(live[d.tid]); else notify(gid ? groups[gid].name + ' · ' + nameOf(cid) : contacts[cid].name, `Veut t’envoyer ${rec.name} (${fmtSize(rec.total)})`);
      break;
    }
    case 'del': {
      const f = recFor(cid, d); if (!f || f.rec.me || f.rec.kind === 'tr' || f.rec.sys || (f.rec.from && f.rec.from !== cid)) return;
      const id = f.rec.id, ts = f.rec.ts; for (const k of Object.keys(f.rec)) delete f.rec[k];
      Object.assign(f.rec, { id, sys: true, text: '🗑 Message supprimé', ts }); saveMsgs(f.key); refreshMsg(f.key, f.rec); renderContacts(); updateHeader(); break;
    }
    case 'edit': {
      const f = recFor(cid, d); if (!f || f.rec.me || f.rec.kind === 'tr' || f.rec.sys || (f.rec.from && f.rec.from !== cid)) return;
      const text = String(d.text || '').slice(0, 8000); if (!text) return;
      f.rec.text = text; f.rec.ce = cleanCe(d.ce); f.rec.edited = true; saveMsgs(f.key); refreshMsg(f.key, f.rec); renderContacts(); break;
    }
    case 'react': {
      const f = recFor(cid, d); if (!f || f.rec.sys || f.rec.kind === 'tr') return;
      const e = String(d.e || ''); if (!okReact(e, d.ce, f.rec)) return;
      const rx = f.rec.rx = f.rec.rx || {};
      if (!rx[e] && Object.keys(rx).length >= 12) return;
      const a = rx[e] = rx[e] || [], i = a.indexOf(cid);
      if (d.on && i < 0) a.push(cid); else if (!d.on && i >= 0) a.splice(i, 1);
      if (!a.length) delete rx[e];
      saveMsgs(f.key); refreshMsg(f.key, f.rec); break;
    }
    case 'accept': if (tr && tr.rec.me && tr.rec.state === 'waiting' && !tr.started) queueSend(tr); break;
    case 'queued': if (tr && !tr.rec.me) { tr.qd = !!d.v; refreshTr(tr.rec); } break;
    case 'wantresume': if (tr && !tr.rec.me && tr.rec.state === 'interrupted') resumeTransfer(tr, false); break;
    case 'resume': {
      if (!tr || !tr.rec.me || !['interrupted', 'waiting'].includes(tr.rec.state) || tr.running) { sendSec(c, { t: 'resumeno', tid: d.tid }); return; }
      const i = d.i, off = d.off;
      const fl = tr.files[i];
      if (!Number.isInteger(i) || i < 0 || i > tr.files.length || !Number.isInteger(off) || off < 0 || (i === tr.files.length && off !== 0)) { sendSec(c, { t: 'resumeno', tid: tr.tid }); return; }
      if (fl) { let ok = false; try { ok = fs.statSync(fl.abs).size === fl.size && off <= fl.size; } catch {} if (!ok) { sendSec(c, { t: 'resumeno', tid: tr.tid }); setState(tr, 'error', 'Fichier d’origine modifié ou introuvable : reprise impossible'); return; } }
      tr.cancel = false; tr.paused = false; tr.fin = false;
      runSend(tr, i, off);
      break;
    }
    case 'resumeno': if (tr && !tr.rec.me && tr.rec.state === 'active') stopTransfer(tr, 'error', 'Reprise impossible : l’expéditeur n’a plus ce transfert'); break;
    case 'decline': if (tr) setState(tr, 'declined'); break;
    case 'cancel': if (tr) stopTransfer(tr, 'cancelled'); break;
    case 'pause': if (tr) { tr.paused = !!d.v; refreshTr(tr.rec); } break;
    case 'fs': {
      if (!tr || tr.cancel || tr.rec.me || tr.rec.state !== 'active' || !tr.meta[d.i]) return;
      try {
        const nr = Object.keys(tr.roots).length;
        const dest = destFor(tr, tr.meta[d.i].rel);
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        if (!tr.rec.dest) tr.rec.dest = dest;
        tr.gotSignal = true; clearTimeout(tr.rwd);
        const off = Number.isInteger(d.off) && d.off > 0 ? d.off : 0;
        if (off) { let have = -1; try { have = fs.statSync(dest).size; } catch {} if (have < off) throw new Error('Reprise impossible : fichier partiel introuvable'); fs.truncateSync(dest, off); }
        const ws = off ? fs.createWriteStream(dest, { flags: 'r+', start: off }) : fs.createWriteStream(dest);
        ws.on('error', () => { sendSec(c, { t: 'cancel', tid: tr.tid }); stopTransfer(tr, 'error', 'Erreur d’écriture sur le disque'); });
        tr.cur = { i: d.i, ws, h: C.createHash('sha256'), resumed: off > 0, dest };
        if (Object.keys(tr.roots).length !== nr) persistRs(tr);
      } catch (e) { sendSec(c, { t: 'cancel', tid: tr.tid }); stopTransfer(tr, 'error', e.message); }
      break;
    }
    case 'fe': {
      if (!tr || !tr.cur) return;
      const cu = tr.cur; tr.cur = null;
      const fin = new Promise(ok => { cu.ws.on('finish', ok); cu.ws.on('error', ok); });
      tr.writes = tr.writes || [];
      if (cu.resumed) tr.writes.push(fin.then(() => hashFile(cu.dest)).then(h => { if (h !== d.h) tr.okAll = false; }, () => { tr.okAll = false; })); // fichier repris : hash relu depuis le disque
      else { tr.writes.push(fin); if (cu.h.digest('hex') !== d.h) tr.okAll = false; }
      cu.ws.end();
      tr.fdone = cu.i + 1; persistSoon(tr); break;
    }
    case 'done': {
      if (!tr || tr.rec.me || tr.rec.state !== 'active') return;
      tr.gotSignal = true; clearTimeout(tr.rwd);
      // on attend que les fichiers soient entièrement écrits sur le disque avant d'afficher / valider
      Promise.all(tr.writes || []).then(() => {
        sendSec(c, { t: 'result', tid: tr.tid, ok: tr.okAll });
        if (tr.okAll) { setState(tr, 'done'); notify(tr.rec.media ? 'Média reçu' : 'Réception terminée', tr.rec.name); }
        else setState(tr, 'error', 'Intégrité non vérifiée (hash différent)');
      });
      break;
    }
    case 'result': if (tr && tr.rec.me) { setState(tr, d.ok ? 'done' : 'error', d.ok ? '' : 'Le destinataire signale un fichier corrompu'); if (d.ok) notify('Envoi terminé', tr.rec.name); } break;
  }
}

/* ---------- vitesse / rafraîchissement ---------- */
setInterval(() => {
  for (const t in live) {
    const tr = live[t]; if (tr.rec.state !== 'active') continue;
    const now = Date.now(), dt = (now - tr.lt) / 1000;
    if (dt > 0) { const inst = (tr.bytes - tr.lb) / dt; tr.spd = tr.spd ? tr.spd * .7 + inst * .3 : inst; tr.lb = tr.bytes; tr.lt = now; }
    refreshTr(tr.rec);
  }
  updateSub(); syncBusy();
}, 400);
setInterval(connectAll, 10000);

