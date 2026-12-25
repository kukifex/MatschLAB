/* MatschLAB - bau.js: builds a field for a scene. Coordinates: 1250 wide, 1000 high, whatever the fineness; y grows downwards. */
import { S } from './stoffe.js';
export const FB = 1250, FH = 1000;

export function baustelle(b, h) {
    var d = new Uint8Array(b * h * 4), k = h / FH, zahl = 7, T = {};
    function zuf() { zahl = (zahl * 16807) % 2147483647; return zahl / 2147483647; }
    T.zuf = zuf; T.d = d; T.b = b; T.h = h; T.keim = function (n) { zahl = n * 7919 + 13; };
    function setze(x, y, m, nur, farbe, leben) {
        if (x < 0 || y < 0 || x >= b || y >= h) { return; }
        var i = (y * b + x) * 4;
        if (nur != null && d[i] !== nur) { return; }
        d[i] = m; d[i + 1] = (farbe != null ? farbe : (zuf() * 16) | 0) | (zuf() < 0.5 ? 16 : 0) | (d[i + 1] & 64); d[i + 2] = leben || 0; d[i + 3] = 0;
    }
    function id(m) { if (!(m in S)) { throw new Error('Stoff ' + m); } return S[m]; }
    // o: { nur: only into this material, farbe: shade, dichte: 0..1, leben }
    T.feld = function (fn, m, o) {          // fn(x, y) in field units -> true
        o = o || {}; var mi = id(m), nur = o.nur ? id(o.nur) : null, r = o.rahmen || [0, 0, FB, FH];
        for (var y = Math.max(0, Math.floor(r[1] * k)); y < Math.min(h, Math.ceil(r[3] * k)); y++) { for (var x = Math.max(0, Math.floor(r[0] * k)); x < Math.min(b, Math.ceil(r[2] * k)); x++) {
            if (fn((x + 0.5) / k, (y + 0.5) / k) && (o.dichte == null || zuf() < o.dichte)) { setze(x, y, mi, nur, o.farbe, o.leben); }
        } }
        return T;
    };
    T.kasten = function (x0, y0, x1, y1, m, o) { return T.feld(function (x, y) { return x >= x0 && x < x1 && y >= y0 && y < y1; }, m, Object.assign({ rahmen: [x0, y0, x1, y1] }, o)); };
    T.kreis = function (cx, cy, r, m, o) { return T.oval(cx, cy, r, r, m, o); };
    T.oval = function (cx, cy, rx, ry, m, o) { return T.feld(function (x, y) { x = (x - cx) / rx; y = (y - cy) / ry; return x * x + y * y <= 1; }, m, Object.assign({ rahmen: [cx - rx, cy - ry, cx + rx, cy + ry] }, o)); };
    T.strich = function (p, r, m, o) {      // p = [x0, y0, x1, y1, ...], r radius or [first, last]
        for (var i = 0; i + 3 < p.length; i += 2) {
            (function (x0, y0, x1, y1, r0, r1) {
                var ax = x1 - x0, ay = y1 - y0, l = ax * ax + ay * ay || 1, R = Math.max(r0, r1);
                T.feld(function (x, y) { var t = Math.max(0, Math.min(1, ((x - x0) * ax + (y - y0) * ay) / l)), dx = x - x0 - ax * t, dy = y - y0 - ay * t, q = r0 + (r1 - r0) * t; return dx * dx + dy * dy <= q * q; }, m,
                    Object.assign({ rahmen: [Math.min(x0, x1) - R, Math.min(y0, y1) - R, Math.max(x0, x1) + R, Math.max(y0, y1) + R] }, o));
            })(p[i], p[i + 1], p[i + 2], p[i + 3], r.length ? r[0] + (r[1] - r[0]) * i / (p.length - 2) : r, r.length ? r[0] + (r[1] - r[0]) * (i + 2) / (p.length - 2) : r);
        }
        return T;
    };
    T.vieleck = function (p, m, o) {
        var xs = p.filter(function (v, i) { return !(i & 1); }), ys = p.filter(function (v, i) { return i & 1; }), n = xs.length;
        return T.feld(function (x, y) { var drin = false; for (var i = 0, j = n - 1; i < n; j = i++) { if ((ys[i] > y) !== (ys[j] > y) && x < (xs[j] - xs[i]) * (y - ys[i]) / (ys[j] - ys[i]) + xs[i]) { drin = !drin; } } return drin; }, m,
            Object.assign({ rahmen: [Math.min.apply(null, xs), Math.min.apply(null, ys), Math.max.apply(null, xs), Math.max.apply(null, ys)] }, o));
    };
    // ground up to a height line hoch(x)
    T.boden = function (hoch, m, o) { return T.feld(function (x, y) { return y >= hoch(x); }, m, o); };
    T.weg = function (cx, cy, rx, ry) { return T.oval(cx, cy, rx, ry, 'LUFT', { farbe: 0 }); };
    T.tor = function (cx, unten, rx, ry, m) { return T.feld(function (x, y) { var a = (x - cx) / rx, b = (y - unten) / ry; return y <= unten && (a * a + b * b <= 1 || Math.abs(a) <= 1 && y > unten - ry * 0.4); }, m || 'LUFT', { rahmen: [cx - rx, unten - ry, cx + rx, unten] }); };
    T.sieb = function (x0, y0, x1, y1, dicke) {      // marks places, does not fill them
        for (var y = Math.round(y0 * k); y < y1 * k; y++) { for (var x = Math.round(x0 * k); x < x1 * k; x++) { if (x >= 0 && y >= 0 && x < b && y < h) { d[(y * b + x) * 4 + 1] |= 64; } } }
        return T;
    };
    return T;
}
// soft hills: sum of sines, always the same for the same number
export function huegel(mitte, hub, keim) {
    return function (x) { return mitte + hub * (Math.sin(x * 0.0061 + keim) * 0.5 + Math.sin(x * 0.0137 + keim * 2.3) * 0.32 + Math.sin(x * 0.031 + keim * 5.1) * 0.12); };
}
