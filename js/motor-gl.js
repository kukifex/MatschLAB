/* MatschLAB - motor-gl.js: the replacement way with WebGL 2. The same rules as fragment shaders, the field is a texture with whole numbers. */
import * as R from './regel.js';
import * as B from './bild.js';
import { N } from './stoffe.js';
import { quelle, FORMEN, GRIFFE, WINDB, WINDH, KB, KH } from './motor.js';

const KOPF = '#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2D;\nprecision highp usampler2D;\nuniform uvec4 UI[4];\nuniform vec4 UF[12];\n';
const TAB = 'layout(std140) uniform Regeln { uvec4 REG[' + N * 3 + ']; };\nuvec4 reg(uint i) { return REG[i]; }\n';
const AUS = 'layout(std140) uniform Aussehen { vec4 AUS[' + N * 3 + ']; };\nvec4 aus(uint i) { return AUS[i]; }\n';
const FELD = 'uniform usampler2D tFeld;\nuvec4 zelle(ivec2 p) { return texelFetch(tFeld, p, 0); }\n';
const ECK = '#version 300 es\nvoid main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }';
function vier(t) { return [0, 1, 2, 3].map(function (i) { return 'uniform sampler2D ' + t + i + ';\n'; }).join(''); }

export class MotorGL {
    static async erzeuge(leinwand, opt) {
        var gl = leinwand.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.behalten });
        if (!gl) { throw new Error('Weder WebGPU noch WebGL 2'); }
        var m = new MotorGL(); m.gl = gl; m.art = 'webgl2'; m.leinwand = leinwand; m.zaehl = { zeichnen: 0 };
        m.halb = !!gl.getExtension('EXT_color_buffer_half_float') || !!gl.getExtension('EXT_color_buffer_float');
        gl.getExtension('EXT_color_buffer_float'); gl.getExtension('OES_texture_float_linear'); gl.getExtension('OES_texture_half_float_linear');
        leinwand.addEventListener('webglcontextlost', function () { if (leinwand.isConnected && m.aufVerlust) { m.aufVerlust('WebGL'); } });
        m.baue(opt); return m;
    }
    baue(opt) {
        var gl = this.gl, m = this; this.b = opt.b; this.h = opt.h;
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.PACK_ALIGNMENT, 1);
        this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
        var paare = {
            schritt: [FELD + TAB + 'uniform usampler2D tRea, tWach, tWind;\nuniform ivec4 GRIFF[' + GRIFFE + '];\nuvec2 rea(uint i) { return texelFetch(tRea, ivec2(int(i) % ' + N + ', int(i) / ' + N + '), 0).xy; }\nivec4 griff(int i) { return GRIFF[i]; }\n' +
                'uint wachheit(ivec2 k) { return texelFetch(tWach, k, 0).x; }\nivec2 wind(ivec2 o) { uvec4 w = texelFetch(tWind, ivec2(clamp(o.x, 0, i_breite - 1) * ' + WINDB + ' / i_breite, clamp(o.y, 0, i_hoehe - 1) * ' + WINDH + ' / i_hoehe), 0); return ivec2(int(w.x) - 128, int(w.y) - 128); }\n',
                R.SCHRITT, 'out uvec4 aus0;\nvoid main() { ivec2 p = ivec2(gl_FragCoord.xy); ivec2 v = ivec2(i_versatzx, i_versatzy); ivec2 o = p - ((p + v) & 1);\nif (schlaeft(o)) { aus0 = texelFetch(tFeld, p, 0); return; }\nblock(o); ivec2 d = p - o; aus0 = d.y == 0 ? (d.x == 0 ? za : zb) : (d.x == 0 ? zc : zd); }'],
            weite: [FELD + TAB + 'uniform usampler2D tWach;\nuint wachheit(ivec2 k) { return texelFetch(tWach, k, 0).x; }\n', R.WEITE, 'out uvec4 aus0;\nvoid main() { aus0 = weite(ivec2(gl_FragCoord.xy)); }'],
            eingriff: [FELD + TAB + 'uniform vec4 FORM[' + FORMEN * 3 + '];\nvec4 form(int i) { return FORM[i]; }\nuniform uvec4 BRO[' + N / 4 + '];\nuint brocken(uint m) { return BRO[m >> 2u][m & 3u]; }\n', R.EINGRIFF, 'out uvec4 aus0;\nvoid main() { aus0 = eingriff(ivec2(gl_FragCoord.xy)); }'],
            karte: [FELD + TAB, R.KARTE, 'out uvec4 aus0;\nvoid main() { aus0 = karte(ivec2(gl_FragCoord.xy)); }'],
            wach: ['uniform usampler2D tKarte;\nuvec4 kartenfeld(ivec2 p) { return texelFetch(tKarte, p, 0); }\n', R.WACH, 'out uvec4 aus0;\nvoid main() { aus0 = uvec4(wachTile(ivec2(gl_FragCoord.xy)), 0u, 0u, 0u); }'],
            farben: [FELD + AUS, B.FARBEN, 'layout(location=0) out vec4 a0; layout(location=1) out vec4 a1; layout(location=2) out vec4 a2; layout(location=3) out vec4 a3;\nvoid main() { farben(ivec2(gl_FragCoord.xy)); a0 = f0; a1 = f1; a2 = f2; a3 = f3; }'],
            weich: [vier('tR') + [0, 1, 2, 3].map(function (i) { return 'vec4 r' + i + '(ivec2 p) { return texelFetch(tR' + i + ', clamp(p, ivec2(0), ivec2(i_breite - 1, i_hoehe - 1)), 0); }\n'; }).join(''), B.WEICH,
                'layout(location=0) out vec4 a0; layout(location=1) out vec4 a1; layout(location=2) out vec4 a2; layout(location=3) out vec4 a3;\nvoid main() { weich(ivec2(gl_FragCoord.xy)); a0 = f0; a1 = f1; a2 = f2; a3 = f3; }'],
            licht: [vier('tW') + 'uniform sampler2D tL;\n' + [0, 1, 2, 3].map(function (i) { return 'vec4 w' + i + '(vec2 u) { return textureLod(tW' + i + ', u, 0.0); }\n'; }).join('') + 'vec4 alt(ivec2 p) { return texelFetch(tL, clamp(p, ivec2(0), ivec2(159, 127)), 0); }\n', B.LICHT,
                'out vec4 aus0;\nvoid main() { aus0 = licht(ivec2(gl_FragCoord.xy)); }'],
            bild: [FELD + AUS + vier('tW') + 'uniform sampler2D tL, tLab, tC0, tC3;\n' + [0, 1, 2, 3].map(function (i) { return 'vec4 w' + i + '(vec2 u) { return textureLod(tW' + i + ', u, 0.0); }\n'; }).join('') +
                'vec4 wl(vec2 u) { return textureLod(tL, u, 0.0); }\nvec4 labor(vec2 u) { return textureLod(tLab, u, 0.0); }\nvec4 c0(vec2 u) { return textureLod(tC0, u, 0.0); }\nvec4 c3(vec2 u) { return textureLod(tC3, u, 0.0); }\n', B.BILD,
                'out vec4 aus0;\nvoid main() { aus0 = bild(vec2(gl_FragCoord.x, u_bildh - gl_FragCoord.y)); }']
        };
        this.prog = {};
        gl.getExtension('KHR_parallel_shader_compile');       // all at once, asked for the result afterwards
        Object.keys(paare).forEach(function (k) { m.prog[k] = m.programm(k, KOPF + quelle(paare[k][0] + paare[k][1] + paare[k][2], false)); });
        Object.keys(paare).forEach(function (k) { m.prog[k].pruefe(); });
        // textures
        function tex(b, h, innen, format, typ, linear) {
            var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, innen, b, h);
            var f = linear ? gl.LINEAR : gl.NEAREST; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            t.b = b; t.h = h; t.format = format; t.typ = typ; return t;
        }
        function ziel(liste) {
            var f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
            liste.forEach(function (t, i) { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0); });
            gl.drawBuffers(liste.map(function (t, i) { return gl.COLOR_ATTACHMENT0 + i; }));
            if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { throw new Error('Bildspeicher unvollständig'); }
            f.t = liste; return f;
        }
        this.tex = tex;
        var gb = [gl.RGBA8UI, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE], W = this.b, H = this.h;
        this.feld = [0, 1, 2].map(function () { return ziel([tex(W, H, gb[0], gb[1], gb[2])]); });      // two in turn, one as safety copy
        this.jetzt = 0;
        function vierer() { return ziel([0, 1, 2, 3].map(function () { return tex(W, H, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, true); })); }
        this.roh = vierer(); this.mitte = vierer(); this.weich = vierer();
        this.licht = [0, 1].map(function () { return ziel([m.halb ? tex(KB, KH, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, true) : tex(KB, KH, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, true)]); }); this.lj = 0;
        this.karte = ziel([tex(KB, KH, gb[0], gb[1], gb[2])]);
        this.wach = ziel([tex(Math.ceil(W / 16), Math.ceil(H / 16), gb[0], gb[1], gb[2])]);
        this.windT = tex(WINDB, WINDH, gb[0], gb[1], gb[2]);
        this.lab = null;
        // tables
        var tb = opt.tabellen;
        this.ubo = { Regeln: gl.createBuffer(), Aussehen: gl.createBuffer() };
        gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, this.ubo.Regeln); gl.bufferData(gl.UNIFORM_BUFFER, tb.reg, gl.STATIC_DRAW);
        gl.bindBufferBase(gl.UNIFORM_BUFFER, 1, this.ubo.Aussehen); gl.bufferData(gl.UNIFORM_BUFFER, tb.aus, gl.STATIC_DRAW);
        this.rea = tex(N, N, gl.RG32UI, gl.RG_INTEGER, gl.UNSIGNED_INT); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RG_INTEGER, gl.UNSIGNED_INT, tb.rea);
        var bro = new Uint32Array(N); for (var i = 0; i < N; i++) { bro[i] = tb.bro[i * 4]; }
        gl.useProgram(this.prog.eingriff.p); gl.uniform4uiv(this.prog.eingriff.u('BRO'), bro);
        this.leser = [0, 1, 2].map(function () { var b = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b); gl.bufferData(gl.PIXEL_PACK_BUFFER, KB * KH * 4, gl.STREAM_READ); return { b: b, s: null }; });
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
        this.kartenDaten = new Uint8Array(KB * KH * 4);
        this.feldSetzen(new Uint8Array(W * H * 4));
        var e = gl.getError(); if (e) { throw new Error('WebGL-Fehler ' + e); }
    }
    programm(name, fs) {
        var gl = this.gl, p = gl.createProgram();
        function sh(art, q) { var s = gl.createShader(art); gl.shaderSource(s, q); gl.compileShader(s); gl.attachShader(p, s); return s; }
        var v = sh(gl.VERTEX_SHADER, ECK), s = sh(gl.FRAGMENT_SHADER, fs), ort = {}; gl.linkProgram(p);
        function pruefe() {
            if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) { var log = gl.getShaderInfoLog(s) || gl.getProgramInfoLog(p), z = +(/ERROR: \d+:(\d+)/.exec(log) || [])[1]; throw new Error(name + ': ' + log.slice(0, 600) + '\n' + fs.split('\n').slice(z - 2, z + 1).join('\n')); }
            gl.deleteShader(v); gl.deleteShader(s);
            [['Regeln', 0], ['Aussehen', 1]].forEach(function (x) { var i = gl.getUniformBlockIndex(p, x[0]); if (i !== gl.INVALID_INDEX) { gl.uniformBlockBinding(p, i, x[1]); } });
        }
        return { p: p, pruefe: pruefe, u: function (n) { if (!(n in ort)) { ort[n] = gl.getUniformLocation(p, n); } return ort[n]; } };
    }
    lauf(name, ziel, eingaben, ui, uf, b, h) {
        var gl = this.gl, pr = this.prog[name], i = 0;
        gl.useProgram(pr.p); gl.bindFramebuffer(gl.FRAMEBUFFER, ziel); gl.viewport(0, 0, b, h);
        for (var n in eingaben) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, eingaben[n]); gl.uniform1i(pr.u(n), i); i++; }
        gl.uniform4uiv(pr.u('UI'), ui); if (uf && pr.u('UF')) { gl.uniform4fv(pr.u('UF'), uf); }
        gl.drawArrays(gl.TRIANGLES, 0, 3); this.zaehl.zeichnen++;
    }
    /* one picture; a = { ui, uf, schritte: [[vx, vy, erster], ...], formen, anzahl, koerper, griffe (Int32Array), griffzahl, wind (Uint8Array or null), zeigen, karte } */
    bild(a) {
        var gl = this.gl, W = this.b, H = this.h, ui = a.ui, m = this, i;
        this.zaehl.zeichnen = 0;
        gl.bindVertexArray(this.vao); gl.disable(gl.BLEND);
        if (a.anzahl || a.koerperNeu) {
            ui[14] = a.anzahl; ui[15] = a.koerperNeu ? 1 : 0;
            gl.useProgram(this.prog.eingriff.p); if (a.anzahl) { gl.uniform4fv(this.prog.eingriff.u('FORM'), a.formen.subarray(0, a.anzahl * 12)); }
            this.lauf('eingriff', this.feld[1 - this.jetzt], { tFeld: this.feld[this.jetzt].t[0] }, ui, a.uf, W, H); this.jetzt = 1 - this.jetzt;
        }
        if (a.wind) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.windT); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, WINDB, WINDH, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE, a.wind); }
        ui[11] = a.griffzahl || 0; ui[12] = a.wind ? 1 : 0;
        if (a.griffzahl) { gl.useProgram(this.prog.schritt.p); gl.uniform4iv(this.prog.schritt.u('GRIFF'), a.griffe); }
        for (i = 0; i < a.schritte.length; i++) {
            ui[4] = a.schritte[i][0]; ui[5] = a.schritte[i][1]; ui[3] = i === 0 ? 1 : 0; ui[0]++;
            this.lauf('schritt', this.feld[1 - this.jetzt], { tFeld: this.feld[this.jetzt].t[0], tRea: this.rea, tWach: this.wach.t[0], tWind: this.windT }, ui, null, W, H); this.jetzt = 1 - this.jetzt;
            if (a.schritte[i][2]) {
                ui[4] = a.schritte[i][2]; ui[5] = a.schritte[i][3];
                this.lauf('weite', this.feld[1 - this.jetzt], { tFeld: this.feld[this.jetzt].t[0], tWach: this.wach.t[0] }, ui, null, W, H); this.jetzt = 1 - this.jetzt;
            }
        }
        var feld = this.feld[this.jetzt].t[0];
        if (a.schritte.length) {
            this.lauf('karte', this.karte, { tFeld: feld }, ui, null, KB, KH);
            this.lauf('wach', this.wach, { tKarte: this.karte.t[0] }, ui, null, this.wach.t[0].b, this.wach.t[0].h);
            if (a.karte) { this.karteHolen(); }
        }
        if (a.zeigen) {
            var r = {}, w = {}, mi = {};
            this.lauf('farben', this.roh, { tFeld: feld }, ui, a.uf, W, H);
            for (i = 0; i < 4; i++) { r['tR' + i] = this.roh.t[i]; mi['tR' + i] = this.mitte.t[i]; w['tW' + i] = this.weich.t[i]; }
            var alt = ui[15]; ui[15] = 0; this.lauf('weich', this.mitte, r, ui, null, W, H); ui[15] = 1; this.lauf('weich', this.weich, mi, ui, null, W, H); ui[15] = alt;
            for (i = 0; i < a.licht; i++) { w.tL = this.licht[this.lj].t[0]; this.lauf('licht', this.licht[1 - this.lj], w, ui, null, KB, KH); this.lj = 1 - this.lj; }
            w.tL = this.licht[this.lj].t[0]; w.tLab = this.lab; w.tFeld = feld; w.tC0 = this.roh.t[0]; w.tC3 = this.roh.t[3];
            if (this.lab) { this.lauf('bild', null, w, ui, a.uf, this.leinwand.width, this.leinwand.height); }
        }
        this.karteLesen();
    }
    karteHolen() {
        var gl = this.gl, l = this.leser.filter(function (x) { return !x.s; })[0]; if (!l) { return; }
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.karte); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, l.b); gl.readPixels(0, 0, KB, KH, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE, 0);
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); l.s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
    }
    karteLesen() {
        var gl = this.gl, m = this;
        this.leser.forEach(function (l) {
            if (!l.s) { return; }
            var z = gl.clientWaitSync(l.s, 0, 0); if (z === gl.TIMEOUT_EXPIRED) { return; }
            gl.deleteSync(l.s); l.s = null; if (z === gl.WAIT_FAILED) { return; }
            gl.bindBuffer(gl.PIXEL_PACK_BUFFER, l.b); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, m.kartenDaten); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
            if (m.aufKarte) { m.aufKarte(m.kartenDaten); }
        });
    }
    feldSetzen(d) {
        var gl = this.gl, m = this, wt = this.wach.t[0], an = new Uint8Array(wt.b * wt.h * 4).fill(255);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.feld[this.jetzt].t[0]); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.b, this.h, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE, d);
        gl.bindTexture(gl.TEXTURE_2D, wt); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, wt.b, wt.h, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE, an);
        this.licht.forEach(function (f) { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]); }); m.lj = 0;
    }
    async feldLesen() {
        var gl = this.gl, d = new Uint8Array(this.b * this.h * 4), b = gl.createBuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.feld[this.jetzt]); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b); gl.bufferData(gl.PIXEL_PACK_BUFFER, d.length, gl.STREAM_READ);
        gl.readPixels(0, 0, this.b, this.h, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
        var s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
        for (var n = 0; n < 2000; n++) { var z = gl.clientWaitSync(s, 0, 0); if (z !== gl.TIMEOUT_EXPIRED) { break; } await new Promise(function (ok) { setTimeout(ok, 3); }); }
        gl.deleteSync(s); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, d); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.deleteBuffer(b);
        return d;
    }
    kopie(von, nach) {
        var gl = this.gl; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.feld[von]); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.feld[nach]);
        gl.blitFramebuffer(0, 0, this.b, this.h, 0, 0, this.b, this.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    }
    sichern() { this.kopie(this.jetzt, 2); }
    zurueck() { this.kopie(2, this.jetzt); this.wecken(); }
    wecken() { var gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, this.wach); gl.clearBufferuiv(gl.COLOR, 0, [255, 0, 0, 0]); }
    labor(bild) {
        var gl = this.gl; if (this.lab) { gl.deleteTexture(this.lab); }
        this.lab = this.tex(bild.width, bild.height, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, true);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, bild);
    }
    async foto(a) {
        var gl = this.gl, B = this.leinwand.width, H = this.leinwand.height, d = new Uint8Array(B * H * 4);
        this.bild(Object.assign({}, a, { schritte: [], anzahl: 0, koerperNeu: false, zeigen: true }));
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, B, H, gl.RGBA, gl.UNSIGNED_BYTE, d);       // at once, before the picture is handed over
        var c = document.createElement('canvas'); c.width = B; c.height = H; var x = c.getContext('2d'), i = x.createImageData(B, H);
        for (var y = 0; y < H; y++) { i.data.set(d.subarray((H - 1 - y) * B * 4, (H - y) * B * 4), y * B * 4); }
        x.putImageData(i, 0, 0); return c;
    }
    async fertig() { this.gl.finish(); var p = new Uint8Array(4); this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, null); this.gl.readPixels(0, 0, 1, 1, this.gl.RGBA, this.gl.UNSIGNED_BYTE, p); }
}
