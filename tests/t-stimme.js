/* every sentence of js/saetze.js has a clip, every clip can be decoded and is long enough */
import { alleSaetze } from '../js/saetze.js';
import { schluessel } from '../js/stimme.js';
import { pruefe, wert, los } from './hilfe.js';
los(async function () {
    var C = window.ML.clips, da = {}, kurz = []; C.b.forEach(function (d, n) { var ab = 0; C.k[n].split('|').forEach(function (k, i) { da[k] = [d, ab, C.n[n][i]]; ab += C.n[n][i]; }); });
    var l = await alleSaetze(), fehlt = []; l.forEach(function (s) { s.replace(/([.!?:…])\s+/g, '$1\n').split('\n').forEach(function (t) { if (schluessel(t) && !da[schluessel(t)]) { fehlt.push(t); } }); }); pruefe('alle ' + l.length + ' Sätze haben einen Clip', !fehlt.length, fehlt.slice(0, 12).join(' | '));
    var ac = new OfflineAudioContext(1, 100, 24000), b = {}, sek = 0; for (var k in da) { var d = da[k]; b[d[0]] = b[d[0]] || await (await fetch('stimme/' + d[0])).arrayBuffer(); var t = await ac.decodeAudioData(b[d[0]].slice(d[1], d[1] + d[2])); sek += t.duration; if (t.duration < 0.3) { kurz.push(k); } } pruefe('alle Clips lassen sich abspielen', !kurz.length, Math.round(sek) + ' s, ' + kurz.join(' '));
    pruefe('keine unnötigen Clips', Object.keys(da).length <= l.length * 1.6, Object.keys(da).length); wert('saetze', l.length);
});
