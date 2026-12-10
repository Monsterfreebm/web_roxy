/* ---------- file d'attente hors ligne (messages + « tombstones » rejoués à la reconnexion) ----------
   Un message écrit à un contact hors ligne est gardé ici, avec les suppressions (del) et modifications (edit)
   qui le concernent. À la reconnexion (obFlush), tout est rejoué dans l'ordre ; chaque élément reste en file
   jusqu'à l'accusé de réception (ack) du destinataire, qui ignore les doublons. */
const OB_TTL = 14 * 24 * 3600 * 1000, OB_MAX = 300;
let outbox = store.get('outbox', {});   // { contactId: [ { q, ts, key, mid, o } ] }
const obSave = () => store.set('outbox', outbox);

function obPush(cid, o) {
  const l = outbox[cid] = outbox[cid] || [], now = Date.now();
  while (l.length && (now - l[0].ts > OB_TTL || l.length >= OB_MAX)) l.shift();
  l.push({ q: rid(10), ts: now, key: o.gid || cid, mid: o.mid, o });
  obSave();
}
function obDrop(cid, mid, types) {
  const l = outbox[cid]; if (!l) return false;
  let hit = false;
  outbox[cid] = l.filter(e => { const x = e.mid === mid && types.includes(e.o.t); if (x) hit = true; return !x; });
  if (!outbox[cid].length) delete outbox[cid];
  if (hit) obSave();
  return hit;
}
// suppression / modification d'un message pour un contact hors ligne
function obTomb(cid, q) {
  if (q.t === 'del') {
    const neverSent = obDrop(cid, q.mid, ['msg', 'gmsg']);   // le message n'est jamais parti : rien à supprimer chez lui
    obDrop(cid, q.mid, ['edit', 'del']);
    if (!neverSent) obPush(cid, q);
  } else if (q.t === 'edit') {
    const e = (outbox[cid] || []).find(x => x.mid === q.mid && (x.o.t === 'msg' || x.o.t === 'gmsg'));
    if (e) { e.o.text = q.text; e.o.ce = q.ce; obSave(); return; }   // pas encore parti : on corrige le texte en file
    obDrop(cid, q.mid, ['edit']); obPush(cid, q);
  }
}
// rejoue la file vers un contact (un élément toutes les 250 ms : reste sous la limite anti-rafale du destinataire)
function obFlush(cid) {
  const snap = (outbox[cid] || []).slice(); if (!snap.length) return;
  const cn = conns.get(cid); let i = 0;
  const step = () => {
    if (conns.get(cid) !== cn || !cn || !cn.open || !cn._key) return;   // connexion perdue : repris à la prochaine
    const e = snap[i++]; if (!e) return;
    if ((outbox[cid] || []).includes(e)) sendSec(cn, { ...e.o, q: e.q });
    setTimeout(step, 250);
  };
  step();
}
function obAck(cid, q) {
  const l = outbox[cid], i = l ? l.findIndex(e => e.q === q) : -1; if (i < 0) return;
  const [e] = l.splice(i, 1);
  if (!l.length) delete outbox[cid];
  obSave();
  if (e.o.t === 'msg' || e.o.t === 'gmsg') {
    const rec = (msgs[e.key] || []).find(x => x.id === e.mid);
    if (rec && rec.pend) {
      rec.pend = rec.pend.filter(x => x !== cid); if (!rec.pend.length) delete rec.pend;
      saveMsgs(e.key); refreshMsg(e.key, rec);
    }
  }
}
// contact ou groupe supprimé
function obClear(id) {
  delete outbox[id];
  for (const c of Object.keys(outbox)) { outbox[c] = outbox[c].filter(e => e.key !== id); if (!outbox[c].length) delete outbox[c]; }
  obSave();
}
