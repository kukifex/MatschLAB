/* MatschLAB - eltern.js: the parents' page behind the gear (hold 3 s). */
import { ML } from './kern.js';
import { SP } from './spiel.js';
import { F } from './feld.js';
import { STIMME } from './stimme.js';
import { SPEICHER } from './speicher.js';
var $ = function (id) { return document.getElementById(id); }, blatt = $('eltern');
ML.an('eltern', async function () {
    ['geraeusche', 'musik', 'stimme'].forEach(function (k) { $('e-' + k).checked = !!ML.einst[k]; }); $('e-qualitaet').value = ML.einst.qualitaet; $('e-version').textContent = 'Fassung ' + (window.FRISCH && FRISCH.zustand !== 'aus' ? FRISCH.text() : ML.VERSION) + '.';
    $('e-technik').textContent = F.motor ? (F.motor.art === 'webgpu' ? 'WebGPU' : 'WebGL 2') + ', Feld ' + F.b + ' × ' + F.h + ', Stufe ' + SP.stufe + (SP.gemessen ? ', gemessen ' + SP.gemessen.toFixed(1) + ' ms' : '') : ''; blatt.hidden = false;
    var l = (await SPEICHER.hole('fotos')) || [], f = $('e-fotos'); f.textContent = ''; l.slice().reverse().forEach(function (p) { var b = document.createElement('button'), i = document.createElement('img'); b.type = 'button'; i.alt = 'Foto vom ' + new Date(p.zeit).toLocaleString('de-DE'); i.src = URL.createObjectURL(p.blob); b.appendChild(i); b.onclick = function () { SP.gibBlob(p.blob, p.zeit); }; f.appendChild(b); });
});
['geraeusche', 'musik', 'stimme'].forEach(function (k) { $('e-' + k).onchange = function () { ML.einst[k] = this.checked; ML.einstMerken(); if (k === 'stimme' && !this.checked) { STIMME.still(); } }; });
$('e-qualitaet').onchange = function () { ML.einst.qualitaet = this.value; ML.einstMerken(); SP.stufeSetzen(this.value === 'hoch' ? 6 : this.value === 'spar' ? 1 : (ML.lies('stufe', null) || { n: 4 }).n); };
function zu() { blatt.hidden = true; } $('e-zu').onclick = zu; blatt.addEventListener('click', function (e) { if (e.target === blatt) { zu(); } });
$('e-neu').onclick = async function () { await SP.sichern(); location.reload(); };
$('e-nutzung').onclick = function () { zu(); if (window.NUTZUNG) { NUTZUNG.ansicht(true); } };
