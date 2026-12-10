const T = (name, dark, bg, panel, panel2, text, muted, line, bubble, accent) => ({ name, dark, bg, panel, panel2, text, muted, line, bubble, accent });
const THEMES = {
  sombre: T('Sombre', 1, '#0f1117', '#151821', '#1b1f2b', '#e8eaf2', '#8b91a5', '#252a38', '#222738', '#7c5cff'),
  clair: T('Clair', 0, '#f3f4f8', '#ffffff', '#eef0f6', '#1c2030', '#6b7285', '#e1e4ee', '#ffffff', '#5b6cff'),
  ardoise: T('Ardoise', 1, '#1e1f22', '#2b2d31', '#313338', '#f2f3f5', '#949ba4', '#3f4147', '#383a40', '#5865f2'),
  minuit: T('Minuit AMOLED', 1, '#000000', '#0a0a0a', '#131313', '#f0f0f0', '#808080', '#1f1f1f', '#181818', '#8b5cf6'),
  ocean: T('Océan', 1, '#0b1622', '#0f2133', '#14304a', '#e3f1ff', '#7fa3c4', '#1c3d5c', '#17395a', '#22a6f2'),
  foret: T('Forêt', 1, '#0e1612', '#131f19', '#1a2b22', '#e6f4ec', '#7fa38f', '#233a2d', '#1f3529', '#34d399'),
  crepuscule: T('Crépuscule', 1, '#1a1020', '#241530', '#2f1b3d', '#ffeaf5', '#b58aa8', '#43264f', '#3a2149', '#fb7185'),
  neon: T('Néon', 1, '#0a0014', '#12002a', '#1b0640', '#e9fbff', '#8f7fc0', '#33106b', '#230a52', '#00f0ff'),
  dracula: T('Dracula', 1, '#21222c', '#282a36', '#343746', '#f8f8f2', '#8b93b8', '#44475a', '#3b3e52', '#bd93f9'),
  nord: T('Nord', 1, '#2e3440', '#3b4252', '#434c5e', '#eceff4', '#9aa5b8', '#4c566a', '#4c566a', '#88c0d0'),
  sakura: T('Sakura', 0, '#fff0f5', '#ffffff', '#ffe3ec', '#4a2535', '#a0707f', '#f5c9d6', '#ffffff', '#ec4899'),
  cafe: T('Café', 0, '#f5ede3', '#fbf6ef', '#ede2d3', '#3b2e22', '#8a7560', '#dccdb8', '#ffffff', '#b45309')
};

const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
