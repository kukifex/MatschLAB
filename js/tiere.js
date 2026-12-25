/* MatschLAB - tiere.js: the inhabitants: laboratory hamster, fish, earthworms, butterflies, soap bubbles, marbles. They read the map (feld.js) and
   are drawn on the canvas above the tank, in field units. Nobody ever gets hurt: near lava a soap bubble carries the hamster away, a fish on
   dry land floats in a bubble until it finds water. */
import { ML } from './kern.js';
import { S, WURM, SCHMETTERLING, BLASEN, FISCHE } from './stoffe.js';
import { F, PULVER, LUFT } from './feld.js';
import { TON } from './ton.js';
import { Z, pfad, lin, rad, FARBE } from './zeichnung.js';
const T = '#2a1a4a', HEISS = {}; ['LAVA', 'FEUER', 'GLUT'].forEach(function (k) { HEISS[S[k]] = 1; });
const LUFTIG = {}; ['DAMPF', 'RAUCH'].forEach(function (k) { LUFTIG[S[k]] = 1; });
const ERDIG = {}; ['ERDE', 'HUMUS', 'MATSCH', 'NASSSAND', 'SAND'].forEach(function (k) { ERDIG[S[k]] = 1; });
export const TIERE = { hamster: null, fische: [], wuermer: [], falter: [], blasen: [], murmeln: [], funken: [], entdecke: function () { } };
function zuf(a, b) { return a + Math.random() * (b - a); }
function pan(x) { return (x / 1250 - 0.5) * 1.2; }

TIERE.leeren = function () { TIERE.fische = []; TIERE.wuermer = []; TIERE.falter = []; TIERE.blasen = []; TIERE.murmeln = []; TIERE.funken = []; TIERE.hamster = neuerHamster(625, 40); };
/* ================= hamster ================= */
function neuerHamster(x, y) { return { x: x, y: y, vy: 0, dir: 1, art: 'fall', t: 0, seit: 0, geh: 0, ziel: null, auge: 2, schaut: null, staub: 0, heissT: 0, hust: 0, freut: 0, tiefe: 0 }; }
TIERE.hamsterNeu = function (x, y) { TIERE.hamster = neuerHamster(x, y); };
function sei(h, art) { if (h.art !== art) { h.art = art; h.seit = 0; } }
function heissBei(x, y) { for (var a = -40; a <= 40; a += 20) { for (var b = -70; b <= 24; b += 16) { if (HEISS[F.stoff(x + a, y + b)] && F.karteDa) { return true; } } } return false; }
function hamsterDenkt(h, dt) {
    h.t += dt; h.seit += dt; h.auge -= dt; if (h.auge < 0) { h.auge = zuf(1.6, 5); } h.freut = Math.max(0, h.freut - dt); h.hust = Math.max(0, h.hust - dt); h.heissT = Math.max(0, h.heissT - dt);
    var fest = F.fest(h.x, h.y + 4) > 0.45 || F.fest(h.x - 12, h.y + 4) > 0.6 || F.fest(h.x + 12, h.y + 4) > 0.6, nass = F.nass(h.x, h.y - 22), voll = F.fest(h.x, h.y - 34) > 0.55 && F.fest(h.x, h.y - 60) > 0.35;
    if (h.art !== 'blase' && heissBei(h.x, h.y)) { sei(h, 'blase'); TON.spiel('blase', { pan: pan(h.x) }); TON.spiel('quiek', { pan: pan(h.x) }); h.ziel = null; }
    if (h.art === 'blase') {
        // safe in the bubble, away from the heat, down again on a cool place
        if (h.ziel == null) { for (var i = 0; i < 14; i++) { var q = zuf(90, 1160), g = F.grund(q, 60); if (!heissBei(q, g - 6)) { h.ziel = q; break; } } if (h.ziel == null) { h.ziel = h.x; } }
        var oben = heissBei(h.x, h.y + 30) || Math.abs(h.x - h.ziel) > 40; h.y += ((oben ? -120 : 70)) * dt; h.y = ML.klemm(h.y, 150, 996); h.x += ML.klemm((h.ziel - h.x) * 1.2, -170, 170) * dt; h.dir = h.ziel > h.x ? 1 : -1;
        if (!oben && (F.voll(h.x, h.y + 8) > 0.5 || h.seit > 14) && !heissBei(h.x, h.y)) { sei(h, 'fall'); h.vy = 0; TON.spiel('blase', { pan: pan(h.x) }); TIERE.spritz(h.x, h.y - 40, 9, '#ffd0f4'); }
        else if (h.seit > 16) { h.ziel = null; h.seit = 0; } return;
    }
    if (voll) { sei(h, 'graben'); h.y -= 85 * dt; h.staub -= dt; if (h.staub < 0) { h.staub = 0.12; TIERE.spritz(h.x, h.y - 60, 2, '#d9a45a'); } return; }
    if (h.art === 'graben') { sei(h, 'sitzt'); TON.spiel('nies', { pan: pan(h.x) }); h.freut = 0.6; }
    if (nass > 0.5) {
        if (h.art !== 'schwimmt') { sei(h, 'schwimmt'); TON.spiel('platsch', { pan: pan(h.x), laut: 0.8 }); TIERE.spritz(h.x, h.y - 30, 10, '#bfe8ff'); }
        h.vy = 0; h.y += (F.nass(h.x, h.y - 58) > 0.5 ? -130 : F.nass(h.x, h.y - 42) > 0.5 ? -30 : 24) * dt; h.geh += dt * 5; if (h.seit > 4 && Math.random() < dt * 0.5) { h.dir *= -1; }
        if (F.fest(h.x + h.dir * 34, h.y - 20) > 0.5) { if (F.fest(h.x + h.dir * 34, h.y - 66) < 0.4) { h.y -= 80 * dt; } else { h.dir *= -1; } } h.x = ML.klemm(h.x + h.dir * 34 * dt, 40, 1210); if (Math.random() < dt * 0.25) { TON.spiel('kicher', { pan: pan(h.x), laut: 0.6 }); } return;
    }
    if (!fest) {
        if (h.art !== 'fall') { h.fallAb = h.y; sei(h, 'fall'); } h.vy = Math.min(h.vy + 900 * dt, h.y - (h.fallAb || 0) > 150 ? 120 : 520); if (h.schirm) { h.vy = Math.min(h.vy, 120); } h.schirm = h.schirm || h.y - (h.fallAb || 0) > 150; h.y += h.vy * dt; var w0 = F.windBei(h.x, h.y - 40); h.x = ML.klemm(h.x + w0[0] * 260 * dt, 40, 1210); return;
    }
    if (h.art === 'fall') { if (h.vy > 200) { TON.spiel('plopp', { pan: pan(h.x), laut: 0.5, hoehe: 0.7 }); } h.schirm = false; h.vy = 0; sei(h, 'sitzt'); h.fallAb = null; }
    // stand on the surface
    for (var k = 0; k < 10 && F.fest(h.x, h.y - 6) > 0.5; k++) { h.y -= 4; }
    var luft = 0; for (var a = -30; a <= 30; a += 15) { for (var b = -80; b <= 0; b += 16) { if (LUFTIG[F.stoff(h.x + a, h.y + b)]) { luft++; } } }
    if (luft > 5 && h.hust <= 0) { h.hust = 1.6; TON.spiel('huste', { pan: pan(h.x) }); h.ziel = h.x + (h.x > 625 ? -260 : 260); sei(h, 'geht'); }
    var essen = [S.SAMEN, S.POPCORN, S.EISCREME, S.BONBON, S.ZUCKERWATTE].indexOf(F.stoff(h.x + h.dir * 26, h.y - 8)) >= 0;
    if (h.art === 'geht') {
        var d = h.ziel - h.x; h.dir = d > 0 ? 1 : -1; if (Math.abs(d) < 14 || h.seit > 12) { sei(h, essen ? 'isst' : 'sitzt'); return; }
        var wand = 0, vx = h.x + h.dir * 18; for (var n = 0; n < 16; n++) { if (F.fest(vx, h.y - 6 - n * 8) < 0.5) { break; } wand++; }
        var tempo = 95; if (wand > 9) { sei(h, 'sitzt'); h.ziel = null; h.dir *= -1; return; } if (wand > 1) { tempo = 42; h.y -= Math.min(110 * dt, wand * 8); }
        h.klettert = wand > 1; if (HEISS[F.stoff(h.x + h.dir * 90, h.y - 20)] || HEISS[F.stoff(h.x + h.dir * 90, h.y + 14)]) { h.ziel = h.x - h.dir * 200; }
        h.x = ML.klemm(h.x + h.dir * tempo * dt, 40, 1210); h.geh += dt * tempo * 0.11; return;
    }
    h.klettert = false;
    if (h.art === 'schlaeft') { if (F.tag > 0.45 || h.freut > 0) { sei(h, 'sitzt'); } return; }
    if (h.art === 'isst') { if (h.seit > 3) { sei(h, 'sitzt'); } else if (Math.floor(h.seit / 0.8) !== Math.floor((h.seit - dt) / 0.8)) { TON.spiel('mampf', { pan: pan(h.x), laut: 0.6 }); } return; }
    if (h.seit > (h.warte || 2)) { h.warte = zuf(1.5, 5); if (F.tag < 0.3 && Math.random() < 0.4) { sei(h, 'schlaeft'); } else { h.ziel = h.schaut != null && Math.random() < 0.6 ? ML.klemm(h.schaut + zuf(-160, 160), 60, 1190) : zuf(70, 1180); sei(h, 'geht'); } }
}
TIERE.hamsterTippen = function (x, y) {
    var h = TIERE.hamster; if (!h || Math.abs(x - h.x) > 56 || y > h.y + 20 || y < h.y - 118) { return false; }
    h.freut = 1.6; TON.spiel(ML.waehle(['kicher', 'quiek']), { pan: pan(h.x) }); if (h.art === 'sitzt' || h.art === 'geht' || h.art === 'isst' || h.art === 'schlaeft') { h.huepf = 0.5; sei(h, 'sitzt'); } TIERE.spritz(h.x, h.y - 100, 5, '#ffd84a', true); return true;
};
/* the drawing; feet at (0,0), about 105 high, looks to the right */
export function maleHamster(c, h) {
    var g = h.art === 'geht', sw = h.art === 'schwimmt', schl = h.art === 'schlaeft', p = h.geh, wipp = g ? Math.abs(Math.sin(p)) * 4 : Math.sin(h.t * 2.4) * 1.2, zu = h.auge < 0.12 || schl || h.hust > 0.9, froh = h.freut > 0;
    c.save(); if (h.huepf > 0) { c.translate(0, -Math.sin((0.5 - h.huepf) / 0.5 * Math.PI) * 42); } c.scale(h.dir * 0.92, 0.92); if (h.hust > 0.9) { c.translate(Math.sin(h.t * 60) * 1.6, 0); }
    if (h.klettert) { c.rotate(-0.28); } if (schl) { c.translate(0, 6); }
    var fell = lin(c, 0, -100, 0, 0, ['#f6b765', '#e5953f', '#b9692a']);
    // feet
    [-1, 1].forEach(function (s, i) { var q = g ? Math.sin(p + i * Math.PI) : 0; pfad(c, function () { c.ellipse(s * 14 + q * 9, -4 - Math.max(0, g ? Math.cos(p + i * Math.PI) : 0) * 7, 12, 6.5, 0, 0, 7); }, '#ffb9a0', T, 3.4); });
    c.translate(0, -wipp);
    pfad(c, function () { c.arc(-31, -20, 6.5, 0, 7); }, '#ffd2a6', T, 3.2);
    function leib() { c.moveTo(-24, -4); c.bezierCurveTo(-42, -14, -38, -46, -24, -56); c.lineTo(24, -56); c.bezierCurveTo(37, -44, 41, -14, 24, -4); c.quadraticCurveTo(0, 3, -24, -4); }
    function kopf() { c.moveTo(-30, -60); c.bezierCurveTo(-40, -92, -16, -106, 4, -105); c.bezierCurveTo(28, -104, 40, -86, 39, -70); c.bezierCurveTo(46, -58, 34, -44, 16, -44); c.bezierCurveTo(4, -41, -8, -41, -18, -45); c.bezierCurveTo(-30, -47, -33, -54, -30, -60); }
    [[-17, -99, -0.5], [21, -101, 0.35]].forEach(function (o) { c.save(); c.translate(o[0], o[1]); c.rotate(o[2]); pfad(c, function () { c.ellipse(0, 0, 11, 13, 0, 0, 7); }, '#d9862f', T, 3.6); pfad(c, function () { c.ellipse(0, 2, 6, 8, 0, 0, 7); }, '#ffb9a8'); c.restore(); });
    pfad(c, leib, null, T, 7.5); pfad(c, kopf, null, T, 7.5); pfad(c, leib, fell);
    // white laboratory coat
    pfad(c, function () { c.moveTo(-25, -5); c.bezierCurveTo(-41, -16, -36, -44, -24, -54); c.lineTo(-4, -50); c.lineTo(4, -4); c.quadraticCurveTo(-12, 0, -25, -5); }, lin(c, -36, 0, 0, 0, ['#cfd8f0', '#ffffff'])); pfad(c, function () { c.moveTo(25, -5); c.bezierCurveTo(39, -16, 36, -44, 24, -54); c.lineTo(12, -50); c.lineTo(8, -4); c.quadraticCurveTo(16, -1, 25, -5); }, lin(c, 0, 0, 38, 0, ['#ffffff', '#dbe3f6']));
    pfad(c, function () { c.moveTo(-4, -50); c.lineTo(4, -4); c.lineTo(8, -4); c.lineTo(12, -50); c.closePath(); }, '#fff3e0'); pfad(c, function () { c.arc(-6, -30, 1.9, 0, 7); c.moveTo(-3, -18); c.arc(-5, -18, 1.9, 0, 7); }, '#3a8fe0'); pfad(c, function () { c.roundRect(-26, -26, 13, 11, 2); }, '#e6ecfa', '#9fb0d8', 1.6); pfad(c, function () { c.roundRect(-22, -32, 3.6, 10, 1.6); }, '#ff6a5c');
    pfad(c, kopf, fell); pfad(c, function () { c.moveTo(6, -46); c.bezierCurveTo(-4, -58, 6, -72, 20, -70); c.bezierCurveTo(32, -76, 42, -66, 37, -57); c.bezierCurveTo(32, -45, 16, -44, 6, -46); }, '#fff4e2'); pfad(c, function () { c.moveTo(6, -104); c.quadraticCurveTo(12, -92, 8, -82); c.quadraticCurveTo(16, -90, 18, -102); }, 'rgba(150,80,30,.35)');
    pfad(c, function () { c.ellipse(-4, -58, 7, 5, 0, 0, 7); }, 'rgba(255,120,110,.45)');
    // eyes
    [[4, -78, 7], [27, -79, 6]].forEach(function (a) {
        if (zu) { pfad(c, function () { c.arc(a[0], a[1] + (froh ? 3 : -2), a[2] * 0.8, froh ? Math.PI : 0, froh ? 0 : Math.PI); }, null, T, 3.2); return; }
        pfad(c, function () { c.ellipse(a[0], a[1], a[2] * 0.88, a[2] * 1.12, 0, 0, 7); }, '#241338'); pfad(c, function () { c.arc(a[0] + 2, a[1] - 3, a[2] * 0.36, 0, 7); c.arc(a[0] - 2.4, a[1] + 3, a[2] * 0.17, 0, 7); }, '#fff');
    });
    pfad(c, function () { c.moveTo(17, -68); c.quadraticCurveTo(22, -71, 27, -68); c.quadraticCurveTo(25, -62, 22, -62); c.quadraticCurveTo(19, -62, 17, -68); }, '#e8566e'); var auf = h.art === 'isst' ? 2 + Math.abs(Math.sin(h.t * 9)) * 5 : froh || h.hust > 0.9 ? 7 : 2;
    pfad(c, function () { c.moveTo(15, -57); c.quadraticCurveTo(22, -56 + auf, 29, -57); if (auf > 4) { c.quadraticCurveTo(22, -58, 15, -57); } }, auf > 4 ? '#a02a44' : null, T, 2.6); pfad(c, function () { c.moveTo(8, -62); c.lineTo(-9, -64); c.moveTo(8, -59); c.lineTo(-8, -56); c.moveTo(35, -62); c.lineTo(48, -65); c.moveTo(35, -59); c.lineTo(48, -57); }, null, 'rgba(60,30,60,.55)', 1.7);
    // goggles on the forehead
    if (!schl) { pfad(c, function () { c.moveTo(-31, -83); c.quadraticCurveTo(2, -100, 39, -84); }, null, '#4a3a6a', 5.5); [[3, -93], [25, -92]].forEach(function (b) { pfad(c, function () { c.ellipse(b[0], b[1], 11, 8.5, 0, 0, 7); }, lin(c, b[0] - 8, b[1] - 8, b[0] + 8, b[1] + 8, ['#d6fbff', '#58c8e8', '#2a7fc0']), '#e2ab54', 4); pfad(c, function () { c.moveTo(b[0] - 5, b[1] + 1); c.lineTo(b[0] + 1, b[1] - 5); }, null, 'rgba(255,255,255,.9)', 2.4); }); }
    else { pfad(c, function () { c.moveTo(-28, -84); c.bezierCurveTo(-10, -112, 24, -112, 36, -86); c.quadraticCurveTo(4, -96, -28, -84); }, lin(c, 0, -110, 0, -84, ['#7a9cff', '#3f5ad0']), T, 3); pfad(c, function () { c.moveTo(-6, -103); c.quadraticCurveTo(-34, -118, -42, -92); c.lineTo(-26, -90); }, '#4f6ae0', T, 3); pfad(c, function () { c.arc(-42, -89, 6, 0, 7); }, '#fff', T, 2.6); for (var z = 0; z < 3; z++) { var zt = (h.t * 0.45 + z / 3) % 1; c.save(); c.globalAlpha = Math.sin(zt * 3.1416); c.translate(46 + zt * 24, -100 - zt * 54); c.scale(h.dir, 1); var zs = 5 + zt * 7; pfad(c, function () { c.moveTo(-zs, -zs); c.lineTo(zs, -zs); c.lineTo(-zs, zs); c.lineTo(zs, zs); }, null, '#fff', 3); c.restore(); } }
    // arms
    var arm = froh || h.art === 'fall' ? -2.2 : h.art === 'isst' ? -1.25 + Math.sin(h.t * 9) * 0.1 : g ? Math.sin(p) * 0.7 : 0.25 + Math.sin(h.t * 2.4) * 0.05;
    [[-20, -44, 1], [23, -44, -1]].forEach(function (a, i) { c.save(); c.translate(a[0], a[1]); c.rotate((i ? arm : arm * 0.8) * (h.art === 'isst' ? 1 : i ? 1 : -1) * (g && !i ? -1 : 1)); pfad(c, function () { c.moveTo(-6, 0); c.quadraticCurveTo(-9, 14, -5, 20); c.lineTo(6, 20); c.quadraticCurveTo(9, 12, 6, 0); c.quadraticCurveTo(0, -5, -6, 0); }, i ? '#ffffff' : '#dfe6f8', T, 2.8); pfad(c, function () { c.arc(0.5, 23, 5.6, 0, 7); }, '#ffb9a0', T, 2.8); c.restore(); });
    if (h.art === 'isst') { pfad(c, function () { c.ellipse(34, -52, 6, 9, 0.5, 0, 7); }, '#d9a45a', T, 2.6); }
    if (sw) { pfad(c, function () { c.ellipse(1, -24, 45, 14, 0, 0, 7); }, null, T, 22); pfad(c, function () { c.ellipse(1, -24, 45, 14, 0, 0, 7); }, null, '#ff5c7a', 16); c.save(); c.setLineDash([22, 22]); c.lineCap = 'butt'; c.beginPath(); c.ellipse(1, -24, 45, 14, 0, 0, 7); c.strokeStyle = '#fff'; c.lineWidth = 16; c.stroke(); c.restore(); pfad(c, function () { c.ellipse(1, -28, 42, 11, 0, 3.4, 5.9); }, null, 'rgba(255,255,255,.6)', 3); }
    if (h.art === 'graben') { pfad(c, function () { c.moveTo(-30, -84); c.bezierCurveTo(-26, -118, 34, -118, 38, -84); c.quadraticCurveTo(4, -94, -30, -84); }, lin(c, 0, -112, 0, -84, ['#ffe27a', '#f0a51f']), T, 3.4); pfad(c, function () { c.arc(20, -98, 7, 0, 7); }, '#fffbe0', T, 2.6); }
    if (h.schirm) { c.save(); c.translate(4, -118); pfad(c, function () { c.moveTo(0, 0); c.lineTo(0, 62); }, null, T, 5); pfad(c, function () { c.moveTo(-62, 4); c.bezierCurveTo(-52, -52, 52, -52, 62, 4); c.quadraticCurveTo(46, -8, 31, 4); c.quadraticCurveTo(16, -8, 0, 4); c.quadraticCurveTo(-16, -8, -31, 4); c.quadraticCurveTo(-46, -8, -62, 4); }, lin(c, -60, 0, 60, 0, ['#ff7a5c', '#ffd23c', '#5cd0a0', '#4fa8ff']), T, 4); c.restore(); }
    if (h.hust > 0.9) { for (var u = 0; u < 3; u++) { var ut = (h.t * 1.6 + u / 3) % 1; pfad(c, function () { c.arc(42 + ut * 34, -58 - ut * 12, 5 + ut * 9, 0, 7); }, 'rgba(240,245,255,' + (0.7 * (1 - ut)) + ')'); } }
    c.restore();
    if (h.art === 'blase') { c.save(); c.translate(0, -52); Z.blase(c, 76 + Math.sin(h.t * 3) * 2, h.t); c.restore(); }
}

/* ================= fish ================= */
const FISCHFARBE = [['#ffb13c', '#ff6a1f', '#fff4d8'], ['#6fd6ff', '#2f7fe0', '#e8f8ff'], ['#ff8ac8', '#d04a9a', '#ffe8f6'], ['#c8f05a', '#5fb03a', '#fbffe0'], ['#c9a0ff', '#7a4ad8', '#f4ecff']];
TIERE.fisch = function (x, y, n) { if (TIERE.fische.length > 23) { TIERE.fische.shift(); } TIERE.fische.push({ x: x, y: y, vx: zuf(-60, 60), vy: 0, dir: Math.random() < 0.5 ? 1 : -1, t: zuf(0, 9), art: Math.floor(Math.random() * 5), g: zuf(0.75, 1.25), blase: 0.01, nass: 0 }); };
function fischDenkt(f, dt) {
    f.t += dt; var n = F.nass(f.x, f.y);
    if (n > 0.45) {
        f.nass += dt; if (f.blase > 0 && f.nass > 0.12) { f.blase = 0; TON.spiel('plopp', { pan: pan(f.x), hoehe: 1.2, laut: 0.7 }); TIERE.entdecke(FISCHE, f.x, f.y); }
        var v = 55 + 30 * Math.sin(f.t * 0.7 + f.art), vor = F.nass(f.x + f.dir * 42, f.y); if (vor < 0.45 && f.dreh == null) { f.dir *= -1; f.dreh = 0.5; } if (f.dreh != null) { f.dreh -= dt; if (f.dreh < 0) { f.dreh = null; } }
        f.vx += (f.dir * v - f.vx) * dt * 3; var auf = F.nass(f.x, f.y - 34) < 0.45 ? 40 : F.nass(f.x, f.y + 34) < 0.45 ? -40 : Math.sin(f.t * 0.9 + f.art * 2) * 26; f.vy += (auf - f.vy) * dt * 3;
        var nx = f.x + f.vx * dt, ny = f.y + f.vy * dt; if (F.nass(nx, f.y) > 0.4) { f.x = nx; } if (F.nass(f.x, ny) > 0.4) { f.y = ny; }
        if (Math.random() < dt * 0.12) { TIERE.spritz(f.x + f.dir * 22, f.y - 6, 1, 'blaeschen'); }
    } else {
        // no water: a bubble carries it to the next water
        f.nass = 0; if (!f.blase) { f.blase = 0.01; TON.spiel('blase', { pan: pan(f.x) }); f.ziel = null; } f.blase = Math.min(1, f.blase + dt * 4); f.such = (f.such || 0) - dt;
        if (f.such <= 0) { f.such = 1.2; f.ziel = null; var best = 1e9; for (var i = 0; i < 60; i++) { var x = zuf(30, 1220), y = zuf(100, 990); if (F.nass(x, y) > 0.6 && F.nass(x, y + 20) > 0.5) { var d = Math.abs(x - f.x) + Math.abs(y - f.y) * 0.5; if (d < best) { best = d; f.ziel = [x, y]; } } } }
        var zx = f.ziel ? f.ziel[0] : f.x + Math.sin(f.t * 0.6 + f.art) * 200, zy = f.ziel ? (Math.abs(zx - f.x) > 60 ? Math.min(f.ziel[1] - 160, F.obenauf(f.x, f.y) - 50) : f.ziel[1]) : 260 + 60 * Math.sin(f.t * 0.8 + f.art), w = F.windBei(f.x, f.y);
        f.vx += (ML.klemm((zx - f.x) * 1.4, -150, 150) + w[0] * 260 - f.vx) * dt * 2.4; f.vy += (ML.klemm((zy - f.y) * 1.6, -130, 130) - f.vy) * dt * 2.4; f.x += f.vx * dt; f.y += f.vy * dt; if (Math.abs(f.vx) > 12) { f.dir = f.vx > 0 ? 1 : -1; }
    }
    f.x = ML.klemm(f.x, 24, 1226); f.y = ML.klemm(f.y, 40, 990);
}
function maleFisch(c, f) {
    var a = FISCHFARBE[f.art], s = Math.sin(f.t * 9) * (f.blase ? 0.5 : 1); c.save(); c.translate(f.x, f.y); if (f.blase) { c.save(); Z.blase(c, 44 * f.g * f.blase, f.t); c.restore(); }
    c.scale(f.dir * f.g, f.g); c.rotate(ML.klemm(f.vy / 260, -0.4, 0.4)); pfad(c, function () { c.moveTo(-18, 0); c.quadraticCurveTo(-34, -16 + s * 5, -40, -17 + s * 7); c.quadraticCurveTo(-33, 0, -40 , 17 + s * 7); c.quadraticCurveTo(-34, 15 + s * 5, -18, 0); }, a[1], T, 2.6);
    pfad(c, function () { c.moveTo(-6, -13); c.quadraticCurveTo(0, -27, 13, -21); c.lineTo(10, -10); }, a[1], T, 2.6); pfad(c, function () { c.moveTo(27, 1); c.bezierCurveTo(19, -20, -12, -19, -22, 0); c.bezierCurveTo(-12, 18, 19, 18, 27, 1); }, lin(c, 0, -16, 0, 16, [a[1], a[0], a[2]]), T, 3);
    c.save(); c.beginPath(); c.moveTo(27, 1); c.bezierCurveTo(19, -20, -12, -19, -22, 0); c.bezierCurveTo(-12, 18, 19, 18, 27, 1); c.clip(); [-8, 3].forEach(function (x) { pfad(c, function () { c.moveTo(x, -20); c.quadraticCurveTo(x + 7, 0, x, 20); }, null, 'rgba(255,255,255,.6)', 5); }); c.restore();
    pfad(c, function () { c.moveTo(2, 3); c.quadraticCurveTo(-9, 6 + s * 3, -9, 14 + s * 3); c.quadraticCurveTo(3, 13, 6, 5); }, a[1], T, 2); pfad(c, function () { c.arc(15, -4, 5.4, 0, 7); }, '#fff', T, 2); pfad(c, function () { c.arc(16.6, -4, 2.8, 0, 7); }, '#1a1030'); pfad(c, function () { c.arc(22, 4, 3.4, 0.4, 1.9); }, null, T, 2); c.restore();
}

/* ================= earthworm ================= */
TIERE.wurm = function (x, y) { if (TIERE.wuermer.length > 11) { TIERE.wuermer.shift(); } var g = []; for (var i = 0; i < 9; i++) { g.push([x - i * 7, y]); } TIERE.wuermer.push({ g: g, r: zuf(0, 6), t: zuf(0, 9), vy: 0, f: Math.random() < 0.5 }); };
function wurmDenkt(w, dt) {
    w.t += dt; var k = w.g[0], drin = ERDIG[F.stoff(k[0], k[1])] && F.fest(k[0], k[1]) > 0.4 || F.stoff(k[0], k[1]) === S.MATSCH, v = 38;
    if (drin) {
        w.r += Math.sin(w.t * 1.3 + w.g.length) * dt * 1.6; var vx = k[0] + Math.cos(w.r) * 22, vy = k[1] + Math.sin(w.r) * 22;
        if (!(ERDIG[F.stoff(vx, vy)] || F.stoff(vx, vy) === S.MATSCH) || vx < 20 || vx > 1230 || vy > 985) { w.r += dt * 6; v = 14; } w.vy = 0;
        w.spur = (w.spur || 0) - dt; if (w.spur < 0 && F.stoff(k[0], k[1]) === S.ERDE) { w.spur = 0.35; F.oval(k[0], k[1], 13, 11, 'HUMUS', PULVER, { dichte: 0.8, marke: WURM }); TIERE.entdecke(WURM, k[0], k[1]); }
    } else {
        // on top of something: crawl, look for earth; in the air: fall
        var fest = F.fest(k[0], k[1] + 8) > 0.45; if (!fest) { w.vy = Math.min(300, w.vy + 700 * dt); if (F.nass(k[0], k[1]) > 0.5) { w.vy = 40; } k[1] += w.vy * dt; v = 0; } else { w.vy = 0; w.r = Math.cos(w.r) > 0 ? 0.5 : 2.64; if (F.fest(k[0] + Math.cos(w.r) * 16, k[1] - 26) > 0.5 && !ERDIG[F.stoff(k[0] + Math.cos(w.r) * 16, k[1])]) { w.r = Math.PI - w.r; } if (F.fest(k[0], k[1] - 6) > 0.5) { k[1] -= 60 * dt; } v = 26; }
    }
    k[0] = ML.klemm(k[0] + Math.cos(w.r) * v * dt, 14, 1236); k[1] = ML.klemm(k[1] + Math.sin(w.r) * v * dt * (drin ? 1 : 0.2), 20, 992);
    for (var i = 1; i < w.g.length; i++) { var a = w.g[i - 1], b = w.g[i], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, soll = 7.4 + Math.sin(w.t * 6 - i) * 1.3; b[0] = a[0] + dx / l * soll; b[1] = a[1] + dy / l * soll; if (!drin && F.fest(b[0], b[1]) < 0.4 && F.fest(b[0], b[1] + 10) < 0.4) { b[1] += 120 * dt; } }
}
function maleWurm(c, w) {
    function zug(b, f) { c.beginPath(); c.moveTo(w.g[0][0], w.g[0][1]); for (var i = 1; i < w.g.length - 1; i++) { c.quadraticCurveTo(w.g[i][0], w.g[i][1], (w.g[i][0] + w.g[i + 1][0]) / 2, (w.g[i][1] + w.g[i + 1][1]) / 2); } c.lineWidth = b; c.strokeStyle = f; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); }
    zug(21, T); zug(16, '#f08a8a'); c.save(); c.translate(-1.5, -3); zug(5, 'rgba(255,220,215,.75)'); c.restore(); [3, 5].forEach(function (i) { var a = w.g[i], b = w.g[i + 1], r = Math.atan2(b[1] - a[1], b[0] - a[0]); c.save(); c.translate(a[0], a[1]); c.rotate(r); pfad(c, function () { c.moveTo(0, -7); c.quadraticCurveTo(3, 0, 0, 7); }, null, '#c85a6a', 2.6); c.restore(); });
    var k = w.g[0], n = w.g[1], s = k[0] >= n[0] ? 1 : -1; c.save(); c.translate(k[0], k[1]); c.scale(s, 1); pfad(c, function () { c.arc(1, -5, 4.6, 0, 7); }, '#fff', T, 1.8); pfad(c, function () { c.arc(2.2, -5, 2.3, 0, 7); }, '#1a1030'); pfad(c, function () { c.arc(4, 2, 3.2, 0.2, 1.8); }, null, T, 1.8); if (w.f) { pfad(c, function () { c.roundRect(-9, -17, 17, 7, 2); c.rect(-6, -24, 11, 8); }, '#3a4a8a', T, 1.8); } c.restore();
}

/* ================= butterflies ================= */
function falterDenkt(f, dt) {
    f.t += dt; if (f.ruht > 0) { f.ruht -= dt; return; }
    if (!f.ziel) { for (var i = 0; i < 40; i++) { var x = zuf(30, 1220), y = zuf(60, 960), m = F.stoff(x, y); if (m === S.BLUETE || m === S.LEUCHTBLUETE) { f.ziel = [x, y - 8]; break; } } if (!f.ziel) { f.ziel = [zuf(60, 1190), zuf(80, 420)]; f.leer = true; } }
    var dx = f.ziel[0] - f.x, dy = f.ziel[1] - f.y, l = Math.hypot(dx, dy), w = F.windBei(f.x, f.y); f.vx += (dx / (l + 1) * 95 + Math.sin(f.t * 3.1) * 70 + w[0] * 300 - f.vx) * dt * 2.2; f.vy += (dy / (l + 1) * 80 + Math.sin(f.t * 7.3) * 90 - f.vy) * dt * 2.6; f.x = ML.klemm(f.x + f.vx * dt, 10, 1240); f.y = ML.klemm(f.y + f.vy * dt, 20, 980);
    if (l < 16) { if (!f.leer) { f.ruht = zuf(1.5, 4); TIERE.entdecke(SCHMETTERLING, f.x, f.y); } f.ziel = null; f.leer = false; }
}
function maleFalter(c, f) {
    var a = [['#ff9a3c', '#ffe08a'], ['#6fb8ff', '#d8f0ff'], ['#ff7ac0', '#ffe0f2'], ['#b07aff', '#eadcff']][f.art], s = f.ruht > 0 ? 0.35 + 0.3 * Math.sin(f.t * 2.4) : Math.abs(Math.sin(f.t * 13)) * 0.9 + 0.1; c.save(); c.translate(f.x, f.y); c.rotate(ML.klemm(f.vx / 300, -0.5, 0.5));
    [-1, 1].forEach(function (d) { c.save(); c.scale(d * s, 1); pfad(c, function () { c.moveTo(1, -2); c.bezierCurveTo(8, -26, 30, -24, 25, -7); c.bezierCurveTo(23, 0, 10, 2, 1, 1); }, a[0], T, 2.4); pfad(c, function () { c.moveTo(1, 1); c.bezierCurveTo(12, 2, 22, 9, 15, 17); c.bezierCurveTo(9, 22, 3, 12, 1, 4); }, a[1], T, 2.4); pfad(c, function () { c.arc(17, -12, 4, 0, 7); }, a[1]); c.restore(); });
    pfad(c, function () { c.ellipse(0, 1, 2.6, 10, 0, 0, 7); }, T); pfad(c, function () { c.moveTo(-1, -8); c.quadraticCurveTo(-4, -16, -8, -17); c.moveTo(1, -8); c.quadraticCurveTo(4, -16, 8, -17); }, null, T, 1.8); c.restore();
}

/* ================= soap bubbles, marbles, sprinkles ================= */
TIERE.blase = function (x, y, r) { if (TIERE.blasen.length > 44) { TIERE.blasen.shift(); } TIERE.blasen.push({ x: x, y: y, r: 1, R: r || zuf(13, 34), vx: zuf(-26, 26), vy: zuf(-40, -14), t: zuf(0, 6), leben: zuf(6, 15) }); };
function platze(b) { b.weg = true; TON.spiel('blase', { pan: pan(b.x), hoehe: ML.klemm(26 / b.R, 0.6, 1.7), laut: 0.7 }); TIERE.spritz(b.x, b.y, 5, '#ffd6f6'); }
TIERE.blaseTippen = function (x, y) { var t = null; TIERE.blasen.forEach(function (b) { if (Math.hypot(b.x - x, b.y - y) < b.R + 26) { t = b; } }); if (t) { platze(t); return true; } return false; };
function blaseDenkt(b, dt) {
    b.t += dt; b.leben -= dt; b.r += (b.R - b.r) * Math.min(1, dt * 7); var w = F.windBei(b.x, b.y); b.vx += (w[0] * 330 + Math.sin(b.t * 1.1) * 18 - b.vx) * dt * 1.6; b.vy += (w[1] * 300 - 24 + Math.sin(b.t * 1.7) * 9 - b.vy) * dt * 1.4; b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.x < b.R || b.x > 1250 - b.R) { b.vx *= -0.8; b.x = ML.klemm(b.x, b.R, 1250 - b.R); } if (b.y < b.R) { b.y = b.R; b.vy = Math.abs(b.vy) * 0.4; } if (b.leben < 0 || F.fest(b.x, b.y + b.r * 0.7) > 0.5 || HEISS[F.stoff(b.x, b.y)]) { platze(b); }
}
const MFARBE = ['#4fa8ff', '#ff5c8a', '#5cd0a0', '#ffb52e', '#b07aff', '#ff7a4a'];
TIERE.murmel = function (x, y) { if (TIERE.murmeln.length > 13) { TIERE.murmeln.shift(); } TIERE.murmeln.push({ x: x, y: y, vx: zuf(-40, 40), vy: 0, r: zuf(20, 27), a: 0, f: MFARBE[Math.floor(Math.random() * 6)], ruhe: 0 }); };
/* solid = grains of the map or planks (segments given by dinge.js) */
TIERE.segmente = [];
function murmelDenkt(m, dt) {
    var alt = [m.x, m.y], n = 3; dt = Math.min(dt, 0.05) / n;
    for (var s = 0; s < n; s++) {
        var nass = F.nass(m.x, m.y); m.vy += (nass > 0.5 ? 330 : 1150) * dt; if (nass > 0.4) { m.vx *= 1 - 1.6 * dt; m.vy *= 1 - 2.6 * dt; } var w = F.windBei(m.x, m.y); m.vx += w[0] * 700 * dt; m.vy += w[1] * 900 * dt; m.x += m.vx * dt; m.y += m.vy * dt;
        var nx = 0, ny = 0, tief = 0;
        for (var i = 0; i < 14; i++) { var a = i * 0.4488, q = [Math.cos(a), Math.sin(a)], t = Math.max(0, F.fest(m.x + q[0] * m.r, m.y + q[1] * m.r) - 0.4); if (t > 0 && F.fest(m.x + q[0] * m.r * 0.6, m.y + q[1] * m.r * 0.6) > 0.4) { t *= 2; } nx -= q[0] * t; ny -= q[1] * t; tief = Math.max(tief, t); }
        TIERE.segmente.forEach(function (g) { var ax = g[2] - g[0], ay = g[3] - g[1], u = ML.klemm(((m.x - g[0]) * ax + (m.y - g[1]) * ay) / (ax * ax + ay * ay), 0, 1), dx = m.x - g[0] - ax * u, dy = m.y - g[1] - ay * u, l = Math.hypot(dx, dy) || 1, r = m.r + g[4]; if (l < r) { m.x += dx / l * (r - l); m.y += dy / l * (r - l); nx += dx / l; ny += dy / l; tief = Math.max(tief, 0.3); } });
        TIERE.murmeln.forEach(function (o) { if (o === m) { return; } var dx = m.x - o.x, dy = m.y - o.y, l = Math.hypot(dx, dy) || 1, r = m.r + o.r; if (l < r) { var e = (r - l) / 2; m.x += dx / l * e; m.y += dy / l * e; o.x -= dx / l * e; o.y -= dy / l * e; var v = (m.vx - o.vx) * dx / l + (m.vy - o.vy) * dy / l; if (v < 0) { m.vx -= v * dx / l; m.vy -= v * dy / l; o.vx += v * dx / l; o.vy += v * dy / l; if (v < -90) { TON.spiel('klick', { pan: pan(m.x), laut: Math.min(1, -v / 500), hoehe: 1.3 }); } } } });
        if (tief > 0) { var l2 = Math.hypot(nx, ny); if (l2 > 0.01) { nx /= l2; ny /= l2; m.x += nx * Math.min(6, tief * 8); m.y += ny * Math.min(6, tief * 8); var vn = m.vx * nx + m.vy * ny; if (vn < 0) { if (vn < -130) { TON.spiel('klick', { pan: pan(m.x), laut: Math.min(1, -vn / 700), hoehe: 24 / m.r }); } var e2 = vn < -110 ? 1.36 : 1.0; m.vx -= vn * nx * e2; m.vy -= vn * ny * e2; } m.vx *= 1 - 0.35 * dt; } }
        if (m.x < m.r) { m.x = m.r; m.vx = Math.abs(m.vx) * 0.6; } if (m.x > 1250 - m.r) { m.x = 1250 - m.r; m.vx = -Math.abs(m.vx) * 0.6; } if (m.y > 1000 - m.r) { m.y = 1000 - m.r; m.vy = -Math.abs(m.vy) * 0.3; }
    }
    m.vx = ML.klemm(m.vx, -900, 900); m.vy = ML.klemm(m.vy, -900, 900); m.a += (m.x - alt[0]) / m.r; m.ruhe = Math.hypot(m.x - alt[0], m.y - alt[1]) < 0.15 ? m.ruhe + 1 : 0;
}
TIERE.spritz = function (x, y, n, f, stern) { for (var i = 0; i < n; i++) { if (TIERE.funken.length > 160) { TIERE.funken.shift(); } var a = zuf(0, 6.3), v = zuf(30, 170), bl = f === 'blaeschen'; TIERE.funken.push({ x: x, y: y, vx: bl ? 0 : Math.cos(a) * v, vy: bl ? -50 : Math.sin(a) * v - 60, r: bl ? zuf(3, 6) : zuf(2.5, 6), t: 0, l: bl ? 1.6 : zuf(0.4, 0.9), f: f, s: stern, bl: bl }); } };

TIERE.denke = function (dt) {
    dt = Math.min(dt, 0.06); var h = TIERE.hamster; if (h) { if (h.huepf > 0) { h.huepf -= dt; } hamsterDenkt(h, dt); h.y = Math.min(h.y, 1000); h.x = ML.klemm(h.x, 36, 1214); }
    TIERE.fische.forEach(function (f) { fischDenkt(f, dt); }); TIERE.wuermer.forEach(function (w) { wurmDenkt(w, dt); }); TIERE.falter.forEach(function (f) { falterDenkt(f, dt); }); TIERE.blasen.forEach(function (b) { blaseDenkt(b, dt); }); TIERE.blasen = TIERE.blasen.filter(function (b) { return !b.weg; });
    TIERE.murmeln.forEach(function (m) { murmelDenkt(m, dt); });
    TIERE.funken.forEach(function (p) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (!p.bl) { p.vy += 380 * dt; } }); TIERE.funken = TIERE.funken.filter(function (p) { return p.t < p.l; });
};
// after a new map: butterflies come with the flowers, bubbles where wind blows over soap
TIERE.nachKarte = function (zahl, wind) {
    var bl = zahl[S.BLUETE] + zahl[S.LEUCHTBLUETE]; if (zahl[S.WASSER] > 11000) { bl = 0; } if (bl > 14 && TIERE.falter.length < Math.min(5, 1 + bl / 60) && Math.random() < 0.05) { TIERE.falter.push({ x: Math.random() < 0.5 ? 5 : 1245, y: zuf(80, 380), vx: 0, vy: 0, t: zuf(0, 9), art: Math.floor(Math.random() * 4), ruht: 0 }); } if (bl < 4 && TIERE.falter.length) { TIERE.falter.pop(); }
    if (wind && zahl[S.LAUGE] + zahl[S.SCHAUM] + zahl[S.BUNTSCHAUM] > 3) { for (var i = 0; i < 90; i++) { var x = zuf(10, 1240), y = zuf(20, 990), m = F.stoff(x, y); if ((m === S.LAUGE || m === S.SCHAUM || m === S.BUNTSCHAUM) && F.voll(x, y - 16) < 0.4) { var w = F.windBei(x, y - 10); if (Math.hypot(w[0], w[1]) > 0.16) { TIERE.blase(x, y - 24); TIERE.entdecke(BLASEN, x, y - 30); break; } } } }
};
TIERE.male = function (c) {
    TIERE.wuermer.forEach(function (w) { maleWurm(c, w); }); TIERE.fische.forEach(function (f) { maleFisch(c, f); }); TIERE.murmeln.forEach(function (m) { c.save(); c.translate(m.x, m.y); Z.murmel(c, m.r, m.a, m.f); c.restore(); });
    var h = TIERE.hamster; if (h) { c.save(); c.translate(h.x, h.y); if (h.art === 'schwimmt') { c.translate(0, Math.sin(h.t * 3) * 3); c.rotate(Math.sin(h.t * 2.1) * 0.07); } maleHamster(c, h); c.restore(); }
    TIERE.falter.forEach(function (f) { maleFalter(c, f); }); TIERE.blasen.forEach(function (b) { c.save(); c.translate(b.x, b.y); c.scale(1 + Math.sin(b.t * 4) * 0.03, 1 - Math.sin(b.t * 4) * 0.03); Z.blase(c, b.r, b.t * 0.7); c.restore(); });
    TIERE.funken.forEach(function (p) { c.globalAlpha = 1 - p.t / p.l; if (p.bl) { pfad(c, function () { c.arc(p.x, p.y, p.r, 0, 7); }, null, 'rgba(230,248,255,.9)', 2); } else if (p.s) { pfad(c, function () { for (var k = 0; k < 10; k++) { var a = k * 0.6283 + p.t * 3, r = k % 2 ? p.r * 0.9 : p.r * 2; c.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); } c.closePath(); }, p.f); } else { pfad(c, function () { c.arc(p.x, p.y, p.r * (1 - p.t / p.l * 0.6), 0, 7); }, p.f); } }); c.globalAlpha = 1;
};
TIERE.leeren();
