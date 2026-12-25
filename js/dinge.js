/* MatschLAB - dinge.js: tools that stay in the tank: fan, drain with plug, seesaw, water wheel. Tapping one changes it, the shovel takes it away.
   Wheel, seesaw and marbles are bodies: their places are marked in the field, the grains give way (regel.js). */
import { ML } from './kern.js';
import { F, LUFT, FLUESSIG, PULVER } from './feld.js';
import { TIERE } from './tiere.js';
import { TON } from './ton.js';
import { Z } from './zeichnung.js';
export const DINGE = { liste: [], drehtRad: 0, licht: 0 };
const HOECHSTENS = { VENTILATOR: 4, STOPFEN: 4, WIPPE: 2, WASSERRAD: 2 }, RICHTUNG = [0, -Math.PI / 2, Math.PI], LANG = 330;
var warBewegt = false;
function pan(x) { return (x / 1250 - 0.5) * 1.2; }
DINGE.leeren = function () { DINGE.liste = []; TIERE.segmente = []; warBewegt = true; };
DINGE.neu = function (art, x, y, o) {
    var gleich = DINGE.liste.filter(function (d) { return d.art === art; }); if (gleich.length >= HOECHSTENS[art]) { DINGE.liste.splice(DINGE.liste.indexOf(gleich[0]), 1); }
    x = ML.klemm(x, 60, 1190); y = ML.klemm(y, 60, 950); var d = { art: art, x: x, y: y, a: 0, v: 0, t: 0, an: true, stufe: x < 625 ? 0 : 2, neu: 0.35 };
    if (art === 'WIPPE') { var g = F.grund(x, y); d.y = Math.min(910, g - 82); d.x = ML.klemm(x, 180, 1070); d.a = x < 625 ? 0.24 : -0.24; } if (art === 'WASSERRAD') { d.x = ML.klemm(x, 125, 1125); d.y = ML.klemm(y, 130, 880); }
    Object.assign(d, o); DINGE.liste.push(d); TON.spiel(art === 'STOPFEN' ? 'abfluss' : 'klack', { pan: pan(x) }); return d;
};
DINGE.bei = function (x, y) { for (var i = DINGE.liste.length - 1; i >= 0; i--) { var d = DINGE.liste[i], r = { VENTILATOR: 60, STOPFEN: 56, WIPPE: 70, WASSERRAD: 60 }[d.art]; if (Math.hypot(d.x - x, d.y - y - (d.art === 'WIPPE' ? -30 : 0)) < r) { return d; } } return null; };
DINGE.weg = function (d) { DINGE.liste = DINGE.liste.filter(function (e) { return e !== d; }); warBewegt = true; TON.spiel('plopp', { pan: pan(d.x), hoehe: 0.8 }); TIERE.spritz(d.x, d.y, 10, '#ffe08a', true); };
DINGE.tippen = function (d) {
    d.neu = 0.3; if (d.art === 'VENTILATOR') { if (!d.an) { d.an = true; d.stufe = 0; } else if (d.stufe < 2) { d.stufe++; } else { d.an = false; } TON.spiel('klack', { pan: pan(d.x) }); }
    if (d.art === 'STOPFEN') { d.an = !d.an; TON.spiel(d.an ? 'abfluss' : 'plopp', { pan: pan(d.x) }); } if (d.art === 'WIPPE') { d.v += d.a > 0 ? -3.2 : 3.2; TON.spiel('klack', { pan: pan(d.x) }); } if (d.art === 'WASSERRAD') { d.v += 3; TON.spiel('klack', { pan: pan(d.x) }); }
};
function gewicht(x0, y0, x1, y1, mitte) { var s = 0; for (var y = y0; y < y1; y += 8) { for (var x = x0; x < x1; x += 8) { var v = F.voll(x, y); if (v > 0.2) { s += v * (x - mitte); } } } return s; }
DINGE.denke = function (dt) {
    dt = Math.min(dt, 0.05); var koerper = [], seg = [], bewegt = warBewegt || TIERE.murmeln.length > 0; DINGE.drehtRad = 0; warBewegt = false;
    DINGE.liste.forEach(function (d) {
        d.t += dt; d.neu = Math.max(0, d.neu - dt);
        if (d.art === 'VENTILATOR') { d.v += ((d.an ? 16 : 0) - d.v) * dt * 3; d.a += d.v * dt; if (d.an) { var r = RICHTUNG[d.stufe], cx = Math.cos(r), cy = Math.sin(r); [70, 190, 330, 470].forEach(function (s, i) { F.blase(d.x + cx * s, d.y - 6 + cy * s, 95 + i * 18, cx * dt * (7 - i), cy * dt * (7 - i) - (cy ? 0 : dt * 0.7)); }); } }
        if (d.art === 'STOPFEN' && d.an) { F.oval(d.x, d.y, 33, 33, 'LUFT', LUFT + FLUESSIG + PULVER, { dichte: Math.min(1, dt * 16) }); d.schluck = F.voll(d.x, d.y - 26) > 0.25 || F.voll(d.x - 28, d.y) > 0.25 || F.voll(d.x + 28, d.y) > 0.25; }
        if (d.art === 'WIPPE') {
            var alt = d.a, co = Math.cos(d.a), si = Math.sin(d.a), l = LANG / 2, m = gewicht(d.x - l, d.y - 150, d.x + l, d.y - 12, d.x) / 9000; TIERE.murmeln.forEach(function (b) { if (Math.abs(b.x - d.x) < l && b.y < d.y + 30 && b.y > d.y - 90) { m += (b.x - d.x) / 420; } }); var h = TIERE.hamster; if (h && Math.abs(h.x - d.x) < l && h.y < d.y + 40 && h.y > d.y - 60) { m += (h.x - d.x) / 300; }
            d.v += ML.klemm(m, -6, 6) * dt * 9; d.v *= 1 - 1.3 * dt; d.a += d.v * dt; if (Math.abs(d.a) > 0.36) { d.a = d.a > 0 ? 0.36 : -0.36; if (Math.abs(d.v) > 0.8) { TON.spiel('klack', { pan: pan(d.x), laut: 0.7 }); } d.v *= -0.22; }
            if (Math.abs(d.a - alt) > 0.0008 || d.t < 0.2) { bewegt = true; } co = Math.cos(d.a); si = Math.sin(d.a);
            koerper.push({ art: 0, x: d.x - co * l, y: d.y - si * l, x2: d.x + co * l, y2: d.y + si * l, r: 11, modus: 16 }, { art: 0, x: d.x - co * l + si * 20, y: d.y - si * l - co * 20, x2: d.x - co * l, y2: d.y - si * l, r: 8, modus: 16 }, { art: 0, x: d.x + co * l + si * 20, y: d.y + si * l - co * 20, x2: d.x + co * l, y2: d.y + si * l, r: 8, modus: 16 }, { art: 0, x: d.x, y: d.y + 8, x2: d.x, y2: d.y + 72, r: 10, r2: 34, modus: 16 });
            seg.push([d.x - co * l, d.y - si * l, d.x + co * l, d.y + si * l, 11], [d.x - co * l + si * 20, d.y - si * l - co * 20, d.x - co * l, d.y - si * l, 8], [d.x + co * l + si * 20, d.y + si * l - co * 20, d.x + co * l, d.y + si * l, 8]);
        }
        if (d.art === 'WASSERRAD') {
            var t = 0; for (var y = d.y - 104; y < d.y + 104; y += 8) { for (var x = d.x - 112; x < d.x + 112; x += 8) { var q = Math.hypot(x - d.x, y - d.y); if (q > 24 && q < 112) { var k = F.voll(x, y); if (k > 0.2) { t += k * (x - d.x) * (y < d.y + 40 ? 1 : 0.35); } } } }
            d.v += ML.klemm(t / 1500, -5, 5) * dt * 6; d.v = ML.klemm(d.v * (1 - 0.45 * dt), -4.5, 4.5); if (Math.abs(d.v) < 0.02) { d.v = 0; } d.a += d.v * dt; DINGE.drehtRad = Math.max(DINGE.drehtRad, Math.abs(d.v)); if (Math.abs(d.v) > 0.05 || d.t < 0.2) { bewegt = true; } var kn = Math.floor(d.a / 0.785); if (kn !== d.kn) { d.kn = kn; if (Math.abs(d.v) > 0.3) { TON.spiel('klack', { pan: pan(d.x), laut: 0.22 }); } }
            for (var i = 0; i < 4; i++) { var a = d.a + i * Math.PI / 4, c = Math.sin(a) * 106, s = -Math.cos(a) * 106; koerper.push({ art: 0, x: d.x - c, y: d.y - s, x2: d.x + c, y2: d.y + s, r: 7, modus: 16 }); seg.push([d.x - c, d.y - s, d.x + c, d.y + s, 8]); } koerper.push({ art: 2, x: d.x, y: d.y, r: 20, r2: 20, modus: 16 });
        }
    });
    TIERE.segmente = seg; TIERE.murmeln.forEach(function (m) { if (koerper.length < 34) { koerper.push({ art: 2, x: m.x, y: m.y, r: m.r * 0.94, r2: m.r * 0.94, modus: 16 }); } });
    if (DINGE.hatteMurmeln && !TIERE.murmeln.length) { bewegt = true; } DINGE.hatteMurmeln = TIERE.murmeln.length > 0; if (bewegt) { F.koerper(koerper); }
    DINGE.licht += ((DINGE.drehtRad > 0.35 ? 1 : 0) - DINGE.licht) * dt * 2;          // a turning wheel lights the lamp of the laboratory
};
DINGE.male = function (c) {
    DINGE.liste.forEach(function (d) {
        c.save(); c.translate(d.x, d.y); var s = 1 + Math.sin(d.neu * 18) * d.neu * 0.4; c.scale(s, s);
        if (d.art === 'VENTILATOR') { Z.ventilator(c, d.a, 1.18, RICHTUNG[d.stufe]); if (d.an) { c.rotate(RICHTUNG[d.stufe]); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3.5; c.lineCap = 'round'; for (var i = 0; i < 4; i++) { var q = (d.t * 1.3 + i * 0.27) % 1; c.globalAlpha = Math.sin(q * 3.14) * 0.8; c.beginPath(); c.moveTo(62 + q * 190, -38 + i * 21); c.quadraticCurveTo(82 + q * 190, -46 + i * 21, 104 + q * 190, -38 + i * 21); c.stroke(); } c.globalAlpha = 1; } }
        if (d.art === 'STOPFEN') { Z.abfluss(c, d.an, d.t); } if (d.art === 'WIPPE') { Z.wippe(c, d.a, LANG); } if (d.art === 'WASSERRAD') { Z.staender(c); Z.rad(c, d.a, 1); } c.restore();
    });
};
DINGE.stand = function () { return DINGE.liste.map(function (d) { return { art: d.art, x: Math.round(d.x), y: Math.round(d.y), an: d.an, stufe: d.stufe, a: d.a }; }); };
