/* MatschLAB - saetze.js: every sentence the game can say. tools/stimme makes the clips from this list, tests/t-stimme.js checks that none is missing.
   Texts in STIMME.sag('...') are read from the source, composed ones are listed here. */
import { NAME } from './bedienung.js';
import { REAKTIONEN } from './stoffe.js';
import { SPRUECHE } from './zauber.js';
import { SZENEN } from './szenen.js';
import { BUCH } from './buch.js';
import { LOB } from './spiel.js';
export async function alleSaetze() {
    var l = LOB.concat(Object.keys(NAME).map(function (k) { return NAME[k]; }), REAKTIONEN.map(function (r) { return r[6]; }), SPRUECHE.map(function (z) { return z[2]; }), SZENEN.map(function (s) { return s.name + '!'; }), SZENEN.map(function (s) { return s.satz; }), BUCH.liste.map(function (e) { return BUCH.tipp(e); }));
    for (var d of ['spiel', 'eltern', 'tiere', 'dinge', 'zauber']) { var t = await (await fetch('js/' + d + '.js')).text(); (t.match(/STIMME\.sag\([^;]*?\)(?=;|\)| )/g) || []).forEach(function (a) { (a.match(/'([^'\\]*[.!?])'/g) || []).forEach(function (s) { l.push(s.slice(1, -1)); }); }); }
    var da = {}; return l.filter(function (s) { if (!s || da[s]) { return false; } return da[s] = true; });
}
