/* MatschLAB - ton.js: all sounds are made here with Web Audio, no files.
   TON.mengen({ rieseln: 0..1, ... })  how much of what is moving right now (from the map): every material has its own running sound
   TON.spiel(name, { pan, laut, hoehe })  single sounds;  TON.musik(an)  quiet music that follows day and night
   Everything has parts above 350 Hz, small tablet speakers play nothing below. */
import { ML } from './kern.js';
import { F } from './feld.js';
var ac = null, haupt, effekt, musikG, stimmG, rausch = {}, schleifen = {}, halle, geduckt = 1;
export const TON = { protokoll: [], ac: function () { return ac; } };

function puffer(sek, fn) { var b = ac.createBuffer(1, Math.floor(ac.sampleRate * sek), ac.sampleRate), d = b.getChannelData(0); for (var i = 0; i < d.length; i++) { d[i] = fn(i / ac.sampleRate, i, d); } return b; }
/* the graph; also used with an OfflineAudioContext by tests/t-ton.js */
TON.baue = function (c) {
    ac = c; schleifen = {}; zuletzt = {};
    var druck = ac.createDynamicsCompressor(); druck.threshold.value = -16; druck.ratio.value = 5; druck.attack.value = 0.004; druck.release.value = 0.2; druck.connect(ac.destination);
    haupt = ac.createGain(); haupt.gain.value = 0.9; haupt.connect(druck);
    effekt = ac.createGain(); effekt.connect(haupt); musikG = ac.createGain(); musikG.gain.value = 0.16; musikG.connect(haupt); stimmG = ac.createGain(); stimmG.gain.value = 1.25; stimmG.connect(haupt);
    halle = ac.createConvolver(); var n = Math.floor(ac.sampleRate * 1.6), b = ac.createBuffer(2, n, ac.sampleRate);
    for (var k = 0; k < 2; k++) { var d = b.getChannelData(k); for (var i = 0; i < n; i++) { d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); } }
    halle.buffer = b; var hg = ac.createGain(); hg.gain.value = 0.22; halle.connect(hg); hg.connect(haupt);
    rausch.weiss = puffer(2, function () { return Math.random() * 2 - 1; });
    var br = 0; rausch.braun = puffer(2, function () { br = (br + 0.03 * (Math.random() * 2 - 1)) / 1.03; return br * 9; });
    // grains: many tiny clicks
    rausch.korn = puffer(3, (function () { var a = 0, f = 0; return function (t) { if (Math.random() < 0.012) { a = 0.3 + Math.random() * 0.7; f = 2400 + Math.random() * 5200; } a *= 0.985; return a * Math.sin(t * f * 6.283) * 0.6 + (Math.random() * 2 - 1) * a * 0.5; }; })());
    // drops: short rising chirps
    var tr = new Float32Array(Math.floor(ac.sampleRate * 4)); for (var q = 0; q < 150; q++) { var s0 = Math.floor(Math.random() * (tr.length - 6000)), f0 = 420 + Math.random() * 1500, l0 = 1200 + Math.random() * 3600, g0 = 0.15 + Math.random() * 0.55, ph = 0; for (var j = 0; j < l0; j++) { ph += (f0 * (1 + 0.9 * j / l0)) / ac.sampleRate * 6.283; tr[s0 + j] += Math.sin(ph) * g0 * Math.sin(3.1416 * Math.pow(j / l0, 0.35)); } }
    rausch.tropf = ac.createBuffer(1, tr.length, ac.sampleRate); rausch.tropf.copyToChannel(tr, 0);
    // thick bubbles
    var bl = new Float32Array(Math.floor(ac.sampleRate * 4)); for (q = 0; q < 34; q++) { s0 = Math.floor(Math.random() * (bl.length - 9000)); f0 = 190 + Math.random() * 260; l0 = 3000 + Math.random() * 5000; ph = 0; for (j = 0; j < l0; j++) { ph += (f0 * (1 + 1.6 * Math.pow(j / l0, 3))) / ac.sampleRate * 6.283; bl[s0 + j] += (Math.sin(ph) + 0.55 * Math.sin(ph * 2) + 0.35 * Math.sin(ph * 3)) * 0.5 * Math.sin(3.1416 * Math.pow(j / l0, 0.5)); } }
    rausch.blubb = ac.createBuffer(1, bl.length, ac.sampleRate); rausch.blubb.copyToChannel(bl, 0);
    // crackle
    rausch.knister = puffer(3, (function () { var a = 0; return function () { if (Math.random() < 0.0011) { a = 0.4 + Math.random() * 0.6; } a *= 0.955; return a * (Math.random() * 2 - 1); }; })());
};
var SCHLEIFE = {       // buffer, filter kind, frequency, Q, loudness, speed, slow swell (0..1)
    rieseln: ['korn', 'highpass', 1500, 0.4, 0.55, 1, 0.1], kiesel: ['korn', 'bandpass', 1300, 0.9, 0.9, 0.45, 0.1], plaetschern: ['tropf', 'bandpass', 950, 0.35, 0.30, 1, 0.15], rauschen: ['weiss', 'bandpass', 1150, 0.5, 0.34, 1, 0.3],
    blubbern: ['blubb', 'lowpass', 1500, 0.6, 0.34, 1, 0.1], zischen: ['weiss', 'highpass', 3000, 0.4, 0.22, 1, 0.35], knistern: ['knister', 'bandpass', 2300, 0.4, 2.2, 1, 0.1], schmatzen: ['blubb', 'bandpass', 900, 1.6, 0.6, 0.72, 0.5],
    wind: ['weiss', 'bandpass', 620, 1.3, 0.42, 1, 0.7], funkeln: ['tropf', 'highpass', 2600, 0.6, 0.7, 2.7, 0.1], britzeln: ['knister', 'highpass', 2600, 0.8, 1.1, 1.7, 0.4]
};
TON.schleifen = Object.keys(SCHLEIFE);
function schleife(n) {
    if (schleifen[n]) { return schleifen[n]; }
    var d = SCHLEIFE[n], q = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain();
    q.buffer = rausch[d[0]]; q.loop = true; q.playbackRate.value = d[5]; f.type = d[1]; f.frequency.value = d[2]; f.Q.value = d[3]; g.gain.value = 0;
    var lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 0.35 + Math.random() * 0.3; lg.gain.value = d[2] * 0.35 * d[6]; lfo.connect(lg); lg.connect(f.frequency); lfo.start();
    q.connect(f); f.connect(g); g.connect(p); p.connect(effekt); q.start(0, Math.random() * 2); return schleifen[n] = { g: g, p: p, l: d[4], jetzt: 0 };
}
TON.mengen = function (m, orte) {
    if (!ac) { return; } var t = ac.currentTime;
    TON.schleifen.forEach(function (n) {
        var v = ML.einst.geraeusche ? Math.min(1, m[n] || 0) : 0; if (v < 0.012) { v = 0; } if (!v && !schleifen[n]) { return; }
        var s = schleife(n), z = Math.pow(v, 0.62) * s.l; if (Math.abs(z - s.jetzt) < 0.002 && z) { return; } s.jetzt = z;
        s.g.gain.setTargetAtTime(z, t, z ? 0.09 : 0.16); if (s.p.pan && orte && orte[n] != null) { s.p.pan.setTargetAtTime(ML.klemm(orte[n], -0.8, 0.8), t, 0.2); }
    });
};
TON.lautstaerke = function (n) { return schleifen[n] ? schleifen[n].jetzt : 0; };

/* ---- single sounds ---- */
function huelle(g, t, an, halt, ab, v) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + an); g.gain.setValueAtTime(v, t + an + halt); g.gain.exponentialRampToValueAtTime(0.0001, t + an + halt + ab); }
function ton(art, f0, f1, dauer, v, t, ziel, an) { var o = ac.createOscillator(), g = ac.createGain(); o.type = art; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) { o.frequency.exponentialRampToValueAtTime(f1, t + dauer); } huelle(g, t, an || 0.006, 0, dauer, v); o.connect(g); g.connect(ziel); o.start(t); o.stop(t + dauer + 0.1); }
function wisch(buf, art, f0, f1, q, dauer, v, t, ziel, an) { var s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = rausch[buf]; s.loop = true; f.type = art; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dauer); huelle(g, t, an || 0.01, 0, dauer, v); s.connect(f); f.connect(g); g.connect(ziel); s.start(t, Math.random()); s.stop(t + dauer + 0.15); }
function glocke(f, v, t, ziel, d) { ton('sine', f, f, d || 1.1, v, t, ziel); ton('sine', f * 2.76, f * 2.76, (d || 1.1) * 0.45, v * 0.35, t, ziel); ton('sine', f * 5.4, f * 5.4, (d || 1.1) * 0.2, v * 0.16, t, ziel); }
var LEITER = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.7, 1318.5, 1568];
var KLANG = {
    tipp: function (t, z, o) { ton('sine', 520 * o.hoehe, 780 * o.hoehe, 0.09, 0.3, t, z); ton('triangle', 1400 * o.hoehe, 1500, 0.04, 0.09, t, z); },
    glas: function (t, z, o) { glocke(1180 * o.hoehe, 0.18, t, z, 0.5); wisch('korn', 'bandpass', 2400, 3000, 1, 0.12, 0.2, t, z); },
    blaettern: function (t, z) { wisch('weiss', 'bandpass', 900, 3200, 1.2, 0.16, 0.26, t, z); ton('triangle', 420, 640, 0.09, 0.16, t, z); },
    entdeckt: function (t, z) { [0, 2, 4, 7].forEach(function (n, i) { glocke(LEITER[n], 0.2, t + i * 0.085, z, 1.2); }); wisch('korn', 'highpass', 4000, 8000, 0.5, 0.7, 0.3, t + 0.2, z); },
    zusammen: function (t, z) { [0, 2, 4, 5, 7, 8].forEach(function (n, i) { glocke(LEITER[n], 0.2, t + i * 0.1, z, 1.7); ton('triangle', LEITER[n] / 2, LEITER[n] / 2, 0.5, 0.12, t + i * 0.1, z); }); wisch('weiss', 'bandpass', 700, 5200, 1, 1.1, 0.12, t, z, 0.5); },
    plopp: function (t, z, o) { ton('sine', 330 * o.hoehe, 1000 * o.hoehe, 0.07, 0.34, t, z); wisch('weiss', 'bandpass', 1400, 2600, 2, 0.03, 0.16, t, z); },
    blase: function (t, z, o) { ton('sine', 900 * o.hoehe, 1900 * o.hoehe, 0.06, 0.2, t, z); wisch('weiss', 'highpass', 5000, 7000, 0.6, 0.05, 0.10, t, z); },
    zisch: function (t, z) { wisch('weiss', 'highpass', 5200, 1800, 0.5, 0.55, 0.2, t, z, 0.02); },
    klick: function (t, z, o) { ton('triangle', 1500 * o.hoehe, 1200 * o.hoehe, 0.05, 0.22, t, z); ton('sine', 3100 * o.hoehe, 3000 * o.hoehe, 0.03, 0.10, t, z); },
    klack: function (t, z) { ton('triangle', 520, 340, 0.09, 0.3, t, z); wisch('weiss', 'bandpass', 1700, 900, 1.5, 0.05, 0.24, t, z); },
    platsch: function (t, z) { wisch('weiss', 'bandpass', 1500, 520, 0.8, 0.3, 0.34, t, z); [0, 0.05, 0.11].forEach(function (d, i) { ton('sine', 560 + i * 190, 1100 + i * 230, 0.09, 0.17, t + d, z); }); },
    donner: function (t, z) { wisch('braun', 'lowpass', 1200, 380, 0.7, 1.5, 0.8, t, z, 0.03); wisch('weiss', 'bandpass', 2400, 500, 0.6, 0.3, 0.18, t, z); },
    grollen: function (t, z) { wisch('braun', 'lowpass', 520, 900, 0.7, 2.0, 0.85, t, z, 0.5); wisch('weiss', 'bandpass', 420, 700, 1, 1.8, 0.10, t, z, 0.6); },
    schuss: function (t, z) { ton('sine', 420, 1900, 0.5, 0.13, t, z); wisch('weiss', 'bandpass', 900, 3400, 1.6, 0.5, 0.12, t, z); },
    knall: function (t, z) { wisch('weiss', 'lowpass', 5200, 600, 0.6, 0.5, 0.36, t, z); wisch('knister', 'highpass', 2600, 3800, 0.5, 1.2, 0.9, t + 0.1, z); ton('triangle', 520, 360, 0.12, 0.25, t, z); },
    abfluss: function (t, z) { [0, 0.14, 0.27, 0.42, 0.56, 0.74, 0.93].forEach(function (d, i) { ton('sine', 330 - i * 14, 640 + (i % 3) * 120, 0.13, 0.32, t + d, z); }); wisch('weiss', 'bandpass', 1500, 420, 1.4, 1.5, 0.22, t, z, 0.1); },
    hebel: function (t, z) { KLANG.klack(t, z); ton('sawtooth', 380, 300, 0.16, 0.06, t + 0.05, z); KLANG.klack(t + 0.2, z); },
    zurueck: function (t, z) { [0, 1, 2, 3, 4].forEach(function (i) { ton('sine', 1200 - i * 150, 1500 - i * 150, 0.08, 0.17, t + i * 0.06, z); }); },
    foto: function (t, z) { wisch('weiss', 'bandpass', 3200, 2400, 1.2, 0.05, 0.34, t, z); wisch('weiss', 'bandpass', 2200, 1500, 1.2, 0.07, 0.3, t + 0.11, z); glocke(1568, 0.1, t + 0.22, z, 0.6); },
    schnell: function (t, z) { [0, 0.06, 0.12].forEach(function (d, i) { ton('triangle', 700 + i * 240, 900 + i * 240, 0.07, 0.2, t + d, z); }); },
    ruettel: function (t, z) { [0, 0.09, 0.18, 0.27].forEach(function (d) { wisch('korn', 'bandpass', 1200, 900, 0.8, 0.09, 0.9, t + d, z); ton('triangle', 420, 350, 0.05, 0.16, t + d, z); }); },
    zauber: function (t, z) { for (var i = 0; i < 9; i++) { ton('sine', LEITER[(i * 2) % 9] * 2, LEITER[(i * 2) % 9] * 2, 0.4, 0.06, t + i * 0.055, z); } },
    wachsen: function (t, z) { ton('triangle', 392, 988, 1.1, 0.13, t, z, 0.2); [0, 1, 2, 3, 4, 5].forEach(function (i) { ton('sine', LEITER[i] * 1.0, LEITER[i], 0.25, 0.08, t + i * 0.17, z); }); },
    // hamster: squeak, cough, giggle, sneeze, munch
    quiek: function (t, z) { ton('triangle', 1250, 1900, 0.09, 0.17, t, z); ton('triangle', 1700, 1300, 0.10, 0.13, t + 0.1, z); },
    huste: function (t, z) { [0, 0.2].forEach(function (d) { wisch('weiss', 'bandpass', 1900, 1100, 2.4, 0.09, 0.3, t + d, z); ton('triangle', 900, 560, 0.08, 0.15, t + d, z); }); },
    kicher: function (t, z) { [0, 0.08, 0.16, 0.24, 0.32].forEach(function (d, i) { ton('triangle', 1500 + (i % 2) * 260, 1900 + (i % 2) * 200, 0.055, 0.14, t + d, z); }); },
    nies: function (t, z) { ton('triangle', 1000, 1700, 0.18, 0.12, t, z, 0.1); wisch('weiss', 'bandpass', 3600, 1500, 1, 0.2, 0.36, t + 0.24, z); },
    mampf: function (t, z) { [0, 0.13, 0.26, 0.39].forEach(function (d) { wisch('korn', 'bandpass', 1600, 1100, 1.4, 0.06, 0.8, t + d, z); }); },
    wal: function (t, z) { ton('sine', 420, 760, 1.0, 0.22, t, z, 0.3); ton('sine', 800, 440, 1.2, 0.18, t + 0.9, z, 0.2); ton('triangle', 1260, 900, 0.9, 0.05, t + 0.9, z, 0.2); }
};
// brings all single sounds to about the same loudness (measured by tests/t-ton.js)
const PEGEL = { tipp: 2.82, glas: 2.0, blaettern: 5.01, plopp: 3.98, blase: 5.01, zisch: 2.24, klick: 5.62, klack: 3.98, platsch: 2.0, donner: 0.56, grollen: 0.35, schuss: 2.82, knall: 1.58, abfluss: 1.0, hebel: 1.58, zurueck: 2.0, foto: 1.78, schnell: 2.24, ruettel: 2.82, zauber: 2.24, wachsen: 1.12, quiek: 3.98, huste: 2.82, kicher: 2.82, nies: 2.0, mampf: 3.98 };
TON.namen = Object.keys(KLANG); var zuletzt = {};
TON.spiel = function (n, o) {
    o = Object.assign({ hoehe: 1, laut: 1, pan: 0 }, o); if (TON.protokoll.length > 400) { TON.protokoll.length = 0; } TON.protokoll.push(n);
    if (!ac || !ML.einst.geraeusche || ac.state === 'suspended' && !ac.startRendering || !KLANG[n]) { return; }
    var t = ac.currentTime + 0.005; if (zuletzt[n] && t - zuletzt[n] < 0.045) { return; } zuletzt[n] = t;
    var g = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : null; g.gain.value = o.laut * (PEGEL[n] || 1); if (p) { p.pan.value = ML.klemm(o.pan, -0.8, 0.8); g.connect(p); p.connect(effekt); p.connect(halle); } else { g.connect(effekt); }
    KLANG[n](t, g, o); setTimeout(function () { g.disconnect(); if (p) { p.disconnect(); } }, 4000);
};
/* ---- music: a slow music box, other chords by day and by night ---- */
var schlag = 0, naechster = 0, AKK = { tag: [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17]], nacht: [[9, 12, 16, 19], [5, 9, 12, 16], [2, 5, 9, 12], [4, 7, 11, 14]] };
TON.takt = function () {
    if (!ac || ac.state !== 'running') { return; } var t = ac.currentTime; if (naechster < t) { naechster = t + 0.1; }
    while (naechster < t + 0.3) {
        if (ML.einst.musik && !document.hidden) {
            var nacht = F.tag < 0.4, a = (nacht ? AKK.nacht : AKK.tag)[Math.floor(schlag / 16) % 4], i = schlag % 16, g = musikG;
            if (i === 0) { a.forEach(function (h) { ton('sine', 261.63 * Math.pow(2, h / 12), 261.63 * Math.pow(2, h / 12), 5, 0.09, naechster, g, 1.2); ton('triangle', 523.25 * Math.pow(2, h / 12), 523.25 * Math.pow(2, h / 12), 4, 0.018, naechster, g, 1.4); }); }
            if ([0, 3, 6, 8, 11, 14].indexOf(i) >= 0 && Math.random() < (nacht ? 0.42 : 0.62)) { glocke(523.25 * Math.pow(2, (a[Math.floor(Math.random() * 4)] + (Math.random() < 0.3 ? 12 : 0)) / 12), 0.26, naechster, g, 1.6); }
        }
        schlag++; naechster += F.tag < 0.4 ? 0.30 : 0.25;
    }
};
TON.ducken = function (ja) { var z = ja ? 0.42 : 1; if (!ac || z === geduckt) { return; } geduckt = z; effekt.gain.setTargetAtTime(z, ac.currentTime, 0.08); musikG.gain.setTargetAtTime(0.16 * z, ac.currentTime, 0.1); };
TON.sprache = function () { return ac ? { ac: ac, ziel: stimmG } : null; };
/* Safari: only a touch may start sound, and calls or the lock screen stop it: asked again with every touch */
TON.wecke = function () {
    if (!ac) { var A = window.AudioContext || window.webkitAudioContext; if (!A) { return; } try { TON.baue(new A({ latencyHint: 'interactive' })); } catch (e) { ac = null; return; } setInterval(TON.takt, 120); }
    if (ac.state !== 'running' && ac.resume) { ac.resume().catch(function () { /* next touch */ }); }
};
document.addEventListener('visibilitychange', function () { if (ac && ac.suspend) { if (document.hidden) { ac.suspend().catch(function () { }); } else { ac.resume().catch(function () { }); } } });
