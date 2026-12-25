/* MatschLAB - nutzung-app.js: what is counted on this device (js/nutzung.js, the same file in all kukifex apps; one year, nothing is sent).
     aktiv     schirm start | szenen | buch | zuschauen     szene <id>      (time)
     ereignis  szene <id> 'geöffnet', 'Wunsch erfüllt'    reaktion <number> 'entdeckt'    zusammen z-<spell> 'zusammen entdeckt'
               foto <scene> 'gespeichert'    werkzeug <tool> 'benutzt' */
import { ML } from './kern.js';
import { SP } from './spiel.js';
import { SZENEN } from './szenen.js';
import { REAKTIONEN, STOFFE, S } from './stoffe.js';
import { SPRUECHE } from './zauber.js';
import { NAME } from './bedienung.js';
import { F } from './feld.js';
var N = window.NUTZUNG, SCHIRM = { start: 'Startbild', szenen: 'Szenenregal', buch: 'Laborbuch', zuschauen: 'Zuschauen' };
function st(k) { return k ? STOFFE[S[k]].name : ''; }
export function name(art, was) {
    if (art === 'schirm') { return SCHIRM[was] || was; } if (art === 'szene' || art === 'foto') { return SZENEN.finde(was).name; } if (art === 'werkzeug') { return NAME[was] || was; }
    if (art === 'zusammen') { var z = SPRUECHE.filter(function (q) { return 'z-' + q[0] === was; })[0]; return z ? z[1] : was; } if (art === 'reaktion') { var r = REAKTIONEN.filter(function (q) { return String(q[0]) === String(was); })[0]; return r ? (r[1] && r[2] ? st(r[1]) + ' + ' + st(r[2]) : r[6]) : was; } return was;
}
if (N) {
    N.start('MatschLAB', { farbe: '#7a4ad8', name: name, arten: { schirm: 'Bildschirm', szene: 'Szene', reaktion: 'Reaktion', zusammen: 'Zusammen', foto: 'Foto', werkzeug: 'Werkzeug' }, bericht: function () { return { entdeckt: SP.entdeckt, wuensche: SP.geschafft, einstellungen: ML.einst, weg: F.motor && F.motor.art, feld: F.b, stufe: SP.stufe, gemessenMs: SP.gemessen || null }; } });
    SP.nutze = function (art, was, erg) { try { if (art === 'schirm') { N.aktiv(art, was, name(art, was)); } else { N.ereignis(art, was, erg || 'benutzt', name(art, was)); } } catch (e) { /* statistics never break the game */ } };
    SP.nutzeSzene = function () { try { if (SP.szene) { N.aktiv('szene', SP.szene.id, SP.szene.name); } } catch (e) { /* as above */ } };
}
