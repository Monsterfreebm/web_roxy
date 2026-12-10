'use strict';
const N = window.native, { fs, path, ipc: rbIpc } = N, C = N.crypto, B = N.Buffer;
const PFX = 'p2pshare-', CH = 256 * 1024, GROUP_MAX = 3;
const ALPH = 'abcdefghjkmnpqrstuvwxyz23456789';
const ID_RE = /^[a-z0-9]{10}$/, GID_RE = /^g[a-z0-9]{8}$/;
const MEDIA_MAX = 100 * 1024 * 1024; // images / GIF / vidéos affichés dans le chat (stockage temporaire)
const MEDIA_MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp', avif: 'image/avif', apng: 'image/apng', svg: 'image/svg+xml', ico: 'image/x-icon', jfif: 'image/jpeg', jpe: 'image/jpeg', pjpeg: 'image/jpeg', pjp: 'image/jpeg', tif: 'image/tiff', tiff: 'image/tiff', heic: 'image/heic', heif: 'image/heif', mp4: 'video/mp4', m4v: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', ogv: 'video/ogg', mkv: 'video/x-matroska', avi: 'video/x-msvideo', wmv: 'video/x-ms-wmv', '3gp': 'video/3gpp', mpg: 'video/mpeg', mpeg: 'video/mpeg', ts: 'video/mp2t', mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', oga: 'audio/ogg', opus: 'audio/ogg', m4a: 'audio/mp4', aac: 'audio/aac', flac: 'audio/flac', weba: 'audio/webm' };
const mediaMime = n => { const m = /\.([a-z0-9]+)$/i.exec(String(n || '')); return m ? MEDIA_MIME[m[1].toLowerCase()] || null : null; };
const fileURL = p => N.fileUrl(p); /*RB*/
let MEDIA_DIR = null;
const EMOJIS = [...'😎😀🤓🥳😺🦊🐼🐸🦄🐙🚀🔥⚡🌈🎮🎧🎨👾🤖👻🍕🍀🌙🌞'];
const COLORS = ['#7c5cff', '#3b82f6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#a855f7'];
const BANNERS = [
  'linear-gradient(135deg,#7c5cff,#3b82f6)', 'linear-gradient(135deg,#f093fb,#f5576c)',
  'linear-gradient(135deg,#43e97b,#38f9d7)', 'linear-gradient(135deg,#fa709a,#fee140)',
  'linear-gradient(135deg,#30cfd0,#330867)', 'linear-gradient(135deg,#232526,#414345)'
];
const svg = (d, s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const FOLDER_D = '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>';
const FILE_D = '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>';
const SV = {
  fileUp: svg(FILE_D + '<path d="M12 18v-6"/><path d="m9 15 3-3 3 3"/>'),
  folderUp: svg(FOLDER_D + '<path d="M12 17v-6"/><path d="m9 14 3-3 3 3"/>'),
  file: svg(FILE_D + '<path d="M8 13h8M8 17h5"/>', 22),
  folder: svg(FOLDER_D, 22),
  smile: svg('<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><path d="M9 9h.01M15 9h.01"/>', 20),
  lock: svg('<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', 13),
  image: svg('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>', 20),
  music: svg('<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>', 20),
  mic: svg('<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v3"/>', 20),
  save: svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>', 16)
};
const STATUS = { online: 'En ligne', busy: 'Occupé', away: 'Absent', off: 'Hors ligne' };
