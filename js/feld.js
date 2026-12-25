/* MatschLAB - feld.js: the tank. Holds the motor, turns wishes (pour here, dig there, blow) into numbers for the shaders, reads the map.
   Coordinates in field units: 1250 x 1000, y downwards. */
import { ML } from './kern.js';
import { S, tabellen } from './stoffe.js';
import { baueMotor, plan, FORMEN, GRIFFE, WINDB, WINDH, KB, KH } from './motor.js';
import { baustelle, FB, FH } from './bau.js';

export const LUFT = 1, FLUESSIG = 2, ALLES = 4, PFLANZEN = 8, KOERPER = 16, SIEB = 32, BRECHEN = 64, SIEBWEG = 128, PULVER = 32768, NURROHR = 65536;
export const F = {
    motor: null, b: 480, h: 384, sps: 240, schritt: 8, zeit: 0, tempo: 1, tag: 0.85, uhr: 1.2, licht: [1, 0.8, 0.5], lichtstaerke: 0, ton: [1, 1, 1], lichtstufen: 3,
    karte: new Uint8Array(KB * KH * 4), karteDa: false, kartenNr: 0
};
var ui = new Uint32Array(16), uf = new Float32Array(48), formen = new Float32Array(FORMEN * 12), warte = [], koerper = [], koerperNeu = false, hatteKoerper = false;
var griffe = new Int32Array(GRIFFE * 4), griffzahl = 0, wind = new Uint8Array(WINDB * WINDH * 4).fill(128), windF = new Float32Array(WINDB * WINDH * 2), windAn = 0, offen = 0, karteZeit = 0, labor = null;

F.starte = async function (leinwand, opt) {
    F.b = opt.b; F.h = opt.b * 0.8; F.sps = F.h * 0.625; var k = F.h / 384, t = tabellen(F.sps);
    t.reg[S.SPROSS * 12 + 10] = Math.min(200, Math.round(62 * k)); t.reg[S.ALGTIP * 12 + 10] = Math.min(200, Math.round(66 * k));
    F.motor = await baueMotor(leinwand, { b: F.b, h: F.h, weg: opt.weg, tabellen: t, ohneLeinwand: opt.ohneLeinwand });
    F.motor.aufKarte = function (d) { F.karte.set(d); F.karteDa = true; F.kartenNr++; if (F.aufKarte) { F.aufKarte(); } };
    F.motor.aufVerlust = function (t) { if (F.aufVerlust) { F.aufVerlust(t); } }; F.motor.aufFehler = function (t) { ML.fehlerMelden('GPU: ' + t); };
    function p(r) { return Math.min(16777215, 16777216 * r / F.sps); }
    ui.fill(0); ui[1] = F.b; ui[2] = F.h; ui[6] = F.h * 0.2; ui[7] = p(150 * k); ui[8] = p(4); ui[9] = Math.round(4 * k); ui[10] = Math.round(26 * k); F.schritt = 8;
    if (labor) { F.motor.labor(labor.bild); }
    return F.motor;
};
F.laborSetzen = function (l) { labor = l; if (F.motor) { F.motor.labor(l.bild); } };

/* ---- wishes ---- */
// shape: { art: 0 capsule 1 half ellipse 2 ellipse 3 box, x, y, x2, y2, r, r2, m: material, farbe, leben, modus, dichte, marke }
F.male = function (o) { warte.push(o); };
F.strich = function (x, y, x2, y2, r, m, modus, o) { warte.push(Object.assign({ art: 0, x: x, y: y, x2: x2, y2: y2, r: r, r2: r, m: m, modus: modus }, o)); };
F.oval = function (x, y, rx, ry, m, modus, o) { warte.push(Object.assign({ art: 2, x: x, y: y, x2: x, y2: y, r: rx, r2: ry, m: m, modus: modus }, o)); };
F.hut = function (x, y, rx, ry, m, modus, o) { warte.push(Object.assign({ art: 1, x: x, y: y, x2: x, y2: y, r: rx, r2: ry, m: m, modus: modus }, o)); };
F.wartend = function () { return warte.length; };
// solid moving things: list of shapes, the whole list every time something has moved
F.koerper = function (liste) { koerper = liste; koerperNeu = true; };
F.griff = function (liste) { griffzahl = Math.min(GRIFFE, liste.length); var k = F.h / FH; for (var i = 0; i < griffzahl; i++) { griffe[i * 4] = liste[i].x * k; griffe[i * 4 + 1] = liste[i].y * k; griffe[i * 4 + 2] = liste[i].r * k; } };
// wind at a place: push (dx, dy) -1..1 within radius r; fades by itself
F.blase = function (x, y, r, dx, dy) {
    var kx = FB / WINDB, ky = FH / WINDH;
    for (var j = Math.max(0, Math.floor((y - r) / ky)); j <= Math.min(WINDH - 1, (y + r) / ky); j++) { for (var i = Math.max(0, Math.floor((x - r) / kx)); i <= Math.min(WINDB - 1, (x + r) / kx); i++) {
        var a = (i + 0.5) * kx - x, b = (j + 0.5) * ky - y, s = 1 - Math.sqrt(a * a + b * b) / r; if (s <= 0) { continue; }
        s = Math.min(1, s * 1.6); var n = (j * WINDB + i) * 2; windF[n] = ML.klemm(windF[n] + dx * s, -1, 1); windF[n + 1] = ML.klemm(windF[n + 1] + dy * s, -1, 1); windAn = 1;
    } }
};
F.windBei = function (x, y) { var i = ML.klemm(Math.floor(x / FB * WINDB), 0, WINDB - 1), j = ML.klemm(Math.floor(y / FH * WINDH), 0, WINDH - 1), n = (j * WINDB + i) * 2; return windAn ? [windF[n], windF[n + 1]] : [0, 0]; };

/* ---- the map: what is where (a few pictures old) ---- */
function kn(x, y) { return (ML.klemm(Math.floor(y / FH * KH), 0, KH - 1) * KB + ML.klemm(Math.floor(x / FB * KB), 0, KB - 1)) * 4; }
F.stoff = function (x, y) { return F.karte[kn(x, y)]; };
F.fest = function (x, y) { if (y >= FH || x < 0 || x >= FB) { return 1; } if (y < 0) { return 0; } return (F.karte[kn(x, y) + 3] >> 4) / 15; };
F.nass = function (x, y) { if (y < 0 || y >= FH || x < 0 || x >= FB) { return 0; } return (F.karte[kn(x, y) + 1] & 15) / 15; };
F.voll = function (x, y) { return F.fest(x, y) + F.nass(x, y); };
// first free height above (x, y)
F.obenauf = function (x, y, nurFest) { for (var i = 0; i < KH && y > 4; i++) { if ((nurFest ? F.fest(x, y) : F.voll(x, y)) < 0.45) { break; } y -= FH / KH; } return y; };
// ground below (x, y)
F.grund = function (x, y) { for (var i = 0; i < KH && y < FH; i++) { if (F.fest(x, y) > 0.45) { return y; } y += FH / KH; } return FH; };
F.zaehle = function () { var z = new Float32Array(96), k = F.karte; for (var i = 0; i < k.length; i += 4) { if (k[i]) { z[k[i]]++; } } return z; };

/* ---- one picture; dt seconds. Returns the number of steps done ---- */
function zahlen(px) {
    var m = ML.masse, L = labor ? labor.fenster : [0, 0, 1, 1], c = F.motor.leinwand;
    uf[0] = F.zeit % 5000; uf[1] = F.tag; uf[2] = F.uhr; uf[3] = c.width; uf[4] = c.height; uf[5] = m.fx * px; uf[6] = m.fy * px; uf[7] = F.b / (m.fb * px); uf[8] = 1; uf[9] = 1.06; uf[10] = F.lichtstaerke; uf.set(L, 12); uf.set(F.licht, 16); uf.set(F.ton, 20);
}
F.rechne = function (dt, maxSchritte, zeigen) {
    var m = F.motor, k = F.h / FH, n = 0, i, o, l = [], z;
    if (!m || m.verloren) { return 0; }
    F.zeit += dt * Math.min(F.tempo, 1.6); offen += dt * F.tempo * F.sps; n = Math.min(maxSchritte, Math.floor(offen / 2) * 2); offen = Math.min(offen - n, maxSchritte);
    if (n) { l = plan(F.schritt, n, F.b); F.schritt += n; }
    // shapes: bodies first, then as many of the waiting ones as fit
    if (koerperNeu && (koerper.length || hatteKoerper)) { l.k = true; hatteKoerper = koerper.length > 0; }
    koerperNeu = false; z = 0;
    function nimm(o) {
        var p = z++ * 12; formen[p] = o.x * k; formen[p + 1] = o.y * k; formen[p + 2] = (o.x2 == null ? o.x : o.x2) * k; formen[p + 3] = (o.y2 == null ? o.y : o.y2) * k;
        formen[p + 4] = Math.max(0.72, o.r * k); formen[p + 5] = Math.max(0.72, (o.r2 == null ? o.r : o.r2) * k); formen[p + 6] = o.dichte == null ? 1 : o.dichte; formen[p + 7] = o.art || 0;
        formen[p + 8] = o.m == null ? 0 : typeof o.m === 'string' ? S[o.m] : o.m; formen[p + 9] = o.farbe == null ? 16 : o.farbe; formen[p + 10] = o.leben == null ? -1 : o.leben; formen[p + 11] = o.modus + 256 * (o.marke || 0);
    }
    if (l.k) { for (i = 0; i < koerper.length && z < 34; i++) { nimm(koerper[i]); } }
    while (warte.length && z < FORMEN) { nimm(warte.shift()); }
    // wind
    if (windAn) {
        windAn = 0; var ab = Math.pow(0.02, dt); for (i = 0; i < windF.length; i++) { o = windF[i] *= ab; if (o > 0.04 || o < -0.04) { windAn = 1; } wind[(i >> 1) * 4 + (i & 1)] = 128 + Math.round(ML.klemm(o, -1, 1) * 126); }
    }
    karteZeit += dt; var karte = l.length > 0 && karteZeit > 0.09; if (karte) { karteZeit = 0; }
    ui[0] = F.schritt * 2; zahlen(m.leinwand.height / ML.masse.h);
    m.bild({ ui: ui, uf: uf, schritte: l, formen: formen, anzahl: z, koerperNeu: !!l.k, griffe: griffe, griffzahl: griffzahl, wind: windAn ? wind : null, karte: karte, zeigen: zeigen !== false, licht: F.lichtstufen });
    return n;
};
F.foto = function () { zahlen(F.motor.leinwand.height / ML.masse.h); return F.motor.foto({ ui: ui, uf: uf, licht: 2 }); };
/* fill the tank anew: bau(T) with the helpers of bau.js, or a stored field */
F.fuelle = function (bau, daten) {
    var d; warte.length = 0; koerper = []; koerperNeu = true; griffzahl = 0; windF.fill(0);
    if (daten) { d = daten; } else { var T = baustelle(F.b, F.h); if (bau) { bau(T); } d = T.d; }
    F.motor.feldSetzen(d); F.karte.fill(0); F.karteDa = false;
};
// a field of another fineness (stored before, or after the quality has changed)
F.umrechnen = function (d, b0) {
    if (b0 === F.b) { return d; } var h0 = b0 * 0.8, q = new Uint32Array(d.buffer, d.byteOffset, b0 * h0), z = new Uint32Array(F.b * F.h);
    for (var y = 0; y < F.h; y++) { var yy = Math.floor((y + 0.5) * h0 / F.h) * b0; for (var x = 0; x < F.b; x++) { z[y * F.b + x] = q[yy + Math.floor((x + 0.5) * b0 / F.b)]; } }
    return new Uint8Array(z.buffer);
};
