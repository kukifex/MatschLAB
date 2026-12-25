/* both ways (WebGPU and WebGL 2) must work out exactly the same grains: same field, same steps, same pouring -> same numbers */
import { ML } from '../js/kern.js';
import { tabellen, S } from '../js/stoffe.js';
import { baueMotor, plan } from '../js/motor.js';
import { baustelle } from '../js/bau.js';
import { SZENEN } from '../js/szenen.js';
import { pruefe, wert, los, atme } from './hilfe.js';
los(async function () {
    var b = 480, h = 384, sps = h * 0.625, tb = tabellen(sps), m = [], n = +(ML.frage('n') || 160), namen = (ML.frage('szenen') || 'vulkan,garten,eis,schleim').split(',');
    for (var weg of ['webgpu', 'webgl2']) { var c = document.createElement('canvas'); c.width = 64; c.height = 64; document.body.appendChild(c); m.push(await baueMotor(c, { b: b, h: h, weg: weg, tabellen: tb, ohneLeinwand: true })); } pruefe('beide Wege laufen', m[0].art === 'webgpu' && m[1].art === 'webgl2');
    for (var name of namen) {
        var T = baustelle(b, h); SZENEN.finde(name).bau(T); T.kasten(200, 40, 420, 90, 'WASSER', { nur: 'LUFT' }); T.kasten(700, 40, 820, 90, 'LAVA', { nur: 'LUFT' }); T.kasten(900, 40, 1000, 80, 'SAMEN', { nur: 'LUFT', dichte: 0.3 }); T.kasten(500, 40, 600, 80, 'FUNKE', { nur: 'LUFT', leben: 60 });
        var erg = [], zeit = [];
        for (var mo of m) {
            mo.feldSetzen(T.d.slice()); var ui = new Uint32Array(16), uf = new Float32Array(48), p = function (r) { return 16777216 * r / sps; }, s = 8, wind = new Uint8Array(40 * 32 * 4).fill(128); for (var i = 0; i < wind.length; i += 4) { wind[i] = 190; wind[i + 1] = 90; } ui[1] = b; ui[2] = h; ui[6] = h * 0.2; ui[7] = p(150); ui[8] = p(4); ui[9] = 4; ui[10] = 26;
            var formen = new Float32Array([100, 100, 160, 120, 6, 4, 1, 0, S.WASSER, 16, -1, 3, 240, 60, 240, 60, 30, 30, 0.5, 3, S.SAND, 16, -1, 1, 300, 200, 300, 200, 16, 16, 1, 2, 0, 16, -1, 16]), griffe = new Int32Array(32); griffe.set([120, 240, 24, 0]); var t0 = performance.now();
            for (i = 0; i < n; i += 4) { ui[0] = s * 2; mo.bild({ ui: ui, uf: uf, schritte: plan(s, 4, b), formen: formen, anzahl: i % 40 === 0 ? 3 : 0, koerperNeu: i % 40 === 0, griffe: griffe, griffzahl: i > 80 ? 1 : 0, wind: i > 40 && i < 90 ? wind : null, karte: false, zeigen: false }); s += 4; if (i % 16 === 0) { await mo.fertig(); } } await mo.fertig(); zeit.push((performance.now() - t0) / n); erg.push(await mo.feldLesen()); await atme();
        }
        var anders = 0, erste = -1, bewegt = 0; for (i = 0; i < erg[0].length; i++) { if (erg[0][i] !== erg[1][i]) { anders++; if (erste < 0) { erste = i; } } if (i % 4 === 0 && erg[0][i] !== T.d[i]) { bewegt++; } } pruefe(name + ': beide Wege gleich nach ' + n + ' Schritten', anders === 0, anders + ' Unterschiede' + (erste >= 0 ? ', zuerst bei ' + (erste / 4 % b | 0) + '/' + (erste / 4 / b | 0) : '') + ', ' + bewegt + ' Körnchen verändert'); wert('ms je Schritt ' + name, zeit.map(function (z) { return +z.toFixed(1); }));
    }
});
