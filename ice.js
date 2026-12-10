// Serveurs STUN/TURN. Sans TURN, deux téléphones en 4G/5G ne se connectent souvent pas entre eux.
// Décommente et remplis la ligne TURN avec ton compte gratuit (ex. metered.ca), puis relance prepare-web.mjs.
// Attention : ce fichier est public sur le site, les identifiants TURN y sont visibles de tous.
window.RB_ICE = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  // { urls: 'turn:TON-SERVEUR:443?transport=tcp', username: 'IDENTIFIANT', credential: 'MOT-DE-PASSE' },
];
