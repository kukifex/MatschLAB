/* MatschLAB - spiel.js: the game itself: fingers, pouring, tools, discoveries, both children together, help, scenes, saving, the main loop. */
import { ML } from './kern.js';
import { S, STOFFE, REAKTIONEN, MAGNETISCH } from './stoffe.js';
import { F, LUFT, FLUESSIG, PULVER, SIEB, SIEBWEG, BRECHEN, ALLES, NURROHR } from './feld.js';
import { TIERE } from './tiere.js';
import { DINGE } from './dinge.js';
import { ZAUBER, SPRUECHE } from './zauber.js';
import { SZENEN, bauTitel } from './szenen.js';
import { BUCH, nenne } from './buch.js';
import { BED, NAME, GRUPPEN, GLAEDER, KNOEPFE } from './bedienung.js';
import { SPEICHER } from './speicher.js';
import { TON } from './ton.js';
import { STIMME } from './stimme.js';
import { Z, FARBE, pfad, lin, rad } from './zeichnung.js';
import { zeichneLabor } from './labor.js';

export const SP = { szene: null, zeit: 0, ruhe: 0, finger: {}, entdeckt: ML.lies('entdeckt', {}), geschafft: ML.lies('geschafft', {}), schuetteln: 0, ablauf: 0, zuschauen: false, zeige: null, polaroid: null, bilder: 0, stufe: 0, dpr: 1.5, zahlen: null, tagZiel: 0.95, fotos: 0 };
BED.entdeckt = SP.entdeckt; BED.geschafft = SP.geschafft;
var feldL, uiL, lebenL, lc, naechsterZauber = 0;
function zuf(a, b) { return a + Math.random() * (b - a); }
function pan(x) { return (x / 1250 - 0.5) * 1.2; }

/* ================= pouring ================= */
/* r radius, d thickness per second, auf: into what, fest: lines without gaps */
const GIESS = {
    SAND: { r: 25, d: 9 }, ERDE: { r: 25, d: 9 }, KIES: { r: 24, d: 6 }, SCHNEE: { r: 33, d: 5 }, GLITZER: { r: 25, d: 6 }, SPAENE: { r: 22, d: 7 }, WASSER: { r: 27, d: 15 }, MATSCH: { r: 25, d: 11 }, LAVA: { r: 25, d: 12 }, SCHLEIM: { r: 27, d: 11 }, LAUGE: { r: 26, d: 13 },
    HOLZ: { r: 15, fest: 1 }, STEIN: { r: 18, fest: 1 }, EIS: { r: 17, fest: 1 }, GLAS: { r: 11, fest: 1 }, MAGNET: { r: 17, fest: 1 }, SAMEN: { r: 20, d: 0.9 }, BLUMENKERN: { r: 26, d: 0.28 }, SPORE: { r: 26, d: 0.28 }, GLUEH: { r: 40, d: 0.35 }, WOLKE: { r: 48, d: 5, luft: 1 }, DAMPF: { r: 30, d: 5, luft: 1 }, FUNKE: { r: 34, d: 5, luft: 1 }
};
function giesse(f, dt, x0, y0, x1, y1) {
    var k = f.stoff, g = GIESS[k]; if (g) {
        // inside solid things the stream starts on top of them
        if (!g.fest) { var y = F.fest(x1, y1) > 0.5 ? F.obenauf(x1, y1, true) - 12 : y1; if (y !== y1) { y0 = y; y1 = y; x0 = x1; } F.strich(x0, y0, x1, y1, g.r, k, LUFT + (g.luft ? 0 : FLUESSIG), { dichte: 1 - Math.exp(-dt * g.d) }); if (k === 'FUNKE' && Math.random() < dt * 5) { SP.blitz = { x: x1, y: y1, t: 0, z: Math.random() * 99 }; TON.spiel('zisch', { pan: pan(x1), laut: 0.4 }); } }
        else { F.strich(x0, y0, x1, y1, g.r, k, LUFT + FLUESSIG + PULVER, {}); }
        return;
    }
    f.takt = (f.takt || 0) - dt; if (k === 'MOOS' && f.takt < 0) { f.takt = 0.09; ZAUBER.wirf(x1 + zuf(-16, 16), y1, zuf(-40, 40), 30, 'MOOS', zuf(8, 13)); }
    if (k === 'FISCH' && f.takt < 0) { f.takt = 0.55; TIERE.fisch(x1 + zuf(-10, 10), y1); TON.spiel('plopp', { pan: pan(x1) }); } if (k === 'WURM' && f.takt < 0) { f.takt = 0.6; TIERE.wurm(x1, y1); TON.spiel('plopp', { pan: pan(x1), hoehe: 0.75 }); } if (k === 'BLASE' && f.takt < 0) { f.takt = 0.13; TIERE.blase(x1 + zuf(-18, 18), y1 + zuf(-14, 14)); if (Math.random() < 0.5) { TON.spiel('blase', { pan: pan(x1), hoehe: zuf(0.8, 1.4), laut: 0.6 }); } } if (k === 'MURMEL' && f.takt < 0) { f.takt = 0.42; TIERE.murmel(x1 + zuf(-6, 6), y1); TON.spiel('klick', { pan: pan(x1) }); }
    if (k === 'WIND') { var dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy); if (l > 3) { f.wind = [dx / l, dy / l]; } var w = f.wind || [f.seite ? -1 : 1, -0.25]; F.blase(x1, y1, 170, w[0] * dt * 9, w[1] * dt * 9 - dt); F.blase(x1 + w[0] * 120, y1 + w[1] * 120, 150, w[0] * dt * 6, w[1] * dt * 6); }
    if (k === 'ROHR') { var q = f.rohr; if (!q) { f.rohr = [x1, y1]; return; } if (Math.hypot(x1 - q[0], y1 - q[1]) > 22) { rohrStueck(f, q[0], q[1], x1, y1); f.rohr = [x1, y1]; } }
    if (k === 'SIEB' && Math.hypot(x1 - x0, y1 - y0) > 2) { f.gezogen = true; F.strich(x0, y0, x1, y1, 5.5, 0, SIEB); }
}
/* pipes: wall first, then the inside is cut free along the piece before and this one, so that bends stay open */
function rohrStueck(f, x0, y0, x1, y1) {
    var l = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / l, uy = (y1 - y0) / l; F.strich(x0, y0, x1, y1, 33, 'ROHR', LUFT + FLUESSIG + PULVER); if (!f.vor) { F.strich(x0 - ux * 40, y0 - uy * 40, x0, y0, 23, 'LUFT', NURROHR); } else { F.strich(f.vor[0], f.vor[1], x0, y0, 23, 'LUFT', NURROHR); } F.strich(x0, y0, x1 + ux * 34, y1 + uy * 34, 23, 'LUFT', NURROHR); f.vor = [x0, y0]; f.gezogen = true; TON.spiel('klack', { pan: pan(x1), laut: 0.3 });
}

/* ================= fingers ================= */
/* every touch lives for itself: { seite, art: ui | giessen | graben | ding | tippen, stoff, x, y (tank), vx, vy (previous) } */
function punkt(ev) { var r = uiL.getBoundingClientRect(), m = ML.masse, k = m.h / r.height; return [(ev.clientX - r.left) * k, (ev.clientY - r.top) * k]; }
SP.runter = function (id, x, y, breit) {
    TON.wecke(); if (!SP.geweckt) { SP.geweckt = true; STIMME.vorladen(); } SP.ruhe = 0; var half = SP.zeige && SP.zeige.art === 'misch'; SP.zeige = null; if (BED.puls) { BED.puls = null; BED.neu = true; }
    if (breit) { SP.finger[id] = { art: 'hand' }; return; }         // the ball of a hand: does nothing and blocks nothing
    if (SP.zuschauen) { SP.zuschauenAus(); SP.finger[id] = { art: 'ui' }; return; }
    if (SP.polaroid && Math.abs(x - SP.polaroid.x) < 150 && Math.abs(y - SP.polaroid.y) < 150 && SP.polaroid.t > 0.7 && !BED.tafel) { SP.finger[id] = { art: 'ui', nachher: SP.fotoSichern }; return; }       // on lifting: only then Safari allows sharing
    var t = BED.treffer(x, y); if (half && !(t && t.was === 'wahl')) { hilfeEnde(); if (t && t.was === 'gruppe') { BED.male(); } } SP.vorher = null; if (t) { SP.finger[id] = { art: 'ui', feld: t, t: 0, x: x, y: y }; BED.druck[t.was + (t.was === 'gruppe' ? t.wert[0] + '' + t.wert[1] : t.was === 'szene' ? t.wert : '')] = 1; BED.neu = true; if (t.was === 'eltern') { TON.spiel('tipp'); return; } knopfdruck(t); return; }
    if (BED.tafel) { SP.finger[id] = { art: 'ui' }; return; }
    var p = ML.zuFeld(x, y), seite = p[0] < 625 ? 0 : 1, k = BED.seiten[seite].wahl, f = SP.finger[id] = { seite: seite, stoff: k, x: p[0], y: p[1], vx: p[0], vy: p[1], x0: p[0], y0: p[1], t: 0, still: 0, weg: 0, art: 'giessen' };
    if (p[0] < -30 || p[0] > 1280 || p[1] < -30 || p[1] > 1030) { f.art = 'ui'; return; } f.x = f.vx = ML.klemm(p[0], 6, 1244); f.y = f.vy = ML.klemm(p[1], 6, 990);
    if (BED.start) { titelBricht(f); } if (!SP.titelT) { SP.beruehrt = true; }
    var d = DINGE.bei(f.x, f.y); if (d && k === 'SCHAUFEL') { DINGE.weg(d); f.art = 'graben'; return; } if (d) { f.art = 'ding'; f.ding = d; return; }
    if (TIERE.blaseTippen(f.x, f.y)) { f.art = 'tippen'; return; } if (TIERE.hamsterTippen(f.x, f.y)) { f.hamster = true; f.art = 'tippen'; return; }
    if (k === 'SCHAUFEL') { f.art = 'graben'; TON.spiel('klack', { pan: pan(f.x), laut: 0.5 }); return; } if (['VENTILATOR', 'STOPFEN', 'WIPPE', 'WASSERRAD'].indexOf(k) >= 0) { f.art = 'ding'; f.ding = DINGE.neu(k, f.x, f.y); f.frisch = true; TIERE.spritz(f.ding.x, f.ding.y, 8, '#ffe08a', true); SP.nutze('werkzeug', k); return; }
    TON.spiel(GLAEDER[k] === 'fest' ? 'klack' : GLAEDER[k] === 'nass' ? 'plopp' : 'glas', { pan: pan(f.x), laut: 0.5, hoehe: zuf(0.9, 1.15) }); TIERE.spritz(f.x, f.y, 3, seite ? FARBE.rechts : FARBE.links); giesse(f, 0.05, f.x, f.y, f.x + 0.5, f.y);
};
SP.zieh = function (id, x, y) { var f = SP.finger[id]; if (!f || f.art === 'hand' || f.art === 'ui') { return; } SP.ruhe = 0; var p = ML.zuFeld(x, y); p[0] = ML.klemm(p[0], 6, 1244); p[1] = ML.klemm(p[1], 6, 992); f.weg += Math.hypot(p[0] - f.x, p[1] - f.y); f.x = p[0]; f.y = p[1]; f.still = 0; if (f.art === 'ding' && f.weg > 26) { var d = f.ding; d.x = ML.klemm(f.x, 50, 1200); d.y = ML.klemm(f.y, 50, 950); d.t = 0; f.zog = true; } };
SP.hoch = function (id) {
    var f = SP.finger[id]; delete SP.finger[id]; TON.wecke(); if (!f) { return; } if (f.nachher) { f.nachher(); } if (Object.keys(BED.druck).length) { BED.druck = {}; BED.neu = true; } SP.ruhe = 0;
    if (f.art === 'ding' && !f.zog && !f.frisch) { DINGE.tippen(f.ding); } if (f.art !== 'giessen') { return; }
    if (f.stoff === 'ROHR') { if (!f.gezogen) { var s = f.seite ? -1 : 1, q = {}; rohrStueck(q, f.x0, f.y0, f.x0, f.y0 + 60); rohrStueck(q, f.x0, f.y0 + 60, f.x0 + 90 * s, f.y0 + 130); rohrStueck(q, f.x0 + 90 * s, f.y0 + 130, f.x0 + 220 * s, f.y0 + 170); } SP.nutze('werkzeug', 'ROHR'); }
    if (f.stoff === 'SIEB') { if (!f.gezogen) { F.strich(f.x0 - 120, f.y0, f.x0 + 120, f.y0, 5.5, 0, SIEB); TON.spiel('klack', { pan: pan(f.x0) }); } SP.nutze('werkzeug', 'SIEB'); }
    if (f.t < 0.36 && (GIESS[f.stoff] || ['MOOS', 'WIND', 'BLASE'].indexOf(f.stoff) >= 0)) { f.nach = 0.36 - f.t; SP.finger['nach' + id + '-' + Math.random()] = f; }       // a short tap pours a good handful all the same
};
// runs with an open shelf, too: the gear has to be held for 3 seconds
function haltenDenken(dt) { Object.keys(SP.finger).forEach(function (id) { var f = SP.finger[id]; f.t = (f.t || 0) + dt; if (f.art === 'ui' && f.feld && f.feld.was === 'eltern' && f.t > 3) { f.feld = null; BED.druck = {}; BED.neu = true; ML.melde('eltern'); } }); }
function fingerDenken(dt) {
    var griffe = [], giesser = [];
    Object.keys(SP.finger).forEach(function (id) {
        var f = SP.finger[id];
        if (f.art === 'ui') { return; }
        if (f.art === 'giessen') {
            f.still += dt; if (f.nach != null) { f.nach -= dt; if (f.nach < 0) { delete SP.finger[id]; return; } } if (f.still > 14) { return; }        // a hand that lies there for ever does not flood the tank
            giesse(f, dt, f.vx, f.vy, f.x, f.y); f.vx = f.x; f.vy = f.y; giesser.push(f);
        }
        if (f.art === 'graben') { griffe.push({ x: f.x, y: f.y, r: 62 }); f.takt = (f.takt || 0) - dt; if (f.takt < 0) { f.takt = 0.08; F.strich(f.vx, f.vy, f.x, f.y, 40, 0, BRECHEN, { dichte: 0.22 }); F.strich(f.vx, f.vy, f.x, f.y, 30, 'LUFT', NURROHR, { dichte: 0.5 }); F.strich(f.vx, f.vy, f.x, f.y, 30, 0, SIEBWEG); f.vx = f.x; f.vy = f.y; if (F.fest(f.x, f.y) > 0.4 && Math.random() < 0.3) { TON.spiel('mampf', { pan: pan(f.x), laut: 0.4 }); } } }
    });
    F.griff(griffe);
    // both children at the same place
    SP.zusammen = null; for (var i = 0; i < giesser.length; i++) { for (var j = i + 1; j < giesser.length; j++) { var a = giesser[i], b = giesser[j]; if (a.seite !== b.seite && Math.hypot(a.x - b.x, a.y - b.y) < 170) { SP.zusammen = a.seite ? [b, a] : [a, b]; } } }
    if (SP.zusammen && SP.zeit > naechsterZauber) { SP.zusammenT = (SP.zusammenT || 0) + dt; if (SP.zusammenT > 0.4) { var z = SP.zusammen, x = (z[0].x + z[1].x) / 2, y = (z[0].y + z[1].y) / 2; SP.zusammenT = 0; naechsterZauber = SP.zeit + 7; SP.zaubere(ZAUBER.welcher(z[0].stoff, z[1].stoff), x, y, z[0].stoff, z[1].stoff); } } else { SP.zusammenT = 0; }
}
SP.zaubere = function (id, x, y, a, b) { ZAUBER.los(id, x, y, a, b); TON.spiel('zusammen', { pan: pan(x) }); var s = SPRUECHE.filter(function (q) { return q[0] === id; })[0]; SP.entdecke('z-' + id, x, y, s[2], true); if (TIERE.hamster) { TIERE.hamster.freut = 2.5; } };

/* ================= discoveries ================= */
SP.entdecke = function (id, x, y, satz, immerSagen) {
    id = String(id); var neu = !SP.entdeckt[id]; SP.entdeckt[id] = (SP.entdeckt[id] || 0) + 1; if (!neu && !immerSagen) { return false; }
    if (neu) { BED.frisch[id] = 1; BED.frischZahl = 1; BED.neu = true; SP.nutze(id.indexOf('z-') === 0 ? 'zusammen' : 'reaktion', id, id.indexOf('z-') === 0 ? 'zusammen entdeckt' : 'entdeckt'); if (id.indexOf('z-')) { TON.spiel('entdeckt', { pan: pan(x) }); } SP.karte = { e: BUCH.liste.filter(function (e) { return e.id === id; })[0], x: x, y: y, t: 0 }; TIERE.spritz(x, y, 14, '#ffe08a', true); ML.merke('entdeckt', SP.entdeckt); SP.letzteNeu = SP.zeit; }
    STIMME.sag(satz); if (neu && Object.keys(SP.entdeckt).length % 4 === 0) { STIMME.sag(ML.waehle(LOB)); } return neu;
};
TIERE.entdecke = function (id, x, y) { if (!SP.entdeckt[id] && !BED.start) { reaktion(id, x, y); } };
var RSATZ = {}; REAKTIONEN.forEach(function (r) { RSATZ[r[0]] = r[6]; });
var sprechPause = 0;
// what a new scene does by itself does not count: only after the first touch
function reaktion(id, x, y) { if (SP.entdeckt[id] || !RSATZ[id] || !SP.beruehrt) { return; } if (sprechPause > 0) { return; } sprechPause = 3.6;       // time to look at the picture and to listen
     SP.entdecke(id, x, y, RSATZ[id]); }
export const LOB = ['Toll gemacht!', 'Super!', 'Wow!', 'Klasse!', 'Das ist ja verrückt!', 'Ihr seid tolle Forscher!'];

/* ---- after a new map: discoveries, buds, sounds ---- */
const KLANG = {}; [['SAND', 'rieseln'], ['ERDE', 'rieseln'], ['SCHNEE', 'rieseln'], ['NASSSAND', 'rieseln'], ['HUMUS', 'rieseln'], ['ASCHE', 'rieseln'], ['ROST', 'rieseln'], ['SAMEN', 'rieseln'], ['KIES', 'kiesel'], ['POPCORN', 'kiesel'], ['SPAENE', 'kiesel'], ['GLITZER', 'funkeln'], ['EISCREME', 'schmatzen'], ['WASSER', 'plaetschern'], ['LEUCHTWASSER', 'plaetschern'], ['LIMO', 'plaetschern'], ['LAUGE', 'plaetschern'],
    ['LAVA', 'blubbern'], ['KARAMELL', 'blubbern'], ['MATSCH', 'schmatzen'], ['SCHLEIM', 'schmatzen'], ['GLITZERSCHLEIM', 'schmatzen'], ['LEUCHTSCHLEIM', 'schmatzen'], ['SCHOKO', 'schmatzen'], ['SCHAUM', 'britzeln'], ['BUNTSCHAUM', 'britzeln']].forEach(function (k) { KLANG[S[k[0]]] = k[1]; });
F.aufKarte = function () {
    var k = F.karte, m = {}, ort = {}, z = new Float32Array(96), da = {}, i, n, x, y; TON.schleifen.forEach(function (s) { m[s] = 0; ort[s] = 0; });
    for (i = 0, n = 0; i < k.length; i += 4, n++) {
        var a = k[i], r = k[i + 2]; if (!a) { continue; } z[a]++; var fall = k[i + 1] >> 4, neu = k[i + 3] & 15; if (fall > 2) { var q = KLANG[a]; if (q) { m[q] += fall; ort[q] += fall * ((n % 160) / 80 - 1); if (a === S.WASSER && fall > 5) { m.rauschen += fall; } } } else if (neu > 4 && a === S.LAVA) { m.blubbern += 0.35; }
        if (r) { if (!da[r]) { da[r] = [n % 160, n / 160 | 0]; } if (a === S.KNOSPE) { ZAUBER.knospe((n % 160 + 0.5) * 7.8125, ((n / 160 | 0) + 0.5) * 7.8125, r); } }
    }
    SP.zahlen = z; for (var s in m) { ort[s] = m[s] ? ort[s] / m[s] * 0.8 : 0; m[s] = m[s] / 900; }
    m.blubbern += Math.min(0.12, z[S.LAVA] / 9000); m.knistern = Math.min(0.9, (z[S.FEUER] + z[S.GLUT] * 0.6) / 170); m.zischen = Math.min(0.9, z[S.DAMPF] / 700 + z[S.FEUER] / 900); m.britzeln += Math.min(0.8, z[S.FUNKE] / 130); m.funkeln += Math.min(0.3, z[S.GLITZERNEBEL] / 400);
    var w = 0; Object.keys(SP.finger).forEach(function (id) { if (SP.finger[id].stoff === 'WIND') { w = 0.6; } }); DINGE.liste.forEach(function (d) { if (d.art === 'VENTILATOR' && d.an) { w += 0.16; } }); m.wind = Math.min(0.8, w + (SP.schuetteln > 0 ? 0.3 : 0)); TON.mengen(m, ort); SP.klangMenge = m;
    if (BED.start) { return; }
    for (var id in da) { if (+id < 100 && !SP.entdeckt[id]) { reaktion(id, (da[id][0] + 0.5) * 7.8, (da[id][1] + 0.5) * 7.8); if (sprechPause === 3.6) { break; } } }
    TIERE.nachKarte(z, m.wind > 0.1);
    var sz = SP.szene; if (sz && sz.wunsch && !SP.wunschDa && SP.szeneZeit > 5) { var ja = sz.wunsch(z); if (SP.wunschVor == null) { SP.wunschVor = ja; } if (ja && !SP.wunschVor) { SP.wunschDa = true; SP.geschafft[sz.id] = 1; ML.merke('geschafft', SP.geschafft); SP.nutze('szene', sz.id, 'Wunsch erfüllt'); STIMME.sag(sz.satz); TON.spiel('zusammen'); ZAUBER.los(sz.zauber, 625, 520, 'GLITZER', 'GLITZER'); if (TIERE.hamster) { TIERE.hamster.freut = 4; } } }
};

/* ================= buttons ================= */
function knopfdruck(t) {
    var w = t.was; if (w === 'nichts') { return; }
    if (w === 'wahl') { var s = BED.seiten[t.wert[0]], k = t.wert[1]; s.wahl = k; TON.spiel(GLAEDER[k] ? 'glas' : 'klack', { pan: t.wert[0] ? 0.6 : -0.6, hoehe: zuf(0.92, 1.1) }); STIMME.sag(NAME[k], { vorrang: true }); var m = ML.masse; SP.sprung = { seite: t.wert[0], k: k, t: 0, x: t.x + t.b / 2, y: t.y + t.h / 2 }; return; }
    if (w === 'gruppe') { var q = BED.seiten[t.wert[0]]; q.gruppe = (q.gruppe + t.wert[1] + 6) % 6; TON.spiel('blaettern', { pan: t.wert[0] ? 0.6 : -0.6 }); return; }
    TON.spiel('tipp'); if (w === 'szenen') { BED.tafel = 'szenen'; STIMME.sag('Wohin wollt ihr?', { vorrang: true }); SP.nutze('schirm', 'szenen'); }
    if (w === 'buch') { BED.tafel = 'buch'; BED.frischZahl = 0; TON.spiel('blaettern'); STIMME.sag('Das Laborbuch!', { vorrang: true }); SP.nutze('schirm', 'buch'); }
    if (w === 'zu') { if (BED.tafel === 'buch') { BED.frisch = {}; } BED.tafel = null; SP.nutzeSzene(); TON.spiel('blaettern'); } if (w === 'szene') { BED.tafel = null; SP.lade(t.wert); } if (w === 'weiter') { SP.weiterspielen(); }
    if (w === 'bild') { var e = t.wert; if (SP.entdeckt[e.id]) { STIMME.sag(e.satz, { vorrang: true }); TON.spiel('zauber', { laut: 0.5 }); } else { STIMME.sag(BUCH.tipp(e), { vorrang: true }); SP.tipp = e; } SP.gross = { e: e, t: 0 }; }
    if (w === 'foto') { SP.foto(); } if (w === 'tag') { SP.tagZiel = SP.tagZiel > 0.5 ? 0.04 : 0.97; STIMME.sag(SP.tagZiel > 0.5 ? 'Guten Morgen!' : 'Es wird Nacht!', { vorrang: true }); TON.spiel('zauber', { laut: 0.6 }); } if (w === 'schnell') { F.tempo = F.tempo > 1 ? 1 : 3; BED.aktiv.schnell = F.tempo > 1; TON.spiel('schnell'); if (F.tempo > 1) { STIMME.sag('Zeitraffer!', { vorrang: true }); } }
    if (w === 'schau') { SP.zuschauenAn(); } if (w === 'ruettel') { SP.schuetteln = 0.95; TON.spiel('ruettel'); STIMME.sag('Schüttel, schüttel!', { vorrang: true }); if (TIERE.hamster) { TIERE.hamster.freut = 1.2; } } if (w === 'hebel') { if (BED.hebelUnten) { SP.zurueck(); } else { SP.abfliessen(); } } if (BED.start && ['schau', 'ruettel', 'hebel', 'foto'].indexOf(w) >= 0) { titelBricht(); }
}
SP.abfliessen = function () { if (SP.ablauf > 0) { return; } F.motor.sichern(); SP.retten = { dinge: DINGE.stand(), murmeln: TIERE.murmeln.slice(), fische: TIERE.fische.slice(), wuermer: TIERE.wuermer.slice() }; SP.ablauf = 2.6; BED.hebelUnten = true; BED.neu = true; TON.spiel('hebel'); TON.spiel('abfluss'); STIMME.sag('Alles fließt ab!', { vorrang: true }); DINGE.leeren(); TIERE.murmeln = []; TIERE.wuermer = []; ZAUBER.leeren(); };
SP.zurueck = function () { F.motor.zurueck(); F.male({ art: 2, x: -50, y: -50, r: 1, m: 0, modus: LUFT }); SP.ablauf = 0; BED.hebelUnten = false; BED.neu = true; TON.spiel('zurueck'); STIMME.sag('Alles wieder da!', { vorrang: true }); var r = SP.retten; if (r) { DINGE.leeren(); r.dinge.forEach(function (d) { DINGE.neu(d.art, d.x, d.y, d); }); TIERE.murmeln = r.murmeln; TIERE.wuermer = r.wuermer; TIERE.fische = r.fische; } SP.wunschVor = null; };

/* ================= scenes, start, saving ================= */
function neueSzene(id) { SP.szene = SZENEN.finde(id); SP.beruehrt = false; SP.szeneZeit = 0; SP.wunschDa = false; SP.wunschVor = null; SP.ablauf = 0; BED.hebelUnten = false; BED.neu = true; SP.zusammenT = 0; ZAUBER.leeren(); DINGE.leeren(); TIERE.leeren(); }
SP.lade = function (id, still) {
    BED.start = false; neueSzene(id); var s = SP.szene; F.fuelle(s.bau); SP.tagZiel = s.tag; F.tag = still ? s.tag : F.tag; if (still) { F.ton = (s.ton || [1, 1, 1]).slice(); } (s.dinge || []).forEach(function (d) { DINGE.neu(d[0], d[1], d[2], d[3]); }); if (s.tiere) { s.tiere(); } TIERE.hamsterNeu(s.hamster[0], s.hamster[1]);
    [s.links, s.rechts].forEach(function (k, i) { BED.seiten[i].wahl = k; GRUPPEN.forEach(function (g, n) { if (g.indexOf(k) >= 0) { BED.seiten[i].gruppe = n; } }); }); SP.blende = 1; if (!still) { STIMME.sag(s.name + '!', { vorrang: true }); TON.spiel('zauber'); } SP.nutze('szene', s.id, 'geöffnet'); SP.nutzeSzene();
};
SP.titel = function () { neueSzene('leer'); BED.start = true; F.fuelle(bauTitel); SP.tagZiel = 0.78; F.tag = 0.78; TIERE.hamsterNeu(625, 760); SP.nutze('schirm', 'start'); };
/* the first touch: the letters turn into sand, water, snow and gravel and fall. What that makes by itself is not a discovery yet, the next touch counts */
function titelBricht(f) {
    if (!BED.start) { return; } BED.start = false; BED.neu = true; SP.szeneZeit = 0; SP.titelT = 0.001; TON.spiel('zusammen'); STIMME.sag('Los geht es! Schüttet und mischt!', { vorrang: true }); SP.nutzeSzene();
}
function titelFaellt(dt) {
    var alt = SP.titelT; SP.titelT += dt; var bunt = ['WASSER', 'SAND', 'SCHNEE', 'SAND', 'SCHNEE', 'KIES']; if (Math.floor(alt / 0.05) !== Math.floor(SP.titelT / 0.05)) { var p = Math.min(1, SP.titelT / 0.7); for (var i = 0; i < 6; i++) { var x = (i + Math.random()) * 208, y = zuf(200, 720); F.male({ art: 2, x: x, y: y, r: 90, r2: 70, m: bunt[Math.floor(x / 1250 * bunt.length)], modus: 131072, dichte: 0.5 + p * 0.5 }); } } if (SP.titelT > 1.3) { F.male({ art: 3, x: 0, y: 0, x2: 1250, y2: 1000, r: 1, m: 'SAND', modus: 131072 }); SP.titelT = 0; }
}
SP.sichern = async function () {
    if (BED.start || !F.motor || F.motor.verloren || SP.sichert) { return; } SP.sichert = true; try { var d = await F.motor.feldLesen(), klein = document.createElement('canvas'), voll = await F.foto(), m = ML.masse, k = voll.height / m.h; klein.width = 320; klein.height = 256; klein.getContext('2d').drawImage(voll, m.fx * k, m.fy * k, m.fb * k, m.fh * k, 0, 0, 320, 256); await SPEICHER.feldLegen({ b: F.b, szene: SP.szene.id, tag: F.tag, dinge: DINGE.stand(), tiere: { f: TIERE.fische.map(function (f) { return [f.x, f.y]; }), w: TIERE.wuermer.map(function (w) { return w.g[0]; }), m: TIERE.murmeln.map(function (q) { return [q.x, q.y]; }) }, bild: klein.toDataURL('image/jpeg', 0.8) }, d); SP.gesichert = SP.zeit; } catch (e) { /* next time */ } SP.sichert = false;
};
SP.weiterLesen = async function () { var o = await SPEICHER.feldHolen(); if (!o || !BED.start) { return; } SP.alt = o; var i = new Image(); i.onload = function () { BED.weiter = i; BED.neu = true; }; i.src = o.bild; };
SP.weiterspielen = function () { var o = SP.alt; if (!o) { return; } BED.start = false; BED.weiter = null; neueSzene(o.szene); F.fuelle(null, F.umrechnen(o.daten, o.b)); F.tag = SP.tagZiel = o.tag; o.dinge.forEach(function (d) { DINGE.neu(d.art, d.x, d.y, d); }); o.tiere.f.forEach(function (p) { TIERE.fisch(p[0], p[1]); }); o.tiere.w.forEach(function (p) { TIERE.wurm(p[0], p[1]); }); o.tiere.m.forEach(function (p) { TIERE.murmel(p[0], p[1]); }); SP.blende = 1; SP.wunschDa = true; STIMME.sag('Weiter geht es!', { vorrang: true }); SP.nutzeSzene(); };

/* ================= photo ================= */
SP.foto = async function () {
    TON.spiel('foto'); SP.blitzlicht = 1; try {
        var v = await F.foto(), m = ML.masse, k = v.height / m.h, p = document.createElement('canvas'), x; p.width = 1080; p.height = 1010; x = p.getContext('2d'); x.fillStyle = '#fffdf4'; x.fillRect(0, 0, 1080, 1010); x.drawImage(v, m.fx * k, m.fy * k, m.fb * k, m.fh * k, 40, 40, 1000, 800); x.save(); x.translate(40, 40); x.scale(0.8, 0.8); x.beginPath(); x.rect(0, 0, 1250, 1000); x.clip(); lebenMalen(x); x.restore();
        x.fillStyle = '#4a2a7a'; x.font = '800 74px "Arial Rounded MT Bold", "Segoe UI", system-ui, sans-serif'; x.fillText('MatschLAB', 48, 948); x.textAlign = 'right'; x.font = '600 40px "Segoe UI", system-ui, sans-serif'; x.fillText(new Date().toLocaleDateString('de-DE'), 1032, 944); SP.polaroid = { bild: p, t: 0, x: ML.masse.b / 2, y: ML.masse.oben + 330 }; SP.nutze('foto', SP.szene.id, 'gespeichert'); SP.fotos++; STIMME.sag('Ein Foto!', { vorrang: true });
        var blob = await new Promise(function (ok) { p.toBlob(ok, 'image/jpeg', 0.88); }); SP.polaroid.blob = blob; var l = (await SPEICHER.hole('fotos')) || []; l.push({ zeit: Date.now(), blob: blob }); await SPEICHER.lege('fotos', l.slice(-12));
    } catch (e) { ML.fehlerMelden('Foto: ' + e.message); }
};
SP.gibBlob = async function (blob, zeit) {
    var d = new Date(zeit || Date.now()), name = 'MatschLAB-' + d.toISOString().slice(0, 16).replace(/[:T]/g, '-') + '.jpg', datei = new File([blob], name, { type: 'image/jpeg' });
    if (navigator.canShare && navigator.canShare({ files: [datei] }) && navigator.maxTouchPoints > 0) { try { await navigator.share({ files: [datei] }); } catch (e) { /* closed again */ } return; } var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 9000);
};
SP.fotoSichern = function () { var p = SP.polaroid; if (!p || !p.blob) { return; } TON.spiel('zauber'); SP.gibBlob(p.blob); p.t = Math.max(p.t, 8.4); };

/* ================= watching, help ================= */
SP.zuschauenAn = function () { SP.zuschauen = true; BED.tafel = null; STIMME.sag('Schaut mal zu!', { vorrang: true }); SP.schauT = 1; SP.nutze('schirm', 'zuschauen'); };
SP.zuschauenAus = function () { SP.zuschauen = false; BED.neu = true; TON.spiel('blaettern'); SP.nutzeSzene(); };
function schauDenken(dt) {
    SP.schauT -= dt; if (SP.schauT > 0) { return; } SP.schauT = zuf(4, 7); var z = SP.zahlen || [], voll = 0; for (var i = 2; i < z.length; i++) { if (i !== S.WOLKE && i !== S.DAMPF) { voll += z[i]; } } var x = zuf(150, 1100), l = [];
    l.push(function () { TIERE.blase(x, 700, zuf(20, 40)); TIERE.blase(x + 60, 740, zuf(14, 30)); TIERE.blase(x - 50, 760, zuf(14, 30)); }, function () { F.oval(x, zuf(200, 500), 70, 60, 'GLUEH', LUFT, { dichte: 0.012 }); }); if (voll < 13500) { l.push(function () { F.oval(x, 70, 120, 34, 'WOLKE', LUFT, { dichte: 0.55 }); }, function () { F.oval(x, 90, 70, 20, 'SAMEN', LUFT, { dichte: 0.05 }); }, function () { F.oval(x, 80, 40, 20, 'BLUMENKERN', LUFT, { dichte: 0.03 }); }, function () { SP.strahl = { x: x, m: ML.waehle(['SAND', 'WASSER', 'SCHNEE', 'GLITZER', 'ERDE', 'WASSER']), t: 1.6 }; }); } ML.waehle(l)();
}
/* the pointing hand: after 15 quiet seconds it shows something that has not been discovered yet */
function hilfeDenken(dt) {
    SP.ruhe += dt; if (BED.tafel || SP.zuschauen || Object.keys(SP.finger).some(function (i) { return SP.finger[i].art !== 'hand'; })) { SP.ruhe = 0; return; }
    if (BED.start) { if (!SP.zeige && SP.ruhe > 1.4) { SP.zeige = { art: 'start', t: 0 }; } return; }
    if (SP.ruhe > 75 && !SP.zeige) { SP.zuschauenAn(); return; }
    if (SP.ruhe > 15 && !SP.zeige && (SP.zeigePause || 0) < SP.zeit) {
        var kannst = {}; GRUPPEN.forEach(function (g) { g.forEach(function (k) { kannst[k] = 1; }); }); var l = BUCH.liste.filter(function (e) { return !SP.entdeckt[e.id] && e.r && e.a && e.b && kannst[e.a] && kannst[e.b]; }); var e = SP.tipp && !SP.entdeckt[SP.tipp.id] && SP.tipp.a && kannst[SP.tipp.a] && kannst[SP.tipp.b] ? SP.tipp : ML.waehle(l); if (!e) { SP.ruhe = 5; return; }
        SP.zeige = { art: 'misch', t: 0, e: e, x: zuf(420, 830) }; STIMME.sag(BUCH.tipp(e)); SP.vorher = BED.seiten.map(function (s) { return { gruppe: s.gruppe, wahl: s.wahl }; }); setzeSeite(0, e.a); setzeSeite(1, e.b);
    }
}
// the help shows its jars only for a while: afterwards, or as soon as somebody touches the screen, the children have their own ones back
function hilfeEnde() { if (SP.vorher) { SP.vorher.forEach(function (v, i) { Object.assign(BED.seiten[i], v); }); SP.vorher = null; BED.neu = true; } }
function setzeSeite(i, k) { var s = BED.seiten[i]; GRUPPEN.forEach(function (g, n) { if (g.indexOf(k) >= 0) { s.gruppe = n; } }); s.wahl = k; BED.neu = true; }
function zeigeDenken(dt) {
    var z = SP.zeige; if (!z) { return; } z.t += dt; if (z.art !== 'misch') { return; } var t = z.t, seite = t < 3.6 ? 0 : 1, q = t < 3.6 ? t : t - 3.6, k = seite ? z.e.b : z.e.a; if (t > 7.6) { hilfeEnde(); SP.zeige = null; BED.puls = null; BED.neu = true; SP.ruhe = 2; SP.zeigePause = SP.zeit + 14; return; }
    if (q < 1.3) { if (!BED.puls || BED.puls.k !== k || BED.puls.seite !== seite) { BED.puls = { seite: seite, k: k, t: 0 }; } BED.puls.t += dt; BED.neu = true; } else if (BED.puls) { BED.puls = null; BED.neu = true; }
    if (q > 2 && q < 3.3) { var f = z.f = z.f && z.f.stoff === k ? z.f : { stoff: k, seite: seite }; giesse(f, dt, z.x, 330, z.x + Math.sin(t * 5) * 8, 330); if (GLAEDER[k] !== 'fest') { z.y = 330; } }
}
function handOrt() {
    var z = SP.zeige, m = ML.masse, a, b, q; if (z.art === 'start') { q = z.t % 3.2; var s = Math.floor(z.t / 3.2) % 2, x = m.fx + m.fb * (s ? 0.70 : 0.30), y = m.fy + m.fh * 0.30; return [x, y + (q < 0.6 ? (0.6 - q) * 160 : 0), q > 0.6 && q < 2.4 ? 1 : 0, Math.min(1, q * 3, (3.2 - q) * 3)]; }
    var seite = z.t < 3.6 ? 0 : 1; q = z.t < 3.6 ? z.t : z.t - 3.6; var f = BED.felder.filter(function (g) { return g.was === 'wahl' && g.wert[0] === seite && g.wert[1] === (seite ? z.e.b : z.e.a); })[0]; a = f ? [f.x + f.b / 2, f.y + f.h / 2] : [seite ? m.b - 80 : 80, 500]; b = ML.vonFeld(z.x + Math.sin(z.t * 5) * 8, 330); var p = ML.weich(1.2, 2, q); return [ML.misch(a[0], b[0], p), ML.misch(a[1], b[1], p) - Math.sin(p * 3.14) * 60, q > 0.7 && q < 1.2 || q > 2 && q < 3.3 ? 1 : 0, Math.min(1, z.t * 3, (7.6 - z.t) * 3)];
}

/* ================= drawing on top of the tank ================= */
function lebenMalen(c) { DINGE.male(c); TIERE.male(c); ZAUBER.male(c); }
function oben(dt) {
    var m = ML.masse, k = lebenL.height / m.h, c = lc; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, lebenL.width, lebenL.height); c.setTransform(k, 0, 0, k, 0, 0); if (!BED.tafel) { c.save(); c.translate(m.fx, m.fy); c.scale(m.u, m.u); c.save(); c.beginPath(); c.rect(0, 0, 1250, 1000); c.clip(); lebenMalen(c);
    if (SP.blitz) { var b = SP.blitz; if (b.t > 0.3) { SP.blitz = null; } else { c.globalAlpha = 1 - b.t / 0.3; for (var i = 0; i < 4; i++) { var a = b.z + i * 1.7; pfad(c, function () { c.moveTo(b.x, b.y); for (var q = 1; q < 6; q++) { c.lineTo(b.x + Math.cos(a) * q * 19 + Math.sin(b.z * q * 3 + i) * 11, b.y + Math.sin(a) * q * 19 + Math.cos(b.z * q * 5 + i) * 11); } }, null, i & 1 ? '#ffffff' : '#9fe0ff', 4.5); } c.globalAlpha = 1; } }
    c.restore();
    // the own jar over every finger
    Object.keys(SP.finger).forEach(function (id) {
        var f = SP.finger[id]; if (f.art !== 'giessen' && f.art !== 'graben' || f.still > 14) { return; } var r = f.seite ? FARBE.rechts : FARBE.links, p = 46 + Math.sin(SP.zeit * 9) * 4; c.globalAlpha = 0.85; pfad(c, function () { c.arc(f.x, f.y, p, 0, 7); }, null, r, 7); c.globalAlpha = 1; if (f.art === 'graben') { c.save(); c.translate(f.x + 8, f.y - 20); c.scale(1.35, 1.35); Z.schaufelKlein(c); c.restore(); return; }
        if (GLAEDER[f.stoff]) { c.save(); c.translate(f.x + (f.seite ? 74 : -74), f.y - 92); c.rotate((f.seite ? -1 : 1) * (1.9 + Math.sin(SP.zeit * 11) * 0.06)); BED.glas(c, f.stoff, 84, 104, { voll: 0.66 }); c.restore(); }
    });
    if (SP.zusammen) { var z = SP.zusammen, x = (z[0].x + z[1].x) / 2, y = (z[0].y + z[1].y) / 2, w = 80 + Math.sin(SP.zeit * 14) * 9; pfad(c, function () { c.arc(x, y, w * 1.6, 0, 7); }, rad(c, x, y, w * 1.6, ['rgba(255,250,200,.55)', 'rgba(255,220,120,.2)', 'rgba(255,220,120,0)'])); }
    c.restore(); }
    if (SP.sprung) { var s = SP.sprung; if (s.t >= 1) { SP.sprung = null; } else { var e = 1 - Math.pow(1 - s.t, 2), zx = ML.misch(s.x, m.fx + m.fb * (s.seite ? 0.92 : 0.08), e), zy = s.y - Math.sin(e * 3.1416) * 60; c.save(); c.globalAlpha = 1 - e * e; c.translate(zx, zy); c.rotate((s.seite ? -1 : 1) * e * 0.8); BED.glas(c, s.k, 110, 120, {}); c.restore(); } }
    if (SP.karte && !BED.tafel) { var q = SP.karte; if (q.t > 4.2 || !q.e) { SP.karte = null; } else { var o = ML.vonFeld(q.x, q.y), g = ML.weich(0, 0.45, q.t) * (1 - ML.weich(3.6, 4.2, q.t)), hx = m.b / 2, hy = m.oben + 250; var u = ML.weich(0, 0.5, q.t); c.save(); c.translate(ML.misch(o[0], hx, u), ML.misch(o[1], hy, u)); c.scale(g * 1.0, g * 1.0); for (var j = 0; j < 12; j++) { c.save(); c.rotate(j * 0.5236 + q.t * 0.5); pfad(c, function () { c.moveTo(-15, -90); c.lineTo(0, -205 - (j & 1) * 24); c.lineTo(15, -90); }, 'rgba(255,240,170,.30)'); c.restore(); } BUCH.rahmen(c, q.e, 262, 214, true, false, q.t); c.restore(); } }
    if (BED.tafel === 'buch' && SP.gross) { var gr = SP.gross; if (gr.t > 3.6) { SP.gross = null; } else { var da = !!SP.entdeckt[gr.e.id], v = ML.weich(0, 0.3, gr.t) * (1 - ML.weich(3.2, 3.6, gr.t)); c.save(); c.translate(m.b / 2, m.oben + 480); c.scale(v, v); pfad(c, function () { c.arc(0, 0, 420, 0, 7); }, rad(c, 0, 0, 420, ['rgba(10,4,32,.92)', 'rgba(10,4,32,.75)', 'rgba(10,4,32,0)'])); if (da) { BUCH.rahmen(c, gr.e, 420, 340, true, false, gr.t); } else { tippBild(c, gr.e, gr.t); } c.restore(); } }
    if (SP.polaroid && !BED.tafel) { var pl = SP.polaroid; if (pl.t > 9) { SP.polaroid = null; } else { var a2 = ML.weich(0, 0.4, pl.t) * (1 - ML.weich(8.5, 9, pl.t)); c.save(); c.translate(pl.x, pl.y - (1 - a2) * 300); c.rotate(-0.05 + Math.sin(pl.t * 2) * 0.015); c.globalAlpha = a2; pfad(c, function () { c.roundRect(-128, -118, 268, 252, 6); }, 'rgba(8,2,24,.4)'); c.drawImage(pl.bild, -134, -126, 268, 251); Z.knopf(c, 112, 104, 40, ['#d8ffa8', '#7ac83a', '#3f7a14']); c.translate(112, 104); c.scale(0.62, 0.62); IC.sichern(c); c.restore(); } }
    if (SP.zeige) { var h = handOrt(); c.save(); c.globalAlpha = ML.klemm(h[3], 0, 1); if (h[2]) { var r2 = 30 + (SP.zeit * 70) % 46; pfad(c, function () { c.arc(h[0], h[1], r2, 0, 7); }, null, 'rgba(255,255,255,' + (0.9 - (r2 - 30) / 52) + ')', 6); } if (SP.zeige.art === 'start' && h[2]) { var gs = h[0] < m.b / 2 ? 0 : 1; c.save(); c.translate(h[0] + (gs ? 66 : -66), h[1] - 74); c.rotate((gs ? -1 : 1) * 1.9); BED.glas(c, BED.seiten[gs].wahl, 84, 104, { voll: 0.66 }); c.restore(); } c.translate(h[0], h[1]); c.scale(1.05, 1.05); Z.hand(c, h[2]); c.restore(); }
    if (SP.blitzlicht > 0) { c.fillStyle = 'rgba(255,255,255,' + ML.klemm(SP.blitzlicht * 0.6, 0, 1) + ')'; c.fillRect(m.fx, m.fy, m.fb, m.fh); } if (SP.blende > 0) { c.fillStyle = 'rgba(24,12,60,' + ML.klemm(SP.blende, 0, 1) + ')'; c.fillRect(m.fx, m.fy, m.fb, m.fh); }
    if (ML.frage('bildrate')) { c.fillStyle = '#fff'; c.font = '26px monospace'; c.fillText(SP.anzeige || '', m.fx + 20, m.fy + m.fh - 16); }
}
import { ICON as IC } from './zeichnung.js';
function tippBild(c, e, t) { if (e.zauber || !e.a) { var a = e.zauber ? [[-150, 0], [150, 1]] : [[0, 0]]; a.forEach(function (p) { c.save(); c.translate(p[0] * (1 - 0.72 * ML.weich(0.4, 1.3, t % 2.2)), 40); c.scale(p[1] ? -1.5 : 1.5, 1.5); Z.hand(c, t % 2.2 > 1.2 ? 1 : 0); c.restore(); }); if (e.zauber) { var q = ML.weich(1.2, 1.5, t % 2.2); pfad(c, function () { c.arc(0, 0, 90 * q, 0, 7); }, null, '#ffe08a', 10); } else { c.save(); c.translate(0, -120); BED.glas(c, { 55: 'DAMPF', 60: 'BLUMENKERN' }[e.id] || 'WASSER', 150, 170, {}); c.restore(); } return; }
    var n = { 57: ['LAUGE', 'WIND'], 61: ['SCHAUFEL', 'STEIN'] }[e.id] || [e.a, e.b]; n.forEach(function (k, i) { c.save(); c.translate(i ? 130 : -130, Math.sin(t * 3 + i * 2) * 8); k = { BLUETE: 'BLUMENKERN', PILZ: 'SPORE' }[k] || k; BED.glas(c, k, 200, 230, {}); c.restore(); }); pfad(c, function () { c.moveTo(-22, 0); c.lineTo(22, 0); c.moveTo(0, -22); c.lineTo(0, 22); }, null, '#ffe08a', 13); }

/* ================= statistics (nutzung-app.js puts the real functions in) ================= */
SP.nutze = function () { }; SP.nutzeSzene = function () { };

/* ================= quality ================= */
/* fineness of the tank x sharpness of the picture; measured, not guessed */
export const STUFEN = [{ b: 480, dpr: 1, licht: 1 }, { b: 480, dpr: 1.25, licht: 2 }, { b: 640, dpr: 1.25, licht: 2 }, { b: 640, dpr: 1.5, licht: 3 }, { b: 800, dpr: 1.5, licht: 3 }, { b: 960, dpr: 1.75, licht: 3 }, { b: 960, dpr: 2, licht: 3 }];
SP.groesse = function () {
    var b = window.innerWidth, h = window.innerHeight, d = window.devicePixelRatio || 1; if (ML.frage('b')) { b = +ML.frage('b'); h = +ML.frage('h'); } if (b < h && !ML.test) { document.body.classList.add('hoch'); } else { document.body.classList.remove('hoch'); } if (b < 50 || h < 50) { return; }
    var m = ML.vermesse(b, h), g = STUFEN[SP.stufe], p = Math.min(d, g.dpr) * (ML.frage('dpr') ? +ML.frage('dpr') / Math.min(d, g.dpr) : 1), q = Math.min(d, 2);
    feldL = F.motor ? F.motor.leinwand : feldL; feldL.width = Math.round(b * p); feldL.height = Math.round(h * p); [uiL, lebenL].forEach(function (l, i) { var u = i ? Math.min(q, 1.5) : q; if (ML.frage('dpr')) { u = +ML.frage('dpr'); } l.width = Math.round(b * u); l.height = Math.round(h * u); }); [feldL, uiL, lebenL].forEach(function (l) { l.style.width = b + 'px'; l.style.height = h + 'px'; });
    F.lichtstufen = g.licht; F.laborSetzen(zeichneLabor(Math.min(2400, feldL.width), Math.round(Math.min(2400, feldL.width) * h / b), m)); BED.neu = true;
};
var zeiten = [], messPause = 0;
// kept for this version only: every new one measures again, a hot afternoon does not make it coarse for ever
function merkeStufe(n) { ML.merke('stufe', { n: n, v: ML.VERSION }); }
function messe(ms) {
    if (ML.test || document.hidden || BED.tafel) { zeiten.length = 0; return; } if (messPause > 0) { messPause -= ms; return; } zeiten.push(ms); if (zeiten.length < 90) { return; } var s = zeiten.slice().sort(function (a, b) { return a - b; }), mitte = s[45], lang = s[80]; zeiten.length = 0; SP.anzeige = Math.round(1000 / mitte) + ' Bilder/s  ' + F.motor.art + ' ' + F.b + '  Stufe ' + SP.stufe + '  ' + mitte.toFixed(1) + '/' + lang.toFixed(1) + ' ms';
    if (ML.einst.qualitaet !== 'auto') { return; } if (mitte > 20.5 && SP.stufe > 0) { merkeStufe(SP.stufe - 1); SP.stufeSetzen(SP.stufe - 1); }
}
/* another level: the same tank at another fineness goes on */
SP.stufeSetzen = async function (n) {
    n = ML.klemm(n, 0, STUFEN.length - 1); if (n === SP.stufe && F.motor || SP.umbau) { return; } var alt = SP.stufe, b0 = F.b; SP.stufe = n; messPause = 2500; if (STUFEN[n].b === b0 && F.motor) { SP.groesse(); return; } SP.umbau = true;
    try { var d = await F.motor.feldLesen(), weg = F.motor.art; await F.starte(neueLeinwand(), { b: STUFEN[n].b, weg: weg, ohneLeinwand: ML.test && weg === 'webgpu' }); SP.groesse(); F.motor.feldSetzen(F.umrechnen(d, b0)); } catch (e) { SP.stufe = alt; ML.fehlerMelden('Stufe: ' + e.message); } SP.umbau = false;
};
function neueLeinwand() { var a = F.motor.leinwand, n = a.cloneNode(false); a.parentNode.replaceChild(n, a); feldL = n; return n; }

/* everything that only runs for a moment */
function uhren(dt) {
    [['blitz', 1], ['sprung', 2.6], ['karte', 1], ['gross', 1], ['polaroid', 1]].forEach(function (u) { var o = SP[u[0]]; if (o) { o.t += dt * u[1]; } }); if (SP.blitzlicht > 0) { SP.blitzlicht -= dt * 2.5; } if (SP.blende > 0) { SP.blende -= dt * 1.8; }
}
/* ================= loop ================= */
SP.takt = function (dt, zeigen) {
    dt = Math.min(dt, 0.1); SP.zeit += dt; SP.szeneZeit = (SP.szeneZeit || 0) + dt; SP.bilder++; uhren(dt); sprechPause = Math.max(0, sprechPause - dt);
    F.tag += (SP.tagZiel - F.tag) * Math.min(1, dt * 0.8); var tz = SP.szene && SP.szene.ton || [1, 1, 1]; for (var i = 0; i < 3; i++) { F.ton[i] += (tz[i] - F.ton[i]) * Math.min(1, dt * 2); } F.uhr += dt * 0.012; if (F.tempo > 1) { F.uhr += dt * 0.05; } if (F.uhr > 2.2) { F.uhr = 0.95; } DINGE.licht = DINGE.licht || 0; F.lichtstaerke = DINGE.licht;
    haltenDenken(dt); var pause = BED.tafel; if (!pause) {
        fingerDenken(dt); hilfeDenken(dt); zeigeDenken(dt); if (SP.titelT) { titelFaellt(dt); } if (SP.zuschauen) { schauDenken(dt); } if (SP.strahl) { var q = SP.strahl; q.t -= dt; F.oval(q.x + Math.sin(SP.zeit * 2) * 30, 60, 26, 14, q.m, LUFT, { dichte: 1 - Math.exp(-dt * 10) }); if (q.t < 0) { SP.strahl = null; } }
        if (SP.schuetteln > 0) { SP.schuetteln -= dt; var s = Math.sin(SP.schuetteln * 21); F.blase(625, 640, 1300, s * dt * 16, -dt * (s > 0 ? 15 : 3)); }
        if (SP.ablauf > 0) { SP.ablauf -= dt; var p = 1 - SP.ablauf / 2.6; F.male({ art: 3, x: 0, y: 0, x2: 1250, y2: 1000, r: 1, m: 0, modus: BRECHEN, dichte: 0.12 }); F.male({ art: 3, x: 0, y: 945, x2: 1250, y2: 1000, r: 1, m: 'LUFT', modus: ALLES, dichte: 0.55 }); if (p > 0.45) { F.male({ art: 3, x: 0, y: 1000 - 1000 * (p - 0.45) * 1.9, x2: 1250, y2: 1000, r: 1, m: 'LUFT', modus: ALLES, dichte: 0.35 }); F.male({ art: 3, x: 0, y: 0, x2: 1250, y2: 1000, r: 1, m: 0, modus: SIEBWEG }); } if (SP.ablauf <= 0) { F.male({ art: 3, x: 0, y: 0, x2: 1250, y2: 1000, r: 1, m: 'LUFT', modus: ALLES }); SP.wunschDa = true; } }
        if (SP.szene && SP.szene.immer && !BED.start && SP.ablauf <= 0) { SP.szene.immer(dt, SP.szeneZeit); }
        DINGE.denke(dt); TIERE.denke(dt * (F.tempo > 1 ? 1.8 : 1)); ZAUBER.denke(dt);
    } else if (BED.tafel === 'buch' && BUCH.denke(dt)) { BED.buchBilder(); }
    var ziel = SP.zuschauen ? 1 : 0; if (BED.weg !== ziel) { BED.weg += ML.klemm(ziel - BED.weg, -dt * 2.6, dt * 2.6); BED.neu = true; }
    if (!SP.umbau) { F.rechne(pause ? 0 : dt, SP.maxSchritte || 24, zeigen); } if (zeigen !== false) { BED.male(); oben(dt); }
    if (!ML.test && !pause && SP.zeit - (SP.gesichert || 0) > 45 && SP.zeit > 12 && SP.ruhe > 2.5) { SP.sichern(); }
};
var letzte = 0; SP.ruhig = function () { return !!BED.start; };
function lauf(t) { requestAnimationFrame(lauf); if (document.hidden) { letzte = 0; return; } if (!letzte) { letzte = t; return; } var ms = t - letzte; if (ms < 7) { return; } letzte = t; messe(ms); SP.takt(ms / 1000, true); }

SP.starte = async function () {
    feldL = document.getElementById('feld'); uiL = document.getElementById('ui'); lebenL = document.getElementById('leben'); lc = lebenL.getContext('2d'); BED.leinwand(uiL); await Z.ladeAtlas();
    var vl = ML.lies('verlust', null), weg = ML.frage('weg') || (vl && vl.v === ML.VERSION && vl.n > 1 ? 'webgl2' : null), q = ML.einst.qualitaet, n = ML.lies('stufe', null); if (n && n.v !== ML.VERSION || typeof n === 'number') { n = null; } if (n) { n = n.n; } SP.stufe = q === 'hoch' ? 6 : q === 'spar' ? 1 : n != null ? n : 4; if (ML.frage('stufe')) { SP.stufe = +ML.frage('stufe'); } else if (ML.test) { SP.stufe = 1; } SP.maxSchritte = ML.test ? 400 : 26;
    feldL.width = 400; feldL.height = 300; await F.starte(feldL, { b: STUFEN[SP.stufe].b, weg: weg, ohneLeinwand: ML.test && weg !== 'webgl2' }); SP.groesse();
    if (!ML.test && n == null && q === 'auto') { await einmessen(); }
    // the graphics card was taken away: start again; the second time on the other way
    F.aufVerlust = function () { var n = (ML.lies('verlust', { v: '', n: 0 }).v === ML.VERSION ? ML.lies('verlust').n : 0) + 1; ML.merke('verlust', { v: ML.VERSION, n: n }); if (n > 6) { return; } setTimeout(function () { location.reload(); }, 500); };
    window.addEventListener('resize', function () { clearTimeout(SP.rs); SP.rs = setTimeout(SP.groesse, 160); });
    // events: each finger for itself
    var o = { passive: false }; function ab(ev) { ev.preventDefault(); } function breit(ev) { return ev.pointerType === 'touch' && Math.max(ev.width || 0, ev.height || 0) > 92; }
    document.body.addEventListener('pointerdown', function (ev) { if (ev.target.closest && ev.target.closest('#eltern, .nutzung, dialog, [data-frei]')) { return; } if (ev.target.tagName !== 'CANVAS') { return; } ab(ev); var p = punkt(ev); SP.runter(ev.pointerId, p[0], p[1], breit(ev)); }, o);
    window.addEventListener('pointermove', function (ev) { if (!SP.finger[ev.pointerId]) { return; } (ev.getCoalescedEvents ? ev.getCoalescedEvents().slice(-1).concat(ev).slice(0, 1) : [ev]).forEach(function (e) { var p = punkt(e); SP.zieh(ev.pointerId, p[0], p[1]); }); }, o); ['pointerup', 'pointercancel'].forEach(function (n) { window.addEventListener(n, function (ev) { TON.wecke(); SP.hoch(ev.pointerId); }); });
    ['touchstart', 'touchmove', 'gesturestart', 'contextmenu', 'dblclick', 'selectstart'].forEach(function (n) { document.addEventListener(n, function (ev) { if (ev.target.tagName === 'CANVAS' || ev.target === document.body) { ev.preventDefault(); } }, o); }); document.addEventListener('visibilitychange', function () { if (document.hidden) { SP.finger = {}; SP.sichern(); } }); window.addEventListener('blur', function () { SP.finger = {}; });
    var demo = ML.frage('demo'); if (demo && demo !== 'start') { SP.lade(demo, true); } else { SP.titel(); if (!ML.test) { SP.weiterLesen(); } } if (!ML.test) { requestAnimationFrame(lauf); } ML.bereit = true; ML.melde('bereit'); var la = document.getElementById('lade'); if (la) { la.remove(); }
};
/* the very first start: how fast is this device? 24 steps and three pictures at the middle level, then the level that fits */
async function einmessen() {
    var m = F.motor; F.fuelle(SZENEN.finde('garten').bau); F.rechne(0.02, 4, true); await m.fertig(); var t = performance.now(); for (var i = 0; i < 6; i++) { F.rechne(0.05, 8, true); } await m.fertig(); var ms = (performance.now() - t) / 6; SP.gemessen = ms;       // 8 steps + picture at b 800
    var n = ms < 5 ? 6 : ms < 7.5 ? 5 : ms < 12 ? 4 : ms < 17 ? 3 : ms < 24 ? 2 : ms < 40 ? 1 : 0; merkeStufe(n); if (n !== SP.stufe) { await SP.stufeSetzen(n); }
}
window.SP = SP; window.F = F; window.BED = BED; window.TIERE = TIERE; window.DINGE = DINGE; window.ZAUBER = ZAUBER; window.TON = TON; window.STIMME = STIMME; window.BUCH = BUCH;
