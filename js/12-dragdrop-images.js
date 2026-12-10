/* ---------- glisser-déposer ---------- */ /*RB*/
// Tauri : les fichiers déposés arrivent avec leur chemin par onDragDropEvent (l'évènement HTML5 « drop » n'existe plus pour les fichiers)
N.onFileDrop({
  enter: () => { if (cur && contacts[cur] && $('#drop')) $('#drop').classList.add('on'); },
  leave: () => { $('#drop') && $('#drop').classList.remove('on'); },
  drop: p => { if (cur && p.length) confirmSend(p); }
});

/* ---------- images ---------- */
function imgTo(file, w, h, q = .85) {
  return new Promise((res, rej) => {
    const rd = new FileReader();
    rd.onload = () => {
      const im = new Image();
      im.onload = () => {
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        const x = cv.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
        const s = Math.max(w / im.width, h / im.height), dw = im.width * s, dh = im.height * s;
        x.drawImage(im, (w - dw) / 2, (h - dh) / 2, dw, dh); res(cv.toDataURL('image/jpeg', q));
      };
      im.onerror = rej; im.src = rd.result;
    };
    rd.onerror = rej; rd.readAsDataURL(file);
  });
}
function cropImg(file, w, h, q = .85, round = false) {
  return new Promise((res, rej) => {
    const rd = new FileReader(); rd.onerror = rej;
    rd.onload = () => {
      const im = new Image(); im.onerror = rej;
      im.onload = () => {
        let VW = 440, VH = Math.round(VW * h / w);
        if (VH > 300) { VH = 300; VW = Math.round(VH * w / h); }
        const s0 = Math.max(VW / im.width, VH / im.height);
        let z = 1, ox = 0, oy = 0, drag = null;
        const o = document.createElement('div'); o.className = 'overlay crop';
        o.innerHTML = `<div class="modal"><div class="mh"><h3>Recadrer l’image</h3></div><div class="mb">
          <div class="cview ${round ? 'round' : ''}" style="width:${VW}px;height:${VH}px"><canvas width="${VW}" height="${VH}"></canvas><i class="cmask"></i></div>
          <div class="fld" style="margin-top:14px"><label>Zoom</label><div class="rng"><input type="range" id="cz" min="100" max="400" value="100"><span id="czv">100 %</span></div></div>
          <div class="note">Glisse l’image pour la déplacer ; molette ou curseur pour zoomer.</div>
          <div class="row" style="justify-content:flex-end"><button class="btn" id="cn">Annuler</button><button class="btn primary" id="cok">Appliquer</button></div></div></div>`;
        document.body.append(o);
        const cv = o.querySelector('canvas'), x = cv.getContext('2d'), zr = o.querySelector('#cz'), zv = o.querySelector('#czv');
        const draw = () => {
          const mx = Math.max(0, (im.width * s0 * z - VW) / 2), my = Math.max(0, (im.height * s0 * z - VH) / 2);
          ox = Math.min(mx, Math.max(-mx, ox)); oy = Math.min(my, Math.max(-my, oy));
          const dw = im.width * s0 * z, dh = im.height * s0 * z;
          x.fillStyle = '#000'; x.fillRect(0, 0, VW, VH); x.drawImage(im, VW / 2 + ox - dw / 2, VH / 2 + oy - dh / 2, dw, dh);
        };
        const setZ = v => { z = Math.min(4, Math.max(1, v)); zr.value = Math.round(z * 100); zv.textContent = Math.round(z * 100) + ' %'; draw(); };
        cv.onpointerdown = e => { drag = { x: e.clientX, y: e.clientY, ox, oy }; cv.setPointerCapture(e.pointerId); };
        cv.onpointermove = e => { if (drag) { ox = drag.ox + e.clientX - drag.x; oy = drag.oy + e.clientY - drag.y; draw(); } };
        cv.onpointerup = cv.onpointercancel = () => { drag = null; };
        cv.onwheel = e => { e.preventDefault(); setZ(z * (e.deltaY < 0 ? 1.08 : 1 / 1.08)); };
        zr.oninput = () => setZ(zr.value / 100);
        const onEsc = e => { if (e.key === 'Escape') { e.stopPropagation(); done(null); } };
        const done = v => { document.removeEventListener('keydown', onEsc, true); o.remove(); res(v); };
        document.addEventListener('keydown', onEsc, true);
        o.querySelector('#cn').onclick = () => done(null);
        o.querySelector('#cok').onclick = () => {
          const out = document.createElement('canvas'); out.width = w; out.height = h;
          const k = w / VW, so = Math.max(w / im.width, h / im.height) * z, dw = im.width * so, dh = im.height * so;
          const mx = Math.max(0, (dw - w) / 2), my = Math.max(0, (dh - h) / 2);
          const px = Math.min(mx, Math.max(-mx, ox * k)), py = Math.min(my, Math.max(-my, oy * k));
          const c2 = out.getContext('2d'); c2.fillStyle = '#000'; c2.fillRect(0, 0, w, h);
          c2.drawImage(im, w / 2 + px - dw / 2, h / 2 + py - dh / 2, dw, dh);
          done(out.toDataURL('image/jpeg', q));
        };
        draw();
      };
      im.src = rd.result;
    };
    rd.readAsDataURL(file);
  });
}
function pickImg(w, h, q, crop, round) {
  return new Promise(res => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*';
    i.onchange = () => { const f = i.files[0]; f ? (crop ? cropImg(f, w, h, q, round) : imgTo(f, w, h, q)).then(res, () => { toast('Image illisible'); res(null); }) : res(null); };
    i.click();
  });
}

