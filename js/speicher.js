/* MatschLAB - speicher.js: big things (the last tank, photos) in IndexedDB; small ones are in localStorage (kern.js). */
var db = null;
function oeffne() {
    if (!db) { db = new Promise(function (ok, nein) { var a = indexedDB.open('matschlab', 1); a.onupgradeneeded = function () { a.result.createObjectStore('dinge'); }; a.onsuccess = function () { ok(a.result); }; a.onerror = function () { nein(a.error); }; }); db.catch(function () { db = null; }); } return db;
}
function tu(art, fn) { return oeffne().then(function (d) { return new Promise(function (ok, nein) { var t = d.transaction('dinge', art), r = fn(t.objectStore('dinge')); t.oncomplete = function () { ok(r && r.result); }; t.onerror = t.onabort = function () { nein(t.error); }; }); }); }
async function presse(d, art) { if (!window.CompressionStream) { return d; } var s = new Blob([d]).stream().pipeThrough(art ? new DecompressionStream('gzip') : new CompressionStream('gzip')); return new Uint8Array(await new Response(s).arrayBuffer()); }
export const SPEICHER = {
    lege: function (k, v) { return tu('readwrite', function (s) { return s.put(v, k); }).catch(function () { }); },
    hole: function (k) { return tu('readonly', function (s) { return s.get(k); }).catch(function () { return null; }); },
    weg: function (k) { return tu('readwrite', function (s) { return s.delete(k); }).catch(function () { }); },
    feldLegen: async function (o, d) { o.gepackt = !!window.CompressionStream; o.daten = await presse(d); return SPEICHER.lege('feld', o); },
    feldHolen: async function () { var o = await SPEICHER.hole('feld'); if (!o || !o.daten) { return null; } try { if (o.gepackt) { o.daten = await presse(o.daten, true); } } catch (e) { return null; } return o; }
};
