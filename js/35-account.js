/* ---------- compte à code (11 caractères) : changer de compte, retrouver son compte sur un autre PC ----------
   Le code donne l'identité (même identifiant, mêmes clés). Le profil est récupéré auprès d'un ancien contact qui l'a gardé.
   Contacts et historique ne suivent pas. */
function accGroupHTML() {
  const has = !!keys.code;
  return xGrp('Compte', `${has
    ? `<div class="fld"><label>Code de mon compte</label><div class="row" style="flex-wrap:nowrap"><input id="acCode" readonly class="mono" value="•••• •••• •••"><button class="btn sm" id="acShow">Afficher</button><button class="btn sm" id="acCopy">Copier</button></div></div>
       <div class="note">Ce code de 11 caractères suffit pour retrouver ton compte (identifiant et profil) sur n’importe quel PC. Garde-le en lieu sûr et ne le donne à personne.</div>`
    : `<div class="note">Ce compte n’a pas encore de code de récupération. En créer un change ton identifiant, mais tes contacts sont prévenus automatiquement (ils ont besoin de la dernière version de l’app) : ils n’ont rien à refaire.</div>
       <button class="btn sm" id="acMake" style="margin-bottom:14px">Créer le code de mon compte</button>`}
    <div class="fld"><label>Changer de compte</label><div class="row" style="flex-wrap:nowrap"><input id="acIn" placeholder="Code du compte (11 caractères)" maxlength="14" autocomplete="off"><button class="btn sm primary" id="acGo">Changer</button></div></div>
    <div class="note">Les contacts et l’historique de cet appareil sont effacés. Ton profil revient dès que tu rajoutes un ancien contact et que vous êtes connectés.</div>`);
}
function accWipe() {
  for (const k of Object.keys(localStorage)) if (/^(msgs:|cw:)/.test(k) || ['contacts', 'groups', 'outbox', 'convo', 'profile', 'migrate'].includes(k)) localStorage.removeItem(k);
}
async function accSwitch(raw) {
  const code = accNorm(raw);
  if (!ACC_RE.test(code)) return toast('Code invalide : 11 caractères, lettres et chiffres');
  if (keys.code === code) return toast('C’est déjà ton compte');
  toast('Calcul du compte…');
  let nk; try { nk = { ...accKeys(await accSeed(code)), code }; } catch { return toast('Impossible de calculer ce compte'); }
  const nid = codeOf(nk.pub);
  if (nid === MYID) return toast('C’est déjà ton compte');
  if (!confirm(`Passer au compte #${nid} ?\n\nLes contacts et l’historique de cet appareil seront effacés.\nSi ce code ne correspond à aucun compte existant, un nouveau compte vide sera créé.\n\nL’application va redémarrer.`)) return;
  accWipe();
  store.set('keys', nk);
  store.set('profile', { restore: Date.now(), dl: profile.dl });
  location.reload();
}
async function accMake() {
  if (!confirm('Créer un code de compte ?\n\nTon identifiant change, mais tes contacts sont prévenus automatiquement : une signature de ton ancien compte prouve que c’est bien toi.\nContacts, messages et profil restent sur cet appareil. Chaque contact est mis à jour la prochaine fois que vous êtes en ligne en même temps (il lui faut la dernière version de l’app).\n\nL’application va redémarrer.')) return;
  toast('Création du compte…');
  const code = rid(11), oldId = MYID, oldPub = keys.pub;
  let nk; try { nk = { ...accKeys(await accSeed(code)), code }; } catch { return toast('Création impossible'); }
  const nid = codeOf(nk.pub);
  const sig = C.sign(null, B.from(`roxy-migrate1|${oldId}|${nid}|${nk.pub}`), idPriv).toString('base64');   // l'ancienne clé atteste du nouvel identifiant
  migRemap(oldId, nid);                                                                                  // mes groupes et mes messages suivent le nouvel identifiant
  store.set('migrate', { old: oldId, oldPub, nid, sig, ts: Date.now() });
  store.set('keys', nk);
  location.reload();
}
function accBind(q) {
  const show = q('#acShow'), inp = q('#acCode'); let t = 0;
  if (show) {
    const hide = () => { inp.value = '•••• •••• •••'; show.textContent = 'Afficher'; };
    show.onclick = () => { if (show.textContent === 'Afficher') { inp.value = accFmt(keys.code); show.textContent = 'Masquer'; clearTimeout(t); t = setTimeout(hide, 20000); } else { clearTimeout(t); hide(); } };
    q('#acCopy').onclick = () => { navigator.clipboard.writeText(accFmt(keys.code)); toast('Code de compte copié'); };
  }
  const mk = q('#acMake'); if (mk) mk.onclick = accMake;
  q('#acGo').onclick = () => accSwitch(q('#acIn').value);
  q('#acIn').addEventListener('keydown', e => e.key === 'Enter' && accSwitch(q('#acIn').value));
}
// ---------- migration d'identifiant : créer un code de compte change l'identifiant, les contacts suivent ----------
// certificat laissé par accMake (signé avec l'ancienne clé), renvoyé à chaque contact pendant 60 jours
const migPending = () => { const m = store.get('migrate', null); return m && m.nid === MYID && Date.now() - m.ts < 60 * 864e5 ? m : null; };
// remplace l'identifiant a par b dans les groupes (propriétaire, membres) et dans les messages (expéditeur, transferts, réactions)
function migRemap(a, b) {
  for (const g of Object.values(groups)) {
    if (g.owner === a) g.owner = b;
    if (g.members.includes(a)) g.members = [...new Set(g.members.map(m => m === a ? b : m))];
  }
  saveGroups();
  for (const k in msgs) {
    let ch = false;
    for (const r of msgs[k]) {
      if (r.cid === a) { r.cid = b; ch = true; }
      if (r.from === a) { r.from = b; ch = true; }
      if (Array.isArray(r.pend) && r.pend.includes(a)) { r.pend = r.pend.map(x => x === a ? b : x); ch = true; }
      if (r.rx) for (const e in r.rx) if (Array.isArray(r.rx[e]) && r.rx[e].includes(a)) { r.rx[e] = r.rx[e].map(x => x === a ? b : x); ch = true; }
    }
    if (ch) saveMsgs(k);
  }
}
// un contact a créé un code de compte : son ancien contact est fusionné dans le nouveau, si la signature de son ancienne clé est valide
function migAccept(cid, d) {
  const old = d && d.old;
  if (!d || !ID_RE.test(old) || old === cid || old === MYID || !contacts[old] || !contacts[cid] || typeof d.oldPub !== 'string' || typeof d.sig !== 'string') return;
  try {
    if (codeOf(d.oldPub) !== old) return;                                                  // l'ancienne clé doit bien correspondre à l'ancien identifiant
    if (contacts[old].idpub && contacts[old].idpub !== d.oldPub) return;                   // et à la clé mémorisée, si on l'avait
    const pub = C.createPublicKey({ key: B.from(d.oldPub, 'base64'), format: 'der', type: 'spki' });
    if (!C.verify(null, B.from(`roxy-migrate1|${old}|${cid}|${contacts[cid].idpub}`), pub, B.from(d.sig, 'base64'))) return;
  } catch { return; }
  const o = contacts[old], n = contacts[cid];
  contacts[cid] = { ...n, ...o, id: cid, idpub: n.idpub, seen: n.seen, unread: (o.unread || 0) + (n.unread || 0) };
  delete contacts[cid].verified;                                                           // la nouvelle clé n'a pas été vérifiée en personne
  delete contacts[old];
  msgs[cid] = [...(msgs[old] || []), ...(msgs[cid] || [])];
  delete msgs[old]; localStorage.removeItem('msgs:' + old);
  migRemap(old, cid); saveMsgs(cid); saveContacts();
  if (cur === old) cur = cid;
  // messages en attente pour l'ancien identifiant : ils partent vers le nouveau
  if (outbox[old]) { outbox[cid] = [...outbox[old].map(e => e.key === old ? { ...e, key: cid } : e), ...(outbox[cid] || [])]; delete outbox[old]; obSave(); }
  // réglages de la conversation (surnom, couleurs, son, fond) : le fond est lu avant de déplacer les réglages
  const cw = cwGet(old);
  if (convo[old]) { convo[cid] = { ...(convo[cid] || {}), ...convo[old] }; delete convo[old]; saveConvo(); }
  cwSet(old, null); if (cw) cwSet(cid, cw);
  renderContacts(); updateHeader(); if (cur === cid) { applyConvo(); applyWall(); }
  obFlush(cid); toast(`${nameOf(cid)} a changé d’identifiant : conversation conservée`);
}
// profil renvoyé par un ancien contact : appliqué une seule fois, après un changement de compte
function profRestore(cid, p) {
  if (!accRestorePending() || !contacts[cid] || !p || typeof p !== 'object') return;
  const cl = cleanProfile(p, profile); delete cl.status;
  Object.assign(profile, cl); profile.id = MYID; delete profile.restore;
  if (cl.tag && TAG_IDS.includes(cl.tag)) profile.tags = [...new Set([...(Array.isArray(profile.tags) ? profile.tags : []), cl.tag])];
  for (const id of [cl.fxAv, cl.fxBan]) if (id && FX_EXCL[id]) fxUnlock(id);
  saveProfile(); applyUI(); renderMe(); broadcastProfile(); toast('Profil de ton compte restauré');
}
if (accRestorePending()) setTimeout(() => toast('Compte restauré : rajoute un ancien contact pour récupérer ton profil'), 2500);
