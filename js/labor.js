/* MatschLAB - labor.js: the laboratory behind the tank, drawn once per screen size. The shaders light it (day, night, lava).
   Alpha 0 = window: there the sky of bild.js shows. The back is drawn small and enlarged: soft like seen out of focus, the tank itself is sharp. */
var W = function (c) { return new Zeichner(c); };
class Zeichner {
    constructor(c) { this.c = c; }
    weg(p) { var c = this.c; c.beginPath(); p(c); return this; }
    fuell(f) { this.c.fillStyle = f; this.c.fill(); return this; }
    strich(f, b) { this.c.strokeStyle = f; this.c.lineWidth = b; this.c.lineCap = 'round'; this.c.lineJoin = 'round'; this.c.stroke(); return this; }
    lin(x0, y0, x1, y1, s) { var g = this.c.createLinearGradient(x0, y0, x1, y1); s.forEach(function (e, i) { g.addColorStop(Array.isArray(e) ? e[0] : i / (s.length - 1), Array.isArray(e) ? e[1] : e); }); return g; }
    rad(x, y, r, s) { var g = this.c.createRadialGradient(x, y, 0, x, y, r); s.forEach(function (e, i) { g.addColorStop(Array.isArray(e) ? e[0] : i / (s.length - 1), Array.isArray(e) ? e[1] : e); }); return g; }
    rund(x, y, b, h, r) { return this.weg(function (c) { c.roundRect(x, y, b, h, r); }); }
}
export function hell(f, t) {     // lighter (t > 0) or darker colour
    var v = [1, 3, 5].map(function (i) { var x = parseInt(f.substr(i, 2), 16); return Math.round(t > 0 ? x + (255 - x) * t : x * (1 + t)); }); return 'rgb(' + v.join(',') + ')';
}

// a glass vessel standing on (x, y): shape as half profile [[width, height], ...] from the foot to the rim
function gefaess(z, x, y, profil, farbe, stand, opt) {
    opt = opt || {}; var c = z.c, n = profil.length, hoch = profil[n - 1][1];
    function umriss(bis) {
        c.beginPath(); var i, p = profil.filter(function (q) { return q[1] <= bis; });
        var letzte = profil[Math.min(p.length, n - 1)], vor = p[p.length - 1], w = vor[1] === letzte[1] ? vor[0] : vor[0] + (letzte[0] - vor[0]) * (bis - vor[1]) / (letzte[1] - vor[1]);
        c.moveTo(x - p[0][0], y - p[0][1]);
        for (i = 1; i < p.length; i++) { c.quadraticCurveTo(x - p[i - 1][0] - (p[i][0] - p[i - 1][0]) * 0.1, y - (p[i - 1][1] + p[i][1]) / 2, x - p[i][0], y - p[i][1]); }
        c.lineTo(x - w, y - bis); c.lineTo(x + w, y - bis);
        for (i = p.length - 1; i > 0; i--) { c.lineTo(x + p[i][0], y - p[i][1]); c.quadraticCurveTo(x + p[i - 1][0] + (p[i][0] - p[i - 1][0]) * 0.9, y - (p[i - 1][1] + p[i][1]) / 2, x + p[i - 1][0], y - p[i - 1][1]); }
        c.closePath(); return w;
    }
    var breit = Math.max.apply(null, profil.map(function (p) { return p[0]; }));
    c.fillStyle = 'rgba(8,4,30,.35)'; c.beginPath(); c.ellipse(x + 6, y, breit * 1.15, 7, 0, 0, 7); c.fill();
    umriss(hoch); c.fillStyle = z.lin(x - breit, 0, x + breit, 0, ['rgba(200,225,255,.30)', 'rgba(160,190,240,.10)', 'rgba(190,215,255,.24)']); c.fill();
    if (stand) {
        var w = umriss(hoch * stand); c.fillStyle = z.lin(x - breit, 0, x + breit, 0, [hell(farbe, -0.25), hell(farbe, 0.18), farbe, hell(farbe, -0.45)]); c.fill();
        c.beginPath(); c.ellipse(x, y - hoch * stand, w, Math.max(2, w * 0.16), 0, 0, 7); c.fillStyle = hell(farbe, 0.45); c.fill();
        c.fillStyle = 'rgba(255,255,255,.45)'; for (var i = 0; i < 4; i++) { c.beginPath(); c.arc(x + (i * 37 % 20 - 10) * w * 0.05, y - hoch * stand * (0.2 + i * 0.18), 1.5 + i % 3, 0, 7); c.fill(); }
    }
    umriss(hoch); c.lineWidth = 2.4; c.strokeStyle = 'rgba(225,240,255,.55)'; c.stroke();
    c.beginPath(); c.moveTo(x - breit * 0.62, y - hoch * 0.12); c.quadraticCurveTo(x - breit * 0.86, y - hoch * 0.3, x - breit * 0.55, y - hoch * 0.56); c.lineWidth = Math.max(3, breit * 0.13); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineCap = 'round'; c.stroke();
    var r = profil[n - 1][0]; c.beginPath(); c.ellipse(x, y - hoch, r + 2, 3.5, 0, 0, 7); c.lineWidth = 3; c.strokeStyle = 'rgba(240,248,255,.8)'; c.stroke();
    if (opt.kork) { c.fillStyle = z.lin(x - r, 0, x + r, 0, ['#c08a50', '#e8bd84', '#8e5c30']); c.beginPath(); c.roundRect(x - r * 0.95, y - hoch - r * 0.9, r * 1.9, r * 1.4, 4); c.fill(); }
}
const KOLBEN = [[34, 0], [40, 6], [30, 44], [12, 76], [11, 104], [15, 108]], KUGEL = [[14, 0], [34, 16], [40, 42], [30, 68], [11, 84], [11, 116], [15, 120]], GLAS = [[26, 0], [28, 6], [28, 70], [24, 78], [24, 86]], ROEHRE = [[7, 0], [10, 6], [10, 70], [12, 74]], VASE = [[20, 0], [34, 22], [30, 50], [16, 66], [20, 82]];

function brett(z, x0, x1, y) {
    var c = z.c; c.fillStyle = 'rgba(6,3,26,.38)'; c.fillRect(x0 + 6, y + 14, x1 - x0, 20);
    c.fillStyle = z.lin(0, y, 0, y + 18, ['#b9783f', '#8f5428', '#5f3416']); c.beginPath(); c.roundRect(x0, y, x1 - x0, 18, 4); c.fill();
    c.strokeStyle = 'rgba(60,28,8,.35)'; c.lineWidth = 1.5; for (var i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x0 + 8, y + 5 + i * 4); c.bezierCurveTo(x0 + (x1 - x0) * 0.3, y + 3 + i * 4, x0 + (x1 - x0) * 0.6, y + 8 + i * 3, x1 - 8, y + 5 + i * 4); c.stroke(); }
    c.fillStyle = 'rgba(255,220,160,.5)'; c.fillRect(x0 + 3, y + 1, x1 - x0 - 6, 2.5);
    [x0 + 26, x1 - 26].forEach(function (x) { c.beginPath(); c.moveTo(x - 6, y + 18); c.lineTo(x + 6, y + 18); c.quadraticCurveTo(x + 4, y + 40, x - 6, y + 46); c.fillStyle = '#7d4a26'; c.fill(); });
}
function buch(z, x, y, b, h, f) {
    var c = z.c; c.fillStyle = z.lin(x, 0, x + b, 0, [hell(f, -0.3), hell(f, 0.2), f, hell(f, -0.35)]); c.beginPath(); c.roundRect(x, y - h, b, h, 3); c.fill();
    c.fillStyle = 'rgba(255,225,150,.75)'; c.fillRect(x + 2, y - h * 0.82, b - 4, 4); c.fillRect(x + 2, y - h * 0.2, b - 4, 4); c.beginPath(); c.arc(x + b / 2, y - h * 0.52, b * 0.22, 0, 7); c.fill();
}
function rohr(z, p, d, f) {          // copper pipe along points, bends rounded
    var c = z.c; function zug(b, farbe, v) { c.save(); c.translate(0, v || 0); c.beginPath(); c.moveTo(p[0], p[1]); for (var i = 2; i < p.length - 2; i += 2) { c.arcTo(p[i], p[i + 1], p[i + 2], p[i + 3], d * 1.6); } c.lineTo(p[p.length - 2], p[p.length - 1]); c.lineWidth = b; c.strokeStyle = farbe; c.lineCap = 'butt'; c.stroke(); c.restore(); }
    zug(d + 4, 'rgba(8,4,28,.4)', 8); zug(d, hell(f, -0.45)); zug(d * 0.78, f, -d * 0.05); zug(d * 0.34, hell(f, 0.35), -d * 0.16); zug(d * 0.12, hell(f, 0.8), -d * 0.22);
    for (var i = 2; i < p.length - 2; i += 2) { [[p[i - 2], p[i - 1]], [p[i + 2], p[i + 3]]].forEach(function (q) { var dx = q[0] - p[i], dy = q[1] - p[i + 1], l = Math.hypot(dx, dy); if (l < d * 4) { return; } var x = p[i] + dx / l * d * 1.9, y = p[i + 1] + dy / l * d * 1.9; c.save(); c.translate(x, y); c.rotate(Math.atan2(dy, dx)); c.fillStyle = z.lin(0, -d * 0.7, 0, d * 0.7, [hell(f, 0.5), f, hell(f, -0.5)]); c.beginPath(); c.roundRect(-d * 0.28, -d * 0.68, d * 0.56, d * 1.36, 3); c.fill(); c.restore(); }); }
}
function uhr(z, x, y, r) {      // pressure gauge
    var c = z.c; c.fillStyle = 'rgba(8,4,28,.4)'; c.beginPath(); c.arc(x + 5, y + 8, r, 0, 7); c.fill();
    c.fillStyle = z.lin(x - r, y - r, x + r, y + r, ['#ffe2a0', '#c58a34', '#6e4312']); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    c.fillStyle = z.rad(x, y - r * 0.3, r, ['#fffdf4', '#e6dcc4']); c.beginPath(); c.arc(x, y, r * 0.8, 0, 7); c.fill();
    [[2.4, 3.5, '#4bb35a'], [3.5, 4.8, '#f2c038'], [4.8, 6.9, '#e0503c']].forEach(function (s) { c.beginPath(); c.arc(x, y, r * 0.6, s[0], s[1]); c.lineWidth = r * 0.16; c.strokeStyle = s[2]; c.lineCap = 'butt'; c.stroke(); });
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + r * 0.45, y - r * 0.35); c.lineWidth = r * 0.09; c.lineCap = 'round'; c.strokeStyle = '#3a2348'; c.stroke(); c.fillStyle = '#3a2348'; c.beginPath(); c.arc(x, y, r * 0.12, 0, 7); c.fill();
}
function topf(z, x, y, s) {     // plant in a pot
    var c = z.c; c.save(); c.translate(x, y); c.scale(s, s);
    [[-1, 0.9], [-0.55, 1.25], [0, 1.45], [0.5, 1.2], [0.95, 0.85]].forEach(function (b, i) {
        c.save(); c.translate(0, -34); c.rotate(b[0] * 0.75); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-20, -20 * b[1], -14, -58 * b[1], 0, -76 * b[1]); c.bezierCurveTo(14, -58 * b[1], 20, -20 * b[1], 0, 0);
        c.fillStyle = z.lin(0, 0, 0, -76 * b[1], ['#1d6b46', i % 2 ? '#58c06a' : '#3aa65a']); c.fill(); c.strokeStyle = 'rgba(210,255,190,.45)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, -4); c.lineTo(0, -66 * b[1]); c.stroke(); c.restore();
    });
    c.fillStyle = z.lin(-28, 0, 28, 0, ['#d9714a', '#f0946a', '#9a4428']); c.beginPath(); c.moveTo(-26, -36); c.lineTo(26, -36); c.lineTo(19, 0); c.lineTo(-19, 0); c.fill(); c.beginPath(); c.roundRect(-30, -44, 60, 12, 4); c.fill(); c.restore();
}
function tafel(z, x, y, b, h) {      // blackboard with chalk pictures: drop + flame = cloud, seed -> flower
    var c = z.c; c.save(); c.translate(x, y); c.rotate(-0.02); c.fillStyle = 'rgba(8,4,28,.4)'; c.fillRect(8, 10, b, h);
    c.fillStyle = z.lin(0, 0, 0, h, ['#a8692f', '#7a431b']); c.beginPath(); c.roundRect(0, 0, b, h, 6); c.fill(); c.fillStyle = z.lin(0, 0, b, h, ['#24564a', '#1a4038']); c.fillRect(10, 10, b - 20, h - 20);
    c.strokeStyle = 'rgba(245,250,240,.82)'; c.lineWidth = 3.4; c.lineCap = 'round'; c.lineJoin = 'round'; var m = h * 0.34, n = h * 0.72;
    function zug(fn) { c.beginPath(); fn(); c.stroke(); }
    zug(function () { c.moveTo(b * 0.15, m - 20); c.bezierCurveTo(b * 0.15 - 24, m + 14, b * 0.15 + 24, m + 14, b * 0.15, m - 20); });
    zug(function () { c.moveTo(b * 0.29 - 8, m); c.lineTo(b * 0.29 + 8, m); c.moveTo(b * 0.29, m - 8); c.lineTo(b * 0.29, m + 8); });
    c.strokeStyle = 'rgba(255,196,120,.9)'; zug(function () { c.moveTo(b * 0.44 - 12, m + 14); c.bezierCurveTo(b * 0.44 - 24, m - 6, b * 0.44 - 4, m - 8, b * 0.44 - 2, m - 24); c.bezierCurveTo(b * 0.44 + 18, m - 6, b * 0.44 + 18, m + 6, b * 0.44 + 8, m + 14); });
    c.strokeStyle = 'rgba(245,250,240,.82)'; zug(function () { c.moveTo(b * 0.57 - 8, m - 4); c.lineTo(b * 0.57 + 8, m - 4); c.moveTo(b * 0.57 - 8, m + 5); c.lineTo(b * 0.57 + 8, m + 5); });
    zug(function () { var q = b * 0.78; c.moveTo(q - 26, m + 10); c.bezierCurveTo(q - 42, m - 8, q - 20, m - 18, q - 14, m - 10); c.bezierCurveTo(q - 8, m - 30, q + 16, m - 26, q + 14, m - 8); c.bezierCurveTo(q + 34, m - 12, q + 36, m + 10, q + 22, m + 10); c.closePath(); });
    zug(function () { c.ellipse(b * 0.18, n, 7, 11, 0.5, 0, 7); }); zug(function () { c.moveTo(b * 0.3, n); c.lineTo(b * 0.46, n); c.lineTo(b * 0.42, n - 7); c.moveTo(b * 0.46, n); c.lineTo(b * 0.42, n + 7); });
    c.strokeStyle = 'rgba(255,180,215,.95)'; for (var i = 0; i < 5; i++) { (function (a) { zug(function () { c.ellipse(b * 0.66 + Math.cos(a) * 12, n - 8 + Math.sin(a) * 12, 9, 6, a, 0, 7); }); })(i * 1.257); }
    c.strokeStyle = 'rgba(170,240,160,.9)'; zug(function () { c.moveTo(b * 0.66, n + 2); c.quadraticCurveTo(b * 0.66 + 4, n + 14, b * 0.66 - 2, n + 24); }); c.restore();
}
function lampe(z, x, y, s, lang) {
    var c = z.c; c.strokeStyle = '#1a1230'; c.lineWidth = 4; c.beginPath(); c.moveTo(x, -20); c.lineTo(x, y - 40 * s); c.stroke();
    c.fillStyle = z.rad(x, y + 6 * s, lang, [[0, 'rgba(255,226,150,.50)'], [0.35, 'rgba(255,205,120,.16)'], [1, 'rgba(255,200,110,0)']]); c.beginPath(); c.arc(x, y + 6 * s, lang, 0, 7); c.fill();
    c.fillStyle = z.lin(x - 50 * s, 0, x + 50 * s, 0, ['#1f7f74', '#45c0ae', '#125048']); c.beginPath(); c.moveTo(x - 12 * s, y - 42 * s); c.lineTo(x + 12 * s, y - 42 * s); c.bezierCurveTo(x + 26 * s, y - 22 * s, x + 50 * s, y - 14 * s, x + 54 * s, y + 4 * s); c.lineTo(x - 54 * s, y + 4 * s); c.bezierCurveTo(x - 50 * s, y - 14 * s, x - 26 * s, y - 22 * s, x - 12 * s, y - 42 * s); c.fill();
    c.fillStyle = '#fff4cf'; c.beginPath(); c.ellipse(x, y + 5 * s, 50 * s, 9 * s, 0, 0, 7); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, y + 8 * s, 14 * s, 0, 7); c.fill();
}
function destille(z, x, y, s) {      // round flask on a tripod with a glass spiral into a jar
    var c = z.c; c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = '#2a2140'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-46, 0); c.lineTo(-32, -62); c.moveTo(46, 0); c.lineTo(32, -62); c.moveTo(-44, -62); c.lineTo(44, -62); c.stroke();
    c.fillStyle = z.rad(0, -28, 34, ['rgba(120,190,255,.95)', 'rgba(60,120,255,.4)', 'rgba(60,120,255,0)']); c.beginPath(); c.ellipse(0, -30, 14, 30, 0, 0, 7); c.fill(); c.fillStyle = '#8b93a8'; c.beginPath(); c.roundRect(-13, -12, 26, 12, 4); c.fill();
    gefaess(z, 0, -64, KUGEL, '#b04bff', 0.42); c.restore(); c.save(); c.translate(x, y); c.scale(s, s);
    function zug(b, f) { c.beginPath(); c.moveTo(8, -176); c.bezierCurveTo(20, -220, 70, -214, 92, -190); for (var i = 0; i < 4; i++) { var yy = -176 + i * 26; c.bezierCurveTo(140, yy + 4, 140, yy + 16, 108, yy + 14); c.bezierCurveTo(76, yy + 12, 76, yy + 24, 100, yy + 26); } c.lineTo(122, -62); c.lineWidth = b; c.strokeStyle = f; c.stroke(); }
    zug(11, 'rgba(210,235,255,.42)'); zug(5, 'rgba(255,120,220,.75)'); c.restore(); gefaess(z, x + 124 * s, y, GLAS.map(function (p) { return [p[0] * s, p[1] * s]; }), '#ff5cb0', 0.5);
}

/* bild(b, h, masse): canvas in pixels b x h; masse = ML.masse (units). Returns { bild, fenster: [x, y, b, h] in parts of the picture } */
export function zeichneLabor(pb, ph, m) {
    var klein = 0.62, hk = document.createElement('canvas'), u = ph / m.h; hk.width = Math.round(pb * klein); hk.height = Math.round(ph * klein);
    var c = hk.getContext('2d'), z = W(c), B = m.b, H = m.h, x0 = m.fx, y0 = m.fy, fb = m.fb, i; c.scale(u * klein, u * klein);
    // wall: painted boards above, wood below
    c.fillStyle = z.lin(0, 0, 0, H, [[0, '#4a3f8c'], [0.45, '#3b3274'], [0.8, '#2a2358'], [1, '#1c1740']]); c.fillRect(0, 0, B, H);
    for (i = 0; i < B / 74; i++) { c.fillStyle = 'rgba(255,255,255,' + (0.012 + (i * 37 % 5) * 0.006) + ')'; c.fillRect(i * 74, 0, 70, H * 0.74); c.fillStyle = 'rgba(10,5,40,.22)'; c.fillRect(i * 74 + 70, 0, 4, H * 0.74); }
    c.fillStyle = z.rad(B * 0.5, H * 0.3, 800, ['rgba(150,120,255,.20)', 'rgba(80,60,200,.05)', 'rgba(20,10,60,.25)']); c.fillRect(0, 0, B, H);
    // window: round arch, behind the left half of the tank
    var fx = x0 + fb * 0.13, fy = y0 + 58, w = fb * 0.34, hh = 420;
    function bogen(r) { c.beginPath(); c.moveTo(fx - r, fy + hh + r); c.lineTo(fx - r, fy + w * 0.46); c.bezierCurveTo(fx - r, fy - w * 0.14 - r, fx + w + r, fy - w * 0.14 - r, fx + w + r, fy + w * 0.46); c.lineTo(fx + w + r, fy + hh + r); c.closePath(); }
    c.fillStyle = 'rgba(8,4,30,.4)'; c.save(); c.translate(10, 14); bogen(24); c.fill(); c.restore();
    bogen(24); c.fillStyle = z.lin(fx, fy, fx + w, fy + hh, ['#d99a5c', '#a5642f', '#6b3a18']); c.fill(); bogen(20); c.strokeStyle = 'rgba(255,226,170,.55)'; c.lineWidth = 3; c.stroke();
    c.globalCompositeOperation = 'destination-out'; bogen(4); c.fillStyle = '#000'; c.fill(); c.globalCompositeOperation = 'source-over';
    // hills outside
    c.save(); bogen(4); c.clip(); c.beginPath(); c.moveTo(fx - 10, fy + hh + 10); c.lineTo(fx - 10, fy + hh * 0.80); c.bezierCurveTo(fx + w * 0.3, fy + hh * 0.62, fx + w * 0.5, fy + hh * 0.86, fx + w + 10, fy + hh * 0.70); c.lineTo(fx + w + 10, fy + hh + 10); c.fillStyle = '#3f7f5c'; c.fill();
    c.beginPath(); c.moveTo(fx - 10, fy + hh + 10); c.lineTo(fx - 10, fy + hh * 0.92); c.bezierCurveTo(fx + w * 0.4, fy + hh * 0.80, fx + w * 0.7, fy + hh * 0.98, fx + w + 10, fy + hh * 0.86); c.lineTo(fx + w + 10, fy + hh + 10); c.fillStyle = '#2c6549'; c.fill();
    [[0.16, 0.84, 1], [0.78, 0.86, 1.3], [0.88, 0.83, 0.9]].forEach(function (b) { for (var j = 0; j < 3; j++) { c.beginPath(); c.moveTo(fx + w * b[0], fy + hh * b[1] - (58 - j * 14) * b[2]); c.lineTo(fx + w * b[0] + (13 + j * 5) * b[2], fy + hh * b[1] - (26 - j * 14) * b[2]); c.lineTo(fx + w * b[0] - (13 + j * 5) * b[2], fy + hh * b[1] - (26 - j * 14) * b[2]); c.fillStyle = '#1f5340'; c.fill(); } }); c.restore();
    c.strokeStyle = z.lin(fx, 0, fx + w, 0, ['#c98a4c', '#8a5226']); c.lineWidth = 11; c.beginPath(); c.moveTo(fx + w / 2, fy - w * 0.02); c.lineTo(fx + w / 2, fy + hh); c.moveTo(fx, fy + hh * 0.44); c.lineTo(fx + w, fy + hh * 0.44); c.stroke();
    c.fillStyle = z.lin(0, fy + hh, 0, fy + hh + 30, ['#e0a566', '#8f5428']); c.beginPath(); c.roundRect(fx - 44, fy + hh + 4, w + 88, 24, 5); c.fill(); topf(z, fx + w * 0.82, fy + hh + 8, 0.86); gefaess(z, fx + w * 0.10, fy + hh + 6, VASE, '#38c6ff', 0.55);
    // copper pipes along the ceiling and down
    rohr(z, [-20, y0 - 60, x0 + fb * 0.62, y0 - 60, x0 + fb * 0.62, y0 + 46, B + 20, y0 + 46], 26, '#c9743a'); rohr(z, [x0 + fb * 0.56, -20, x0 + fb * 0.56, y0 + 120, x0 + fb * 0.60, y0 + 120], 15, '#8fa3b8'); uhr(z, x0 + fb * 0.62, y0 - 8, 30);
    // shelves on the right
    var rx = x0 + fb * 0.61, re = Math.min(B - 20, x0 + fb * 0.985), y1 = y0 + 246, y2 = y0 + 430; brett(z, rx, re, y1); brett(z, rx - 20, re, y2);
    var br = re - rx; gefaess(z, rx + br * 0.13, y1, KOLBEN, '#35e08a', 0.45); gefaess(z, rx + br * 0.36, y1, KUGEL, '#ffb52e', 0.52, { kork: true }); [0, 1, 2, 3].forEach(function (k) { gefaess(z, rx + br * 0.56 + k * 25, y1, ROEHRE, ['#ff5c8a', '#5cc8ff', '#c78bff', '#ffe05c'][k], 0.6); });
    c.fillStyle = '#7a4a24'; c.beginPath(); c.roundRect(rx + br * 0.56 - 18, y1 - 34, 112, 9, 3); c.fill(); topf(z, rx + br * 0.92, y1, 0.74);
    [['#c8453c', 26, 92], ['#3a7bc8', 22, 104], ['#e0a02a', 30, 84], ['#3f9a62', 20, 98], ['#8a4fc0', 26, 90]].reduce(function (x, b) { buch(z, x, y2, b[1], b[2], b[0]); return x + b[1] + 2; }, rx + 4);
    gefaess(z, rx + br * 0.50, y2, GLAS, '#ff7a2e', 0.6, { kork: true }); gefaess(z, rx + br * 0.67, y2, VASE, '#ff6fc0', 0.5); gefaess(z, rx + br * 0.86, y2, KOLBEN, '#4fa8ff', 0.6);
    // still on the bench, blackboard
    var tisch = y0 + 700; c.fillStyle = z.lin(0, tisch, 0, H, ['#8f5a30', '#5a3318', '#2b170b']); c.fillRect(0, tisch, B, H - tisch); c.fillStyle = z.lin(0, tisch - 18, 0, tisch + 8, ['#d99c5e', '#a66a36']); c.fillRect(0, tisch - 18, B, 22);
    c.strokeStyle = 'rgba(40,18,6,.35)'; c.lineWidth = 2; for (i = 0; i < 9; i++) { c.beginPath(); c.moveTo(0, tisch + 26 + i * 21); c.bezierCurveTo(B * 0.3, tisch + 20 + i * 24, B * 0.6, tisch + 34 + i * 19, B, tisch + 25 + i * 21); c.stroke(); }
    tafel(z, x0 + fb * 0.64, y0 + 492, fb * 0.29, 150); destille(z, x0 + fb * 0.20, tisch - 14, 1.02); gefaess(z, x0 + fb * 0.49, tisch - 12, KOLBEN.map(function (p) { return [p[0] * 1.2, p[1] * 1.15]; }), '#2ee0d0', 0.5); gefaess(z, x0 + fb * 0.88, tisch - 12, KUGEL, '#ff8a3a', 0.4);
    lampe(z, x0 + fb * 0.52, y0 + 70, 1.0, 330);
    // sides: dark walls for the shelves of the children
    [[0, x0], [x0 + fb, B]].forEach(function (s, k) { c.fillStyle = z.lin(s[0], 0, s[1], 0, k ? ['rgba(12,6,40,.72)', 'rgba(12,6,40,.45)'] : ['rgba(12,6,40,.45)', 'rgba(12,6,40,.72)']); c.fillRect(s[0], 0, s[1] - s[0], H); });
    c.fillStyle = z.lin(0, 0, 0, y0, ['rgba(12,6,40,.70)', 'rgba(12,6,40,.34)']); c.fillRect(0, 0, B, y0);

    // ---- sharp picture: enlarged back, then the frame of the tank
    var a = document.createElement('canvas'); a.width = pb; a.height = ph; var d = a.getContext('2d'), y = W(d); d.imageSmoothingEnabled = true; d.imageSmoothingQuality = 'high'; d.drawImage(hk, 0, 0, pb, ph); d.scale(u, u);
    var fh = m.fh, r = 13;
    d.fillStyle = 'rgba(6,2,24,.5)'; d.beginPath(); d.ellipse(x0 + fb / 2, y0 + fh + 22, fb * 0.54, 20, 0, 0, 7); d.fill();
    function leiste(x, yy, b, h, quer) { d.fillStyle = quer ? y.lin(0, yy, 0, yy + h, ['#ffe6b0', '#d79a48', '#9a5f1e', '#5f360e']) : y.lin(x, 0, x + b, 0, ['#ffe0a4', '#d2933f', '#8f561b', '#c98d40']); d.beginPath(); d.roundRect(x, yy, b, h, 6); d.fill(); }
    leiste(x0 - r, y0 - 6, r, fh + 14); leiste(x0 + fb, y0 - 6, r, fh + 14); leiste(x0 - r - 9, y0 + fh, fb + r * 2 + 18, 18, true); leiste(x0 - r - 5, y0 - 12, fb + r * 2 + 10, 12, true);
    [[x0 - r / 2, y0 + 26], [x0 + fb + r / 2, y0 + 26], [x0 - r / 2, y0 + fh - 26], [x0 + fb + r / 2, y0 + fh - 26], [x0 - r / 2, y0 + fh / 2], [x0 + fb + r / 2, y0 + fh / 2]].forEach(function (n) { d.fillStyle = y.rad(n[0] - 1.5, n[1] - 1.5, 6, ['#fff6da', '#d79a48', '#5f360e']); d.beginPath(); d.arc(n[0], n[1], 5, 0, 7); d.fill(); });
    return { bild: a, fenster: [(fx - 4) / B, (fy - w * 0.1) / H, (w + 8) / B, (hh + w * 0.1) / H] };
}
