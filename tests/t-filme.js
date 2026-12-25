/* Makes the films of the laboratory book with the real renderer: every reaction in a chamber of its own, ten pictures in a row.
   teil=0..2 (25 chambers each). Sent as filme-<teil>.png: one row per reaction, 10 x 120 x 90 px. tools/Build-Filme.py puts them together. */
import { ML } from '../js/kern.js';
import { S, STOFFE, REAKTIONEN, ART } from '../js/stoffe.js';
import { SP } from '../js/spiel.js';
import { F, LUFT, FLUESSIG, PULVER } from '../js/feld.js';
import { los, wert, atme } from './hilfe.js';
const SPA = 5, B = 250, H = 200, FB = 120, FHO = 90, ZEITEN = [0.25, 0.55, 0.9, 1.3, 1.8, 2.4, 3.1, 4, 5.2, 7];
los(async function () {
    await SP.starte(); var l = REAKTIONEN.filter(function (r) { return r[1] && r[2] && r[0] !== 60; }).slice(+(ML.frage('teil') || 0) * 25, +(ML.frage('teil') || 0) * 25 + 25), a = document.createElement('canvas'), x = a.getContext('2d'); a.width = FB * 10; a.height = FHO * l.length;
    SP.lade('leer', true); BED.start = false; TIERE.hamster = null; SP.szene = null; SP.blende = 0; F.tag = SP.tagZiel = 1; var h = document.createElement('canvas'); h.width = 640; h.height = 480; var c = h.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 480); g.addColorStop(0, '#a4dcff'); g.addColorStop(1, '#f2fbff'); c.fillStyle = g; c.fillRect(0, 0, 640, 480); F.laborSetzen({ bild: h, fenster: [0, 0, 1, 1] });
    var k = l.map(function (r, i) {
        var fa = STOFFE[S[r[1]]].art, fb = STOFFE[S[r[2]]].art, o = { x: i % SPA * B, y: Math.floor(i / SPA) * H, oben: r[1], unten: r[2] }; if (fa === ART.fest && fb !== ART.fest || fb === ART.gas && fa !== ART.gas || r[0] === 36) { o.oben = r[2]; o.unten = r[1]; } if (r[0] === 36 || r[0] === 47) { o.oben = r[1]; o.unten = r[2]; o.wolke = true; }
        o.gas = STOFFE[S[o.oben]].art === ART.gas && !o.wolke && o.oben !== 'FUNKE'; o.nr = r[0]; o.fest = STOFFE[S[o.unten]].art === ART.fest; return o;
    });
    F.fuelle(function (T) { k.forEach(function (o) { T.kasten(o.x, o.y, o.x + B, o.y + H, 'WAND'); T.kasten(o.x + 5, o.y + 15, o.x + B - 5, o.y + H - 5, 'LUFT', { farbe: 0 }); var u = o.y + H - 5; if (o.wolke) { T.oval(o.x + 125, o.y + 40, 84, 24, o.unten, { leben: 250 }); } else if (o.gas && o.fest) { T.kasten(o.x + 55, u - 128, o.x + 195, u - 92, o.unten); } else if (o.fest) { T.oval(o.x + 125, u, 92, 66, o.unten, { nur: 'LUFT', leben: 60 }); } else { T.kasten(o.x + 5, u - (STOFFE[S[o.unten]].art === ART.fluss ? 58 : 46), o.x + B - 5, u, o.unten, { leben: 90 }); if (STOFFE[S[o.unten]].art === ART.pulver) { T.oval(o.x + 125, u - 40, 80, 34, o.unten); } } }); });
    var t = 0, n = 0; for (var f = 0; f < 10; f++) {
        while (t < ZEITEN[f]) { k.forEach(function (o) { if (t < (o.oben === 'SAMEN' ? 0.7 : 3) && n % 2 === 0) { var fest = STOFFE[S[o.unten]].art === ART.fest, y = o.gas ? o.y + H - 26 : o.wolke ? o.y + 38 :  o.y + 34, d = { FUNKE: 0.45, GLUEH: 0.03, SAMEN: o.nr === 13 || o.nr === 22 ? 0.4 : 0.05 }[o.oben] || 0.4; if (o.nr === 29 && n === 40) { [-46, 4, 50].forEach(function (q) { F.oval(o.x + 125 + q, o.y + 104, 5, 5, 'SPORE', LUFT); }); } if (STOFFE[S[o.oben]].art === ART.fest) { if (n === 0) { F.oval(o.x + 125, o.y + 110, 62, 26, o.oben, LUFT + FLUESSIG, { leben: 30 }); } } else { F.oval(o.x + 125 + Math.sin(t * 6) * 18, y, 15, 10, o.oben, LUFT, { dichte: d }); } } }); SP.takt(1 / 30, false); t += 1 / 30; n++; if (n % 5 === 0) { await F.motor.fertig(); await atme(); } }
        for (var i = 0; i < 4; i++) { F.rechne(0, 0, true); } var v = await F.foto(), m = ML.masse, q = v.height / m.h * m.u; l.forEach(function (r, i) { var o = k[i], sx = m.fx * v.height / m.h + (o.x + 7) * q, sy = m.fy * v.height / m.h + (o.y + 18) * q; x.drawImage(v, sx, sy, (B - 14) * q, (B - 14) * 0.75 * q, f * FB, i * FHO, FB, FHO); });
    }
    var blob = await new Promise(function (ok) { a.toBlob(ok, 'image/png'); }); await fetch('/_bild/filme-' + (ML.frage('teil') || 0) + '.png', { method: 'POST', body: blob }); wert('nummern', l.map(function (r) { return r[0]; }));
});
