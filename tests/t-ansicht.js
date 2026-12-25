/* pictures of any moment:  index.html?test=1&testname=ansicht&demo=garten&zeit=0,2,5&name=garten[&teil=x,y,b,h,zoom][&tu=JavaScript] */
import { ML } from '../js/kern.js';
import { SP } from '../js/spiel.js';
import { lauf, bild, los, wert, atme } from './hilfe.js';
los(async function () {
    await SP.starte(); var z = (ML.frage('zeit') || '0').split(',').map(Number), n = ML.frage('name') || ML.frage('demo') || 'start', t = 0, teil = ML.frage('teil'); if (ML.frage('tag')) { F.tag = SP.tagZiel = +ML.frage('tag'); } if (ML.frage('tu')) { await new Function('SP', 'F', 'BED', 'TIERE', 'ZAUBER', 'DINGE', 'lauf', 'return (async function () {' + ML.frage('tu') + '})()')(SP, F, BED, TIERE, ZAUBER, DINGE, lauf); }
    for (var i = 0; i < z.length; i++) { await lauf(z[i] - t); t = z[i]; await bild(n + (z.length > 1 ? '-' + i : ''), teil ? teil.split(',').map(Number) : null); } wert('weg', F.motor.art); wert('start', performance.now());
});
