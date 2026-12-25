/* MatschLAB - motor.js: chooses the way (WebGPU compute, otherwise WebGL 2) and describes what both need alike.
   A picture = pouring (if anything is poured) -> n steps -> map -> awake tiles -> colours -> soft copies -> light -> screen. */
import { uebersetze, VORSPANN, NAMEN } from './regel.js';
import { MotorGL } from './motor-gl.js';
import { MotorGPU } from './motor-gpu.js';

// numbers for the shaders: 16 whole ones, 48 with a point, together 256 bytes
export const GANZ = ['schritt', 'breite', 'hoehe', 'erster', 'versatzx', 'versatzy', 'wolken', 'wachs', 'feuer', 'blatt', 'kurz', 'griffe', 'wind', 'wecker', 'anzahl', 'koerper'];
export const KOMMA = ['zeit', 'tag', 'uhr', 'bildb', 'bildh', 'feldx', 'feldy', 'mass', 'eins', 'belichtung', 'lichtstaerke', 'x1', 'fensterx', 'fenstery', 'fensterb', 'fensterh', 'x2', 'x3', 'x4', 'x5', 'tonr', 'tong', 'tonb'];
const ALSINT = { breite: 1, hoehe: 1, versatzx: 1, versatzy: 1, wolken: 1, griffe: 1, anzahl: 1, quer: 1 };
export const FORMEN = 48, GRIFFE = 8, WINDB = 40, WINDH = 32, KB = 160, KH = 128;

/* The plan of the next n steps from step number s on: [offset x, offset y, distance of the wide step or 0, its shift].
   The two diagonal pairs of offsets alternate, so that no direction is preferred. */
const VERSATZ = [[0, 0], [1, 1], [0, 0], [1, 1], [1, 0], [0, 1], [1, 0], [0, 1]], WEIT = [7, 19, 4, 11, 30, 5, 15, 24];
export function plan(s, n, b) {
    var l = [], f = b / 480;
    for (var i = 0; i < n; i++, s++) { var v = VERSATZ[s & 7], d = 0; if (s & 1) { d = Math.round(WEIT[(s >> 1) & 7] * f); } l.push([v[0], v[1], d, d ? (s * 7) % (2 * d) : 0]); }
    return l;
}

export function quelle(text, wgsl) {
    var xyzw = 'xyzw';
    text = text.replace(/\bu_lichtfarbe\b/g, 'UF[4].xyz').replace(/\bi_quer\b/g, 'int(UI[3].w)');
    GANZ.forEach(function (n, i) {
        var a = 'UI[' + (i >> 2) + '].' + xyzw[i & 3];
        text = text.replace(new RegExp('\\bi_' + n + '\\b', 'g'), ALSINT[n] ? 'int(' + a + ')' : a);
    });
    KOMMA.forEach(function (n, i) { text = text.replace(new RegExp('\\bu_' + n + '\\b', 'g'), 'UF[' + (i >> 2) + '].' + xyzw[i & 3]); });
    return VORSPANN[wgsl ? 'wgsl' : 'gl'] + uebersetze(NAMEN + text, wgsl);
}

export async function baueMotor(leinwand, opt) {
    var fehler = [];
    if (opt.weg !== 'webgl2' && navigator.gpu) {
        try { return await MotorGPU.erzeuge(leinwand, opt); } catch (e) { fehler.push('WebGPU: ' + e.message); if (opt.weg === 'webgpu') { throw e; } }
    }
    // a canvas that was asked for WebGPU once gives no WebGL context any more
    if (fehler.length) { var neu = leinwand.cloneNode(false); leinwand.parentNode.replaceChild(neu, leinwand); leinwand = neu; }
    var m = await MotorGL.erzeuge(leinwand, opt);
    m.hinweis = fehler.join('; ');
    return m;
}
