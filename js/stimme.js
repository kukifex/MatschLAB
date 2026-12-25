/* MatschLAB - stimme.js: the voice. Every sentence is a ready-made clip (stimme/s*.bin, MP3s one after the other; list stimme/index.js = ML.clips),
   made by tools/stimme/Build-Stimme.ps1, never the voice of the browser. A sentence without a clip stays silent and is noted in ohneClip; the tests fail then.
     STIMME.sag('Lava')                    after what is being said, but never late: at most one sentence waits, a newer one replaces it
     STIMME.sag('Lava', { vorrang: true }) at once */
import { ML } from './kern.js';
import { TON } from './ton.js';
var WARTEN = 2800, wo = null, buendel = {}, fertig = {}, reihe = [], lauf = 0, quellen = [], redetBis = 0, wartet = null, zuletzt = { t: '', z: 0 };
export const STIMME = { ohneClip: [], gesagt: [] };
export function schluessel(t) { return t.toLowerCase().replace(/[-–—]/g, ' ').replace(/[^a-zäöüß0-9 ]/g, '').replace(/\s+/g, ' ').trim(); }
function teile(text) {
    var C = window.ML.clips; if (!C) { return null; }
    if (!wo) { wo = {}; C.b.forEach(function (d, n) { var ab = 0; C.k[n].split('|').forEach(function (k, i) { wo[k] = [d, ab, C.n[n][i]]; ab += C.n[n][i]; }); }); }
    var gut = true, t = String(text).replace(/([.!?:…])\s+/g, '$1\n').split('\n').map(schluessel).filter(Boolean).map(function (k) { if (!wo[k]) { gut = false; if (STIMME.ohneClip.indexOf(k) < 0) { STIMME.ohneClip.push(k); } } return wo[k]; });
    return gut && t.length ? t : null;
}
function hole(d) { if (!buendel[d]) { buendel[d] = fetch('stimme/' + d).then(function (r) { if (!r.ok) { throw new Error('Stimme ' + r.status); } return r.arrayBuffer(); }); buendel[d].catch(function () { delete buendel[d]; }); } return buendel[d]; }
function clip(ac, t) {
    var id = t[0] + ':' + t[1]; if (fertig[id]) { return Promise.resolve(fertig[id]); }
    return hole(t[0]).then(function (b) { return ac.decodeAudioData(b.slice(t[1], t[1] + t[2])); }).then(function (x) { fertig[id] = x; reihe.push(id); if (reihe.length > 70) { delete fertig[reihe.shift()]; } return x; });
}
STIMME.vorladen = function () { if (window.ML.clips) { window.ML.clips.b.forEach(function (d) { hole(d).catch(function () { }); }); } };
function sprich(text) {
    var ich = ++lauf, t = teile(text), k = TON.sprache(), ab0 = Date.now(); wartet = null; if (!t || !k) { return; }
    redetBis = Date.now() + 700 + text.length * 70;
    // the first touch only wakes the sound when the finger is lifted: wait a moment for it
    function wach() { return k.ac.state === 'running' || Date.now() - ab0 > WARTEN || ich !== lauf ? null : new Promise(function (ok) { setTimeout(ok, 60); }).then(wach); }
    Promise.all(t.map(function (x) { return clip(k.ac, x); })).then(function (toene) { return Promise.resolve(wach()).then(function () { return toene; }); }).then(function (toene) {
        if (ich !== lauf) { return; } if (k.ac.state !== 'running' || Date.now() - ab0 > WARTEN) { redetBis = 0; return; }
        var ab = k.ac.currentTime + 0.02; quellen = toene.map(function (b) { var q = k.ac.createBufferSource(); q.buffer = b; q.connect(k.ziel); q.start(ab); ab += b.duration + 0.1; return q; }); redetBis = Date.now() + (ab - k.ac.currentTime) * 1000;
    }).catch(function () { if (ich === lauf) { redetBis = 0; } });
}
STIMME.still = function () { lauf++; redetBis = 0; wartet = null; quellen.forEach(function (q) { try { q.stop(); } catch (e) { /* over */ } }); quellen = []; };
STIMME.spricht = function () { return Date.now() < redetBis; };
STIMME.sag = function (text, o) {
    if (!text) { return; } var j = Date.now(); if (text === zuletzt.t && j - zuletzt.z < 1200) { return; } zuletzt = { t: text, z: j };
    if (STIMME.gesagt.length > 300) { STIMME.gesagt.length = 0; } STIMME.gesagt.push(text); if (!ML.einst.stimme) { teile(text); return; }
    if (o && o.vorrang) { STIMME.still(); sprich(text); } else if (STIMME.spricht()) { teile(text); wartet = { t: text, z: j }; } else { sprich(text); }
};
setInterval(function () { var r = STIMME.spricht(); if (!r && wartet) { var w = wartet; wartet = null; if (Date.now() - w.z < WARTEN) { sprich(w.t); r = true; } } TON.ducken(r); }, 70);
