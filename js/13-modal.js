/* ---------- modales ---------- */
function modal(html, mount, cls = '', key = '') {
  document.querySelectorAll('.overlay').forEach(x => x.remove());
  const o = document.createElement('div'); o.className = 'overlay'; if (key) o.dataset.k = key;
  o.innerHTML = `<div class="modal ${cls}">${html}</div>`;
  o.addEventListener('mousedown', e => { if (e.target === o) o.remove(); });
  document.body.append(o); const close = () => o.remove();
  mount && mount(o.firstElementChild, close); return o;
}
$('#addBtn').onclick = () => modal(`<div class="mh"><h3>Ajouter un contact</h3></div><div class="mb">
  <p style="color:var(--muted);margin-bottom:14px">Ton code : ${codeHTML()} — donne-le à ton contact, il saisit le tien de son côté.</p>
  <div class="fld"><label>Code du contact</label><input id="cid" placeholder="10 caractères" maxlength="10" autocomplete="off"></div>
  <button class="btn primary wide" id="ok">Ajouter et se connecter</button></div>`, (m, close) => {
  $('#cid', m).focus();
  const go = () => {
    const id = $('#cid', m).value.trim().toLowerCase().replace(/^p2pshare-/, '');
    if (!ID_RE.test(id)) return toast('Code invalide (10 caractères)');
    if (id === MYID) return toast('C’est ton propre code');
    if (!contacts[id]) { contacts[id] = { id, name: 'Contact ' + id, emoji: '🙂', color: '#7c5cff', banner: 0 }; msgs[id] = []; saveContacts(); }
    close(); openChat(id); connect(id);
  };
  $('#ok', m).onclick = go; $('#cid', m).addEventListener('keydown', e => e.key === 'Enter' && go());
});
$('#grpBtn').onclick = () => {
  const list = Object.values(contacts);
  if (!list.length) return toast('Ajoute d’abord des contacts');
  let emo = '👥';
  modal(`<div class="mh"><h3>Nouveau groupe</h3></div><div class="mb">
  <div class="note">Un groupe réunit jusqu’à ${GROUP_MAX} personnes (toi + ${GROUP_MAX - 1}). Les messages sont chiffrés séparément pour chaque membre.</div>
  <div class="fld"><label>Nom du groupe</label><input id="gn" maxlength="40" placeholder="Ex : Les potes"></div>
  <div class="fld"><label>Icône</label><div class="row" id="ge">${EMOJIS.slice(0, 12).concat(['👥']).map(e => `<div class="emo ${e === emo ? 'sel' : ''}" data-e="${e}">${e}</div>`).join('')}</div></div>
  <div class="fld"><label>Membres (${GROUP_MAX - 1} maximum)</label>${list.map(c => `<label class="mem"><input type="checkbox" value="${c.id}">${av(c, 30)}<span>${esc(c.name)}</span></label>`).join('')}</div>
  <button class="btn primary wide" id="ok">Créer le groupe</button></div>`, (m, close) => {
    m.querySelector('#ge').onclick = e => { const x = e.target.closest('.emo'); if (!x) return; emo = x.dataset.e; m.querySelectorAll('#ge .emo').forEach(y => y.classList.toggle('sel', y === x)); };
    m.addEventListener('change', e => { if (e.target.type === 'checkbox' && m.querySelectorAll('input:checked').length > GROUP_MAX - 1) { e.target.checked = false; toast(`${GROUP_MAX} personnes maximum (toi inclus)`); } });
    m.querySelector('#ok').onclick = () => {
      const name = m.querySelector('#gn').value.trim(), sel = [...m.querySelectorAll('input:checked')].map(x => x.value);
      if (!name) return toast('Donne un nom au groupe');
      if (!sel.length) return toast('Choisis au moins un membre');
      const g = { gid: 'g' + rid(8), name, emoji: emo, color: COLORS[Math.floor(Math.random() * COLORS.length)], owner: MYID, members: [MYID, ...sel] };
      groups[g.gid] = g; msgs[g.gid] = []; saveGroups();
      addMsg(g.gid, { id: rid(10), sys: true, text: `Groupe « ${name} » créé`, ts: Date.now() });
      g.members.forEach(mm => { if (mm !== MYID) { connect(mm); sec(mm, { t: 'ginvite', g: pubGroup(g) }); } });
      close(); openChat(g.gid);
    };
  });
};
function openContactProfile(id) {
  const c = contacts[id], cn = conns.get(id);
  modal(`<div class="mh"><h3>Profil</h3></div><div class="mb">
  ${profileCard(c, stOf(c), `<div class="pc-chips"><span class="chip">${SV.lock} ${cn && cn._key ? 'Chiffré de bout en bout' : 'Hors ligne'}</span></div>`)}
  <div class="note">${cn && cn._key ? 'Chiffrement de bout en bout actif. Pour être sûr de l’identité de ton contact, compare le code de sécurité ci-dessous.' : 'Hors ligne — le chiffrement sera renégocié à la prochaine connexion.'}</div>
  ${xSafetyHTML(c)}
  <div class="row"><button class="btn" id="cl">Effacer l’historique</button><button class="btn danger" id="rm">Supprimer le contact</button></div></div>`, (m, close) => {
    xBindSafety(m, id, close);
    m.querySelector('#cl').onclick = () => { msgs[id] = []; saveMsgs(id); close(); renderMsgs(); renderContacts(); };
    m.querySelector('#rm').onclick = () => askDelContact(id);
  });
}
function openGroupInfo(gid) {
  const g = groups[gid];
  modal(`<div class="mh"><h3>${esc(g.name)}</h3></div><div class="mb">
  <div class="note">Messages chiffrés de bout en bout, membre par membre. Un membre hors ligne ne reçoit pas les messages envoyés pendant son absence.</div>
  <div class="fld"><label>Membres (${g.members.length}/${GROUP_MAX})</label>${g.members.map(m => { const c = m === MYID ? profile : contacts[m]; const on = m === MYID || (contacts[m] && isOn(contacts[m])); return `<div class="mem">${av(c || { emoji: '🙂', color: '#7c5cff' }, 34, on ? 'online' : 'off')}<span>${esc(nameOf(m))}${m === g.owner ? ' (créateur)' : ''}</span></div>`; }).join('')}</div>
  <div class="row"><button class="btn" id="cl">Effacer l’historique</button><button class="btn danger" id="lv">Quitter le groupe</button></div></div>`, (m, close) => {
    m.querySelector('#cl').onclick = () => { msgs[gid] = []; saveMsgs(gid); close(); renderMsgs(); renderContacts(); };
    m.querySelector('#lv').onclick = () => {
      g.members.forEach(mm => mm !== MYID && sec(mm, { t: 'gleave', gid }));
      delete groups[gid]; delete msgs[gid]; obClear(gid); localStorage.removeItem('msgs:' + gid); convoDrop(gid); saveGroups(); cur = null; close(); renderContacts(); renderMain();
    };
  });
}
/* ---------- suppression d'un contact (fenêtre du profil + clic droit) ---------- */
function delContact(id) {
  if (!contacts[id]) return;
  const x = conns.get(id); x && x.close();
  delete contacts[id]; delete msgs[id]; obClear(id);
  store.set('msgs:' + id, []); try { localStorage.removeItem('msgs:' + id); } catch {}
  convoDrop(id); saveContacts();
  if (cur === id) { cur = null; renderMain(); }
  renderContacts();
}
function askDelContact(id) {
  if (!contacts[id]) return;
  modal(`<div class="mh"><h3>Supprimer ${esc(nameOf(id))} ?</h3></div><div class="mb">
  <div class="note">Le contact et tout votre historique seront effacés de ce PC.</div>
  <div class="row"><button class="btn" id="no">Annuler</button><button class="btn danger" id="yes">Supprimer</button></div></div>`, (m, close) => {
    m.querySelector('#no').onclick = close;
    m.querySelector('#yes').onclick = () => { close(); delContact(id); };
  });
}
