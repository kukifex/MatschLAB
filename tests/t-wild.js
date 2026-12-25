/* wild fingers and endurance. teil=wild: many fingers everywhere, buttons too | acht: eight fingers pour for two minutes, step times | dauer: all scenes run on, memory | last: drawing load of one picture */
import { ML } from '../js/kern.js';
import { S } from '../js/stoffe.js';
import { SP } from '../js/spiel.js';
import { SZENEN } from '../js/szenen.js';
import { GRUPPEN } from '../js/bedienung.js';
import { pruefe, lauf, los, wert, feldpunkt, bild } from './hilfe.js';
var z = 12345; function zuf() { z = z * 16807 % 2147483647; return z / 2147483647; }
function speicher() { return performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : 0; }
const TEIL = {
    wild: async function () {
        var sek = +(ML.frage('sek') || 60), n = 0, tafeln = 0; await lauf(sek, function () {
            for (var k = 0; k < 3; k++) { var id = 1 + Math.floor(zuf() * 10), x = zuf() * ML.masse.b, y = zuf() * ML.masse.h, r = zuf(); if (r < 0.34) { SP.runter(id, x, y, zuf() < 0.06); n++; } else if (r < 0.8) { SP.zieh(id, x, y); } else { SP.hoch(id); } if (BED.tafel) { tafeln++; } } if (zuf() < 0.02) { BED.male(); }
        }); for (var i = 0; i < 12; i++) { SP.hoch(i); } await lauf(1.5); pruefe('wildes Tippen: ' + n + ' Berührungen ohne Fehler', !ML.fehler.length, tafeln + ' Bilder mit offener Tafel'); pruefe('kein Finger bleibt hängen', Object.keys(SP.finger).length === 0, Object.keys(SP.finger).join(' ')); pruefe('Listen bleiben klein', TIERE.fische.length <= 24 && TIERE.blasen.length <= 60 && TIERE.murmeln.length <= 14 && ZAUBER.wurf.length <= 60 && F.wartend() < 200, [TIERE.fische.length, TIERE.blasen.length, TIERE.murmeln.length, ZAUBER.wurf.length, F.wartend()].join(' ')); await bild('wild');
    },
    acht: async function () {
        var stoffe = ['SAND', 'WASSER', 'LAVA', 'SCHLEIM', 'ERDE', 'SCHNEE', 'GLITZER', 'LAUGE']; SP.lade('leer', true); F.fuelle(function () { }); await lauf(0.2); BED.seiten[0].wahl = 'SAND'; var i, sp = [], mass = []; for (i = 0; i < 8; i++) { var p = feldpunkt(80 + i * 155, 240); SP.runter(i + 1, p[0], p[1]); SP.finger[i + 1].stoff = stoffe[i]; }
        sp.push(speicher()); for (var m = 0; m < 12; m++) { var t0 = performance.now(), s0 = F.schritt; await lauf(10, function (t) { for (var i = 0; i < 8; i++) { var p = feldpunkt(80 + i * 155 + Math.sin(t * 2 + i) * 60, 240 + Math.cos(t * 1.7 + i) * 90); SP.zieh(i + 1, p[0], p[1]); } }); await F.motor.fertig(); mass.push(+((performance.now() - t0) / (F.schritt - s0)).toFixed(2)); }
        sp.push(speicher()); for (i = 1; i < 9; i++) { SP.hoch(i); } pruefe('acht Finger, zwei Minuten: kein Fehler', !ML.fehler.length); var d = await F.motor.feldLesen(), voll = 0, falsch = 0; for (i = 0; i < d.length; i += 4) { if (d[i]) { voll++; } if (d[i] > 72) { falsch++; } } pruefe('nichts läuft über, nur gültige Stoffe', !falsch, Math.round(voll / d.length * 400) + ' % voll'); pruefe('die Rechenzeit steigt nicht an', mass[11] < mass[1] * 2.6 + 2, mass.join(' ')); wert('ms je Schritt (Bild, Tiere und Auslesen eingerechnet)', mass); wert('Speicher MB', sp); await bild('acht');
    },
    dauer: async function () {
        var sek = +(ML.frage('sek') || 9), a = speicher(), l = SZENEN.slice(+(ML.frage('von') || 0), +(ML.frage('bis') || 12)); for (var s of l) { SP.lade(s.id, true); SP.beruehrt = true; await lauf(sek); var z = 0; for (var i = 2; i < SP.zahlen.length; i++) { z += SP.zahlen[i]; } pruefe(s.id + ' läuft von selbst weiter', s.id === 'leer' || z > 1000, z); } SP.zuschauenAn(); await lauf(sek * 2); pruefe('Zuschauen läuft', SP.zuschauen && !ML.fehler.length); var b = speicher(); pruefe('Speicher wächst nicht', b < a + 60, a + ' -> ' + b + ' MB');
    },
    last: async function () { SP.lade('garten', true); await lauf(1); var t0 = performance.now(); SP.takt(1 / 60, true); await F.motor.fertig(); wert('ein ganzes Bild ms (ohne Grafikkarte)', Math.round(performance.now() - t0)); wert('Durchläufe je Bild', F.motor.zaehl.zeichnen); t0 = performance.now(); for (var i = 0; i < 20; i++) { F.rechne(1 / 30, 8, false); } await F.motor.fertig(); wert('ms je 8 Schritte', +((performance.now() - t0) / 20).toFixed(1)); BED.neu = true; t0 = performance.now(); BED.male(); wert('Bedienung zeichnen ms', +(performance.now() - t0).toFixed(1)); for (i = 0; i < 24; i++) { TIERE.fisch(400, 400); TIERE.blase(500, 300); } for (i = 0; i < 14; i++) { TIERE.murmel(600, 300); } await lauf(0.5); t0 = performance.now(); for (i = 0; i < 20; i++) { SP.takt(0.0001, true); } wert('Bild mit allen Tieren ms', +((performance.now() - t0) / 20).toFixed(1)); wert('Feld', F.b + ' x ' + F.h); wert('Grafikspeicher MB (gerechnet)', Math.round((F.b * F.h * 4 * 15 + 160 * 128 * 20 + F.motor.leinwand.width * F.motor.leinwand.height * 8) / 1048576)); pruefe('Bild gezeichnet', F.motor.zaehl.zeichnen > 5); }
};
los(async function () { await SP.starte(); if (BED.start) { SP.lade('garten', true); } GRUPPEN.length; await TEIL[ML.frage('teil') || 'wild'](); wert('weg', F.motor.art); });
