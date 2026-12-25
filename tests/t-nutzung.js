/* statistics: what the game books, and the parents' view with data in it */
import { ML } from '../js/kern.js';
import { SP } from '../js/spiel.js';
import { pruefe, lauf, los } from './hilfe.js';
import { name } from '../js/nutzung-app.js';
los(async function () {
    await SP.starte(); SP.lade('garten', true); SP.beruehrt = true; SP.entdecke('1', 1, 1, 'Super!'); SP.zaubere('wal', 600, 500, 'FISCH', 'WASSER'); await lauf(0.3); var b = await NUTZUNG.bericht(), t = JSON.stringify(b); ['szene:garten', 'reaktion:1', 'zusammen:z-wal', 'geöffnet', 'zusammen entdeckt'].forEach(function (k) { pruefe('gezählt: ' + k, t.indexOf(k) >= 0); }); pruefe('Bericht enthält den Spielstand', t.indexOf('entdeckt') > 0 && /matschlab|MatschLAB/.test(t)); pruefe('Namen lesbar', name('reaktion', '1') === 'Lava + Wasser' && name('zusammen', 'z-wal') === 'Wal', name('reaktion', '1'));
    NUTZUNG.ansicht(true); await new Promise(function (ok) { setTimeout(ok, 400); }); pruefe('Ansicht öffnet sich', !!document.querySelector('.nz-gross')); pruefe('sie zeigt die Daten', /Garten/.test(document.querySelector('.nz-gross').textContent)); ML.melde('eltern'); await new Promise(function (ok) { setTimeout(ok, 300); }); pruefe('Elternblatt füllt sich', !document.getElementById('eltern').hidden && document.getElementById('e-technik').textContent.length > 8, document.getElementById('e-technik').textContent);
});
