/* MatschLAB - kern.js: name space, version, settings, events, places on the screen, errors. Everything on the screen is measured in units:
   the picture is always 1000 high; the tank (field) in the middle is 1250 x 1000 field units, shown 1077.5 x 862 units large. */
var suche = new URLSearchParams(location.search);
export const ML = {
    VERSION: '1.0.1',
    frage: function (n) { return suche.get(n); },
    test: suche.has('test'),
    fehler: [],
    einst: { geraeusche: true, musik: true, stimme: true, qualitaet: 'auto' },
    masse: { b: 1432, h: 1000, px: 1, fx: 177, fy: 118, fb: 1077.5, fh: 862, u: 0.862 }
};
window.ML = ML;
var hoerer = {};
ML.an = function (was, fn) { (hoerer[was] = hoerer[was] || []).push(fn); };
ML.melde = function (was, a, b, c) { (hoerer[was] || []).forEach(function (fn) { fn(a, b, c); }); };
ML.klemm = function (x, a, b) { return Math.max(a, Math.min(b, x)); };
ML.misch = function (a, b, t) { return a + (b - a) * t; };
ML.waehle = function (l) { return l[Math.floor(Math.random() * l.length)]; };
ML.weich = function (a, b, x) { var t = ML.klemm((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---- settings and progress: own keys, small; big things go to IndexedDB (speicher.js)
ML.lies = function (k, sonst) { try { var t = localStorage.getItem('matschlab-' + k); return t == null ? sonst : JSON.parse(t); } catch (e) { return sonst; } };
ML.merke = function (k, v) { try { localStorage.setItem('matschlab-' + k, JSON.stringify(v)); } catch (e) { /* full or forbidden: goes on without */ } };
Object.assign(ML.einst, ML.lies('einst', {}));
ML.einstMerken = function () { ML.merke('einst', ML.einst); };

function fehler(t) {
    t = String(t).slice(0, 900); if (ML.fehler.length < 30) { ML.fehler.push(t); }
    if (ML.frage('zeig') || ML.test) { var d = document.getElementById('fehler') || document.body.appendChild(Object.assign(document.createElement('pre'), { id: 'fehler' })); d.textContent = ML.fehler.join('\n\n'); }
}
ML.fehlerMelden = fehler;
window.addEventListener('error', function (e) { fehler((e.message || e) + ' ' + (e.filename || '').split('/').pop() + ':' + e.lineno + '\n' + (e.error && e.error.stack || '')); });
window.addEventListener('unhandledrejection', function (e) { fehler('Zusage: ' + (e.reason && (e.reason.stack || e.reason.message) || e.reason)); });

/* Where is what: called on every change of size */
ML.vermesse = function (breite, hoehe) {
    var m = ML.masse; m.px = hoehe / 1000; m.b = Math.max(1290, breite / m.px);
    if (breite / m.px < 1290) { m.px = breite / 1290; m.oben = (hoehe / m.px - 1000) / 2; m.h = hoehe / m.px; } else { m.oben = 0; m.h = 1000; }
    m.fh = Math.min(862, (m.b - 2 * 140) / 1.25); m.fb = m.fh * 1.25; m.fx = (m.b - m.fb) / 2; m.fy = m.oben + 118 + (862 - m.fh) / 2; m.u = m.fh / 1000;
    m.rand = Math.min(200, m.fx - 28);          // width of a shelf at the side
    return m;
};
ML.zuFeld = function (x, y) { var m = ML.masse; return [(x - m.fx) / m.u, (y - m.fy) / m.u]; };
ML.vonFeld = function (x, y) { var m = ML.masse; return [m.fx + x * m.u, m.fy + y * m.u]; };
