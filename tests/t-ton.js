/* measures every sound on an OfflineAudioContext: loud enough, not too loud, and enough of it above 350 Hz (tablet speakers) */
import { ML } from '../js/kern.js';
import { TON } from '../js/ton.js';
import { pruefe, wert, los } from './hilfe.js';
async function miss(fn, sek) {
    var werte = []; for (var hoch of [0, 350]) { var ac = new OfflineAudioContext(1, 24000 * sek, 24000), ziel = ac.destination, f = null; if (hoch) { f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hoch; var g = ac.createBiquadFilter(); g.type = 'highpass'; g.frequency.value = hoch; f.connect(g); g.connect(ac.destination); Object.defineProperty(ac, 'destination', { value: f, configurable: true }); } TON.baue(ac); fn(); var b = (await ac.startRendering()).getChannelData(0), s = 0, max = 0, fenster = 2400; for (var i = 0; i + fenster < b.length; i += fenster / 2) { var q = 0; for (var j = i; j < i + fenster; j++) { q += b[j] * b[j]; max = Math.max(max, Math.abs(b[j])); } s = Math.max(s, Math.sqrt(q / fenster)); } werte.push([20 * Math.log10(s + 1e-9), max]); } return { laut: Math.round(werte[0][0]), hoch: Math.round(werte[1][0]), spitze: werte[0][1] };
}
los(async function () {
    var leise = [], tief = [], grell = [], l = {}; ML.einst.geraeusche = true;
    for (var n of TON.namen) { var m = await miss(function () { TON.ac().state; TON.spiel(n); }, 2.6); l[n] = [m.laut, m.hoch]; if (m.laut < -38) { leise.push(n + ' ' + m.laut); } if (m.hoch < m.laut - 11) { tief.push(n + ' ' + m.laut + '/' + m.hoch); } if (m.spitze > 1) { grell.push(n + ' ' + m.spitze.toFixed(2)); } }
    for (var s of TON.schleifen) { m = await miss(function () { var o = {}; o[s] = 0.6; TON.mengen(o, {}); }, 3); l['~' + s] = [m.laut, m.hoch]; if (m.laut < -40) { leise.push('~' + s + ' ' + m.laut); } if (m.hoch < m.laut - 11) { tief.push('~' + s + ' ' + m.laut + '/' + m.hoch); } if (m.spitze > 1) { grell.push('~' + s); } }
    pruefe('jeder Klang ist hörbar', !leise.length, leise.join(', ')); pruefe('jeder Klang hat genug über 350 Hz', !tief.length, tief.join(', ')); pruefe('nichts übersteuert', !grell.length, grell.join(', ')); wert('dB (alles / über 350 Hz)', l);
});
