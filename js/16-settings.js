/* ---------- paramètres ---------- */
function dirSize(d) {
  let n = 0;
  try { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); n += f.isDirectory() ? dirSize(p) : fs.statSync(p).size; } } catch {}
  return n;
}
function clearMedia() {
  if (!MEDIA_DIR) return;
  try { for (const f of fs.readdirSync(MEDIA_DIR)) fs.rmSync(path.join(MEDIA_DIR, f), { recursive: true, force: true }); } catch {}
}
// mode 'profile' : clic sur la carte de profil (uniquement le profil)
// mode 'settings' : bouton Paramètres en bas de la barre latérale (navigation latérale : Apparence, Discussions, Transferts, Application)
// ---------- écriture dans l'aperçu ---------- /*RB-DESIGN*/
function rbInline(q) {
  let F;
  const park = () => {
    if (!F) {
      F = { nm: q('#nm'), pron: q('#x_pron'), cst: q('#x_cst'), bio: q('#bio') };
      F.nm.closest('.fld').hidden = true; F.bio.closest('.fld').hidden = true; F.pron.closest('.fld').hidden = true; F.cst.closest('.row').hidden = true;
      F.pron.placeholder = 'Pronoms'; F.bio.placeholder = 'À propos de moi'; F.nm.placeholder = 'Pseudo'; F.cst.placeholder = 'Statut personnalisé';
    }
    for (const f of Object.values(F)) q('#pvf').append(f);
  };
  const editing = () => { const a = document.activeElement; return !!a && q('#pv').contains(a) && a.matches('input,textarea'); };
  const slots = redraw => {
    const card = q('#pv .pc'), body = card && card.querySelector('.pc-body'); if (!body) return;
    const ph = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls + ' rb-ph'; e.textContent = text; return e; };
    const name = body.querySelector('.pc-name');
    let pron = body.querySelector('.pc-pron'); if (!pron) { pron = ph('span', 'pc-pron', 'Ajouter des pronoms'); body.querySelector('.pc-about').before(pron); }
    let cs = body.querySelector('.pc-cs'); if (!cs) { cs = ph('div', 'pc-cs', 'Ajouter un statut'); body.append(cs); }
    const bio = body.querySelector('.pc-about p');
    [[name, F.nm], [pron, F.pron], [cs, F.cst], [bio, F.bio]].forEach(([el, f]) => {
      el.classList.add('rb-edit'); el.title = 'Cliquer pour écrire';
      el.onclick = () => {
        const box = document.createElement('div'); box.className = el.className.replace(/ ?rb-(edit|ph)/g, '') + ' rb-in';
        box.append(f); el.replaceWith(box); f.focus();
        f.onblur = () => setTimeout(redraw, 0);
        f.onkeydown = e => { if (e.key === 'Enter' && f.tagName === 'INPUT') f.blur(); };
      };
    });
  };
  return { park, editing, slots };
}

function openSettings(mode = 'settings', tab = 'look') {
  const old = $('.overlay[data-k="' + mode + '"]'); if (old) { old.remove(); return; }
  const isP = mode === 'profile';
  let t;
  const save = () => { if (isP) return; saveProfile(); renderMe(); clearTimeout(t); t = setTimeout(broadcastProfile, 800); };
  const rng = (id, label, min, max, val, unit) => `<div class="fld"><label>${label}</label><div class="rng"><input type="range" id="${id}" min="${min}" max="${max}" value="${val}"><span id="${id}v">${val}${unit}</span></div></div>`;
  const seg = (id, items) => `<div class="seg" id="${id}">${items.map(([v, l]) => `<button data-v="${v}">${l}</button>`).join('')}</div>`;
  const grp = (title, inner) => `<div class="grp"><h4>${title}</h4>${inner}</div>`;
  const e2e = `<div class="pc-chips"><span class="chip">${SV.lock} Chiffrement de bout en bout</span></div>`;

  const PP = {
    ident: `${grp('Identité', `<div class="fld"><label>Pseudo</label><input id="nm" maxlength="30"></div>
      <div class="fld"><label>Bio</label><textarea id="bio" rows="2" maxlength="100" style="resize:none"></textarea></div>
      <div class="fld"><label>Statut</label><select id="st"><option value="online">En ligne</option><option value="busy">Occupé</option><option value="away">Absent</option></select></div>`)}`,
    photo: `${grp('Photo de profil', `<div class="row" id="emos" style="margin-bottom:10px">${EMOJIS.map(e => `<div class="emo" data-e="${e}">${e}</div>`).join('')}</div>
      <div class="row" style="margin-bottom:12px"><button class="btn sm" id="img">Importer et recadrer une photo</button><button class="btn sm" id="noimg">Retirer la photo</button></div>`)}`,
    banner: `${grp('Bannière', `<div class="row" id="bns" style="margin-bottom:10px">${BANNERS.map((b, i) => `<div class="bn" data-b="${i}" style="background:${b}"></div>`).join('')}
      <input type="color" id="bcol" title="Couleur unie" style="width:34px;height:34px;border:none;background:none;cursor:pointer"></div>
      <div class="row" style="margin-bottom:12px"><button class="btn sm" id="bimg">Importer et recadrer une bannière</button><button class="btn sm" id="nobimg">Retirer l’image</button></div>`)}`,
    pbg: `${grp('Fond du profil', `<div class="row" style="margin-bottom:12px"><button class="btn sm" id="pbg">Importer et recadrer un fond</button><button class="btn sm" id="nopbg">Retirer le fond</button></div>`)}`,
    tags: `${grp('Tags', `<div id="tagBox"></div><div class="note">Équipe un tag pour l’afficher à côté de ton pseudo. D’autres tags se débloquent avec un code : Paramètres → Sécurité → Échange de code.</div>`)}`,
    cfx: `${grp('Fond de conversation', `${cfxBox()}<div class="note">10 effets animés derrière tes messages (visibles seulement par toi). Clique pour l’équiper, un deuxième clic le retire. Le même réglage est dans le bouton Thème.</div>`)}`,
    fx: `${grp('Effets', `<div id="fxbox">${fxGrid()}</div><div class="note">Passe la souris sur un effet pour le voir en direct dans l’aperçu en haut ; clique pour l’équiper. Un deuxième clic le retire.</div>`)}`,
    note: `<div class="note">Après avoir choisi une image, tu peux la déplacer et régler le zoom avant de l’appliquer.</div>`
  };
  const X = xGroups();
  const G = {
    theme: `${grp('Thème', `<div class="thg" id="thg" style="margin-bottom:12px">${Object.entries(THEMES).map(([k, v]) => `<div class="thc" data-k="${k}"><div class="s2"><i style="background:${v.bg}"></i><i style="background:${v.panel}"></i><i style="background:${v.bubble}"></i><i style="background:${v.accent}"></i></div>${v.name}</div>`).join('')}</div>`)}`,
    accent: `${grp('Couleur d’accent (aussi celle de ton profil)', `<div class="row" id="cols" style="margin-bottom:12px">${COLORS.map(c => `<div class="sw" data-c="${c}" style="background:${c}"></div>`).join('')}<input type="color" id="cc" style="width:34px;height:34px;border:none;background:none;cursor:pointer"></div>`)}`,
    msgLook: `${grp('Densité et taille du texte', `<div class="fld"><label>Densité</label>${seg('dn', [['cozy', 'Confortable'], ['compact', 'Compact']])}</div>${rng('fs', 'Taille du texte', 12, 18, ui.fs, ' px')}${rng('rd', 'Arrondi des bulles', 4, 26, ui.radius, ' px')}`)}`,
    avatars: `${grp('Avatars', `<div class="fld">${seg('avs', [['round', 'Rond'], ['soft', 'Arrondi'], ['square', 'Carré']])}</div>`)}`,
    appwall: `${grp('Fond d’écran de l’application', `<div class="row" style="margin-bottom:12px"><button class="btn sm" id="awl">Importer un fond</button><button class="btn sm" id="noawl">Retirer</button></div>${rng('ab', 'Flou', 0, 30, ui.appBlur, ' px')}${rng('ad', 'Assombrissement', 0, 80, ui.appDim, ' %')}`)}`,
    chatwall: `${grp('Fond des discussions', `<div class="row" style="margin-bottom:12px"><button class="btn sm" id="wl">Importer un fond</button><button class="btn sm" id="nowl">Retirer</button></div>${rng('bl', 'Flou', 0, 14, ui.blur, ' px')}${rng('dm', 'Assombrissement', 0, 80, ui.dim, ' %')}`)}`,
    glass: `${grp('Liquid Glass', `<div class="rowsp"><div><b>Effet verre liquide</b><div style="color:var(--muted);font-size:.9em">Panneaux translucides, flou et reflets</div></div><label class="swt"><input type="checkbox" id="gl"><span></span></label></div>
      ${rng('po', 'Opacité des panneaux', 30, 100, ui.panelOp, ' %')}${rng('gb', 'Flou du verre', 4, 40, ui.glassBlur, ' px')}
      <div class="note">Baisse l’opacité pour laisser apparaître le fond d’écran à travers les panneaux, avec ou sans effet verre.</div>`)}`,
    anim: `${grp('Animations de l’interface', `<div class="fld">${seg('an', [['off', 'Aucune'], ['soft', 'Douces'], ['lively', 'Dynamiques']])}</div>`)}`,
    msganim: `${grp('Apparition des messages', `<div class="fld">${seg('ma', [['slide', 'Glissement'], ['pop', 'Rebond'], ['fade', 'Fondu']])}</div>
      <div class="m me" id="prevm" style="margin-bottom:12px"><div class="b" style="max-width:100%">Aperçu de l’animation</div></div>
      <button class="btn sm" id="prev" style="margin-bottom:12px">Rejouer l’aperçu</button>`)}`,
    startup: `${grp('Démarrage et arrière-plan', `<div class="rowsp"><div><b>Lancer au démarrage de Windows</b><div style="color:var(--muted);font-size:.9em">Roxy Better s’ouvre tout seul quand tu allumes ton PC</div></div><label class="swt"><input type="checkbox" id="sAuto"><span></span></label></div><div class="rowsp"><div><b>Démarrer en arrière-plan</b><div style="color:var(--muted);font-size:.9em">Au lancement automatique, l’app démarre réduite près de l’horloge</div></div><label class="swt"><input type="checkbox" id="sHid"><span></span></label></div><div class="rowsp"><div><b>Rester en arrière-plan à la fermeture</b><div style="color:var(--muted);font-size:.9em">Fermer la fenêtre ne coupe pas l’app : messages et fichiers continuent d’arriver. Pour quitter : clic droit sur l’icône près de l’horloge, ou Ctrl+Q.</div></div><label class="swt"><input type="checkbox" id="sBg"><span></span></label></div><div class="note" id="sNote" style="margin-top:4px"></div>`)}`,
    perf: `${grp('Performances', `<div class="rowsp"><div><b>Figer les GIF hors écran</b><div style="color:var(--muted);font-size:.9em">Seuls les GIF visibles à l’écran sont animés.</div></div><label class="swt"><input type="checkbox" id="sGifVis"><span></span></label></div><div class="rowsp"><div><b>Pause des vidéos et GIF en arrière-plan</b><div style="color:var(--muted);font-size:.9em">Les vidéos et GIF ne tournent que si l’app est au premier plan ; ils reprennent à ton retour.</div></div><label class="swt"><input type="checkbox" id="sPause"><span></span></label></div>`)}`,
    spam: `${grp('Anti-spam', `<div class="note">Au-delà de 5 messages en 4 secondes, l’envoi est bloqué pendant 3 secondes (un compte à rebours s’affiche dans la zone de saisie). Les messages reçus en rafale d’un contact sont aussi ignorés.</div>`)}`,
    upd: `${grp('Mises à jour', `<div class="rowsp"><div><b id="uVer">Version…</b><div id="uSt" style="color:var(--muted);font-size:.9em">…</div></div><button class="btn sm" id="uChk">Vérifier maintenant</button></div>${xSw('sWn', 'Fenêtre « Nouveautés » après une mise à jour', 'S’affiche une seule fois, au premier lancement de la nouvelle version')}<div class="row" style="margin-top:10px"><button class="btn sm" id="sWnOpen">Voir les nouveautés et l’historique</button></div>`)}`,
    xfer: `${grp('Transferts', `<div class="rowsp"><div><b>Limiter la vitesse d’envoi</b><div style="color:var(--muted);font-size:.9em">0 = illimité. Vaut pour tous tes envois en cours, pour garder de la bande passante.</div></div><div class="row" style="flex-wrap:nowrap;gap:6px;align-items:center"><input id="xLim" type="number" min="0" max="1000" step="1" style="width:80px"><span>Mo/s</span></div></div><div class="rowsp"><div><b>Envois simultanés</b><div style="color:var(--muted);font-size:.9em">Nombre de gros transferts envoyés en même temps ; les suivants attendent leur tour dans une file (0 = illimité). Les images, GIF et messages vocaux ne font jamais la queue.</div></div><div class="row" style="flex-wrap:nowrap;gap:6px;align-items:center"><input id="xMax" type="number" min="0" max="10" step="1" style="width:80px"></div></div><div class="rowsp"><div><b>Empêcher la mise en veille pendant un transfert</b><div style="color:var(--muted);font-size:.9em">Le PC reste éveillé tant qu’un envoi ou une réception est en cours (l’écran peut quand même s’éteindre)</div></div><label class="swt"><input type="checkbox" id="xSleep"><span></span></label></div><div class="note">Reprise automatique : si la connexion coupe, le transfert repart là où il s’était arrêté dès que le contact est de nouveau en ligne, même après un redémarrage de l’app. Tu peux aussi cliquer sur « Reprendre ».</div>`)}`,
    recv: `${grp('Réception des fichiers', `<div class="row" style="flex-wrap:nowrap;margin-bottom:12px"><input id="dl" readonly><button class="btn" id="bdl">Parcourir</button></div>`)}`,
    media: `${grp('Images, GIF et vidéos dans le chat', `<div class="note">Les images, GIF, vidéos et sons jusqu’à 100 Mo s’affichent directement dans la discussion. Ils sont stockés temporairement et supprimés à la fermeture de l’application ; le bouton d’enregistrement sur un média permet de le garder.</div>
      <div class="rowsp"><span id="mtmp" style="color:var(--muted)"></span><button class="btn sm" id="mclr">Vider maintenant</button></div>`)}`,
    links: `${grp('Liens et validation d’envoi', `<div class="fld"><label>Aperçu des liens (YouTube, Vimeo, vidéos, sons, GIF)</label><select id="sLink"><option value="click">Cliquer pour lire (recommandé)</option><option value="auto">Automatique</option><option value="off">Désactivé</option></select></div><div class="note">« Automatique » charge le contenu dès la réception : le site distant voit ton adresse IP.</div><div class="rowsp"><div><b>Lecture des vidéos YouTube</b><div style="color:var(--muted);font-size:.9em">yout-ube.com est un site tiers, indépendant de YouTube : il n’a pas accès aux cookies YouTube de ton navigateur, et n’y saisis aucun mot de passe.</div></div><select id="sYt"><option value="hyphen">yout-ube.com (dans l’application)</option><option value="app">Lecteur YouTube (dans l’application)</option><option value="youtube">youtube.com (ouvre le navigateur)</option></select></div><div class="rowsp"><div><b>Aperçu des sites et produits</b><div style="color:var(--muted);font-size:.9em">Titre et image (Amazon, Fnac…), si le site les autorise. Chargé quand le message est visible, même envoyé par un contact : le site et l’hébergeur de l’image voient ton adresse IP. Ne change rien aux GIF et aux sons.</div></div><label class="swt"><input type="checkbox" id="sWeb"><span></span></label></div><div class="rowsp"><div><b>Ne plus demander pour les images, vidéos et sons</b><div style="color:var(--muted);font-size:.9em">Sinon, une fenêtre de validation s’ouvre avant chaque envoi</div></div><label class="swt"><input type="checkbox" id="sSkip"><span></span></label></div>`)}`,
    giphy: `${grp('GIF (GIPHY)', `<div class="note">Clé API gratuite : connecte-toi sur developers.giphy.com, clique « Create an API Key », choisis « API », puis colle la clé ici.</div>
      <div class="row" style="flex-wrap:nowrap;margin-bottom:10px"><input id="gk" type="password" placeholder="Clé API GIPHY"><button class="btn sm primary" id="gks">Enregistrer</button></div>
      <div class="row" style="margin-bottom:12px"><button class="btn sm" id="gget">Obtenir une clé ↗</button><button class="btn sm" id="gdel">Supprimer la clé</button></div>`)}`,
    keys: `${grp('Raccourcis clavier', `<div class="rowsp" style="margin-bottom:8px"><span>Rechercher un contact</span><kbd>Ctrl + K</kbd></div><div class="rowsp" style="margin-bottom:8px"><span>Masquer / afficher la liste d’amis</span><kbd>Ctrl + B</kbd></div><div class="rowsp" style="margin-bottom:8px"><span>Mode compact de la liste</span><kbd>Ctrl + Maj + B</kbd></div><div class="rowsp" style="margin-bottom:8px"><span>Ajouter un contact</span><kbd>Ctrl + N</kbd></div><div class="rowsp" style="margin-bottom:8px"><span>Nouveau groupe</span><kbd>Ctrl + Maj + N</kbd></div><div class="rowsp" style="margin-bottom:8px"><span>Discussion précédente / suivante</span><kbd>Alt + ↑ / ↓</kbd></div><div class="rowsp" style="margin-bottom:8px"><span>Ouvrir la n-ième discussion</span><kbd>Ctrl + 1 … 9</kbd></div><div class="rowsp" style="margin-bottom:8px"><span>Écrire un message</span><kbd>Ctrl + L</kbd></div><div class="rowsp" style="margin-bottom:8px"><span>Emojis et GIF</span><kbd>Ctrl + E</kbd></div><div class="rowsp" style="margin-bottom:8px"><span>Envoyer une image, un GIF ou une vidéo</span><kbd>Ctrl + U</kbd></div><div class="rowsp" style="margin-bottom:8px"><span>Envoyer des fichiers</span><kbd>Ctrl + O</kbd></div><div class="rowsp" style="margin-bottom:8px"><span>Envoyer un dossier</span><kbd>Ctrl + Maj + O</kbd></div><div class="rowsp" style="margin-bottom:8px"><span>Coller une image ou des fichiers (capture d’écran, copie depuis l’explorateur)</span><kbd>Ctrl + V</kbd></div><div class="rowsp" style="margin-bottom:8px"><span>Copier le texte sélectionné, ou l’image survolée</span><kbd>Ctrl + C</kbd></div><div class="rowsp" style="margin-bottom:8px"><span>Couper / tout sélectionner / annuler dans un champ</span><kbd>Ctrl + X / A / Z</kbd></div><div class="rowsp" style="margin-bottom:8px"><span>Mon profil</span><kbd>Ctrl + P</kbd></div><div class="rowsp" style="margin-bottom:8px"><span>Paramètres</span><kbd>Ctrl + ,</kbd></div><div class="rowsp" style="margin-bottom:8px"><span>Fermer une fenêtre</span><kbd>Échap</kbd></div><div class="rowsp" style="margin-bottom:8px"><span>Plein écran</span><kbd>F11</kbd></div><div class="rowsp" style="margin-bottom:8px"><span>Outils de développement</span><kbd>F12</kbd></div><div class="rowsp" style="margin-bottom:8px"><span>Quitter complètement</span><kbd>Ctrl + Q</kbd></div><div class="note" style="margin-top:6px">Clic droit sur un message : réactions, copier, citer, transférer, modifier, supprimer, télécharger. Clic droit sur un contact : ouvrir, profil, effacer l’historique.</div>`)}`,
    sec: `<div class="note">${SV.lock} <b>Chiffrement de bout en bout.</b> Chaque connexion négocie une clé éphémère (X25519) signée par ton identité (Ed25519), puis tout est chiffré en AES-256-GCM : messages, noms de fichiers et contenu des fichiers. Personne d’autre que ton contact, pas même le serveur de mise en relation, ne peut les lire.</div>
    <div class="note">Ton code public est dérivé de ta clé d’identité, mais il peut être remplacé pendant que tu le partages. Pour vérifier un contact, ouvre son profil et comparez le code de sécurité par un autre moyen (en personne ou en appel où tu reconnais sa voix).</div>
    <div class="fld"><label>Mon code</label>${codeHTML()}</div>
    <div class="fld"><label>Empreinte de ma clé d’identité</label><input type="text" readonly class="mono" value="${esc(fingerprint())}"></div>
    <div class="note">Ta clé privée reste sur cet ordinateur (stockage local de l’application, non protégé par mot de passe).</div>
    ${accGroupHTML()}
    ${grp('Échange de code', `<div class="note">Saisis un code pour débloquer un tag ou un effet de profil. Tu choisis ensuite de l’équiper ou non : il s’affiche à côté de ton pseudo.</div>
      <div class="row" style="flex-wrap:nowrap;margin-bottom:12px"><input id="xcIn" placeholder="Entre ton code" maxlength="30" autocomplete="off"><button class="btn sm primary" id="xcAdd">Valider</button></div>
      <div id="tagList"></div>`)}`
  };
  const XP = xProfileHTML();
  const svgI = (d, n) => svg(d, n);
// une page d'effets par rubrique (profil, bannière, pseudo, étiquette, contact) : plus de tiroirs
const fxPage = sl => grp(sl.short, `<div class="fxbox"><div class="fxs" data-s="${sl.key}">${(slotList(sl), fxSlotHTML(sl))}</div></div><div class="note">Passe la souris sur un effet pour le voir dans l’aperçu ; clique pour l’équiper. Un deuxième clic le retire.</div>`);
const fxSl = k => FX_SLOTS.find(s => s.key === k);
const fxDesc = k => { const sl = fxSl(k); return `${sl.desc} · ${sl.ids.length - fxLocked(sl)} effets`; };
const PF = [
    ['avatar', 'Avatar', 'Photo de profil et cadre', PP.photo + PP.note + XP.frame, 'avatar', '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>', 'Apparence'],
    ['banner', 'Bannière et fond', 'Couleur, image, fond derrière la carte', PP.banner + PP.pbg + PP.note, 'card', '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="m21 15-5-5L5 21"/><circle cx="9" cy="9" r="1.5"/>', 'Apparence'],
    ['style', 'Style de la carte', 'Disposition, teinte et pronoms', XP.card, 'card', '<path d="M12 3l2.5 5.5L20 9.5l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-1z"/>', 'Apparence'],
    ['fxAv', 'Effets du profil', fxDesc('fxAv'), fxPage(fxSl('fxAv')), 'card', '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>', 'Effets', 'fxAv'],
    ['fxBan', 'Effets de bannière', fxDesc('fxBan'), fxPage(fxSl('fxBan')), 'banner', '<path d="M3 5h18M3 11c3-3 5-3 8 0s5 3 8 0M3 17c3-3 5-3 8 0s5 3 8 0"/>', 'Effets', 'fxBan'],
    ['fxBd', 'Effets sous-bannière', fxDesc('fxBd'), fxPage(fxSl('fxBd')), 'card', '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M7 14h6M7 17h10"/>', 'Effets', 'fxBd'],
    ['fxNm', 'Effets du pseudo', fxDesc('fxNm'), fxPage(fxSl('fxNm')), 'card', '<path d="M5 20 11 5l6 15M7.5 14h7"/>', 'Effets', 'fxNm'],
    ['fxTag', 'Effets de l’étiquette', fxDesc('fxTag'), fxPage(fxSl('fxTag')), 'tag', '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.2"/>', 'Effets', 'fxTag'],
    ['fxCt', 'Effets de contact', fxDesc('fxCt'), fxPage(fxSl('fxCt')), 'contact', '<rect x="3" y="4" width="18" height="6" rx="2"/><rect x="3" y="14" width="18" height="6" rx="2"/>', 'Effets', 'fxCt'],
    ['id', 'Identité', 'Pseudo, bio, statut et tag', PP.ident + XP.status + PP.tags, 'card', '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M14 10h4M14 14h4M6 16c.5-1.5 1.5-2 3-2s2.5.5 3 2"/>', 'Informations'],
    ['badges', 'Badges', '5 maximum', XP.badges, 'card', '<circle cx="12" cy="9" r="5"/><path d="m8.5 13.5-1.5 7.5 5-3 5 3-1.5-7.5"/>', 'Informations'],
    ['theme', 'Partager mon thème', 'Par code ou par fichier', XP.theme, 'card', '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>', 'Partage']
  ];
  const PF_SEC = [...new Set(PF.map(f => f[6]))];
  const pProfile = `<div class="pfm">
    <div class="pfm-nav">
      <div class="pfm-head"><h3>Mon profil</h3><p>Choisis une catégorie. L’aperçu se met à jour en direct.</p></div>
      ${PF_SEC.map(s => `<div class="pfm-sec">${s}</div><div class="pfm-list">${PF.filter(f => f[6] === s).map(([k, t, d, , , ic, , fk]) => `<button type="button" class="pfm-b" data-pg="${k}"><span class="pfm-ic">${svgI(ic, 18)}</span><span class="pfm-tx"><b>${t}</b><em>${d}</em></span>${fk ? `<small class="pfm-cur" data-cur="${fk}" hidden></small>` : ''}<i>›</i></button>`).join('')}</div>`).join('')}
      <div class="pfm-code"><div class="pfm-sec">Mon code</div><div class="rbrow">${codeHTML()}<span>Clique sur le code pour le copier.</span></div></div>
    </div>
    <div class="pfm-pv prof-side"><div class="pfm-t">Aperçu en direct</div><div id="pv"></div></div>
    <div class="rbpg" hidden>
      <div class="rbpg-bd"></div>
      <div class="rbpg-box" role="dialog">
        <div class="rbpg-h"><div class="rbpg-ht"><h3 id="rbpgT"></h3><p id="rbpgD"></p></div><button type="button" class="ico" id="rbpgX">✕</button></div>
        <div class="rbpg-b">
          <div class="rbpg-ctl">${PF.map(([k, , , h]) => `<div class="rbp" data-p="${k}" hidden>${h}</div>`).join('')}</div>
          <div class="rbpg-pv prof-side"><div class="pfm-t" id="rbpgPT">Aperçu</div><div id="ppv"></div></div>
        </div>
        <div class="rbpg-f"><span id="rbpgS"></span><button type="button" class="btn" id="rbpgC">Annuler</button><button type="button" class="btn primary" id="rbpgOk">Sauvegarder</button></div>
        <div class="rbpg-dlg" hidden><div class="rbpg-dc"><h4>Modifications non sauvegardées</h4><p>Veux-tu les sauvegarder avant de quitter ?</p><div><button type="button" class="btn" id="rbdK">Continuer à modifier</button><button type="button" class="btn danger" id="rbdD">Abandonner</button><button type="button" class="btn primary" id="rbdS">Sauvegarder</button></div></div></div>
      </div>
    </div>
  </div>`;

  const pane = (k, title, sub, inner) => `<div class="pane" data-pane="${k}"><div class="pth"><h3>${title}</h3><span>${sub}</span></div>${inner}</div>`;
  const pSettings =
    pane('look', 'Thème et couleurs', 'Le style général de l’application', G.theme + G.accent + G.msgLook + G.avatars) +
    pane('bg', 'Fonds et verre', 'Fonds d’écran, transparence et effet liquid glass', G.appwall + G.chatwall + G.glass) +
    pane('lay', 'Mise en page', 'Barre latérale, en-tête, bulles et police', X.sidebar + X.header + X.bubbles + X.layReset) +
    pane('anim', 'Animations et souris', 'Mouvements de l’interface, curseur et effets au clic', G.anim + G.msganim + X.trans + X.click + X.cursor + X.mouse) +
    pane('chat', 'Messages et médias', 'Mise en forme, liens, images, GIF et anti-spam', X.messages + G.links + G.media + G.giphy + G.spam) +
    pane('snd', 'Sons et notifications', 'Sons, notifications et plage silencieuse', X.sounds + X.dnd + X.presence + X.sndNote) +
    pane('xfer', 'Envoi et réception', 'Vitesse d’envoi, dossier de réception, mise en veille', G.xfer + G.recv) +
    pane('gen', 'Système et mises à jour', 'Démarrage, arrière-plan, performances et version', G.startup + G.perf + G.upd) +
    pane('keys', 'Raccourcis clavier', 'Gagne du temps au clavier', G.keys) +
    pane('sec', 'Sécurité et codes', 'Chiffrement, identité et tags à débloquer', G.sec);
  const NAV = [
    ['Apparence', [['look', svg('<circle cx="12" cy="12" r="9"/><path d="M12 3v18"/>', 16), 'Thème et couleurs'], ['bg', svg('<rect x="3" y="3" width="18" height="18" rx="2"/><path d="m21 15-5-5L5 21"/>', 16), 'Fonds et verre'], ['lay', svg('<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 9v12"/>', 16), 'Mise en page'], ['anim', svg('<path d="m4 4 7 17 2-7 7-2z"/>', 16), 'Animations et souris']]],
    ['Discussions', [['chat', svg('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>', 16), 'Messages et médias'], ['snd', svg('<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10 21h4"/>', 16), 'Sons et notifications']]],
    ['Transferts', [['xfer', svg('<path d="M3 6h6l2 2h10v11H3z"/>', 16), 'Envoi et réception']]],
    ['Application', [['gen', svg('<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="17" r="2"/>', 16), 'Système et mises à jour'], ['keys', svg('<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8"/>', 16), 'Raccourcis'], ['sec', svg('<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', 16), 'Sécurité et codes']]]
  ];
  const nav = `<nav class="tabs snav"><input id="ssearch" type="search" placeholder="Rechercher un réglage…" autocomplete="off">${NAV.map(([h, it]) => `<h5>${h}</h5>${it.map(([k, ic, l]) => `<button data-tab="${k}"><span>${ic}</span>${l}</button>`).join('')}`).join('')}</nav>`;

  modal(`<div class="mh"><h3>${isP ? 'Mon profil' : 'Paramètres'}</h3><button class="ico" id="x">✕</button></div>
  ${isP ? `<div class="mb">${pProfile}</div>` : `<div class="sbody">${nav}<div class="mb">${pSettings}</div></div>`}`, (m, close) => {
    const q = s => m.querySelector(s), qa = s => m.querySelectorAll(s);
    q('#x').onclick = close;
    if (isP) {
      const PAGES = Object.fromEntries(PF.map(([k, t, s, h, v]) => [k, { t, s, v }]));
      const PV_T = { avatar: 'Aperçu de l’avatar', banner: 'Aperçu de la bannière', contact: 'Aperçu dans ta liste d’amis', tag: 'Aperçu de l’étiquette' };
      let pg = null, snap = '';
      const pvHTML = (p, v) => v === 'avatar'
        ? `<div class="apv"><div class="apv-big">${av(p, 128)}</div><div class="apv-row">${av(p, 56)}<span>Liste de contacts</span></div><div class="apv-row">${av(p, 36)}<span>Dans un message</span></div><div class="apv-row">${av(p, 24)}<span>Petite taille</span></div></div>`
        : v === 'banner' ? `<div class="apv-clip">${profileCard(p, p.status, e2e)}</div>`
        : v === 'tag' ? profileCard({ ...p, tag: p.tag || 'rookie' }, p.status, e2e)
        : v === 'contact' ? `<div class="apv"><div class="apv-ct">${ctRowHTML(p)}</div><div class="apv-ct apv-off">${ctRowHTML({ ...p, fxCt: null, fxNm: null, name: 'Sans effet' })}</div></div>`
        : profileCard(p, p.status, e2e);
      const renderPv = o => {
        const p = o ? { ...profile, ...o } : profile;
        q('#pv').innerHTML = profileCard(p, p.status, e2e);
        if (pg) { q('#ppv').innerHTML = pvHTML(p, PAGES[pg].v); pgStat(); }
      };
      const sync = () => {
        renderPv();
        qa('.emo').forEach(e => e.classList.toggle('sel', !profile.image && e.dataset.e === profile.emoji));
        qa('.bn').forEach(e => e.classList.toggle('sel', !profile.bannerImg && !profile.bannerCol && +e.dataset.b === profile.banner));
        qa('.fxc').forEach(e => e.classList.toggle('sel', (e.dataset.fx || null) === (profile[e.dataset.s] || null)));
        q('#tagBox').innerHTML = tagListHTML();
        FX_SLOTS.forEach(sl => { const n = q('.pfm-cur[data-cur="' + sl.key + '"]'), c = fxCurLabel(sl); if (n) { n.textContent = c; n.hidden = !c; } });
      };
      q('#nm').value = profile.name; q('#bio').value = profile.bio; q('#st').value = profile.status;
      q('#bcol').value = profile.bannerCol || '#7c5cff';
      q('#nm').oninput = e => { profile.name = e.target.value.trim() || 'Utilisateur'; save(); sync(); };
      q('#bio').oninput = e => { profile.bio = e.target.value; save(); sync(); };
      q('#st').onchange = e => { profile.status = e.target.value; save(); sync(); };
      q('#emos').onclick = e => { const x = e.target.closest('.emo'); if (x) { profile.emoji = x.dataset.e; profile.image = null; save(); sync(); } };
      q('#img').onclick = async () => { const d = await pickImg(160, 160, .85, true, true); if (d) { profile.image = d; save(); sync(); } };
      q('#noimg').onclick = () => { profile.image = null; save(); sync(); };
      q('#bns').onclick = e => { const x = e.target.closest('.bn'); if (x) { profile.banner = +x.dataset.b; profile.bannerCol = null; profile.bannerImg = null; save(); sync(); } };
      q('#bcol').oninput = e => { profile.bannerCol = e.target.value; profile.bannerImg = null; save(); sync(); };
      q('#bimg').onclick = async () => { const d = await pickImg(640, 220, .8, true); if (d) { profile.bannerImg = d; save(); sync(); } };
      q('#nobimg').onclick = () => { profile.bannerImg = null; save(); sync(); };
      q('#pbg').onclick = async () => { const d = await pickImg(560, 340, .72, true); if (d) { profile.bgImg = d; save(); sync(); } };
      q('#nopbg').onclick = () => { profile.bgImg = null; save(); sync(); };
      // ---------- effets : une page par rubrique, survol = aperçu en direct, clic = équiper / retirer ----------
      let hv = null;
      const slotOf = el => FX_SLOTS.find(x => x.key === el.dataset.s);
      const fxClick = e => {
        const cc = e.target.closest('.fxcat');
        if (cc) { fxCat[cc.dataset.s] = cc.dataset.c; hv = null; cc.closest('.fxs').innerHTML = fxSlotHTML(FX_SLOTS.find(x => x.key === cc.dataset.s)); sync(); return; }
        const x = e.target.closest('.fxc'); if (!x) return;
        const sl = slotOf(x), id = x.dataset.fx, cur = profile[sl.key] || '';
        profile[sl.key] = id && id !== cur && sl.ids.includes(id) ? id : null; save(); sync();
      };
      const fxOver = e => {
        const x = e.target.closest('.fxc'); if (x === hv) return; hv = x;
        if (!x) return renderPv();
        const sl = slotOf(x); renderPv({ [sl.key]: sl.ids.includes(x.dataset.fx) ? x.dataset.fx : null });
      };
      qa('.fxbox').forEach(b => { b.onclick = fxClick; b.onmouseover = fxOver; b.onmouseleave = () => { hv = null; renderPv(); }; });
      bindTags(q('#tagBox'), () => { save(); sync(); qa('.fxc[data-s="fxTag"]').forEach(e => { e.querySelector('.fxt').outerHTML = fxThumb('fxTag', e.dataset.fx); }); });
      xBindProfile(q, qa, save, () => sync());
      sync();
      // ---------- pages de modification : brouillon, Sauvegarder, confirmation à la fermeture ----------
      const pgBox = q('.rbpg'), dlg = q('.rbpg-dlg');
      const changed = () => JSON.stringify(profile) !== snap;
      function pgStat() { q('#rbpgS').textContent = changed() ? 'Modifications non sauvegardées' : 'Aucune modification'; q('#rbpgOk').disabled = !changed(); }
      const refill = () => {
        q('#nm').value = profile.name || ''; q('#bio').value = profile.bio || ''; q('#st').value = profile.status;
        q('#bcol').value = profile.bannerCol || '#7c5cff';
      };
      const restore = () => { for (const k of Object.keys(profile)) delete profile[k]; Object.assign(profile, JSON.parse(snap)); };
      const finish = () => { pg = null; pgBox.hidden = true; dlg.hidden = true; };
      const openPage = k => {
        pg = k; snap = JSON.stringify(profile);
        qa('.rbp').forEach(e => { e.hidden = e.dataset.p !== k; });
        q('#rbpgT').textContent = PAGES[k].t;
        q('#rbpgD').textContent = PAGES[k].s;
        q('#rbpgPT').textContent = PV_T[PAGES[k].v] || 'Aperçu sur ton profil';
        pgBox.hidden = false; dlg.hidden = true; q('.rbpg-ctl').scrollTop = 0; renderPv();
      };
      const saveAll = () => { saveProfile(); renderMe(); clearTimeout(t); t = setTimeout(broadcastProfile, 300); snap = JSON.stringify(profile); finish(); sync(); toast('Profil sauvegardé'); };
      const discard = () => { restore(); xBindProfile(q, qa, save, () => sync()); refill(); finish(); sync(); };
      const tryClose = () => { if (!pg) return; if (changed()) dlg.hidden = false; else finish(); };
      q('.pfm-nav').onclick = e => { const b = e.target.closest('.pfm-b'); if (b) openPage(b.dataset.pg); };
      q('.rbpg-bd').onclick = tryClose; q('#rbpgX').onclick = tryClose; q('#rbpgC').onclick = tryClose;
      q('#rbpgOk').onclick = saveAll;
      q('#rbdK').onclick = () => { dlg.hidden = true; }; q('#rbdD').onclick = discard; q('#rbdS').onclick = saveAll;
      q('#x').onclick = () => pg ? tryClose() : close();
      // clic en dehors de la fenêtre ou Échap pendant une page : on demande avant de fermer
      const ov = m.closest('.overlay') || m;
      ov.addEventListener('mousedown', e => {
        if (pg && (e.target === ov || !m.contains(e.target))) { e.stopImmediatePropagation(); e.preventDefault(); tryClose(); }
      }, true);
      const onKey = e => {
        if (!m.isConnected) return document.removeEventListener('keydown', onKey, true);
        if (pg && e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); if (dlg.hidden) tryClose(); else dlg.hidden = true; }
      };
      document.addEventListener('keydown', onKey, true);
      return;
    }
    const SEGS = [['dn', 'density'], ['avs', 'avatar'], ['an', 'anim'], ['ma', 'msgAnim']];
    const sync = () => {
      qa('.sw').forEach(e => e.classList.toggle('sel', e.dataset.c === profile.color));
      qa('.thc').forEach(e => e.classList.toggle('sel', e.dataset.k === ui.theme));
      for (const [id, key] of SEGS) qa('#' + id + ' button').forEach(e => e.classList.toggle('sel', e.dataset.v === ui[key]));
      q('#cc').value = profile.color; q('#gl').checked = !!ui.glass;
    };
    const showTab = k => { qa('.tabs button').forEach(b => b.classList.toggle('sel', b.dataset.tab === k)); qa('.pane').forEach(p => p.classList.toggle('on', p.dataset.pane === k)); };
    q('.tabs').onclick = e => { const b = e.target.closest('button'); if (b) showTab(b.dataset.tab); };
    showTab(tab);
    // recherche d'un réglage : affiche toutes les sections et ne garde que les groupes qui correspondent
    const norm = v => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    q('#ssearch').oninput = e => {
      const v = norm(e.target.value.trim());
      q('.mb').classList.toggle('searching', !!v);
      qa('.pane .grp').forEach(g => { g.hidden = !!v && !norm(g.textContent).includes(v); });
      qa('.pane').forEach(p => p.classList.toggle('empty', !!v && ![...p.querySelectorAll('.grp')].some(g => !g.hidden)));
    };
    q('#thg').onclick = e => { const x = e.target.closest('.thc'); if (x) { ui.theme = x.dataset.k; profile.color = THEMES[ui.theme].accent; saveUI(); applyUI(); save(); sync(); } };
    q('#cols').onclick = e => { const x = e.target.closest('.sw'); if (x) { profile.color = x.dataset.c; applyUI(); save(); sync(); } };
    q('#cc').oninput = e => { profile.color = e.target.value; applyUI(); save(); sync(); };
    for (const [id, key] of SEGS) q('#' + id).onclick = e => { const x = e.target.closest('button'); if (x) { ui[key] = x.dataset.v; saveUI(); applyUI(); sync(); } };
    const bindRange = (id, key, unit) => { q('#' + id).oninput = e => { ui[key] = +e.target.value; q('#' + id + 'v').textContent = ui[key] + unit; saveUI(); applyUI(); }; };
    bindRange('fs', 'fs', ' px'); bindRange('rd', 'radius', ' px'); bindRange('bl', 'blur', ' px'); bindRange('dm', 'dim', ' %');
    bindRange('ab', 'appBlur', ' px'); bindRange('ad', 'appDim', ' %'); bindRange('po', 'panelOp', ' %'); bindRange('gb', 'glassBlur', ' px');
    q('#awl').onclick = async () => {
      const d = await pickImg(1600, 900, .7); if (!d) return;
      appWall = d; store.set('appwall', appWall);
      if (ui.panelOp > 80) { ui.panelOp = 70; q('#po').value = 70; q('#pov').textContent = '70 %'; saveUI(); }
      applyUI();
    };
    q('#noawl').onclick = () => { appWall = null; localStorage.removeItem('appwall'); applyUI(); };
    q('#wl').onclick = async () => { const d = await pickImg(1280, 720, .7); if (d) { wall = d; store.set('wall', wall); applyWall(); } };
    q('#nowl').onclick = () => { wall = null; localStorage.removeItem('wall'); applyWall(); };
    q('#gl').onchange = e => {
      ui.glass = e.target.checked;
      if (ui.glass && ui.panelOp > 70) { ui.panelOp = 55; q('#po').value = 55; q('#pov').textContent = '55 %'; }
      saveUI(); applyUI();
    };
    q('#prev').onclick = () => { const b = q('#prevm'); b.classList.remove('in'); void b.offsetWidth; b.classList.add('in'); };
    // général
    q('#dl').value = profile.dl;
    q('#bdl').onclick = async () => { const p = await rbIpc.invoke('pick', 'dir'); if (p[0]) { profile.dl = p[0]; q('#dl').value = p[0]; saveProfile(); } };
    const tmp = () => { q('#mtmp').textContent = 'Stockage temporaire : ' + fmtSize(MEDIA_DIR ? dirSize(MEDIA_DIR) : 0); };
    tmp();
    q('#mclr').onclick = () => { clearMedia(); tmp(); if (cur) renderMsgs(); toast('Stockage temporaire vidé'); };
    q('#gk').value = store.get('giphyKey', '');
    q('#gks').onclick = () => { const k = q('#gk').value.trim(); if (!/^[A-Za-z0-9]{16,64}$/.test(k)) return toast('Clé invalide'); store.set('giphyKey', k); toast('Clé GIPHY enregistrée'); };
    q('#gdel').onclick = () => { localStorage.removeItem('giphyKey'); q('#gk').value = ''; toast('Clé supprimée'); };
    q('#gget').onclick = () => rbIpc.invoke('open-url', 'https://developers.giphy.com/dashboard/');
    rbIpc.invoke('get-sys').then(s => {
      q('#sAuto').checked = !!s.autoStart; q('#sHid').checked = !!s.startHidden; q('#sBg').checked = !!s.keepBg;
      if (!s.packaged) q('#sNote').textContent = 'Le lancement automatique ne marche que dans la version installée (pas avec « npm start »).'; else q('#sNote').remove();
    });
    const pushSys = () => rbIpc.invoke('set-sys', { autoStart: q('#sAuto').checked, startHidden: q('#sHid').checked, keepBg: q('#sBg').checked });
    ['#sAuto', '#sHid', '#sBg'].forEach(s => { q(s).onchange = pushSys; });
    const updInfo = () => rbIpc.invoke('upd-info').then(i => { q('#uVer').textContent = 'Version ' + i.version; q('#uSt').textContent = i.ready ? 'Mise à jour prête : clique sur « Mettre à jour » en haut de la fenêtre' : i.status; }).catch(() => {});
    updInfo();
    q('#sWn').checked = ui.whatsNew !== false;
    q('#sWn').onchange = e => { ui.whatsNew = e.target.checked; saveUI(); };
    q('#sWnOpen').onclick = async () => { let v = null; try { v = (await rbIpc.invoke('upd-info')).version; } catch {} openWhatsNew(v); };
    q('#uChk').onclick = async () => { q('#uSt').textContent = 'Recherche…'; await rbIpc.invoke('upd-check'); setTimeout(updInfo, 1500); };
    q('#xLim').value = xfer.limit || 0;
    q('#xLim').onchange = e => { const v = Math.max(0, Math.min(1000, parseFloat(e.target.value) || 0)); xfer.limit = v; e.target.value = v; saveXfer(); toast(v ? `Limite d’envoi : ${v} Mo/s` : 'Vitesse d’envoi illimitée'); };
    q('#xMax').value = xfer.maxSend;
    q('#xMax').onchange = e => { const v = Math.max(0, Math.min(10, parseInt(e.target.value) || 0)); xfer.maxSend = v; e.target.value = v; saveXfer(); sendNext(); toast(v ? `Envois simultanés : ${v}` : 'Envois simultanés illimités'); };
    q('#xSleep').checked = !!xfer.noSleep;
    q('#xSleep').onchange = e => { xfer.noSleep = e.target.checked; saveXfer(); syncBusy(); };
    const drawTags = () => { q('#tagList').innerHTML = `<div class="fld"><label>Tes tags</label>${tagListHTML()}</div>`; };
    bindTags(q('#tagList'), () => { save(); drawTags(); });
    const xcGo = () => {
      const code = q('#xcIn').value.trim().toLowerCase(), fxId = Object.prototype.hasOwnProperty.call(FX_CODES, code) ? FX_CODES[code] : null, tag = Object.prototype.hasOwnProperty.call(CODES, code) ? CODES[code] : null;
      if (fxId) {
        if (!fxUnlock(fxId)) return toast('Effet déjà débloqué');
        q('#xcIn').value = ''; return toast(`Effet « ${FX[fxId]} » débloqué : ouvre Mon profil, rubrique Effets, catégorie Exclusif`);
      }
      if (!tag) return toast('Code invalide');
      if (ownedTags().includes(tag)) return toast('Tag déjà débloqué');
      profile.tags.push(tag); save(); drawTags(); q('#xcIn').value = '';
      toast(`Tag « ${TAGS[tag].label} » débloqué : équipe-le dans la liste`);
    };
    q('#xcAdd').onclick = xcGo; q('#xcIn').addEventListener('keydown', e => e.key === 'Enter' && xcGo());
    drawTags(); accBind(q);
    q('#sLink').value = ui.linkPrev || 'click';
    q('#sLink').onchange = e => { ui.linkPrev = e.target.value; saveUI(); if (cur) renderMsgs(); };
    q('#sYt').value = ytMode();
    q('#sYt').onchange = e => { ui.ytPlay = e.target.value; saveUI(); if (cur) renderMsgs(); };
    q('#sWeb').checked = ui.webPrev === true;
    q('#sWeb').onchange = e => { ui.webPrev = e.target.checked; saveUI(); if (cur) renderMsgs(); };
    q('#sSkip').checked = !!ui.skipMediaConfirm;
    q('#sSkip').onchange = e => { ui.skipMediaConfirm = e.target.checked; saveUI(); };
    q('#sGifVis').checked = ui.gifVis !== false;
    q('#sGifVis').onchange = e => { ui.gifVis = e.target.checked; saveUI(); gifSyncAll(); };
    q('#sPause').checked = !!ui.pauseBg;
    q('#sPause').onchange = e => { ui.pauseBg = e.target.checked; saveUI(); fxPause(); if (!ui.pauseBg) freezeMedia(false); else if (idle) freezeMedia(true); };
    sync();
    xBind(m);
  }, isP ? 'wide profil' : 'wide settings', mode);
}

