/* =====================================================================
   PERSONNALISATION ÉTENDUE
   sons · discussions · mise en page · profil · messages · souris · transitions
   ===================================================================== */
const xRand = (a, b) => a + Math.random() * (b - a);
const xPick = a => a[Math.floor(Math.random() * a.length)];

/* ---------- gabarits de réglages ---------- */
const xGrp = (t, inner) => `<div class="grp"><h4>${t}</h4>${inner}</div>`;
const xRng = (id, l, a, b, v, u) => `<div class="fld"><label>${l}</label><div class="rng"><input type="range" id="${id}" min="${a}" max="${b}" value="${v}"><span id="${id}v">${v}${u}</span></div></div>`;
const xSeg = (id, items) => `<div class="seg" id="${id}" style="margin-bottom:14px">${items.map(([v, l]) => `<button data-v="${v}">${l}</button>`).join('')}</div>`;
const xSw = (id, t, d) => `<div class="rowsp"><div><b>${t}</b>${d ? `<div style="color:var(--muted);font-size:.9em">${d}</div>` : ''}</div><label class="swt"><input type="checkbox" id="${id}"><span></span></label></div>`;
const xSel = (id, opts) => `<select id="${id}" style="margin-bottom:14px">${opts.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select>`;
const bSeg = (m, id, key, cb) => {
  const el = m.querySelector('#' + id), sy = () => el.querySelectorAll('button').forEach(b => b.classList.toggle('sel', String(ui[key]) === b.dataset.v));
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; ui[key] = b.dataset.v; saveUI(); applyUI(); sy(); cb && cb(); };
  sy();
};
const bRng = (m, id, key, unit, cb) => {
  const el = m.querySelector('#' + id), out = m.querySelector('#' + id + 'v');
  el.oninput = () => { ui[key] = +el.value; out.textContent = ui[key] + unit; saveUI(); applyUI(); cb && cb(); };
};
const bSw = (m, id, key, cb) => { const el = m.querySelector('#' + id); el.checked = !!ui[key]; el.onchange = () => { ui[key] = el.checked; saveUI(); applyUI(); cb && cb(); }; };
const bSel = (m, id, key, cb) => { const el = m.querySelector('#' + id); el.value = ui[key]; el.onchange = () => { ui[key] = el.value; saveUI(); applyUI(); cb && cb(); }; };
const bTxt = (m, id, key, cb) => { const el = m.querySelector('#' + id); el.value = ui[key]; el.oninput = () => { ui[key] = el.value; saveUI(); applyUI(); cb && cb(); }; };

/* ---------- couleurs ---------- */
function xHsl(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0;
  if (mx !== mn) {
    const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60;
  }
  return [h, s * 100, l * 100];
}
function xPal() {
  if (ui.clickCol === 'rainbow') return [0, 60, 120, 190, 260, 320].map(h => `hsl(${h},90%,62%)`);
  const [h, s, l] = xHsl(okCol(profile.color) ? profile.color : '#7c5cff');
  return [l, l + 14, l - 8, Math.min(92, l + 28)].map(x => `hsl(${h},${Math.max(55, s)}%,${Math.max(35, Math.min(88, x))}%)`);
}

