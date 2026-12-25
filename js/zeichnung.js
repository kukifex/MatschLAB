/* MatschLAB - zeichnung.js: everything that is drawn on top of the tank: jars, brass buttons, icons, tools, the pointing hand.
   No emojis, no ready-made buttons. All drawings are made in a box of 100 x 100 around (0, 0) unless said otherwise. */
import { S } from './stoffe.js';
export const FARBE = { links: '#ff9a3c', rechts: '#38e0d0', tinte: '#2a1a4a', messing: ['#fff0c4', '#e2ab54', '#a96b22', '#6b3d10'] };
export const Z = { atlas: null };
Z.ladeAtlas = function () { return new Promise(function (ok) { var i = new Image(); i.onload = function () { Z.atlas = i; ok(); }; i.onerror = function () { ok(); }; i.src = 'img/stoffe.webp'; }); };
export function lin(c, x0, y0, x1, y1, s) { var g = c.createLinearGradient(x0, y0, x1, y1); s.forEach(function (f, i) { g.addColorStop(i / (s.length - 1), f); }); return g; }
export function rad(c, x, y, r, s, r0) { var g = c.createRadialGradient(x, y, r0 || 0, x, y, r); s.forEach(function (f, i) { g.addColorStop(i / (s.length - 1), f); }); return g; }
function pfad(c, p, f, s, b) { c.beginPath(); p(c); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = b || 3; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); } }
export { pfad };
Z.stoff = function (c, k, x, y, b, h) { var n = typeof k === 'string' ? S[k] : k; if (Z.atlas) { var g = Z.atlas.width / 10, q = Math.min(1, h / b); c.drawImage(Z.atlas, (n % 10) * g + 1, Math.floor(n / 10) * g + 1, g - 2, (g - 2) * Math.min(1, q), x, y, b, h); } else { c.fillStyle = '#888'; c.fillRect(x, y, b, h); } };

/* round brass button with an enamel middle */
Z.knopf = function (c, x, y, r, farbe, gedrueckt) {
    c.save(); c.translate(x, y); if (gedrueckt) { c.scale(0.94, 0.94); }
    pfad(c, function () { c.ellipse(0, r * 0.12, r * 1.02, r * 1.0, 0, 0, 7); }, 'rgba(5,2,20,.45)');
    pfad(c, function () { c.arc(0, 0, r, 0, 7); }, lin(c, -r * 0.6, -r, r * 0.6, r, FARBE.messing)); pfad(c, function () { c.arc(0, 0, r * 0.86, 0, 7); }, lin(c, 0, -r, 0, r, ['#7a4a16', '#e8b765']));
    pfad(c, function () { c.arc(0, 0, r * 0.80, 0, 7); }, rad(c, -r * 0.2, -r * 0.35, r * 1.2, [farbe[0], farbe[1], farbe[2]])); pfad(c, function () { c.ellipse(-r * 0.12, -r * 0.46, r * 0.5, r * 0.22, -0.2, 0, 7); }, 'rgba(255,255,255,.28)');
    c.restore();
};
/* glass jar with material: b x h box around (0,0) */
Z.glas = function (c, k, b, h, o) {
    o = o || {}; var w = b / 2, u = h / 2, hals = w * 0.66, r = Math.min(b, h) * 0.17, voll = o.voll == null ? 0.72 : o.voll;
    function koerper(rand) { c.beginPath(); c.moveTo(-hals, -u * 0.72); c.bezierCurveTo(-hals, -u * 0.60, -w + rand, -u * 0.62, -w + rand, -u * 0.36); c.lineTo(-w + rand, u - r - rand); c.quadraticCurveTo(-w + rand, u - rand, -w + r + rand, u - rand); c.lineTo(w - r - rand, u - rand); c.quadraticCurveTo(w - rand, u - rand, w - rand, u - r - rand); c.lineTo(w - rand, -u * 0.36); c.bezierCurveTo(w - rand, -u * 0.62, hals, -u * 0.60, hals, -u * 0.72); c.closePath(); }
    pfad(c, function () { c.ellipse(0, u + 1, w * 0.96, h * 0.05, 0, 0, 7); }, 'rgba(5,2,20,.5)');
    if (o.schein) { c.save(); c.shadowColor = o.schein; c.shadowBlur = o.weite || 26; koerper(0); c.fillStyle = o.schein; c.fill(); c.restore(); }
    koerper(0); c.fillStyle = lin(c, -w, 0, w, 0, ['rgba(200,215,255,.42)', 'rgba(130,140,200,.20)', 'rgba(190,205,255,.36)']); c.fill();
    c.save(); koerper(w * 0.09); c.clip(); var oben = u - h * voll * 0.86;
    c.beginPath(); if (o.art === 'haufen') { c.moveTo(-w, oben + h * 0.07); c.quadraticCurveTo(-w * 0.35, oben - h * 0.07, 0, oben - h * 0.05); c.quadraticCurveTo(w * 0.4, oben - h * 0.04, w, oben + h * 0.09); } else { c.moveTo(-w, oben + 1); c.quadraticCurveTo(-w * 0.5, oben - h * 0.02, 0, oben + 1); c.quadraticCurveTo(w * 0.5, oben + h * 0.02, w, oben); }
    c.lineTo(w, u); c.lineTo(-w, u); c.closePath(); c.save(); c.clip();
    if (o.inhalt) { c.fillStyle = 'rgba(40,24,90,.0)'; c.fillRect(-w, -u, b, h); } else { Z.stoff(c, k, -w, oben - h * 0.08, b, h); c.fillStyle = lin(c, 0, oben, 0, u, ['rgba(255,255,255,.20)', 'rgba(255,255,255,0)', 'rgba(10,0,30,.30)']); c.fillRect(-w, -u, b, h); }
    c.restore(); if (o.inhalt) { o.inhalt(c, w, u); } c.restore();
    koerper(0); c.lineWidth = Math.max(2, b * 0.022); c.strokeStyle = 'rgba(232,242,255,.85)'; c.stroke();
    pfad(c, function () { c.moveTo(-w * 0.76, -u * 0.18); c.quadraticCurveTo(-w * 0.82, u * 0.2, -w * 0.72, u * 0.52); }, null, 'rgba(255,255,255,.75)', b * 0.055); pfad(c, function () { c.moveTo(w * 0.74, -u * 0.12); c.lineTo(w * 0.76, u * 0.1); }, null, 'rgba(255,255,255,.45)', b * 0.035);
    // rim and cork
    pfad(c, function () { c.roundRect(-hals * 0.92, -u * 1.0, hals * 1.84, u * 0.30, u * 0.08); }, lin(c, -hals, 0, hals, 0, ['#b9814a', '#f0c78e', '#c38a52', '#8a5a30'])); pfad(c, function () { c.roundRect(-hals * 1.08, -u * 0.80, hals * 2.16, u * 0.13, u * 0.06); }, lin(c, -hals, 0, hals, 0, ['rgba(220,232,255,.9)', 'rgba(255,255,255,.95)', 'rgba(170,185,230,.9)']));
};

/* ---- icons ---- */
var W = '#fffaf0', T = FARBE.tinte;
export const ICON = {
    szenen: function (c) {
        c.save(); c.rotate(-0.12); pfad(c, function () { c.roundRect(-34, -26, 56, 46, 6); }, '#fff6e0', T, 3); c.restore();
        c.save(); c.rotate(0.07); pfad(c, function () { c.roundRect(-26, -24, 60, 50, 6); }, '#fffdf6', T, 3.4); c.beginPath(); c.roundRect(-20, -18, 48, 38, 3); c.clip(); c.fillStyle = lin(c, 0, -18, 0, 20, ['#5cc0ff', '#d6f1ff']); c.fillRect(-20, -18, 48, 38);
        pfad(c, function () { c.arc(16, -8, 6, 0, 7); }, '#ffd84a'); pfad(c, function () { c.moveTo(-20, 20); c.lineTo(-4, -8); c.lineTo(4, -8); c.lineTo(20, 20); }, '#7a5a8a'); pfad(c, function () { c.moveTo(-6, -8); c.quadraticCurveTo(0, -20, 6, -8); c.lineTo(9, 4); c.lineTo(3, -2); c.lineTo(-1, 8); c.closePath(); }, '#ff6a1f'); pfad(c, function () { c.moveTo(-20, 20); c.lineTo(-20, 12); c.quadraticCurveTo(4, 4, 28, 14); c.lineTo(28, 20); }, '#3fae5a'); c.restore();
    },
    buch: function (c) {
        pfad(c, function () { c.moveTo(0, -20); c.quadraticCurveTo(-18, -32, -40, -24); c.lineTo(-40, 24); c.quadraticCurveTo(-18, 18, 0, 30); c.quadraticCurveTo(18, 18, 40, 24); c.lineTo(40, -24); c.quadraticCurveTo(18, -32, 0, -20); }, '#fff8e6', T, 3.6); pfad(c, function () { c.moveTo(0, -20); c.lineTo(0, 30); }, null, T, 3);
        pfad(c, function () { c.roundRect(-33, -16, 24, 20, 3); }, '#ffb35c'); pfad(c, function () { c.roundRect(10, -16, 24, 20, 3); }, '#6fd6ff'); pfad(c, function () { stern(c, -21, -6, 7, 3.2); }, '#fff'); pfad(c, function () { c.moveTo(22, -14); c.bezierCurveTo(14, -3, 30, -3, 22, -14); }, '#fff'); pfad(c, function () { c.moveTo(-32, 12); c.lineTo(-12, 11); c.moveTo(12, 11); c.lineTo(32, 12); }, null, '#cbb9a0', 3);
    },
    foto: function (c) {
        pfad(c, function () { c.roundRect(-38, -20, 76, 48, 10); }, lin(c, 0, -20, 0, 28, ['#ff7f9d', '#c83e6c']), T, 3.6); pfad(c, function () { c.moveTo(-14, -20); c.lineTo(-8, -32); c.lineTo(12, -32); c.lineTo(18, -20); }, '#e8587f', T, 3.6); pfad(c, function () { c.arc(1, 4, 17, 0, 7); }, '#fff', T, 3.2); pfad(c, function () { c.arc(1, 4, 11.5, 0, 7); }, rad(c, -3, 0, 13, ['#bff2ff', '#3a8fe0', '#1c2f78'])); pfad(c, function () { c.arc(-3, 0, 3.4, 0, 7); }, '#fff'); pfad(c, function () { c.arc(28, -11, 4, 0, 7); }, '#ffe88a');
    },
    tag: function (c, o) {
        c.save(); c.beginPath(); c.rect(-50, -50, 50, 100); c.clip(); for (var i = 0; i < 12; i++) { c.save(); c.rotate(i * Math.PI / 6); pfad(c, function () { c.moveTo(-5, -26); c.lineTo(0, -40); c.lineTo(5, -26); }, '#ffd23c'); c.restore(); } pfad(c, function () { c.arc(0, 0, 23, 0, 7); }, rad(c, -6, -6, 28, ['#fff6b8', '#ffc62e']), T, 3); c.restore();
        c.save(); c.beginPath(); c.rect(0, -50, 50, 100); c.clip(); pfad(c, function () { c.arc(0, 0, 32, 0, 7); }, lin(c, 0, -32, 0, 32, ['#2a2f7a', '#4a58b8'])); pfad(c, function () { c.arc(4, 0, 21, -1.9, 1.9); c.quadraticCurveTo(12, 0, -3, -20); }, '#fdf6d0'); [[20, -14, 3], [23, 8, 2.2], [13, 20, 2]].forEach(function (s) { pfad(c, function () { stern(c, s[0], s[1], s[2] * 1.6, s[2] * 0.7); }, '#fff'); }); c.restore(); pfad(c, function () { c.moveTo(0, -34); c.lineTo(0, 34); }, null, T, 3);
    },
    schnell: function (c) { [-30, -2].forEach(function (x, i) { pfad(c, function () { c.moveTo(x, -26); c.quadraticCurveTo(x, -30, x + 5, -27); c.lineTo(x + 32, -3); c.quadraticCurveTo(x + 35, 0, x + 32, 3); c.lineTo(x + 5, 27); c.quadraticCurveTo(x, 30, x, 26); c.closePath(); }, lin(c, 0, -28, 0, 28, ['#fffdf0', i ? '#ffd45c' : '#ffb13c']), T, 3.6); }); },
    schau: function (c) {
        pfad(c, function () { c.moveTo(-42, 0); c.quadraticCurveTo(0, -46, 42, 0); c.quadraticCurveTo(0, 46, -42, 0); }, '#fff', T, 3.8); pfad(c, function () { c.arc(0, 0, 19, 0, 7); }, rad(c, 0, 4, 20, ['#9af0b8', '#2ea86a', '#125a40'])); pfad(c, function () { c.arc(0, 0, 9, 0, 7); }, '#1a1030'); pfad(c, function () { c.arc(-6, -7, 5, 0, 7); }, '#fff'); [-0.7, 0, 0.7].forEach(function (a) { pfad(c, function () { c.moveTo(Math.sin(a) * 32, -Math.cos(a) * 28 - 2); c.lineTo(Math.sin(a) * 40, -Math.cos(a) * 38 - 2); }, null, T, 4); });
    },
    ruettel: function (c) {
        c.save(); c.rotate(0.2); c.scale(0.62, 0.66); Z.glas(c, 'GLITZER', 78, 100, { art: 'haufen', voll: 0.6 }); c.restore(); [[-1, 0], [1, 0]].forEach(function (s) { pfad(c, function () { c.arc(s[0] * 14, 0, 27, s[0] < 0 ? 2.5 : -0.62, s[0] < 0 ? 3.75 : 0.62); }, null, W, 5); pfad(c, function () { c.arc(s[0] * 17, 0, 34, s[0] < 0 ? 2.75 : -0.4, s[0] < 0 ? 3.5 : 0.4); }, null, W, 4); });
    },
    hebel: function (c, o) {
        var a = o && o.unten ? 0.85 : -0.6; pfad(c, function () { c.roundRect(-30, 14, 60, 20, 8); }, lin(c, 0, 14, 0, 34, ['#9fb0cf', '#4a587a']), T, 3.4); pfad(c, function () { c.roundRect(-8, 6, 16, 14, 4); }, '#33405e'); c.save(); c.translate(0, 18); c.rotate(a); pfad(c, function () { c.roundRect(-5, -46, 10, 46, 5); }, lin(c, -5, 0, 5, 0, ['#f0f5ff', '#8fa0c0']), T, 3); pfad(c, function () { c.arc(0, -48, 12, 0, 7); }, rad(c, -4, -52, 16, ['#ffb0a0', '#f0382e', '#96121a']), T, 3.2); c.restore();
        [[-24, 40, 4], [0, 44, 5], [22, 41, 4]].forEach(function (t) { pfad(c, function () { tropfen(c, t[0], t[1], t[2]); }, '#6fd6ff'); });
    },
    zurueck: function (c) { pfad(c, function () { c.arc(3, 5, 23, -2.6, 2.2); }, null, T, 15); pfad(c, function () { c.arc(3, 5, 23, -2.6, 2.2); }, null, W, 8.5); pfad(c, function () { c.moveTo(-34, -6); c.lineTo(-19, -27); c.lineTo(-5, -3); c.closePath(); }, W, T, 3.4); },
    zu: function (c) { pfad(c, function () { c.moveTo(-20, -20); c.lineTo(20, 20); c.moveTo(20, -20); c.lineTo(-20, 20); }, null, T, 18); pfad(c, function () { c.moveTo(-20, -20); c.lineTo(20, 20); c.moveTo(20, -20); c.lineTo(-20, 20); }, null, W, 10); },
    auf: function (c) { pfad(c, function () { c.moveTo(-30, 14); c.quadraticCurveTo(-33, 18, -27, 18); c.lineTo(27, 18); c.quadraticCurveTo(33, 18, 30, 14); c.lineTo(4, -19); c.quadraticCurveTo(0, -23, -4, -19); c.closePath(); }, lin(c, 0, -22, 0, 18, ['#fffdf4', '#ffd98a']), T, 3.6); },
    zahnrad: function (c) { pfad(c, function () { for (var i = 0; i < 16; i++) { var a = i * Math.PI / 8, r = i % 2 ? 25 : 35; c.lineTo(Math.cos(a - 0.12) * r, Math.sin(a - 0.12) * r); c.lineTo(Math.cos(a + 0.12) * r, Math.sin(a + 0.12) * r); } c.closePath(); c.moveTo(11, 0); c.arc(0, 0, 11, 0, 7, true); }, lin(c, 0, -34, 0, 34, ['#dfe6f6', '#7a88a8']), T, 3); },
    sichern: function (c) { pfad(c, function () { c.moveTo(-9, -34); c.lineTo(9, -34); c.lineTo(9, -4); c.lineTo(24, -4); c.lineTo(0, 20); c.lineTo(-24, -4); c.lineTo(-9, -4); c.closePath(); }, W, T, 3.6); pfad(c, function () { c.moveTo(-30, 20); c.lineTo(-30, 32); c.lineTo(30, 32); c.lineTo(30, 20); }, null, T, 11); pfad(c, function () { c.moveTo(-30, 20); c.lineTo(-30, 32); c.lineTo(30, 32); c.lineTo(30, 20); }, null, W, 5); },
    // groups of the shelf
    g0: function (c) { pfad(c, function () { c.moveTo(-38, 26); c.quadraticCurveTo(-12, -22, 0, -22); c.quadraticCurveTo(12, -22, 38, 26); c.closePath(); }, lin(c, 0, -20, 0, 26, ['#ffe08a', '#d2933f']), T, 3.4); [[0, -34], [-6, -28], [7, -30]].forEach(function (p) { pfad(c, function () { c.arc(p[0], p[1], 3, 0, 7); }, '#ffe08a'); }); },
    g1: function (c) { pfad(c, function () { tropfen(c, 0, 0, 27); }, rad(c, -6, 4, 34, ['#bdf0ff', '#2f9df0', '#1650b0']), T, 3.4); pfad(c, function () { c.ellipse(-9, 10, 4, 8, 0.5, 0, 7); }, 'rgba(255,255,255,.75)'); },
    g2: function (c) { pfad(c, function () { c.moveTo(-32, -6); c.lineTo(-4, -20); c.lineTo(32, -10); c.lineTo(30, 20); c.lineTo(2, 34); c.lineTo(-30, 20); c.closePath(); }, '#8a92a8', T, 3.4); pfad(c, function () { c.moveTo(-32, -6); c.lineTo(-4, -20); c.lineTo(32, -10); c.lineTo(2, 5); c.closePath(); }, '#c3cadb', T, 2.6); pfad(c, function () { c.moveTo(2, 5); c.lineTo(2, 33); }, null, T, 2.6); },
    g3: function (c) { pfad(c, function () { c.moveTo(0, 34); c.quadraticCurveTo(-3, 12, 0, -4); }, null, '#3f9a34', 7); pfad(c, function () { c.moveTo(0, 20); c.quadraticCurveTo(22, 20, 26, 4); c.quadraticCurveTo(6, 2, 0, 20); }, '#6cc24a', T, 2.6); for (var i = 0; i < 6; i++) { c.save(); c.translate(0, -12); c.rotate(i * Math.PI / 3); pfad(c, function () { c.ellipse(0, -15, 9, 12, 0, 0, 7); }, '#ff6fb0', T, 2.4); c.restore(); } pfad(c, function () { c.arc(0, -12, 9, 0, 7); }, '#ffd23c', T, 2.4); },
    g4: function (c) { pfad(c, function () { wolke(c, 0, -2, 1); }, lin(c, 0, -28, 0, 16, ['#ffffff', '#b8c6ea']), T, 3.4); [[-18, 26], [0, 32], [18, 26]].forEach(function (p) { pfad(c, function () { tropfen(c, p[0], p[1], 5); }, '#6fd6ff', T, 1.8); }); },
    g5: function (c) { ICON.SCHAUFEL(c); },
    // tools
    SCHAUFEL: function (c) { c.save(); c.rotate(0.62); pfad(c, function () { c.roundRect(-5, -44, 10, 46, 5); }, lin(c, -5, 0, 5, 0, ['#f0b878', '#a5642f']), T, 3); pfad(c, function () { c.roundRect(-14, -50, 28, 11, 5); }, '#e0503c', T, 3); pfad(c, function () { c.moveTo(-17, 0); c.lineTo(17, 0); c.quadraticCurveTo(20, 26, 0, 42); c.quadraticCurveTo(-20, 26, -17, 0); }, lin(c, -17, 0, 17, 0, ['#ff8a6a', '#e0503c', '#a02c22']), T, 3.2); pfad(c, function () { c.moveTo(-8, 8); c.quadraticCurveTo(-9, 22, -2, 30); }, null, 'rgba(255,255,255,.6)', 4); c.restore(); },
    ROHR: function (c) { pfad(c, function () { c.moveTo(-30, -34); c.lineTo(-30, 0); c.quadraticCurveTo(-30, 22, -8, 22); c.lineTo(38, 22); }, null, T, 27); pfad(c, function () { c.moveTo(-30, -34); c.lineTo(-30, 0); c.quadraticCurveTo(-30, 22, -8, 22); c.lineTo(38, 22); }, null, '#d98a44', 20); pfad(c, function () { c.moveTo(-34, -34); c.lineTo(-34, 0); c.quadraticCurveTo(-34, 17, -8, 17); c.lineTo(38, 17); }, null, '#ffdcae', 4); pfad(c, function () { c.roundRect(-46, -42, 32, 12, 4); }, '#ffc98a', T, 3); pfad(c, function () { c.roundRect(30, 6, 12, 32, 4); }, '#ffc98a', T, 3); },
    STOPFEN: function (c) { pfad(c, function () { c.moveTo(0, -20); c.bezierCurveTo(24, -44, 30, -10, 14, -30); }, null, '#d8dff0', 4); pfad(c, function () { c.arc(0, -22, 7, 0, 7); }, null, '#d8dff0', 4.5); pfad(c, function () { c.moveTo(-26, -10); c.lineTo(26, -10); c.lineTo(19, 22); c.lineTo(-19, 22); c.closePath(); }, lin(c, -26, 0, 26, 0, ['#5a6688', '#2a3352', '#454f72']), T, 3.2); pfad(c, function () { c.roundRect(-32, -17, 64, 12, 6); }, '#6d7aa0', T, 3); pfad(c, function () { c.ellipse(0, 30, 32, 8, 0, 0, 7); }, null, '#6fd6ff', 5); },
    VENTILATOR: function (c) { Z.ventilator(c, 0.35, 0.92, 0); },
    SIEB: function (c) { pfad(c, function () { c.ellipse(-6, -4, 32, 22, 0, 0, 7); }, 'rgba(255,240,200,.35)', T, 11); pfad(c, function () { c.ellipse(-6, -4, 32, 22, 0, 0, 7); }, null, '#e2ab54', 6); c.save(); c.beginPath(); c.ellipse(-6, -4, 29, 19, 0, 0, 7); c.clip(); for (var i = -7; i < 8; i++) { pfad(c, function () { c.moveTo(-6 + i * 8 - 12, -30); c.lineTo(-6 + i * 8 + 12, 24); c.moveTo(-6 + i * 8 + 12, -30); c.lineTo(-6 + i * 8 - 12, 24); }, null, '#fff0c4', 2); } c.restore(); pfad(c, function () { c.moveTo(24, 8); c.lineTo(42, 18); }, null, T, 11); pfad(c, function () { c.moveTo(24, 8); c.lineTo(42, 18); }, null, '#a5642f', 6); [[-18, 28], [-6, 34], [6, 27], [-12, 40], [2, 42]].forEach(function (p) { pfad(c, function () { c.arc(p[0], p[1], 3, 0, 7); }, '#ffd98a'); }); },
    WIPPE: function (c) { pfad(c, function () { c.moveTo(0, 0); c.lineTo(18, 32); c.lineTo(-18, 32); c.closePath(); }, '#38b8a8', T, 3.2); c.save(); c.rotate(-0.3); pfad(c, function () { c.roundRect(-44, -6, 88, 11, 5); }, lin(c, 0, -6, 0, 5, ['#ffcf7a', '#d2763a']), T, 3.2); pfad(c, function () { c.arc(-32, -17, 11, 0, 7); }, '#ff6f9f', T, 2.8); pfad(c, function () { c.roundRect(24, -20, 16, 14, 3); }, '#6fc0ff', T, 2.8); c.restore(); },
    WASSERRAD: function (c) { Z.rad(c, 0.3, 0.40); [[-32, -40], [-38, -26]].forEach(function (p) { pfad(c, function () { tropfen(c, p[0], p[1], 5); }, '#6fd6ff', T, 1.6); }); }
};
export function stern(c, x, y, r, i) { for (var k = 0; k < 10; k++) { var a = k * Math.PI / 5 - Math.PI / 2, q = k % 2 ? i : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); }
export function tropfen(c, x, y, r) { c.moveTo(x, y - r * 1.5); c.bezierCurveTo(x + r * 0.5, y - r * 0.5, x + r, y - r * 0.05, x + r, y + r * 0.35); c.bezierCurveTo(x + r, y + r * 1.1, x - r, y + r * 1.1, x - r, y + r * 0.35); c.bezierCurveTo(x - r, y - r * 0.05, x - r * 0.5, y - r * 0.5, x, y - r * 1.5); c.closePath(); }
export function wolke(c, x, y, s) { c.moveTo(x - 26 * s, y + 16 * s); c.bezierCurveTo(x - 46 * s, y + 16 * s, x - 44 * s, y - 10 * s, x - 26 * s, y - 8 * s); c.bezierCurveTo(x - 24 * s, y - 32 * s, x + 6 * s, y - 34 * s, x + 11 * s, y - 14 * s); c.bezierCurveTo(x + 24 * s, y - 24 * s, x + 38 * s, y - 10 * s, x + 30 * s, y - 2 * s); c.bezierCurveTo(x + 44 * s, y + 2 * s, x + 40 * s, y + 16 * s, x + 26 * s, y + 16 * s); c.closePath(); }

/* ---- things in the tank (also as icons) ---- */
Z.ventilator = function (c, a, s, richtung) {       // looks to the right, richtung = turned by
    c.save(); c.scale(s, s); pfad(c, function () { c.moveTo(-14, 40); c.lineTo(14, 40); c.lineTo(5, 18); c.lineTo(-5, 18); c.closePath(); }, '#4a587a', T, 3); c.rotate(richtung);
    pfad(c, function () { c.arc(0, -6, 33, 0, 7); }, 'rgba(180,215,255,.30)', T, 9); c.save(); c.translate(0, -6); c.rotate(a);
    for (var i = 0; i < 4; i++) { c.rotate(Math.PI / 2); pfad(c, function () { c.moveTo(0, 0); c.bezierCurveTo(-4, -14, -14, -27, 4, -28); c.bezierCurveTo(18, -26, 14, -8, 0, 0); }, ['#ff8a5c', '#ffd23c', '#5cd0ff', '#8fe05a'][i], T, 2.4); } c.restore();
    pfad(c, function () { c.arc(0, -6, 33, 0, 7); }, null, '#e2ab54', 4.5); pfad(c, function () { c.arc(0, -6, 6.5, 0, 7); }, '#fff0c4', T, 2.4); pfad(c, function () { c.moveTo(35, -15); c.lineTo(48, -6); c.lineTo(35, 3); c.closePath(); }, '#ffd23c', T, 2.6); c.restore();
};
Z.rad = function (c, a, s) {     // radius 110 at s = 1
    c.save(); c.scale(s, s); c.rotate(a); for (var i = 0; i < 8; i++) { c.save(); c.rotate(i * Math.PI / 4); pfad(c, function () { c.roundRect(-6, -108, 12, 104, 5); }, lin(c, -6, 0, 6, 0, ['#e8a860', '#a5642f']), T, 3.4); pfad(c, function () { c.roundRect(-9, -112, 18, 40, 5); }, lin(c, -9, 0, 9, 0, ['#ffd49a', '#c98240', '#8f5428']), T, 3.4); c.restore(); }
    pfad(c, function () { c.arc(0, 0, 62, 0, 7); }, null, T, 14); pfad(c, function () { c.arc(0, 0, 62, 0, 7); }, null, '#d99c5e', 8); pfad(c, function () { c.arc(0, 0, 17, 0, 7); }, rad(c, -5, -6, 22, ['#fff0c4', '#e2ab54', '#8a5416']), T, 4); c.restore();
};
Z.staender = function (c) { [[-1, '#7d4a26'], [1, '#a5642f']].forEach(function (s) { pfad(c, function () { c.moveTo(-7 * s[0], -4); c.lineTo(9 * s[0], -4); c.lineTo(72 * s[0], 128); c.lineTo(50 * s[0], 128); c.closePath(); }, s[1], T, 4); }); pfad(c, function () { c.roundRect(-84, 122, 168, 15, 6); }, lin(c, 0, 122, 0, 137, ['#e0a566', '#8f5428']), T, 4); };
Z.wippe = function (c, a, laenge) {      // pivot at (0,0)
    pfad(c, function () { c.moveTo(0, 0); c.lineTo(44, 78); c.quadraticCurveTo(46, 84, 38, 84); c.lineTo(-38, 84); c.quadraticCurveTo(-46, 84, -44, 78); c.closePath(); }, lin(c, -40, 0, 40, 0, ['#48d0be', '#2aa394', '#176a60']), T, 4); pfad(c, function () { stern(c, 0, 54, 13, 6); }, '#ffe08a');
    c.save(); c.rotate(a); pfad(c, function () { c.roundRect(-laenge / 2, -11, laenge, 22, 9); }, lin(c, 0, -11, 0, 11, ['#ffd98a', '#e8954a', '#b0602a']), T, 4); [-1, 1].forEach(function (s) { pfad(c, function () { c.roundRect(s * (laenge / 2 - 9) - 9, -30, 18, 40, 7); }, lin(c, 0, -30, 0, 10, ['#ff8f7a', '#c8412f']), T, 4); }); c.restore(); pfad(c, function () { c.arc(0, 0, 10, 0, 7); }, '#fff0c4', T, 3.6);
};
Z.abfluss = function (c, offen, t) {     // ring of 38
    pfad(c, function () { c.arc(0, 0, 38, 0, 7); }, rad(c, 0, 0, 38, ['#04020c', '#120a2c', '#3a2c66']), T, 4);
    if (offen) { for (var i = 0; i < 3; i++) { pfad(c, function () { for (var k = 0; k < 22; k++) { var a = t * 5 + i * 2.09 + k * 0.17, r = 33 - k * 1.45; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } }, null, 'rgba(150,220,255,' + (0.75 - i * 0.15) + ')', 4); } }
    pfad(c, function () { c.arc(0, 0, 38, 0, 7); }, null, '#e2ab54', 7); pfad(c, function () { c.arc(-1, -2, 38, 3.4, 5.4); }, null, '#fff0c4', 3);
    if (offen) { pfad(c, function () { c.moveTo(27, -27); c.quadraticCurveTo(52, -40, 54, -14); }, null, '#d8dff0', 4); pfad(c, function () { c.roundRect(40, -14, 28, 20, 5); }, lin(c, 40, 0, 68, 0, ['#7a88ac', '#3a456a']), T, 3); }
    else { pfad(c, function () { c.arc(0, 0, 30, 0, 7); }, rad(c, -8, -10, 40, ['#9aa8cc', '#4a567c', '#2a3352']), T, 3); pfad(c, function () { c.arc(0, -4, 10, 0, 7); }, null, '#e8eefc', 5); }
};
Z.murmel = function (c, r, a, f) { pfad(c, function () { c.arc(0, 0, r, 0, 7); }, rad(c, -r * 0.35, -r * 0.4, r * 1.5, ['#ffffff', f, '#1c1240'])); c.save(); c.rotate(a); pfad(c, function () { c.moveTo(-r * 0.7, 0); c.bezierCurveTo(-r * 0.2, -r * 0.7, r * 0.2, r * 0.7, r * 0.7, 0); }, null, 'rgba(255,255,255,.65)', r * 0.24); pfad(c, function () { c.moveTo(0, -r * 0.7); c.bezierCurveTo(r * 0.5, -r * 0.1, -r * 0.5, r * 0.1, 0, r * 0.7); }, null, 'rgba(255,220,90,.6)', r * 0.16); c.restore(); pfad(c, function () { c.arc(0, 0, r - 1.2, 0, 7); }, null, 'rgba(255,255,255,.6)', 2); pfad(c, function () { c.ellipse(-r * 0.36, -r * 0.42, r * 0.26, r * 0.16, -0.7, 0, 7); }, 'rgba(255,255,255,.95)'); };
Z.blase = function (c, r, t) {      // soap bubble
    pfad(c, function () { c.arc(0, 0, r, 0, 7); }, rad(c, r * 0.1, r * 0.15, r, ['rgba(255,255,255,0)', 'rgba(255,255,255,.02)', 'rgba(170,220,255,.16)', 'rgba(255,170,240,.42)']));
    if (c.createConicGradient) { var g = c.createConicGradient(t, 0, 0); ['#ff9ae0', '#a0e8ff', '#c8ff9a', '#fff0a0', '#ffb0d8', '#b0b0ff', '#ff9ae0'].forEach(function (f, i) { g.addColorStop(i / 6, f); }); c.globalAlpha *= 0.75; pfad(c, function () { c.arc(0, 0, r * 0.955, 0, 7); }, null, g, Math.max(2, r * 0.09)); c.globalAlpha /= 0.75; }
    pfad(c, function () { c.arc(0, 0, r * 0.72, 3.6, 4.6); }, null, 'rgba(255,255,255,.85)', Math.max(2, r * 0.10)); pfad(c, function () { c.arc(r * 0.45, r * 0.45, r * 0.09, 0, 7); }, 'rgba(255,255,255,.7)');
};
/* the pointing hand: finger tip at (0,0), size about 110 */
Z.hand = function (c, druck) {
    c.save(); c.rotate(-0.35); c.scale(1 - druck * 0.07, 1 - druck * 0.07); c.shadowColor = 'rgba(10,0,40,.5)'; c.shadowBlur = 14; c.shadowOffsetY = 8;
    pfad(c, function () { c.moveTo(-12, 8); c.bezierCurveTo(-13, -6, 13, -6, 12, 8); c.lineTo(12, 46); c.bezierCurveTo(16, 38, 32, 40, 32, 50); c.bezierCurveTo(37, 43, 52, 46, 51, 57); c.bezierCurveTo(57, 51, 69, 55, 68, 66); c.bezierCurveTo(70, 92, 62, 104, 56, 120); c.lineTo(4, 120); c.bezierCurveTo(-6, 104, -24, 88, -34, 74); c.bezierCurveTo(-42, 60, -26, 52, -12, 68); c.closePath(); }, lin(c, -20, 0, 60, 110, ['#ffe9d2', '#ffcfa4', '#eaa476']), null); c.shadowColor = 'transparent';
    pfad(c, function () { c.moveTo(-12, 8); c.bezierCurveTo(-13, -6, 13, -6, 12, 8); c.lineTo(12, 46); c.bezierCurveTo(16, 38, 32, 40, 32, 50); c.bezierCurveTo(37, 43, 52, 46, 51, 57); c.bezierCurveTo(57, 51, 69, 55, 68, 66); c.bezierCurveTo(70, 92, 62, 104, 56, 120); c.lineTo(4, 120); c.bezierCurveTo(-6, 104, -24, 88, -34, 74); c.bezierCurveTo(-42, 60, -26, 52, -12, 68); c.closePath(); }, null, '#7a3f2a', 4.5);
    pfad(c, function () { c.moveTo(12, 46); c.lineTo(12, 66); c.moveTo(32, 50); c.lineTo(32, 68); c.moveTo(51, 57); c.lineTo(51, 72); }, null, '#b8714c', 3.6); pfad(c, function () { c.roundRect(-7, 2, 14, 12, 6); }, 'rgba(255,255,255,.55)'); pfad(c, function () { c.roundRect(-2, 116, 64, 26, 8); }, '#ffffff', '#7a3f2a', 4); c.restore();
};
