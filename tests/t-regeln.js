/* amounts, symmetry, every reaction. teil=mengen | reaktionen */
import { ML } from '../js/kern.js';
import { S, STOFFE, REAKTIONEN, ART } from '../js/stoffe.js';
import { SP } from '../js/spiel.js';
import { F } from '../js/feld.js';
import { pruefe, wert, los, bild } from './hilfe.js';
async function rechne(sek) { for (var i = 0; i < sek * 30; i++) { F.rechne(1 / 30, 400, false); if (i % 4 === 3) { await F.motor.fertig(); } } await F.motor.fertig(); }
async function zaehle() { var d = await F.motor.feldLesen(), z = {}; for (var i = 0; i < d.length; i += 4) { z[d[i]] = (z[d[i]] || 0) + 1; } z.d = d; return z; }
const TEILE = {
    mengen: async function () {
        // water in a closed basin, two minutes of a real day are 14,400 steps; here 20 s
        F.fuelle(function (T) { T.kasten(300, 500, 320, 1000, 'STEIN').kasten(900, 500, 920, 1000, 'STEIN').kasten(320, 700, 900, 1000, 'WASSER').kasten(400, 420, 700, 640, 'WASSER'); }); var a = await zaehle(); await rechne(14); var b = await zaehle(); pruefe('Wasser im Becken bleibt gleich', a[S.WASSER] === b[S.WASSER], a[S.WASSER] + ' -> ' + b[S.WASSER]); pruefe('Stein bleibt gleich', a[S.STEIN] === b[S.STEIN]);
        var hoch = []; for (var x = Math.round(F.b * 0.27); x < F.b * 0.71; x += 6) { for (var y = 0; y < F.h && b.d[(y * F.b + x) * 4] !== S.WASSER; y++) { /* down to the surface */ } hoch.push(F.h - y); } pruefe('die Oberfläche ist eben', Math.max.apply(null, hoch) - Math.min.apply(null, hoch) <= 3, Math.min.apply(null, hoch) + ' bis ' + Math.max.apply(null, hoch) + ' Körnchen hoch');
        // sand falls straight: left and right alike
        F.fuelle(function (T) { T.kasten(600, 100, 650, 500, 'SAND'); }); a = await zaehle(); await rechne(9); b = await zaehle(); var li = 0, re = 0, mitte = F.b / 2; for (var i = 0; i < b.d.length; i += 4) { if (b.d[i] === S.SAND) { if ((i / 4) % F.b < mitte) { li++; } else { re++; } } } pruefe('Sand bleibt gleich viel', a[S.SAND] === b[S.SAND], b[S.SAND]); pruefe('keine Richtung bevorzugt (Sand)', Math.abs(li - re) / (li + re) < 0.06, li + ' links, ' + re + ' rechts');
        F.fuelle(function (T) { T.kasten(600, 600, 650, 1000, 'WASSER'); }); await rechne(1.2); b = await zaehle(); li = re = 0; for (i = 0; i < b.d.length; i += 4) { if (b.d[i] === S.WASSER) { if ((i / 4) % F.b < mitte) { li++; } else { re++; } } } pruefe('keine Richtung bevorzugt (Wasser)', Math.abs(li - re) / (li + re) < 0.12, li + ' links, ' + re + ' rechts');
        // everything that is poured stays, nothing else reacts
        F.fuelle(function (T) { T.kasten(100, 100, 300, 300, 'KIES').kasten(400, 100, 600, 300, 'ERDE').kasten(700, 100, 900, 300, 'SPAENE').kasten(1000, 100, 1200, 300, 'SCHLEIM'); }); a = await zaehle(); await rechne(6); b = await zaehle(); ['KIES', 'ERDE', 'SPAENE', 'SCHLEIM'].forEach(function (k) { pruefe(STOFFE[S[k]].name + ' bleibt gleich viel', a[S[k]] === b[S[k]], b[S[k]]); });
        // mud: one water + one earth = two mud; steam comes back as rain
        F.fuelle(function (T) { T.kasten(300, 800, 900, 1000, 'DAMPF', { leben: 20 }); }); a = await zaehle(); await rechne(26); b = await zaehle(); var su = (b[S.DAMPF] || 0) + (b[S.WOLKE] || 0) + (b[S.WASSER] || 0); pruefe('Dampf, Wolke und Regen: nichts geht verloren', su === a[S.DAMPF], a[S.DAMPF] + ' -> Dampf ' + (b[S.DAMPF] || 0) + ', Wolke ' + (b[S.WOLKE] || 0) + ', Wasser ' + (b[S.WASSER] || 0)); pruefe('es regnet wirklich', b[S.WASSER] > 100);
    },
    reaktionen: async function () {
        // 54 little chambers, one for every reaction of the table, all at the same time
        var l = REAKTIONEN.filter(function (r) { return r[5] > 0; }), sp = 9, b = 1250 / sp, h = 1000 / Math.ceil(l.length / sp);
        F.fuelle(function (T) { l.forEach(function (r, i) { var x = (i % sp) * b, y = Math.floor(i / sp) * h, fa = STOFFE[S[r[1]]].art, fb = STOFFE[S[r[2]]].art, oben = fa === ART.fest || fa === ART.gas && fb !== ART.gas ? 2 : 1, A = r[oben], B = r[3 - oben]; if (STOFFE[S[A]].dichte < STOFFE[S[B]].dichte && STOFFE[S[A]].art !== ART.gas) { /* lighter one below comes up by itself */ var q = A; A = B; B = q; } T.kasten(x, y, x + b, y + h, 'WAND'); T.kasten(x + 8, y + 8, x + b - 8, y + h - 8, 'LUFT', { farbe: 0 }); var u = y + h - 8; T.kasten(x + 8, u - 58, x + b - 8, u, B, { leben: 90 }); T.kasten(x + 20, u - 100, x + b - 20, u - 58, A, { leben: 90 }); T.feld(function (px, py) { return true; }, A, { rahmen: [x + 24, u - 58, x + b - 24, u - 26], dichte: 0.4, leben: 90 }); }); });
        await bild('reaktionen-0'); var gesehen = {}, sek = 0; for (var k = 0; k < 7; k++) { await rechne(k < 3 ? 0.7 : 2.4); var d = await F.motor.feldLesen(); for (var y = 0; y < F.h; y++) { for (var x = 0; x < F.b; x++) { var m = d[(y * F.b + x) * 4 + 3] & 127, i = Math.floor(y / F.h * 1000 / h) * sp + Math.floor(x / F.b * sp); if (m && l[i] && l[i][0] === m) { gesehen[m] = (gesehen[m] || 0) + 1; } } } if (k === 1 || k === 4) { await bild('reaktionen-' + k); } }
        l.forEach(function (r) { pruefe('Reaktion ' + r[0] + ': ' + STOFFE[S[r[1]]].name + ' + ' + STOFFE[S[r[2]]].name, gesehen[r[0]] > 0, gesehen[r[0]] || 0); }); wert('Reaktionen in der Tabelle', l.length);
    }
};
los(async function () { await SP.starte(); BED.start = false; SP.szene = null; TIERE.hamster = null; F.tempo = 1; F.tag = 1; await TEILE[ML.frage('teil') || 'mengen'](); });
