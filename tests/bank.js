/* developer bench: one field, n steps, picture(s) sent to the test server.  bank.html?weg=webgl2&was=schau&n=400&b=480&bild=name&stufen=4 */
import { ML } from '../js/kern.js';
import { tabellen, S } from '../js/stoffe.js';
import { baueMotor, plan } from '../js/motor.js';
import { baustelle, huegel } from '../js/bau.js';
import { zeichneLabor } from '../js/labor.js';
const f = ML.frage, B = +(f('b') || 480), H = B * 0.8, sw = +(f('sw') || 1194), sh = +(f('sh') || 834);
export function schau(T) {
    var hu = huegel(800, 70, 1.4);
    T.boden(hu, 'ERDE'); T.boden(function (x) { return hu(x) + 60; }, 'STEIN'); T.kasten(0, 960, 1250, 1000, 'STEIN');
    T.weg(560, 830, 190, 130); T.oval(560, 850, 196, 140, 'SAND'); T.weg(560, 815, 176, 128); T.feld(function (x, y) { return y > 745; }, 'WASSER', { nur: 'LUFT', rahmen: [390, 740, 740, 960] });
    T.vieleck([900, 860, 1000, 520, 1080, 520, 1190, 860], 'STEIN'); T.vieleck([985, 860, 1015, 540, 1065, 540, 1095, 860], 'LAVA'); T.kreis(1040, 500, 26, 'LAVA'); T.strich([1062, 530, 1120, 640, 1160, 760], [9, 14], 'LAVA');
    T.kasten(60, 560, 260, 590, 'HOLZ'); T.kasten(80, 590, 104, 800, 'HOLZ'); T.kasten(210, 590, 234, 800, 'HOLZ'); T.vieleck([70, 560, 160, 470, 250, 560], 'EIS'); T.kasten(270, 680, 380, 700, 'GLAS');
    T.vieleck([820, 830, 850, 730, 880, 830], 'SCHNEE'); T.kreis(330, 640, 30, 'GLITZER'); T.oval(160, 90, 130, 45, 'WOLKE', { leben: 60, dichte: 0.8 }); T.kasten(420, 200, 600, 214, 'HOLZ'); T.oval(510, 180, 70, 24, 'SCHLEIM'); T.kreis(700, 300, 60, 'GLUEH', { dichte: 0.02 }); T.kasten(1100, 200, 1230, 220, 'BUNTGLAS'); T.oval(1165, 178, 44, 24, 'KIES');
    return T;
}
const WAS = {
    schau: schau,
    haufen: function (T) { return T.kasten(500, 100, 750, 400, 'SAND').kasten(100, 700, 400, 950, 'WASSER').kasten(850, 700, 1200, 950, 'LAVA'); },
    damm: function (T) { return T.kasten(100, 600, 400, 1000, 'WASSER'); },
    sandturm: function (T) { return T.kasten(550, 500, 700, 1000, 'SAND'); },
    lavaturm: function (T) { return T.kasten(550, 600, 700, 1000, 'LAVA'); },
    atlas: function (T) { Object.keys(S).forEach(function (k, i) { if (i < 2) { return; } T.kasten((i % 10) * 125, Math.floor(i / 10) * 125, (i % 10) * 125 + 125, Math.floor(i / 10) * 125 + 125, k, { leben: 60 }); }); return T; },
    alles: function (T) { var i = 0; Object.keys(S).forEach(function (k) { if (k === 'LUFT' || k === 'WAND') { return; } T.kasten(20 + (i % 10) * 122, 60 + Math.floor(i / 10) * 140, 20 + (i % 10) * 122 + 104, 60 + Math.floor(i / 10) * 140 + 110, k, { leben: 40 }); i++; }); return T; }
};
async function los() {
    var erg = { fertig: true, fehler: ML.fehler }, c = document.getElementById('feld'), dpr = +(f('dpr') || 1);
    c.width = sw * dpr; c.height = sh * dpr; c.style.width = sw + 'px';
    var m = ML.vermesse(sw, sh), motor = await baueMotor(c, { b: B, h: H, weg: f('weg') || 'webgl2', tabellen: tabellen(H * 0.625), behalten: true, ohneLeinwand: !f('echt') }); c = motor.leinwand;
    erg.weg = motor.art; erg.hinweis = motor.hinweis;
    var L = zeichneLabor(c.width, c.height, m);
    if (f('was') === 'atlas') { var gx = L.bild.getContext('2d'); gx.setTransform(1, 0, 0, 1, 0, 0); gx.fillStyle = '#b9c4e6'; gx.fillRect(0, 0, c.width, c.height); m.fx = 0; m.fy = 0; m.fb = 1250; m.fh = 1000; }
    motor.labor(L.bild);
    motor.feldSetzen(WAS[f('was') || 'schau'](baustelle(B, H)).d);
    var ui = new Uint32Array(16), uf = new Float32Array(48), n = +(f('n') || 200), stufen = +(f('stufen') || 1), je = Math.round(n / stufen), px = c.height / m.h;
    ui[13] = +(f('wecker') || 0); ui[1] = B; ui[2] = H; ui[6] = H * 0.22; var sps = H * 0.625; function p(r) { return Math.min(16777215, 16777216 * r / sps); } ui[7] = p(150 * H / 384); ui[8] = p(4); ui[9] = 4 * H / 384; ui[10] = 30 * H / 384;
    var tag = f('tag') == null ? 0.8 : +f('tag'); uf.set([1, tag, 0.9, c.width, c.height, m.fx * px, m.fy * px, B / (m.fb * px), 1, 1, 0, 0].concat(L.fenster, [1, 0.6, 0.3, 0, 1, 1, 1, 0]));
    erg.msStart = performance.now(); var t0 = performance.now(), schritt = 0;
    for (var s = 0; s < stufen; s++) {
        for (var i = 0; i < je; i += 4) {
            var l = plan(schritt, 4, B); schritt += 4; uf[0] = schritt / sps;
            motor.bild({ ui: ui, uf: uf, schritte: l, anzahl: 0, zeigen: false, karte: false });
        }
        if (s === 0) { await motor.fertig(); erg.msJeSchritt = (performance.now() - t0) / je; }
        if (f('profil')) {
            var pd = await motor.feldLesen(), zeile = []; erg.profil = erg.profil || [];
            for (var px0 = 0; px0 < 16; px0++) { var hs = 0; for (var xx = 0; xx < B / 16; xx++) { for (var yy = 0; yy < H; yy++) { if (pd[(yy * B + px0 * B / 16 + xx) * 4]) { hs++; } } } zeile.push(Math.round(hs / (B / 16))); }
            erg.profil.push(((s + 1) * je / sps).toFixed(1) + 's: ' + zeile.join(' '));
        }
        if (f('bild')) {
            for (var q = 0; q < 3; q++) { motor.bild({ ui: ui, uf: uf, schritte: [], anzahl: 0, zeigen: true, licht: 24 }); }
            var t1 = performance.now(), fo = await motor.foto({ ui: ui, uf: uf, licht: 3 }); erg.msBild = performance.now() - t1;
            var blob = await new Promise(function (ok) { fo.toBlob(ok, f('art') ? 'image/' + f('art') : 'image/png', 0.9); });
            await fetch('/_bild/' + f('bild') + (stufen > 1 ? '-' + s : '') + '.' + (f('art') || 'png'), { method: 'POST', body: blob });
        }
    }
    var d = await motor.feldLesen(), z = {}, su = 5381; for (i = 0; i < d.length; i += 4) { z[d[i]] = (z[d[i]] || 0) + 1; su = (su * 33 + d[i] * 7 + (d[i + 1] & 223) * 3 + d[i + 2]) >>> 0; }
    erg.summe = su; erg.stoffe = {}; Object.keys(S).forEach(function (k) { if (z[S[k]] && S[k] > 0) { erg.stoffe[k] = z[S[k]]; } }); erg.gpu = motor.fehler;
    return erg;
}
los().catch(function (e) { return { fertig: true, abbruch: String(e.stack || e), fehler: ML.fehler }; }).then(function (e) { return fetch('/_bericht', { method: 'POST', body: JSON.stringify(e) }); });
