/* tests/hilfe.js - tools for the scripted tests. The clock is the test's own: lauf(seconds) works out the game picture by picture without waiting. */
import { ML } from '../js/kern.js';
import { SP } from '../js/spiel.js';
import { F } from '../js/feld.js';
import { STIMME } from '../js/stimme.js';
export const erg = { fertig: false, ok: true, log: [], werte: {}, fehler: ML.fehler };
if (!ML.frage('zwei')) { try { Object.keys(localStorage).forEach(function (k) { if (/^(matschlab-|nutzung-MatschLAB)/.test(k)) { localStorage.removeItem(k); } }); } catch (e) { /* none */ }
Object.keys(SP.entdeckt).forEach(function (k) { delete SP.entdeckt[k]; }); Object.keys(SP.geschafft).forEach(function (k) { delete SP.geschafft[k]; }); }
export function pruefe(text, gut, mehr) { erg.log.push((gut ? 'ok    ' : 'FEHL  ') + text + (mehr != null ? '  (' + mehr + ')' : '')); if (!gut) { erg.ok = false; } return gut; }
export function wert(k, v) { erg.werte[k] = v; }
export function atme() { return new Promise(function (ok) { setTimeout(ok, 0); }); }
/* seconds of game time at 30 pictures per second; bei(t) is called before every picture */
export async function lauf(sek, bei) { var n = Math.round(sek * 30); for (var i = 0; i < n; i++) { if (bei) { bei(i / 30); } SP.takt(1 / 30, false); if (i % 6 === 5) { await F.motor.fertig(); await atme(); } } await F.motor.fertig(); await atme(); }
/* the whole screen as a picture: tank from the motor, then the two canvases on top */
export async function bild(name, teil) {
    for (var i = 0; i < 5; i++) { SP.takt(0.0005, true); } var b = await F.foto(), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = b.width; c.height = b.height; x.drawImage(b, 0, 0); x.drawImage(document.getElementById('ui'), 0, 0, c.width, c.height); x.drawImage(document.getElementById('leben'), 0, 0, c.width, c.height);
    if (teil) { var t = document.createElement('canvas'); t.width = teil[2] * (teil[4] || 1); t.height = teil[3] * (teil[4] || 1); t.getContext('2d').drawImage(c, teil[0], teil[1], teil[2], teil[3], 0, 0, t.width, t.height); c = t; }
    var d = await new Promise(function (ok) { c.toBlob(ok, 'image/jpeg', 0.92); }); await fetch('/_bild/' + name + '.jpg', { method: 'POST', body: d });
}
export function feldpunkt(x, y) { return ML.vonFeld(x, y); }
export function tippe(id, x, y) { SP.runter(id, x, y); SP.hoch(id); }
export function knopf(was, wert) { SP.takt(0.001, true); var f = BED.felder.filter(function (g) { return g.was === was && (wert == null || JSON.stringify(g.wert) === JSON.stringify(wert) || g.wert && g.wert.id === wert); })[0]; if (!f) { pruefe('Knopf ' + was + ' ' + JSON.stringify(wert), false); return false; } tippe('k', f.x + f.b / 2, f.y + f.h / 2); return true; }
export function zahl(k) { return SP.zahlen ? SP.zahlen[k] : 0; }
export async function fertig() {
    if (STIMME.ohneClip.length && !ML.frage('ohnestimme')) { pruefe('jeder Satz hat einen Clip', false, STIMME.ohneClip.slice(0, 6).join(' | ')); } if (ML.fehler.length) { erg.ok = false; } erg.fertig = true; await fetch('/_bericht', { method: 'POST', body: JSON.stringify(erg) });
}
export function los(fn) { fn().catch(function (e) { erg.ok = false; erg.log.push('ABBRUCH ' + (e.stack || e)); }).then(fertig); }
