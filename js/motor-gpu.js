/* MatschLAB - motor-gpu.js: the first way, WebGPU without a library. The field is a buffer, every 2 x 2 block is worked out once by a compute
   shader. The pictures are drawn like in motor-gl.js. */
import * as R from './regel.js';
import * as B from './bild.js';
import { N } from './stoffe.js';
import { quelle, FORMEN, GRIFFE, WINDB, WINDH, KB, KH } from './motor.js';

const KOPF = 'struct Zahlen { UI: array<vec4u, 4>, UF: array<vec4f, 12> };\n@group(0) @binding(0) var<uniform> ZAHL: Zahlen;\n';
const AUSP = 'fn auspacken(v: u32) -> vec4u { return vec4u(v & 255u, (v >> 8u) & 255u, (v >> 16u) & 255u, v >> 24u); }\nfn packen(v: vec4u) -> u32 { return v.x | (v.y << 8u) | (v.z << 16u) | (v.w << 24u); }\n';
const FELD = '@group(1) @binding(0) var<storage, read> FELD: array<u32>;\nfn zelle(p: vec2i) -> vec4u { return auspacken(FELD[u32(p.y * i32(ZAHL.UI[0].y) + p.x)]); }\n';
const TAB = '@group(1) @binding(2) var<storage, read> REG: array<vec4u>;\nfn reg(i: u32) -> vec4u { return REG[i]; }\n';
const AUS = '@group(1) @binding(2) var<storage, read> AUST: array<vec4f>;\nfn aus(i: u32) -> vec4f { return AUST[i]; }\n';
const ECK = '@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f { let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u)); return vec4f(p.x * 2.0 - 1.0, 1.0 - p.y * 2.0, 0.0, 1.0); }\n';
const VIER = 'struct Vier { @location(0) a: vec4f, @location(1) b: vec4f, @location(2) c: vec4f, @location(3) d: vec4f };\n';
const P2 = '(vec2i(q.xy))';
function tx(nr, name) { return '@group(1) @binding(' + nr + ') var ' + name + ': texture_2d<f32>;\n'; }
function linear(name, t) { return 'fn ' + name + '(u: vec2f) -> vec4f { return textureSampleLevel(' + t + ', GLATT, u, 0.0); }\n'; }
const GLATT = '@group(1) @binding(9) var GLATT: sampler;\n';

export class MotorGPU {
    static async erzeuge(leinwand, opt) {
        var a = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
        if (!a) { throw new Error('kein Adapter'); }
        if (a.limits.maxStorageBuffersPerShaderStage < 8) { throw new Error('zu wenige Speicher je Rechenschritt'); }
        var g = await a.requestDevice(), m = new MotorGPU();
        m.g = g; m.art = 'webgpu'; m.leinwand = leinwand; m.zaehl = { zeichnen: 0 }; m.fehler = [];
        g.addEventListener('uncapturederror', function (e) { m.fehler.push(e.error.message); if (m.aufFehler) { m.aufFehler(e.error.message); } });
        g.lost.then(function (i) { m.verloren = true; if (i.reason !== 'destroyed' && m.aufVerlust) { m.aufVerlust(i.message); } });
        await m.baue(opt);
        // only now the canvas is bound to WebGPU: if anything above fails, it can still be used for WebGL 2
        if (opt.ohneLeinwand) { return m; }                       // tests on a computer without a graphics card: only foto() works there
        m.ctx = leinwand.getContext('webgpu'); if (!m.ctx) { throw new Error('keine WebGPU-Leinwand'); }
        m.ctx.configure({ device: g, format: m.format, alphaMode: 'opaque', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC });
        return m;
    }
    async baue(opt) {
        var g = this.g, m = this, W = this.b = opt.b, H = this.h = opt.h, U = GPUBufferUsage, C = GPUShaderStage.COMPUTE, F = GPUShaderStage.FRAGMENT;
        this.format = navigator.gpu.getPreferredCanvasFormat();
        function speicher(groesse, nutzung, daten) { var b = g.createBuffer({ size: groesse, usage: nutzung }); if (daten) { g.queue.writeBuffer(b, 0, daten); } return b; }
        var tb = opt.tabellen, bro = new Uint32Array(N); for (var i = 0; i < N; i++) { bro[i] = tb.bro[i * 4]; }
        this.feld = [0, 1, 2].map(function () { return speicher(W * H * 4, U.STORAGE | U.COPY_SRC | U.COPY_DST); }); this.jetzt = 0;
        this.zahl = speicher(256 * 80, U.UNIFORM | U.COPY_DST); this.zahlen = new ArrayBuffer(256 * 80);
        this.reg = speicher(tb.reg.byteLength, U.STORAGE | U.COPY_DST, tb.reg); this.rea = speicher(tb.rea.byteLength, U.STORAGE | U.COPY_DST, tb.rea);
        this.aus = speicher(tb.aus.byteLength, U.STORAGE | U.COPY_DST, tb.aus); this.bro = speicher(bro.byteLength, U.STORAGE | U.COPY_DST, bro);
        this.form = speicher(FORMEN * 48, U.STORAGE | U.COPY_DST); this.karte = speicher(KB * KH * 4, U.STORAGE | U.COPY_SRC);
        this.wb = Math.ceil(W / 16); this.wh = Math.ceil(H / 16); this.wach = speicher(this.wb * this.wh * 4, U.STORAGE | U.COPY_DST);
        this.luft = speicher(GRIFFE * 16 + WINDB * WINDH * 16, U.STORAGE | U.COPY_DST);     // 8 shovels, then the wind
        this.luftD = new Int32Array(GRIFFE * 4 + WINDB * WINDH * 4);
        var L0 = this.L0 = g.createBindGroupLayout({ entries: [{ binding: 0, visibility: C | F, buffer: { type: 'uniform', hasDynamicOffset: true, minBindingSize: 256 } }] });
        this.G0 = g.createBindGroup({ layout: L0, entries: [{ binding: 0, resource: { buffer: this.zahl, size: 256 } }] });
        function text(q) { return KOPF + AUSP + q.replace(/(\.)?\b(UI|UF)\[/g, function (x, p, n) { return p ? x : 'ZAHL.' + n + '['; }); }
        async function modul(name, q) {
            var t = text(q), mo = g.createShaderModule({ code: t, label: name }), info = await mo.getCompilationInfo(), f = info.messages.filter(function (x) { return x.type === 'error'; })[0];
            if (f) { throw new Error(name + ' Zeile ' + f.lineNum + ': ' + f.message + '\n' + t.split('\n').slice(f.lineNum - 2, f.lineNum + 1).join('\n')); }
            return mo;
        }
        function schicht(liste, st) { return g.createBindGroupLayout({ entries: liste.map(function (e) { var x = { binding: e[0], visibility: st }; if (e[1] === 't') { x.texture = { sampleType: 'float' }; } else if (e[1] === 's') { x.sampler = { type: 'filtering' }; } else { x.buffer = { type: e[1] === 'rw' ? 'storage' : 'read-only-storage' }; } return x; }) }); }
        this.L = {}; this.P = {};
        async function rechnen(name, bind, kopf, regel, schluss) {
            m.L[name] = schicht(bind, C);
            m.P[name] = await g.createComputePipelineAsync({ label: name, layout: g.createPipelineLayout({ bindGroupLayouts: [L0, m.L[name]] }), compute: { module: await modul(name, kopf + quelle(regel, true) + schluss), entryPoint: 'main' } });
        }
        async function zeichnen(name, bind, kopf, regel, schluss, formate) {
            m.L[name] = schicht(bind, F); var mo = await modul(name, ECK + kopf + quelle(regel, true) + schluss);
            m.P[name] = await g.createRenderPipelineAsync({ label: name, layout: g.createPipelineLayout({ bindGroupLayouts: [L0, m.L[name]] }), vertex: { module: mo, entryPoint: 'vs' }, fragment: { module: mo, entryPoint: 'fs', targets: formate.map(function (f) { return { format: f }; }) } });
        }
        var ZIEL = '@group(1) @binding(1) var<storage, read_write> ZIEL: array<u32>;\n', r8 = ['rgba8unorm', 'rgba8unorm', 'rgba8unorm', 'rgba8unorm'];
        var vierS = VIER + '@fragment fn fs(@builtin(position) q: vec4f) -> Vier { NAME' + P2 + '; return Vier(f0, f1, f2, f3); }\n';
        var tW = [0, 1, 2, 3].map(function (i) { return tx(i + 3, 'TW' + i) + linear('w' + i, 'TW' + i); }).join('') + GLATT;
        await Promise.all([
            rechnen('schritt', [[0, 'r'], [1, 'rw'], [2, 'r'], [3, 'r'], [4, 'r'], [5, 'r']], FELD + ZIEL + TAB +
                '@group(1) @binding(3) var<storage, read> REA: array<vec2u>;\nfn rea(i: u32) -> vec2u { return REA[i]; }\n@group(1) @binding(4) var<storage, read> WACH: array<u32>;\nfn wachheit(k: vec2i) -> u32 { return WACH[u32(k.y * ' + this.wb + ' + k.x)]; }\n' +
                '@group(1) @binding(5) var<storage, read> LUFT: array<vec4i>;\nfn griff(i: i32) -> vec4i { return LUFT[i]; }\nfn wind(o: vec2i) -> vec2i { let b = i32(ZAHL.UI[0].y); let h = i32(ZAHL.UI[0].z); return LUFT[' + GRIFFE + ' + (clamp(o.y, 0, h - 1) * ' + WINDH + ' / h) * ' + WINDB + ' + clamp(o.x, 0, b - 1) * ' + WINDB + ' / b].xy; }\n',
                R.SCHRITT,
                'fn ab(p: vec2i, z: vec4u) { if (p.x >= 0 && p.y >= 0 && p.x < ' + W + ' && p.y < ' + H + ') { ZIEL[u32(p.y * ' + W + ' + p.x)] = packen(z); } }\nfn gleich(p: vec2i) { if (p.x >= 0 && p.y >= 0 && p.x < ' + W + ' && p.y < ' + H + ') { let i = u32(p.y * ' + W + ' + p.x); ZIEL[i] = FELD[i]; } }\n' +
                '@compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3u) { let o = vec2i(id.xy) * 2 - vec2i(i32(ZAHL.UI[1].x), i32(ZAHL.UI[1].y)); if (o.x >= ' + W + ' || o.y >= ' + H + ') { return; }\n' +
                'if (schlaeft(o)) { gleich(o); gleich(o + vec2i(1, 0)); gleich(o + vec2i(0, 1)); gleich(o + vec2i(1, 1)); return; }\nblock(o); ab(o, za); ab(o + vec2i(1, 0), zb); ab(o + vec2i(0, 1), zc); ab(o + vec2i(1, 1), zd); }\n'),
            rechnen('weite', [[0, 'r'], [1, 'rw'], [2, 'r'], [4, 'r']], FELD + ZIEL + TAB + '@group(1) @binding(4) var<storage, read> WACH: array<u32>;\nfn wachheit(k: vec2i) -> u32 { return WACH[u32(k.y * ' + this.wb + ' + k.x)]; }\n', R.WEITE,
                '@compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3u) { let p = vec2i(id.xy); if (p.x >= ' + W + ' || p.y >= ' + H + ') { return; } ZIEL[id.y * ' + W + 'u + id.x] = packen(weite(p)); }\n'),
            rechnen('eingriff', [[0, 'r'], [1, 'rw'], [2, 'r'], [3, 'r'], [4, 'r']], FELD + ZIEL + TAB + '@group(1) @binding(3) var<storage, read> FORM: array<vec4f>;\nfn form(i: i32) -> vec4f { return FORM[i]; }\n@group(1) @binding(4) var<storage, read> BRO: array<u32>;\nfn brocken(i: u32) -> u32 { return BRO[i]; }\n', R.EINGRIFF,
                '@compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3u) { let p = vec2i(id.xy); if (p.x >= ' + W + ' || p.y >= ' + H + ') { return; } ZIEL[id.y * ' + W + 'u + id.x] = packen(eingriff(p)); }\n'),
            rechnen('karte', [[0, 'r'], [1, 'rw'], [2, 'r']], FELD + ZIEL + TAB, R.KARTE, '@compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3u) { ZIEL[id.y * ' + KB + 'u + id.x] = packen(karte(vec2i(id.xy))); }\n'),
            rechnen('wach', [[0, 'r'], [1, 'rw']], '@group(1) @binding(0) var<storage, read> KARTE: array<u32>;\nfn kartenfeld(p: vec2i) -> vec4u { return auspacken(KARTE[u32(p.y * ' + KB + ' + p.x)]); }\n' + ZIEL, R.WACH,
                '@compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3u) { if (id.x >= ' + this.wb + 'u || id.y >= ' + this.wh + 'u) { return; } ZIEL[id.y * ' + this.wb + 'u + id.x] = wachTile(vec2i(id.xy)); }\n'),
            zeichnen('farben', [[0, 'r'], [2, 'r']], FELD + AUS, B.FARBEN, vierS.replace('NAME', 'farben'), r8),
            zeichnen('weich', [[3, 't'], [4, 't'], [5, 't'], [6, 't']], [0, 1, 2, 3].map(function (i) { return tx(i + 3, 'TR' + i) + 'fn r' + i + '(p: vec2i) -> vec4f { return textureLoad(TR' + i + ', clamp(p, vec2i(0), vec2i(' + (W - 1) + ', ' + (H - 1) + ')), 0); }\n'; }).join(''), B.WEICH, vierS.replace('NAME', 'weich'), r8),
            zeichnen('licht', [[3, 't'], [4, 't'], [5, 't'], [6, 't'], [7, 't'], [9, 's']], tW + tx(7, 'TL') + 'fn alt(p: vec2i) -> vec4f { return textureLoad(TL, clamp(p, vec2i(0), vec2i(159, 127)), 0); }\n', B.LICHT, '@fragment fn fs(@builtin(position) q: vec4f) -> @location(0) vec4f { return licht' + P2 + '; }\n', ['rgba16float']),
            zeichnen('bild', [[0, 'r'], [2, 'r'], [3, 't'], [4, 't'], [5, 't'], [6, 't'], [7, 't'], [8, 't'], [9, 's'], [10, 't'], [11, 't']], FELD + AUS + tW + tx(7, 'TL') + linear('wl', 'TL') + tx(8, 'TLAB') + linear('labor', 'TLAB') + tx(10, 'TC0') + linear('c0', 'TC0') + tx(11, 'TC3') + linear('c3', 'TC3'), B.BILD,
                '@fragment fn fs(@builtin(position) q: vec4f) -> @location(0) vec4f { return bild(q.xy); }\n', [this.format])
        ]);
        var T = GPUTextureUsage;
        function bildT(b, h, format, mehr) { return g.createTexture({ size: [b, h], format: format, usage: T.TEXTURE_BINDING | T.RENDER_ATTACHMENT | (mehr || 0) }); }
        function vierer() { return [0, 1, 2, 3].map(function () { return bildT(W, H, 'rgba8unorm').createView(); }); }
        this.bildT = bildT; this.roh = vierer(); this.mitte = vierer(); this.weich = vierer(); this.glatt = g.createSampler({ magFilter: 'linear', minFilter: 'linear' });
        this.licht = [0, 1].map(function () { return bildT(KB, KH, 'rgba16float').createView(); }); this.lj = 0;
        this.leser = [0, 1, 2].map(function () { return { b: speicher(KB * KH * 4, U.MAP_READ | U.COPY_DST), frei: true }; });
        this.kartenDaten = new Uint8Array(KB * KH * 4); this.BG = {};
        this.wecken();
        await g.queue.onSubmittedWorkDone();
    }
    gruppe(schluessel, name, eintraege) {
        if (!this.BG[schluessel]) {
            var g = this.g; this.BG[schluessel] = g.createBindGroup({ layout: this.L[name], entries: Object.keys(eintraege).map(function (k) { var r = eintraege[k]; return { binding: +k, resource: r instanceof GPUBuffer ? { buffer: r } : r }; }) });
        }
        return this.BG[schluessel];
    }
    bild(a) {
        if (this.verloren) { return; }
        var g = this.g, m = this, ui = a.ui, W = this.b, H = this.h, platz = 0, i, k = g.createCommandEncoder();
        this.zaehl.zeichnen = 0;
        function zahlen() { new Uint32Array(m.zahlen, platz * 256, 16).set(ui); new Float32Array(m.zahlen, platz * 256 + 64, 48).set(a.uf); return 256 * platz++; }
        function rechne(pass, name, gr, o, x, y) { pass.setPipeline(m.P[name]); pass.setBindGroup(0, m.G0, [o]); pass.setBindGroup(1, gr); pass.dispatchWorkgroups(x, y); m.zaehl.zeichnen++; }
        var pass = k.beginComputePass();
        if (a.anzahl || a.koerperNeu) {
            ui[14] = a.anzahl; ui[15] = a.koerperNeu ? 1 : 0; if (a.anzahl) { g.queue.writeBuffer(this.form, 0, a.formen, 0, a.anzahl * 12); }
            rechne(pass, 'eingriff', this.gruppe('e' + this.jetzt, 'eingriff', { 0: this.feld[this.jetzt], 1: this.feld[1 - this.jetzt], 2: this.reg, 3: this.form, 4: this.bro }), zahlen(), Math.ceil(W / 8), Math.ceil(H / 8)); this.jetzt = 1 - this.jetzt;
        }
        ui[11] = a.griffzahl || 0; ui[12] = a.wind ? 1 : 0;
        if (a.wind || a.griffzahl) {
            if (a.griffzahl) { this.luftD.set(a.griffe); }
            if (a.wind) { for (i = 0; i < WINDB * WINDH; i++) { this.luftD[GRIFFE * 4 + i * 4] = a.wind[i * 4] - 128; this.luftD[GRIFFE * 4 + i * 4 + 1] = a.wind[i * 4 + 1] - 128; } }
            g.queue.writeBuffer(this.luft, 0, this.luftD, 0, a.wind ? this.luftD.length : GRIFFE * 4);
        }
        for (i = 0; i < a.schritte.length; i++) {
            ui[4] = a.schritte[i][0]; ui[5] = a.schritte[i][1]; ui[3] = i === 0 ? 1 : 0; ui[0]++;
            rechne(pass, 'schritt', this.gruppe('s' + this.jetzt, 'schritt', { 0: this.feld[this.jetzt], 1: this.feld[1 - this.jetzt], 2: this.reg, 3: this.rea, 4: this.wach, 5: this.luft }), zahlen(), W / 16 + ui[4], H / 16 + ui[5]); this.jetzt = 1 - this.jetzt;
            if (a.schritte[i][2]) {
                ui[4] = a.schritte[i][2]; ui[5] = a.schritte[i][3];
                rechne(pass, 'weite', this.gruppe('v' + this.jetzt, 'weite', { 0: this.feld[this.jetzt], 1: this.feld[1 - this.jetzt], 2: this.reg, 4: this.wach }), zahlen(), Math.ceil(W / 8), Math.ceil(H / 8)); this.jetzt = 1 - this.jetzt;
            }
        }
        var j = this.jetzt, feld = this.feld[j], leser = null;
        if (a.schritte.length) {
            var o1 = zahlen();
            rechne(pass, 'karte', this.gruppe('k' + j, 'karte', { 0: feld, 1: this.karte, 2: this.reg }), o1, KB / 8, KH / 8);
            rechne(pass, 'wach', this.gruppe('w', 'wach', { 0: this.karte, 1: this.wach }), o1, Math.ceil(this.wb / 8), Math.ceil(this.wh / 8));
        }
        pass.end();
        if (a.schritte.length && a.karte) { leser = this.leser.filter(function (x) { return x.frei; })[0]; if (leser) { leser.frei = false; k.copyBufferToBuffer(this.karte, 0, leser.b, 0, KB * KH * 4); } }
        function male(name, ziele, gr, o) {
            var p = k.beginRenderPass({ colorAttachments: ziele.map(function (z) { return { view: z, loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 0] }; }) });
            p.setPipeline(m.P[name]); p.setBindGroup(0, m.G0, [o]); p.setBindGroup(1, gr); p.draw(3); p.end(); m.zaehl.zeichnen++;
        }
        if (a.zeigen && this.lab) {
            var o2 = zahlen(), w = this.weich, r = this.roh, mi = this.mitte;
            male('farben', r, this.gruppe('f' + j, 'farben', { 0: feld, 2: this.aus }), o2);
            var alt = ui[15]; ui[15] = 0; var oq = zahlen(); ui[15] = 1; var oh = zahlen(); ui[15] = alt;
            male('weich', mi, this.gruppe('q', 'weich', { 3: r[0], 4: r[1], 5: r[2], 6: r[3] }), oq);
            male('weich', w, this.gruppe('h', 'weich', { 3: mi[0], 4: mi[1], 5: mi[2], 6: mi[3] }), oh);
            for (i = 0; i < a.licht; i++) { male('licht', [this.licht[1 - this.lj]], this.gruppe('l' + this.lj, 'licht', { 3: w[0], 4: w[1], 5: w[2], 6: w[3], 7: this.licht[this.lj], 9: this.glatt }), o2); this.lj = 1 - this.lj; }
            if (this.ctx || a.ziel) { male('bild', [a.ziel || this.ctx.getCurrentTexture().createView()], this.gruppe('b' + j + this.lj, 'bild', { 0: feld, 2: this.aus, 3: w[0], 4: w[1], 5: w[2], 6: w[3], 7: this.licht[this.lj], 8: this.lab, 9: this.glatt, 10: r[0], 11: r[3] }), o2); }
        }
        g.queue.writeBuffer(this.zahl, 0, this.zahlen, 0, platz * 256);
        g.queue.submit([k.finish()]);
        if (leser) {
            leser.b.mapAsync(GPUMapMode.READ).then(function () { m.kartenDaten.set(new Uint8Array(leser.b.getMappedRange())); leser.b.unmap(); leser.frei = true; if (m.aufKarte) { m.aufKarte(m.kartenDaten); } }, function () { leser.frei = true; });
        }
    }
    feldSetzen(d) {
        this.g.queue.writeBuffer(this.feld[this.jetzt], 0, d); this.wecken();
        var k = this.g.createCommandEncoder(); this.licht.forEach(function (v) { k.beginRenderPass({ colorAttachments: [{ view: v, loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 0] }] }).end(); }); this.g.queue.submit([k.finish()]);
    }
    async feldLesen() {
        var n = this.b * this.h * 4, b = this.g.createBuffer({ size: n, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST }), k = this.g.createCommandEncoder();
        k.copyBufferToBuffer(this.feld[this.jetzt], 0, b, 0, n); this.g.queue.submit([k.finish()]); await b.mapAsync(GPUMapMode.READ);
        var d = new Uint8Array(b.getMappedRange()).slice(); b.destroy(); return d;
    }
    kopie(von, nach) { var k = this.g.createCommandEncoder(); k.copyBufferToBuffer(this.feld[von], 0, this.feld[nach], 0, this.b * this.h * 4); this.g.queue.submit([k.finish()]); }
    sichern() { this.kopie(this.jetzt, 2); }
    zurueck() { this.kopie(2, this.jetzt); this.wecken(); }
    wecken() { this.g.queue.writeBuffer(this.wach, 0, new Uint32Array(this.wb * this.wh).fill(255)); }
    labor(bild) {
        var t = this.bildT(bild.width, bild.height, 'rgba8unorm', GPUTextureUsage.COPY_DST);
        this.g.queue.copyExternalImageToTexture({ source: bild }, { texture: t, premultipliedAlpha: false }, [bild.width, bild.height]);
        this.lab = t.createView(); var m = this; Object.keys(this.BG).forEach(function (k) { if (k[0] === 'b') { delete m.BG[k]; } });
        if (this.labT) { this.labT.destroy(); } this.labT = t;
    }
    /* the picture as a canvas (photo): drawn into a texture of its own and read back */
    async foto(a) {
        var g = this.g, B = this.leinwand.width, H = this.leinwand.height, t = g.createTexture({ size: [B, H], format: this.format, usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC });
        this.bild(Object.assign({}, a, { schritte: [], anzahl: 0, koerperNeu: false, zeigen: true, ziel: t.createView() }));
        var z = Math.ceil(B * 4 / 256) * 256, b = g.createBuffer({ size: z * H, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST }), k = g.createCommandEncoder();
        k.copyTextureToBuffer({ texture: t }, { buffer: b, bytesPerRow: z }, [B, H]); g.queue.submit([k.finish()]); await b.mapAsync(GPUMapMode.READ);
        var q = new Uint8Array(b.getMappedRange()), c = document.createElement('canvas'), bgra = this.format[0] === 'b'; c.width = B; c.height = H; var x = c.getContext('2d'), d = x.createImageData(B, H), p = d.data;
        for (var y = 0; y < H; y++) { for (var i = y * z, j = y * B * 4, e = j + B * 4; j < e; i += 4, j += 4) { p[j] = q[bgra ? i + 2 : i]; p[j + 1] = q[i + 1]; p[j + 2] = q[bgra ? i : i + 2]; p[j + 3] = 255; } }
        x.putImageData(d, 0, 0); b.destroy(); t.destroy(); return c;
    }
    async fertig() { await this.g.queue.onSubmittedWorkDone(); }
}
