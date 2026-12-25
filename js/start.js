/* MatschLAB - start.js: loads the shared classic scripts (voice list, newest version, statistics), then the game. */
import { ML } from './kern.js';
import { SP } from './spiel.js';
import './eltern.js';
function skript(u) { return new Promise(function (ok) { var s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = ok; document.head.appendChild(s); }); }
var testname = ML.frage('testname');
if (testname) { document.title = 'MatschLAB Test'; }
await Promise.all([skript('stimme/index.js'), skript('js/frisch.js'), skript('js/nutzung.js')]);
await import('./nutzung-app.js');
if (testname && ML.test) { await import('../tests/t-' + testname + '.js'); }        // a test starts the game itself
else {
    SP.starte().catch(function (e) { ML.fehlerMelden('Start: ' + (e.stack || e)); document.body.insertAdjacentHTML('beforeend', '<p style="position:fixed;inset:40% 10%;color:#fff;font:20px system-ui;text-align:center">MatschLAB braucht einen neueren Browser (WebGPU oder WebGL 2).</p>'); });
    if (window.FRISCH) { FRISCH.start({ version: ML.VERSION, ruhig: function () { return SP.ruhig(); }, zeigen: function () { return SP.ruhig(); } }); }
}
