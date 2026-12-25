/* MatschLAB - bedienung.js: the two shelves with jars (one per child), the brass buttons above the tank, scene shelf and laboratory book.
   Drawn on the canvas "ui" only when something changes. BED.treffer(x, y) tells what is under a finger. Units: see kern.js. */
import { ML } from './kern.js';
import { Z, ICON, FARBE, pfad, lin, rad, stern, wolke, tropfen } from './zeichnung.js';
import { BUCH } from './buch.js';
import { SZENEN } from './szenen.js';
/* what a jar pours: m material, name spoken, art of filling */
export const GLAEDER = {
    SAND: 'haufen', ERDE: 'haufen', KIES: 'haufen', SCHNEE: 'haufen', GLITZER: 'haufen', SPAENE: 'haufen', WASSER: 'nass', MATSCH: 'nass', LAVA: 'nass', SCHLEIM: 'nass', LAUGE: 'nass', HOLZ: 'fest', STEIN: 'fest', EIS: 'fest', GLAS: 'fest', MAGNET: 'fest',
    SAMEN: 'haufen', MOOS: 'haufen', BLUMENKERN: 'bild', SPORE: 'bild', GLUEH: 'bild', FISCH: 'bild', WURM: 'bild', DAMPF: 'bild', BLASE: 'bild', WIND: 'bild', WOLKE: 'bild', FUNKE: 'bild', MURMEL: 'bild'
};
export const GRUPPEN = [['SAND', 'ERDE', 'KIES', 'SCHNEE', 'GLITZER', 'SPAENE'], ['WASSER', 'MATSCH', 'LAVA', 'SCHLEIM', 'LAUGE'], ['HOLZ', 'STEIN', 'EIS', 'GLAS', 'MAGNET', 'MURMEL'], ['SAMEN', 'MOOS', 'BLUMENKERN', 'SPORE', 'GLUEH', 'FISCH', 'WURM'], ['WOLKE', 'DAMPF', 'BLASE', 'WIND', 'FUNKE'], ['SCHAUFEL', 'ROHR', 'STOPFEN', 'VENTILATOR', 'SIEB', 'WIPPE', 'WASSERRAD']];
export const NAME = { SAND: 'Sand', ERDE: 'Erde', KIES: 'Kies', SCHNEE: 'Schnee', GLITZER: 'Zucker-Glitzer', SPAENE: 'Eisenspäne', WASSER: 'Wasser', MATSCH: 'Matsch', LAVA: 'Lava', SCHLEIM: 'Schleim', LAUGE: 'Seifenlauge', HOLZ: 'Holz', STEIN: 'Stein', EIS: 'Eis', GLAS: 'Glas', MAGNET: 'Magnet', MURMEL: 'Murmeln', SAMEN: 'Samen', MOOS: 'Moos', BLUMENKERN: 'Blumen', SPORE: 'Pilze', GLUEH: 'Glühwürmchen', FISCH: 'Fische', WURM: 'Regenwürmer', WOLKE: 'Regenwolke', DAMPF: 'Dampf', BLASE: 'Seifenblasen', WIND: 'Wind', FUNKE: 'Blitz-Funken',
    SCHAUFEL: 'Schaufel', ROHR: 'Rohr', STOPFEN: 'Abfluss', VENTILATOR: 'Ventilator', SIEB: 'Sieb', WIPPE: 'Wippe', WASSERRAD: 'Wasserrad' };
export const KNOEPFE = ['szenen', 'buch', 'foto', 'tag', 'schnell', 'schau', 'ruettel', 'hebel'];
const EMAIL = { szenen: ['#ffb0c8', '#e8557f', '#a02a56'], buch: ['#ffcf8a', '#e8882a', '#9a4c10'], foto: ['#c8b0ff', '#8a5ae0', '#4a2a9a'], tag: ['#a8d8ff', '#4a9ae8', '#1f509a'], schnell: ['#ffe08a', '#e8a82a', '#9a6410'], schau: ['#b0f4d0', '#38b880', '#146a4a'], ruettel: ['#ffc0a0', '#e8704a', '#9a3420'], hebel: ['#b0ecff', '#38a8d8', '#146490'], zurueck: ['#d8ffa8', '#7ac83a', '#3f7a14'], zu: ['#ffb0a8', '#e0503c', '#8a2018'], zahnrad: ['#d8dcf0', '#8a90b8', '#4a5080'], weiter: ['#d8ffa8', '#7ac83a', '#3f7a14'] };
export const BED = {
    seiten: [{ gruppe: 1, wahl: 'WASSER' }, { gruppe: 0, wahl: 'SAND' }], tafel: null, felder: [], neu: true, druck: {}, aktiv: {}, entdeckt: {}, frisch: {}, geschafft: {}, bilder: {}, start: true, hebelUnten: false, weg: 0, puls: null, weiter: null
};
var c = null, leinwand = null;
BED.leinwand = function (l) { leinwand = l; c = l.getContext('2d'); };
SZENEN.forEach(function (s) { var b = new Image(); b.onload = function () { BED.bilder[s.id] = b; if (BED.tafel === 'szenen') { BED.neu = true; } }; b.src = 'img/szene-' + s.id + '.webp'; });

/* ---- fillings that are drawn, not poured: w, u = half width and height ---- */
const BILD = {
    WOLKE: function (c, w, u) { c.fillStyle = 'rgba(90,150,230,.45)'; c.fillRect(-w, -u, w * 2, u * 2); c.save(); c.scale(w / 48, w / 48); pfad(c, function () { wolke(c, 0, u * 48 / w * 0.02, 1); }, lin(c, 0, -28, 0, 22, ['#ffffff', '#c4d2f0']), '#6a7ab0', 2.6); [[-20, 0.5], [0, 0.66], [20, 0.5]].forEach(function (p) { pfad(c, function () { tropfen(c, p[0], p[1] * u * 48 / w, 6); }, '#5cc8ff', '#2a6ab0', 1.6); }); c.restore(); },
    DAMPF: function (c, w, u) { c.fillStyle = 'rgba(70,80,160,.45)'; c.fillRect(-w, -u, w * 2, u * 2); [[-0.42, 0.66, 0.42], [0.36, 0.7, 0.46], [-0.02, 0.36, 0.48], [0.3, 0.02, 0.34], [-0.26, -0.02, 0.30], [0.04, -0.3, 0.24]].forEach(function (p) { var r = p[2] * w; pfad(c, function () { c.arc(p[0] * w, p[1] * u, r, 0, 7); }, rad(c, p[0] * w - r * 0.2, p[1] * u - r * 0.3, r, ['rgba(255,255,255,.98)', 'rgba(236,243,255,.80)', 'rgba(214,226,255,.12)'])); }); },
    BLUMENKERN: function (c, w, u) { [[-0.42, 0.25, '#ff6fb0'], [0.40, 0.10, '#ffb13c'], [0.0, 0.62, '#8a6aff']].forEach(function (b) { c.save(); c.translate(b[0] * w, b[1] * u); c.scale(w / 62, w / 62); for (var i = 0; i < 6; i++) { c.save(); c.rotate(i * 1.047); pfad(c, function () { c.ellipse(0, -13, 7.5, 10, 0, 0, 7); }, b[2]); c.restore(); } pfad(c, function () { c.arc(0, 0, 7.5, 0, 7); }, '#fff0a0'); c.restore(); }); },
    SPORE: function (c, w, u) { [[-0.34, 0.86, 1], [0.38, 0.9, 0.78]].forEach(function (b) { c.save(); c.translate(b[0] * w, b[1] * u); c.scale(w / 56 * b[2], w / 56 * b[2]); pfad(c, function () { c.moveTo(-8, 0); c.lineTo(-6, -34); c.lineTo(6, -34); c.lineTo(8, 0); }, '#fff0d8', '#6b3d20', 2.4); pfad(c, function () { c.moveTo(-27, -30); c.bezierCurveTo(-25, -62, 25, -62, 27, -30); c.closePath(); }, '#e0392f', '#6b1a18', 2.6); [[-12, -40, 4.6], [3, -47, 5], [15, -37, 3.6]].forEach(function (d) { pfad(c, function () { c.arc(d[0], d[1], d[2], 0, 7); }, '#fff'); }); c.restore(); }); },
    GLUEH: function (c, w, u) { c.fillStyle = 'rgba(30,24,80,.55)'; c.fillRect(-w, -u, w * 2, u * 2); [[-0.4, 0.4], [0.35, 0.1], [0.1, 0.65], [-0.15, -0.12], [0.5, 0.6]].forEach(function (p, i) { var x = p[0] * w, y = p[1] * u, r = w * (0.36 + i % 2 * 0.12); pfad(c, function () { c.arc(x, y, r, 0, 7); }, rad(c, x, y, r, ['rgba(255,255,200,1)', 'rgba(215,255,90,.65)', 'rgba(190,255,60,0)'])); pfad(c, function () { c.arc(x, y, w * 0.07, 0, 7); }, '#fffde0'); }); },
    FISCH: function (c, w, u) { Z.stoff(c, 'WASSER', -w, -u * 0.35, w * 2, u * 1.4); [[-0.1, 0.02, 1, '#ff9a3c'], [0.16, 0.56, -1, '#ff7ac0']].forEach(function (b) { c.save(); c.translate(b[0] * w, b[1] * u); c.scale(b[2] * w / 38, w / 38); pfad(c, function () { c.moveTo(-14, 0); c.lineTo(-25, -9); c.lineTo(-24, 10); c.closePath(); c.moveTo(20, 0); c.bezierCurveTo(13, -15, -9, -13, -16, 0); c.bezierCurveTo(-9, 13, 13, 12, 20, 0); }, b[3], '#7a2a20', 2.2); pfad(c, function () { c.arc(11, -3, 3.4, 0, 7); }, '#fff'); pfad(c, function () { c.arc(12, -3, 1.7, 0, 7); }, '#1a1030'); c.restore(); }); },
    WURM: function (c, w, u) { Z.stoff(c, 'ERDE', -w, u * 0.2, w * 2, u * 0.9); pfad(c, function () { for (var i = 0; i < 16; i++) { c.lineTo((-0.62 + i * 0.08) * w, (0.1 + Math.sin(i * 0.75) * 0.17) * u); } }, null, '#7a3040', w * 0.32); pfad(c, function () { for (var i = 0; i < 16; i++) { c.lineTo((-0.62 + i * 0.08) * w, (0.1 + Math.sin(i * 0.75) * 0.17) * u); } }, null, '#ff9c98', w * 0.24); pfad(c, function () { c.arc(0.6 * w, -0.06 * u, w * 0.06, 0, 7); }, '#1a1030'); },
    BLASE: function (c, w, u) { [[-0.3, 0.45, 0.44], [0.38, 0.15, 0.32], [0.12, 0.74, 0.24], [-0.36, -0.12, 0.22]].forEach(function (b, i) { c.save(); c.translate(b[0] * w, b[1] * u); Z.blase(c, b[2] * w, i * 1.4); c.restore(); }); },
    WIND: function (c, w, u) { [[-0.05, 0.62], [0.32, 0.8], [0.68, 0.5]].forEach(function (z, i) { pfad(c, function () { c.moveTo(-w * 0.75, z[0] * u); c.lineTo(w * (z[1] - 0.5), z[0] * u); c.bezierCurveTo(w * (z[1] + 0.05), z[0] * u, w * (z[1] + 0.05), (z[0] - 0.28) * u, w * (z[1] - 0.3), (z[0] - 0.26) * u); }, null, ['#ffffff', '#cfeeff', '#ffffff'][i], w * 0.13); }); },
    FUNKE: function (c, w, u) { c.fillStyle = 'rgba(30,24,90,.6)'; c.fillRect(-w, -u, w * 2, u * 2); pfad(c, function () { c.arc(0, u * 0.25, w * 0.95, 0, 7); }, rad(c, 0, u * 0.25, w * 0.95, ['rgba(190,235,255,.95)', 'rgba(110,180,255,.45)', 'rgba(80,140,255,0)'])); pfad(c, function () { c.moveTo(w * 0.18, -u * 0.36); c.lineTo(-w * 0.38, u * 0.34); c.lineTo(-w * 0.02, u * 0.30); c.lineTo(-w * 0.22, u * 0.86); c.lineTo(w * 0.42, u * 0.10); c.lineTo(w * 0.06, u * 0.14); c.closePath(); }, '#fff6b0', '#ffb52e', w * 0.07); },
    MURMEL: function (c, w, u) { [[-0.4, 0.62, '#4fa8ff'], [0.4, 0.64, '#ff5c8a'], [0, 0.1, '#5cd0a0'], [-0.55, 0.0, '#ffb52e'], [0.55, 0.05, '#b07aff']].forEach(function (b, i) { c.save(); c.translate(b[0] * w, b[1] * u); Z.murmel(c, w * 0.34, i, b[2]); c.restore(); }); }
};
Z.fuellung = BILD;
/* one jar or tool, box b x h around (0,0) */
BED.glas = function (c, k, b, h, o) {
    var a = GLAEDER[k]; if (!a) { c.save(); var s = Math.min(b, h) / 100; if (o && o.schein) { c.shadowColor = o.schein; c.shadowBlur = 30; } Z.knopf(c, 0, 0, Math.min(b, h) * 0.49, o && o.schein ? ['#fff6d8', '#ffd98a', '#c98a3a'] : ['#cfd6f4', '#8f98c8', '#565c94']); c.shadowBlur = 0; c.scale(s * 0.82, s * 0.82); ICON[k](c); c.restore(); return; }
    Z.glas(c, k, Math.min(b, h * 0.92), h, Object.assign({ art: a === 'nass' ? 'nass' : 'haufen', inhalt: a === 'bild' ? BILD[k] : null, voll: a === 'fest' ? 0.8 : 0.74 }, o));
};
function feld(x, y, b, h, was, wert) { BED.felder.push({ x: x, y: y, b: b, h: h, was: was, wert: wert }); }
function knopf(x, y, r, icon, was, wert, an, o) { var p = BED.druck[was + (wert == null ? '' : wert)]; Z.knopf(c, x, y, r, an ? ['#fffbe0', '#ffe27a', '#e8a82a'] : EMAIL[icon] || EMAIL.szenen, p); c.save(); c.translate(x, y + (p ? 2 : 0)); c.scale(r / 62, r / 62); (ICON[icon] || ICON.auf)(c, o); c.restore(); }

function regal(seite) {
    var m = ML.masse, s = BED.seiten[seite], links = seite === 0, w = m.rand, x = links ? m.fx - 24 - w : m.fx + m.fb + 24, top = m.oben, f = links ? FARBE.links : FARBE.rechts, g = GRUPPEN[s.gruppe], i, mx = x + w / 2;
    c.save(); var weg = BED.weg * (w + 80); c.translate(links ? -weg : weg, 0);
    // cupboard
    pfad(c, function () { c.roundRect(x - 4, top + 8, w + 8, 984, 22); }, lin(c, x, 0, x + w, 0, links ? ['#3a2560', '#54388a', '#3a2560'] : ['#20405e', '#2f6284', '#20405e'])); pfad(c, function () { c.roundRect(x - 4, top + 8, w + 8, 984, 22); }, null, lin(c, 0, 0, 0, 1000, ['#ffe6b0', '#c98a3c', '#7a4a16']), 6); pfad(c, function () { c.roundRect(x + 3, top + 15, w - 6, 970, 16); }, null, f, 3);
    // up and down: the six groups
    [[top + 66, 'auf', -1], [top + 934, 'ab', 1]].forEach(function (p) {
        var naechste = (s.gruppe + p[2] + 6) % 6, gd = BED.druck['gruppe' + seite + p[2]]; pfad(c, function () { c.roundRect(x + 8, p[0] - 46, w - 16, 92, 20); }, lin(c, 0, p[0] - 46, 0, p[0] + 46, gd ? ['#a96b22', '#ffe6b0'] : ['#ffe6b0', '#dca14c', '#8f5a1c'])); c.save(); var q = Math.min(1, w / 158); c.translate(mx - w * 0.21, p[0]); c.scale(0.92 * q, p[2] < 0 ? 0.92 * q : -0.92 * q); ICON.auf(c); c.restore(); c.save(); c.translate(mx + w * 0.22, p[0]); c.scale(0.72 * q, 0.72 * q); ICON['g' + naechste](c); c.restore(); feld(x - 10, p[0] - 58, w + 20, 116, 'gruppe', [seite, p[2]]);
    });
    var y0 = top + 122, h = (top + 878 - y0) / g.length;
    g.forEach(function (k, j) {
        var y = y0 + h * (j + 0.5), an = s.wahl === k, gh = Math.min(h - 12, 138), bb = Math.min(w - 18, 128);
        if (GLAEDER[k]) { pfad(c, function () { c.roundRect(x + 4, y + gh / 2 - 1, w - 8, 9, 3); }, lin(c, 0, y + gh / 2, 0, y + gh / 2 + 9, ['#e0a566', '#7d4a26'])); }
        if (an) { pfad(c, function () { c.roundRect(x + 6, y - h / 2 + 3, w - 12, h - 4, 16); }, rad(c, mx, y, w * 0.75, [links ? 'rgba(255,190,110,.95)' : 'rgba(140,255,240,.90)', links ? 'rgba(255,150,60,.35)' : 'rgba(50,220,205,.35)'])); }
        c.save(); c.translate(mx, y); var p = BED.puls && BED.puls.seite === seite && BED.puls.k === k ? 1 + 0.08 * Math.sin(BED.puls.t * 7) : 1; c.scale((an ? 1.05 : 0.97) * p, (an ? 1.05 : 0.97) * p); BED.glas(c, k, bb, gh, { schein: an ? f : p !== 1 ? '#fff6b0' : null, weite: 30 }); c.restore(); feld(x - 10, y - h / 2, w + 20, h, 'wahl', [seite, k]);
    });
    c.restore();
}
function leiste() {
    var m = ML.masse, n = KNOEPFE.length, d = Math.min(130, m.fb / n), x = m.fx + m.fb / 2 - d * (n - 1) / 2, y = m.oben + 58; c.save(); c.translate(0, -BED.weg * 160);
    KNOEPFE.forEach(function (k, i) { var icon = k === 'hebel' && BED.hebelUnten ? 'zurueck' : k; knopf(x + i * d, y, 47, icon, k, null, BED.aktiv[k]); feld(x + i * d - d / 2, m.oben, d, 116, k); if (k === 'buch' && BED.frischZahl) { pfad(c, function () { stern(c, x + i * d + 36, y - 32, 18, 8); }, '#ffe04a', '#8a4a10', 3); } }); c.restore();
}
function dunkel(a) { var m = ML.masse; c.fillStyle = 'rgba(14,7,40,' + a + ')'; c.fillRect(0, 0, m.b, m.h); }
function tafelSzenen() {
    var m = ML.masse, sp = 4, b = Math.min(318, (m.b - 160) / 4), h = 288, x0 = m.b / 2 - b * 2, y0 = m.oben + 66; dunkel(0.80); BED.felder.length = 0; feld(0, 0, m.b, m.h, 'nichts');
    SZENEN.forEach(function (s, i) {
        var x = x0 + (i % sp) * b + b / 2, y = y0 + Math.floor(i / sp) * h + h / 2 - 6, w = b - 26, hh = h - 32, p = BED.druck['szene' + s.id]; c.save(); c.translate(x, y); if (p) { c.scale(0.95, 0.95); }
        pfad(c, function () { c.roundRect(-w / 2 + 4, -hh / 2 + 9, w, hh, 20); }, 'rgba(4,1,16,.55)'); pfad(c, function () { c.roundRect(-w / 2, -hh / 2, w, hh, 20); }, lin(c, -w / 2, -hh / 2, w / 2, hh / 2, ['#fff0c4', '#dca14c', '#8a5420', '#dca14c'])); c.save(); c.beginPath(); c.roundRect(-w / 2 + 10, -hh / 2 + 10, w - 20, hh - 20, 12); c.clip(); var bi = BED.bilder[s.id];
        if (bi) { var q = Math.max((w - 20) / bi.width, (hh - 20) / bi.height); c.drawImage(bi, -bi.width * q / 2, -bi.height * q / 2, bi.width * q, bi.height * q); } else { c.fillStyle = '#4a3a8a'; c.fillRect(-w / 2, -hh / 2, w, hh); } c.restore();
        if (BED.geschafft[s.id]) { pfad(c, function () { stern(c, w / 2 - 24, -hh / 2 + 26, 29, 13); }, lin(c, 0, -hh / 2, 0, -hh / 2 + 56, ['#fff6b0', '#ffb52e']), '#8a4a10', 4); } c.restore(); feld(x - b / 2, y - h / 2, b, h, 'szene', s.id);
    });
    knopf(m.b - 66, m.oben + 64, 48, 'zu', 'zu'); feld(m.b - 130, m.oben, 130, 130, 'zu'); knopf(m.b - 66, m.oben + 934, 42, 'zahnrad', 'eltern'); feld(m.b - 130, m.oben + 870, 130, 130, 'eltern');
}
BED.buchMasse = function () { var m = ML.masse, b = Math.min(142, (m.b - 150) / 10); return { b: b, h: 113, x0: m.b / 2 - b * 5 - 34, y0: m.oben + 48 }; };
function tafelBuch() {
    var m = ML.masse, q = BED.buchMasse(); dunkel(0.55); BED.felder.length = 0; feld(0, 0, m.b, m.h, 'nichts');
    pfad(c, function () { c.roundRect(q.x0 - 22, m.oben + 14, q.b * 10 + 44, 972, 26); }, lin(c, 0, 0, 0, 1000, ['#7d4a26', '#5a3318', '#3f220e'])); pfad(c, function () { c.roundRect(q.x0 - 22, m.oben + 14, q.b * 10 + 44, 972, 26); }, null, lin(c, 0, 0, 0, 1000, ['#ffe6b0', '#c98a3c', '#7a4a16']), 8);
    for (var i = 0; i < 8; i++) { pfad(c, function () { c.roundRect(q.x0 - 12, q.y0 + q.h * (i + 1) - 7, q.b * 10 + 24, 10, 3); }, lin(c, 0, q.y0 + q.h * (i + 1) - 7, 0, q.y0 + q.h * (i + 1) + 3, ['#e0a566', '#8f5428'])); }
    BED.buchBilder(); knopf(m.b - 62, m.oben + 64, 46, 'zu', 'zu'); feld(m.b - 124, m.oben, 124, 130, 'zu');
}
BED.buchBilder = function () { var q = BED.buchMasse(); BUCH.liste.forEach(function (e, i) { var x = q.x0 + (i % 10 + 0.5) * q.b, y = q.y0 + (Math.floor(i / 10) + 0.5) * q.h - 2; c.save(); c.translate(x, y); BUCH.rahmen(c, e, q.b - 13, q.h - 17, !!BED.entdeckt[e.id], !!BED.frisch[e.id], BUCH.t); c.restore(); feld(x - q.b / 2, y - q.h / 2, q.b, q.h, 'bild', e); }); };
BED.male = function () {
    if (!BED.neu || !c) { return; } BED.neu = false; var m = ML.masse, k = leinwand.height / m.h; BED.felder.length = 0; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, leinwand.width, leinwand.height); c.scale(k, k); c.lineJoin = 'round';
    if (BED.weg < 1) { regal(0); regal(1); leiste(); } if (BED.start && BED.weg < 1) { start(); } if (BED.tafel === 'szenen') { tafelSzenen(); } if (BED.tafel === 'buch') { tafelBuch(); }
};
function start() {
    var m = ML.masse, x = m.fx + m.fb - 74, y = m.fy + 72; knopf(x, y, 40, 'zahnrad', 'eltern'); feld(x - 60, y - 60, 120, 120, 'eltern');
    if (BED.weiter) { var b = 236, h = 190; x = m.fx + m.fb / 2; y = m.fy + m.fh * 0.775; c.save(); c.translate(x, y); c.rotate(-0.03); pfad(c, function () { c.roundRect(-b / 2, -h / 2, b, h, 12); }, '#fffdf4'); c.save(); c.beginPath(); c.roundRect(-b / 2 + 11, -h / 2 + 11, b - 22, h - 42, 6); c.clip(); c.drawImage(BED.weiter, -b / 2 + 11, -h / 2 + 11 - 6, b - 22, (b - 22) * 0.8); c.restore(); c.restore(); knopf(x + 92, y + 66, 42, 'weiter', 'weiter'); c.save(); c.translate(x + 94, y + 66); c.scale(0.6, 0.6); c.rotate(Math.PI / 2); ICON.auf(c); c.restore(); feld(x - b / 2 - 10, y - h / 2 - 10, b + 40, h + 40, 'weiter'); }
}
ICON.weiter = function () { };
BED.treffer = function (x, y) { for (var i = BED.felder.length - 1; i >= 0; i--) { var f = BED.felder[i]; if (x >= f.x && x < f.x + f.b && y >= f.y && y < f.y + f.h) { return f; } } return null; };
