/* MatschLAB - regel.js: the rules of the simulation, written once for both ways (WebGPU compute and WebGL 2 fragment shader).
   uebersetze() turns this small common language into WGSL or GLSL ES 3.00. Only whole numbers are used for the rules, so both ways give
   exactly the same grains - tests/t-gleich.js compares them.

   Method: cellular automaton on 2 x 2 blocks (Margolus neighbourhood). Every block belongs to exactly one step, grains only change places
   inside a block or turn one to one into something else: nothing gets lost. The four offsets alternate.

   A cell = 4 bytes: x material | y bits 0-3 shade, 4 flow direction, 5 changed in this picture, 6 sieve (belongs to the PLACE), 7 body (PLACE)
                     z life | w bits 0-6 number of the reaction it came from, 7 fell in this picture

   Rules of the language: one declaration per line start, braces always, no ?: (use wahl*), no out/inout, float literals with a dot, u for uint. */
import { S, N } from './stoffe.js';

export function uebersetze(q, wgsl) {
    if (!wgsl) { return q; }
    var typ = { float: 'f32', int: 'i32', uint: 'u32', bool: 'bool', vec2: 'vec2f', vec3: 'vec3f', vec4: 'vec4f', ivec2: 'vec2i', ivec4: 'vec4i', uvec2: 'vec2u', uvec4: 'vec4u' };
    var tn = 'float|int|uint|bool|vec2|vec3|vec4|ivec2|ivec4|uvec2|uvec4';
    q = q.replace(/\/\/[^\n]*/g, '');
    // functions
    q = q.replace(new RegExp('^(void|' + tn + ')\\s+(\\w+)\\s*\\(([^)]*)\\)\\s*\\{', 'gm'), function (m, r, name, par) {
        var p = par.trim() ? par.split(',').map(function (x) { var w = x.trim().split(/\s+/); return w[1] + ': ' + typ[w[0]]; }).join(', ') : '';
        return 'fn ' + name + '(' + p + ')' + (r === 'void' ? '' : ' -> ' + typ[r]) + ' {';
    });
    q = q.replace(new RegExp('^const\\s+(' + tn + ')\\s+(\\w+)', 'gm'), function (m, t, n) { return 'const ' + n + ': ' + typ[t]; });
    q = q.replace(new RegExp('^(' + tn + ')\\s+(\\w+(?:\\s*,\\s*\\w+)*)\\s*;', 'gm'), function (m, t, n) {      // globals
        return n.split(',').map(function (x) { return 'var<private> ' + x.trim() + ': ' + typ[t] + ';'; }).join(' ');
    });
    // local declarations: at a line start, after { or ; or in for (
    q = q.replace(new RegExp('((?:^|[{;(])\\s*)(' + tn + ')\\s+(\\w+)\\s*(=|;)', 'gm'), function (m, vor, t, n, e) { return vor + 'var ' + n + ': ' + typ[t] + (e === ';' ? ';' : ' ='); });
    // casts
    q = q.replace(new RegExp('\\b(' + tn + ')\\(', 'g'), function (m, t) { return typ[t] + '('; });
    return q;
}

export const VORSPANN = {
    gl: ['float wahlF(bool c, float a, float b) { return c ? a : b; }', 'uint wahlU(bool c, uint a, uint b) { return c ? a : b; }', 'int wahlI(bool c, int a, int b) { return c ? a : b; }',
        'vec3 wahlV(bool c, vec3 a, vec3 b) { return c ? a : b; }', 'uvec4 wahlZ(bool c, uvec4 a, uvec4 b) { return c ? a : b; }', 'float winkel(float y, float x) { return atan(y, x); }'].join('\n') + '\n',
    wgsl: ['fn wahlF(c: bool, a: f32, b: f32) -> f32 { return select(b, a, c); }', 'fn wahlU(c: bool, a: u32, b: u32) -> u32 { return select(b, a, c); }', 'fn wahlI(c: bool, a: i32, b: i32) -> i32 { return select(b, a, c); }',
        'fn wahlV(c: bool, a: vec3f, b: vec3f) -> vec3f { return select(b, a, c); }', 'fn wahlZ(c: bool, a: vec4u, b: vec4u) -> vec4u { return select(b, a, c); }', 'fn winkel(y: f32, x: f32) -> f32 { return atan2(y, x); }'].join('\n') + '\n'
};

export const NAMEN = Object.keys(S).map(function (k) { return 'const uint M_' + k + ' = ' + S[k] + 'u;'; }).join('\n') + '\nconst uint N_STOFFE = ' + N + 'u;\n';

const GEMEINSAM = `
uint wuerfel(uint x, uint y, uint s) {
    uint h = x * 374761393u + y * 668265263u + s * 2246822519u;
    h = (h ^ (h >> 13u)) * 1274126177u;
    h = (h ^ (h >> 15u)) * 2654435761u;
    return h ^ (h >> 16u);
}
uint weiter(uint h) {
    uint g = h * 1664525u + 1013904223u;
    g = (g ^ (g >> 15u)) * 2246822519u;
    return g ^ (g >> 13u);
}
uvec4 hole(ivec2 p) {
    if (p.x < 0 || p.y < 0 || p.x >= i_breite || p.y >= i_hoehe) { return uvec4(M_WAND, 0u, 0u, 0u); }
    return zelle(p);
}
`;

/* ---------- one step ---------- */
export const SCHRITT = GEMEINSAM + `
uvec4 za, zb, zc, zd;
uvec4 pa, pb, pc, pd;
uvec4 qa, qb, qc, qd;
uint ga, gb, gc, gd;

uvec4 neu(uint m, uint x, uint farbe, uint marke) {
    uint l = reg(m * 3u + 2u).z;
    if (l > 0u) { l = l + ((((x >> 9u) & 255u) * l) >> 9u); }
    uint f = wahlU(farbe == 0u, x & 15u, farbe - 1u);
    return uvec4(m, f | ((x >> 4u) & 16u), min(l, 255u), marke);
}
uvec4 altere(uvec4 z, uint x, int y) {
    uvec4 t = reg(z.x * 3u + 2u);
    if (t.x == 0u || (x >> 8u) >= t.x) { return z; }
    if (z.z > 0u) { return uvec4(z.x, z.y, z.z - 1u, z.w); }
    if (t.w == 1u && y > i_wolken) { return uvec4(z.x, z.y, 12u, z.w); }
    if (t.w == 2u) { return neu(M_WASSER, x, 0u, 55u); }
    if (t.w == 4u && (x & 3u) != 0u) { return uvec4(0u, 0u, 0u, 0u); }
    if (t.y == M_LUFT) { return uvec4(0u, 0u, 0u, 0u); }
    return neu(t.y, x, 0u, z.w & 127u);
}
bool frei(uvec4 z) {
    return z.x == M_LUFT || z.x == M_RAUCH;
}
bool fest(uvec4 p) {
    return p.x == 3u;
}
// may a grain with these properties stand on a place with these marks?
bool darf(uvec4 p, uvec4 q, uint g) {
    if (p.x == 0u) { return true; }
    if (g == 0u) { return true; }
    if ((g & 128u) != 0u) { return false; }
    return (q.z & 1u) == 0u;
}
void tauAC() {
    uvec4 t = za; za = zc; zc = t;
    t = pa; pa = pc; pc = t;
    t = qa; qa = qc; qc = t;
}
void tauBD() {
    uvec4 t = zb; zb = zd; zd = t;
    t = pb; pb = pd; pd = t;
    t = qb; qb = qd; qd = t;
}
void tauAD() {
    uvec4 t = za; za = zd; zd = t;
    t = pa; pa = pd; pd = t;
    t = qa; qa = qd; qd = t;
}
void tauBC() {
    uvec4 t = zb; zb = zc; zc = t;
    t = pb; pb = pc; pc = t;
    t = qb; qb = qc; qc = t;
}
void tauAB() {
    uvec4 t = za; za = zb; zb = t;
    t = pa; pa = pb; pb = t;
    t = qa; qa = qb; qb = t;
}
void tauCD() {
    uvec4 t = zc; zc = zd; zd = t;
    t = pc; pc = pd; pd = t;
    t = qc; qc = qd; qd = t;
}
uvec4 gefallen(uvec4 z, uvec4 p) {
    if (p.x == 1u || p.x == 2u) { return uvec4(z.x, z.y, z.z, z.w | 128u); }
    return z;
}
// chance to fall: the slower of the two, thick liquids hold back
uint fallchance(uvec4 p1, uvec4 q1, uvec4 p2, uvec4 q2) {
    uint w = min(p1.z, p2.z);
    if (p1.x != 0u && p2.x != 0u) { w = w * (300u - max(q1.w, q2.w)) / 420u; }
    return w;
}
// a sinks past b (a above b)
bool sinkt(uvec4 p1, uvec4 q1, uint g1, uvec4 p2, uvec4 q2, uint g2, uint x) {
    if (p1.y <= p2.y || fest(p1) || fest(p2)) { return false; }
    if (p1.x == 1u && p2.x == 1u) { return false; }
    if (!darf(p1, q1, g2) || !darf(p2, q2, g1)) { return false; }
    return (x & 255u) <= fallchance(p1, q1, p2, q2);
}
// h heavy above, l light target diagonal below, u straight below h, n beside h
bool rutscht(uvec4 h, uvec4 hq, uint hg, uvec4 l, uvec4 lq, uint lg, uvec4 u, uvec4 n, uint x) {
    if (h.y <= l.y || fest(h) || fest(l)) { return false; }
    if (h.x == 1u && l.x == 1u) { return false; }
    if (!fest(u) && u.y < h.y && !(h.x == 1u && u.x == 1u)) { return false; }
    if (fest(n) || n.y > h.y || (h.x == 1u && n.x == 1u)) { return false; }
    if (!darf(h, hq, lg) || !darf(l, lq, hg)) { return false; }
    uint w = wahlU(h.x == 0u, lq.x, hq.x);
    if (l.x == 2u) { w = w >> 1u; }
    return (x & 255u) < w;
}
// sideways: 0 nothing, 1 change places, 2 left one turns round, 3 right one turns round
uint seitlich(uvec4 l, uvec4 lp, uvec4 lq, uint lg, uvec4 lu, uvec4 r, uvec4 rp, uvec4 rq, uint rg, uvec4 ru, uint x) {
    if (fest(lp) && fest(rp)) { return 0u; }
    bool rechts = (l.y & 16u) != 0u;
    if (lp.x == 2u && rechts && !(lu.x != 3u && lu.y < lp.y)) {
        if (rp.x != 3u && rp.y < lp.y && darf(lp, lq, rg) && darf(rp, rq, lg)) { return wahlU((x & 255u) < lp.w, 1u, 0u); }
        return 2u;
    }
    bool links = (r.y & 16u) == 0u;
    if (rp.x == 2u && links && !(ru.x != 3u && ru.y < rp.y)) {
        if (lp.x != 3u && lp.y < rp.y && darf(rp, rq, lg) && darf(lp, lq, rg)) { return wahlU((x & 255u) < rp.w, 1u, 0u); }
        return 3u;
    }
    if (lp.x == 0u && rp.x == 0u && l.x != r.x) {
        return wahlU((x & 255u) < max(lp.w, rp.w), 1u, 0u);
    }
    return 0u;
}

void block(ivec2 o) {
    za = hole(o);
    zb = hole(o + ivec2(1, 0));
    zc = hole(o + ivec2(0, 1));
    zd = hole(o + ivec2(1, 1));
    ga = za.y & 192u;
    gb = zb.y & 192u;
    gc = zc.y & 192u;
    gd = zd.y & 192u;
    uint behalte = wahlU(i_erster == 1u, 15u + 16u, 15u + 16u + 32u);
    uint behaltw = wahlU(i_erster == 1u, 127u, 255u);
    za.y = za.y & behalte;
    zb.y = zb.y & behalte;
    zc.y = zc.y & behalte;
    zd.y = zd.y & behalte;
    za.w = za.w & behaltw;
    zb.w = zb.w & behaltw;
    zc.w = zc.w & behaltw;
    zd.w = zd.w & behaltw;
    if ((za.x | zb.x | zc.x | zd.x) == 0u) {
        za.y = ga; zb.y = gb; zc.y = gc; zd.y = gd;
        return;
    }
    uvec4 va = za;
    uvec4 vb = zb;
    uvec4 vc = zc;
    uvec4 vd = zd;
    uint x0 = wuerfel(uint(o.x + 2), uint(o.y + 2), i_schritt);
    uint x1 = weiter(x0);
    uint x2 = weiter(x1);
    uint x3 = weiter(x2);
    uint x4 = weiter(x3);

    // 1. growing old
    za = altere(za, x1, o.y);
    zb = altere(zb, x2, o.y);
    zc = altere(zc, x3, o.y + 1);
    zd = altere(zd, x4, o.y + 1);

    // 2. one pair may react
    uint k = (x0 >> 5u) % 6u;
    uvec4 r1 = za;
    uvec4 r2 = zb;
    if (k == 1u) { r1 = zc; r2 = zd; }
    if (k == 2u) { r1 = za; r2 = zc; }
    if (k == 3u) { r1 = zb; r2 = zd; }
    if (k == 4u) { r1 = za; r2 = zd; }
    if (k == 5u) { r1 = zb; r2 = zc; }
    uvec2 e = rea(r1.x * N_STOFFE + r2.x);
    uint x5 = weiter(x4);
    // moss and slime grow by drinking, but only as often as their life says
    bool trinkt1 = (r1.x == M_MOOS || r1.x == M_SCHLEIM) && (e.x & 255u) == r1.x && ((e.x >> 8u) & 255u) == r1.x;
    bool trinkt2 = (r2.x == M_MOOS || r2.x == M_SCHLEIM) && (e.x & 255u) == r2.x && ((e.x >> 8u) & 255u) == r2.x;
    if ((trinkt1 && r1.z == 0u) || (trinkt2 && r2.z == 0u)) { e.y = 0u; }
    if (e.y > 0u && (x5 >> 8u) < e.y) {
        uint n1 = e.x & 255u;
        uint n2 = (e.x >> 8u) & 255u;
        uint marke = (e.x >> 16u) & 127u;
        uint farbe = e.x >> 24u;
        uint x6 = weiter(x5);
        if (n1 != r1.x) { r1 = neu(n1, x6, wahlU(n1 == M_SPROSS || n1 == M_KNOSPE, farbe, 0u), marke); }
        if (n2 != r2.x) { r2 = neu(n2, x6 >> 7u, wahlU(n2 == M_SPROSS || n2 == M_KNOSPE, farbe, 0u), marke); }
        if (trinkt1) { r1.z = r1.z - 1u; r2.z = r1.z; }
        if (trinkt2) { r2.z = r2.z - 1u; r1.z = r2.z; }
        if (r1.x == M_LUFT) { r1 = uvec4(0u, 0u, 0u, 0u); }
        if (r2.x == M_LUFT) { r2 = uvec4(0u, 0u, 0u, 0u); }
        if (k == 0u) { za = r1; zb = r2; }
        if (k == 1u) { zc = r1; zd = r2; }
        if (k == 2u) { za = r1; zc = r2; }
        if (k == 3u) { zb = r1; zd = r2; }
        if (k == 4u) { za = r1; zd = r2; }
        if (k == 5u) { zb = r1; zc = r2; }
    } else if (r1.x == M_MAGNET && r2.x == M_SPAENE && (r2.w & 127u) != 56u) {
        if (k == 0u) { zb.w = 56u; zb.z = 1u; }
        if (k == 1u) { zd.w = 56u; zd.z = 1u; }
        if (k == 2u) { zc.w = 56u; zc.z = 1u; }
        if (k == 3u) { zd.w = 56u; zd.z = 1u; }
        if (k == 4u) { zd.w = 56u; zd.z = 1u; }
        if (k == 5u) { zc.w = 56u; zc.z = 1u; }
    }

    // 3. growing
    if ((x1 >> 8u) < i_wachs) {
        bool quer = (x2 & 7u) < 3u;
        if (zc.x == M_SPROSS || zd.x == M_SPROSS) {
            bool links = zc.x == M_SPROSS;
            uvec4 t = wahlZ(links, zc, zd);
            bool nachA = links != quer;
            uvec4 ziel = wahlZ(nachA, za, zb);
            uvec4 zp = reg(ziel.x * 3u);
            if (frei(ziel) || zp.x == 1u || zp.x == 2u) {
                uvec4 kopf = uvec4(M_SPROSS, t.y, t.z - 1u, t.w);
                uvec4 rest = uvec4(M_STIEL, (x3 >> 3u) & 15u, 0u, t.w);
                if (t.z == 0u) {
                    if (frei(ziel)) { kopf = ziel; rest = uvec4(M_KNOSPE, t.y, 0u, t.w); } else { kopf = uvec4(M_SPROSS, t.y, 6u, t.w); rest = ziel; }
                } else if (!frei(ziel)) { rest = ziel; }
                if (nachA) { za = kopf; } else { zb = kopf; }
                if (links) { zc = rest; } else { zd = rest; }
                if ((x3 & 31u) == 0u && t.z > 8u) {
                    if (links && zd.x == M_LUFT) { zd = uvec4(M_BLATT, (x3 >> 5u) & 15u, i_blatt, t.w); }
                    if (!links && zc.x == M_LUFT) { zc = uvec4(M_BLATT, (x3 >> 5u) & 15u, i_blatt, t.w); }
                }
            } else if ((x3 & 63u) == 0u) {
                uvec4 ende = uvec4(M_KNOSPE, t.y, 0u, t.w);
                if (links) { zc = ende; } else { zd = ende; }
            }
        }
        if (zc.x == M_ALGTIP || zd.x == M_ALGTIP) {
            bool links2 = zc.x == M_ALGTIP;
            uvec4 t2 = wahlZ(links2, zc, zd);
            bool nachA2 = links2 != quer;
            uvec4 ziel2 = wahlZ(nachA2, za, zb);
            if ((ziel2.x == M_WASSER || ziel2.x == M_LEUCHTWASSER) && t2.z > 0u) {
                uvec4 kopf2 = uvec4(M_ALGTIP, t2.y, t2.z - 1u, t2.w);
                if (nachA2) { za = kopf2; } else { zb = kopf2; }
                uvec4 rest2 = uvec4(M_ALGE, (x3 >> 3u) & 15u, 0u, t2.w);
                if (links2) { zc = rest2; } else { zd = rest2; }
            } else if (t2.z == 0u || (x3 & 63u) == 0u) {
                uvec4 ende2 = uvec4(M_ALGE, 15u, 0u, t2.w);
                if (links2) { zc = ende2; } else { zd = ende2; }
            }
        }
        // leaves and algae get wide
        if (za.x == M_BLATT && za.z > 0u && zb.x == M_LUFT) { zb = uvec4(M_BLATT, za.y, za.z - 1u, za.w); za.z = 0u; }
        else if (zb.x == M_BLATT && zb.z > 0u && za.x == M_LUFT) { za = uvec4(M_BLATT, zb.y, zb.z - 1u, zb.w); zb.z = 0u; }
        // spores and flower seeds take root as soon as they lie on something
        uvec4 sp = za;
        uvec4 su = zc;
        if ((x2 & 256u) != 0u) { sp = zb; su = zd; }
        if (sp.x == M_SPORE || sp.x == M_BLUMENKERN) {
            uvec4 up = reg(su.x * 3u);
            if ((up.x == 3u && (su.x < M_MOOS || su.x == M_MOOS)) || (up.x == 1u && su.x != M_SPORE && su.x != M_BLUMENKERN && su.x != M_SCHAUM)) {
                uvec4 wurzel = uvec4(M_KNOSPE, 10u, 0u, 100u);
                if (sp.x == M_BLUMENKERN) { wurzel = uvec4(M_SPROSS, 8u, i_kurz + ((x3 >> 4u) & 31u), 101u); }
                if ((x2 & 256u) != 0u) { zb = wurzel; } else { za = wurzel; }
            }
        }
    }
    // embers send up flames
    if ((x3 >> 8u) < i_feuer) {
        if (zc.x == M_GLUT && za.x == M_LUFT) { za = neu(M_FEUER, x4, 0u, 0u); }
        if (zd.x == M_GLUT && zb.x == M_LUFT) { zb = neu(M_FEUER, x4 >> 3u, 0u, 0u); }
    }

    // 4. moving
    pa = reg(za.x * 3u);
    pb = reg(zb.x * 3u);
    pc = reg(zc.x * 3u);
    pd = reg(zd.x * 3u);
    // a place inside a body (wheel, seesaw, marble) counts as solid as long as it is empty
    if ((ga & 128u) != 0u && pa.x == 0u) { pa = uvec4(3u, 255u, 0u, 0u); }
    if ((gb & 128u) != 0u && pb.x == 0u) { pb = uvec4(3u, 255u, 0u, 0u); }
    if ((gc & 128u) != 0u && pc.x == 0u) { pc = uvec4(3u, 255u, 0u, 0u); }
    if ((gd & 128u) != 0u && pd.x == 0u) { pd = uvec4(3u, 255u, 0u, 0u); }
    if (!(fest(pa) && fest(pb) && fest(pc) && fest(pd))) {
        qa = reg(za.x * 3u + 1u);
        qb = reg(zb.x * 3u + 1u);
        qc = reg(zc.x * 3u + 1u);
        qd = reg(zd.x * 3u + 1u);
        bool weg = false;
        uint y0 = weiter(x5);

        // shovels: what lies in the circle flies to its middle and comes along
        for (int i = 0; i < i_griffe; i++) {
            ivec4 h = griff(i);
            ivec2 d = h.xy - o;
            if (!weg && d.x * d.x + d.y * d.y < h.z * h.z) {
                weg = true;
                uint ax = uint(abs(d.x));
                uint ay = uint(abs(d.y));
                if ((y0 & 1023u) * (ax + ay + 1u) < ax * 1024u) {
                    if (d.x > 0) {
                        if (pa.x == 1u || pa.x == 2u) { if (pb.x == 0u && darf(pa, qa, gb)) { tauAB(); } }
                        if (pc.x == 1u || pc.x == 2u) { if (pd.x == 0u && darf(pc, qc, gd)) { tauCD(); } }
                    } else {
                        if (pb.x == 1u || pb.x == 2u) { if (pa.x == 0u && darf(pb, qb, ga)) { tauAB(); } }
                        if (pd.x == 1u || pd.x == 2u) { if (pc.x == 0u && darf(pd, qd, gc)) { tauCD(); } }
                    }
                } else {
                    if (d.y > 0) {
                        if (pa.x == 1u || pa.x == 2u) { if (pc.x == 0u && darf(pa, qa, gc)) { tauAC(); } }
                        if (pb.x == 1u || pb.x == 2u) { if (pd.x == 0u && darf(pb, qb, gd)) { tauBD(); } }
                    } else {
                        if (pc.x == 1u || pc.x == 2u) { if (pa.x == 0u && darf(pc, qc, ga)) { tauAC(); } }
                        if (pd.x == 1u || pd.x == 2u) { if (pb.x == 0u && darf(pd, qd, gb)) { tauBD(); } }
                    }
                }
            }
        }
        // bodies (wheel, seesaw) push out what is inside them
        if (((ga | gb | gc | gd) & 128u) != 0u) {
            uint kk = (y0 >> 11u) & 7u;
            bool ia = (ga & 128u) != 0u;
            bool ib = (gb & 128u) != 0u;
            bool ic = (gc & 128u) != 0u;
            bool id = (gd & 128u) != 0u;
            bool la = pa.x == 1u || pa.x == 2u;
            bool lb = pb.x == 1u || pb.x == 2u;
            bool lc = pc.x == 1u || pc.x == 2u;
            bool ld = pd.x == 1u || pd.x == 2u;
            if (kk < 3u) {
                if (ic && lc && !ia && pa.x == 0u) { tauAC(); weg = true; }
                if (id && ld && !ib && pb.x == 0u) { tauBD(); weg = true; }
            } else if (kk < 6u) {
                if (ia != ib && ((ia && la && pb.x == 0u) || (ib && lb && pa.x == 0u))) { tauAB(); weg = true; }
                if (ic != id && ((ic && lc && pd.x == 0u) || (id && ld && pc.x == 0u))) { tauCD(); weg = true; }
            } else if (ia != ic || ib != id) {
                if (ia && la && !ic && pc.x == 0u) { tauAC(); weg = true; }
                if (ib && lb && !id && pd.x == 0u) { tauBD(); weg = true; }
            }
        }
        // wind and shaking
        if (i_wind == 1u && !weg) {
            ivec2 w = wind(o);
            uint wx = uint(abs(w.x));
            uint wy = uint(abs(w.y));
            uint r8 = (y0 >> 3u) & 127u;
            uint f8 = (y0 >> 12u) & 255u;
            if (wx > r8) {
                if (w.x > 0) {
                    if (pc.x != 0u && !fest(pc) && pb.x == 0u && f8 < (qc.y >> 1u) && darf(pc, qc, gb)) { tauBC(); weg = true; }
                    else if (pa.y > pb.y && !fest(pa) && !fest(pb) && f8 < qa.y && darf(pa, qa, gb)) { tauAB(); weg = true; }
                    if (!weg && pc.y > pd.y && !fest(pc) && !fest(pd) && f8 < qc.y && darf(pc, qc, gd)) { tauCD(); weg = true; }
                } else {
                    if (pd.x != 0u && !fest(pd) && pa.x == 0u && f8 < (qd.y >> 1u) && darf(pd, qd, ga)) { tauAD(); weg = true; }
                    else if (pb.y > pa.y && !fest(pa) && !fest(pb) && f8 < qb.y && darf(pb, qb, ga)) { tauAB(); weg = true; }
                    if (!weg && pd.y > pc.y && !fest(pc) && !fest(pd) && f8 < qd.y && darf(pd, qd, gc)) { tauCD(); weg = true; }
                }
                // clouds and steam go along although they are lighter
                if (!weg && pa.x == 0u && pb.x == 0u && za.x != zb.x) { if ((za.x != 0u) == (w.x > 0)) { tauAB(); weg = true; } }
                if (!weg && pc.x == 0u && pd.x == 0u && zc.x != zd.x) { if ((zc.x != 0u) == (w.x > 0)) { tauCD(); weg = true; } }
            }
            if (wy > r8 && !weg) {
                if (w.y < 0) {
                    bool stark = wy > 100u;
                    if (pc.x != 0u && !fest(pc) && pa.x == 0u && (stark || f8 < qc.y) && darf(pc, qc, ga)) { tauAC(); weg = true; }
                    if (pd.x != 0u && !fest(pd) && pb.x == 0u && (stark || f8 < qd.y) && darf(pd, qd, gb)) { tauBD(); weg = true; }
                }
            }
        }
        if (!weg) {
            // gravity
            bool m1 = sinkt(pa, qa, ga, pc, qc, gc, y0);
            if (m1) { tauAC(); zc = gefallen(zc, pc); }
            bool m2 = sinkt(pb, qb, gb, pd, qd, gd, y0 >> 8u);
            if (m2) { tauBD(); zd = gefallen(zd, pd); }
            bool m3 = false;
            uint y1 = weiter(y0);
            if (!m1 && !m2) {
                if ((y1 & 1u) == 0u) {
                    m3 = rutscht(pa, qa, ga, pd, qd, gd, pc, pb, y1 >> 1u);
                    if (m3) { tauAD(); zd = gefallen(zd, pd); }
                    else {
                        m3 = rutscht(pb, qb, gb, pc, qc, gc, pd, pa, y1 >> 1u);
                        if (m3) { tauBC(); zc = gefallen(zc, pc); }
                    }
                } else {
                    m3 = rutscht(pb, qb, gb, pc, qc, gc, pd, pa, y1 >> 1u);
                    if (m3) { tauBC(); zc = gefallen(zc, pc); }
                    else {
                        m3 = rutscht(pa, qa, ga, pd, qd, gd, pc, pb, y1 >> 1u);
                        if (m3) { tauAD(); zd = gefallen(zd, pd); }
                    }
                }
            }
            // sideways
            if (!m3) {
                if (!m1 && !m2) {
                    uint s1 = seitlich(za, pa, qa, ga, pc, zb, pb, qb, gb, pd, y1 >> 9u);
                    if (s1 == 1u) { tauAB(); }
                    if (s1 == 2u) { za.y = za.y ^ 16u; }
                    if (s1 == 3u) { zb.y = zb.y ^ 16u; }
                }
                if (pc.x == 2u || pd.x == 2u || ((pc.x | pd.x) == 0u && zc.x != zd.x)) {
                    uvec4 pu = reg(hole(o + ivec2(0, 2)).x * 3u);
                    uvec4 pv = reg(hole(o + ivec2(1, 2)).x * 3u);
                    uint s2 = seitlich(zc, pc, qc, gc, pu, zd, pd, qd, gd, pv, y1 >> 17u);
                    if (s2 == 1u) { tauCD(); }
                    if (s2 == 2u) { zc.y = zc.y ^ 16u; }
                    if (s2 == 3u) { zd.y = zd.y ^ 16u; }
                }
                // glow worms wander about
                uint y2 = weiter(y1);
                if ((y2 & 3u) == 0u) {
                    if (((pa.x == 4u && pb.x == 0u) || (pb.x == 4u && pa.x == 0u)) && (y2 & 4u) == 0u) { tauAB(); }
                    else if (pc.x == 4u && pa.x == 0u && (y2 & 8u) == 0u && darf(pc, qc, ga)) { tauAC(); }
                    else if (pd.x == 4u && pb.x == 0u && darf(pd, qd, gb)) { tauBD(); }
                }
            }
        }
    }
    // 5. note what has changed (direction alone does not count, still water may sleep)
    if (za.x != va.x || za.z != va.z || (za.y & 15u) != (va.y & 15u) || za.w != va.w) { za.y = za.y | 32u; }
    if (zb.x != vb.x || zb.z != vb.z || (zb.y & 15u) != (vb.y & 15u) || zb.w != vb.w) { zb.y = zb.y | 32u; }
    if (zc.x != vc.x || zc.z != vc.z || (zc.y & 15u) != (vc.y & 15u) || zc.w != vc.w) { zc.y = zc.y | 32u; }
    if (zd.x != vd.x || zd.z != vd.z || (zd.y & 15u) != (vd.y & 15u) || zd.w != vd.w) { zd.y = zd.y | 32u; }
    za.y = za.y | ga;
    zb.y = zb.y | gb;
    zc.y = zc.y | gc;
    zd.y = zd.y | gd;
}
bool schlaeft(ivec2 o) {
    if (i_wecker == 1u) { return false; }
    ivec2 k = ivec2(clamp(o.x, 0, i_breite - 1) / 16, clamp(o.y, 0, i_hoehe - 1) / 16);
    return wachheit(k) == 0u;
}
`;

/* ---------- the wide step ----------
   Neighbours alone let a liquid get level far too slowly (only its outermost grains move). Here two places in a row, i_versatzx apart, may
   change places: a grain at a slope or in a wall of water jumps to where it can fall, as if pressed from above. Pairs again, so nothing gets lost. */
export const WEITE = GEMEINSAM + `
bool offen(uvec4 z) {
    return reg(z.x * 3u).x == 0u;
}
uvec4 weite(ivec2 p) {
    uvec4 selbst = zelle(p);
    int d = i_versatzx;
    bool istLinks = (((p.x + i_versatzy) / d) & 1) == 0;
    int xl = wahlI(istLinks, p.x, p.x - d);
    if (xl < 0 || xl + d >= i_breite) { return selbst; }
    ivec2 pl = ivec2(xl, p.y);
    ivec2 pr = ivec2(xl + d, p.y);
    uvec4 l = zelle(pl);
    uvec4 r = zelle(pr);
    bool nachRechts = !offen(l);
    if (nachRechts == !offen(r)) { return selbst; }
    if (wachheit(ivec2(pl.x / 16, pl.y / 16)) == 0u && wachheit(ivec2(pr.x / 16, pr.y / 16)) == 0u) { return selbst; }
    uvec4 von = wahlZ(nachRechts, l, r);
    uvec4 nach = wahlZ(nachRechts, r, l);
    int xv = wahlI(nachRechts, pl.x, pr.x);
    int xn = wahlI(nachRechts, pr.x, pl.x);
    uvec4 vp = reg(von.x * 3u);
    if (vp.x != 1u && vp.x != 2u) { return selbst; }
    bool fluss = vp.x == 2u;
    if (((von.y | nach.y) & 192u) != 0u) { return selbst; }
    uvec4 up = reg(hole(ivec2(xv, p.y + 1)).x * 3u);
    if (up.x != 3u && up.y < vp.y) { return selbst; }
    if (fluss) {
        // sideways if it can fall there or if more liquid presses from above
        if (!offen(hole(ivec2(xn, p.y + 1))) && reg(hole(ivec2(xv, p.y - 1)).x * 3u).x != 2u) { return selbst; }
    } else {
        if (!offen(hole(ivec2(xn, p.y + 1)))) { return selbst; }
        if (!offen(hole(ivec2(xn, p.y + 2))) || !offen(hole(ivec2(xn, p.y + 1 + d / 2)))) { return selbst; }
    }
    for (int i = 1; i < d; i++) {
        uvec4 w = zelle(ivec2(xl + i, p.y));
        uint art = reg(w.x * 3u).x;
        if ((w.y & 192u) != 0u) { return selbst; }
        if (!(art == 0u || (fluss && art == 2u))) { return selbst; }
    }
    uint x = wuerfel(uint(xl), uint(p.y), i_schritt + 77u);
    uint rutsch = reg(von.x * 3u + 1u).x;
    if (rutsch < 45u) { rutsch = 0u; }
    if ((x & 255u) >= wahlU(fluss, vp.w, rutsch)) { return selbst; }
    if (p.x == xn) { return uvec4(von.x, (von.y & 31u) | 32u, von.z, von.w | 128u); }
    return uvec4(nach.x, (nach.y & 31u) | 32u, nach.z, nach.w);
}
`;

/* ---------- pouring, digging, building: up to 48 shapes in one go ----------
   e0 = x0 y0 x1 y1 (cells)   e1 = r0 r1 density kind(0 capsule, 1 half ellipse on top, 2 ellipse, 3 box)   e2 = material shade(16 = by chance) life(-1 = normal) mode
   mode: 1 into air, 2 into liquids, 4 over everything, 8 only plants, 16 body, 32 sieve, 64 break solids, 128 take the sieve away, 32768 into powders, 65536 only where a pipe is, 131072 only the letters of the title, + 256 * mark (below 128) */
export const EINGRIFF = GEMEINSAM + `
bool drin(vec2 p, vec4 a, vec4 b) {
    if (b.w > 2.5) { return p.x >= a.x && p.x < a.z && p.y >= a.y && p.y < a.w; }
    if (b.w > 0.5) {
        vec2 d = (p - a.xy) / vec2(max(b.x, 0.5), max(b.y, 0.5));
        return dot(d, d) <= 1.0 && (b.w > 1.5 || p.y <= a.y);
    }
    vec2 ab = a.zw - a.xy;
    float t = clamp(dot(p - a.xy, ab) / max(dot(ab, ab), 0.0001), 0.0, 1.0);
    vec2 d2 = p - a.xy - ab * t;
    float r = mix(b.x, b.y, t);
    return dot(d2, d2) <= r * r;
}
uvec4 eingriff(ivec2 p) {
    uvec4 z = zelle(p);
    uvec4 alt = z;
    if (i_koerper == 1u) { z.y = z.y & 127u; }
    vec2 m = vec2(float(p.x) + 0.5, float(p.y) + 0.5);
    for (int i = 0; i < i_anzahl; i++) {
        vec4 a = form(i * 3);
        vec4 b = form(i * 3 + 1);
        if (drin(m, a, b)) {
            vec4 c = form(i * 3 + 2);
            uint x = wuerfel(uint(p.x), uint(p.y), i_schritt * 64u + uint(i));
            uint modus = uint(c.w);
            if (float(x >> 12u) < b.z * 1048576.0) {
                uint art = reg(z.x * 3u).x;
                if ((modus & 16u) != 0u) { z.y = z.y | 128u; }
                else if ((modus & 32u) != 0u) { z.y = z.y | 64u; }
                else if ((modus & 128u) != 0u) { z.y = z.y & 191u; }
                else if ((modus & 64u) != 0u) {
                    uint n = brocken(z.x);
                    if (n != z.x) { z = uvec4(n, (x & 15u) | (z.y & 192u) | 32u, 0u, 61u); }
                }
                else {
                    bool ja = (modus & 4u) != 0u && z.x != M_WAND;
                    if ((modus & 1u) != 0u && (art == 0u || art == 4u)) { ja = true; }
                    if ((modus & 2u) != 0u && art == 2u) { ja = true; }
                    if ((modus & 32768u) != 0u && art == 1u) { ja = true; }
                    if ((modus & 65536u) != 0u) { ja = z.x == M_ROHR; }
                    if ((modus & 131072u) != 0u) { ja = z.x == M_LOGO; }
                    if ((modus & 8u) != 0u && z.x >= M_MOOS && z.x <= M_GLUEH) { ja = true; }
                    if ((z.y & 128u) != 0u && uint(c.x) != 0u) { ja = false; }
                    if (ja) {
                        uint mm = uint(c.x);
                        uint f = wahlU(c.y > 15.5, x & 15u, uint(c.y));
                        uint l0 = reg(mm * 3u + 2u).z;
                        uint l = wahlU(c.z < 0.0, min(255u, l0 + ((((x >> 4u) & 255u) * l0) >> 8u)), uint(max(c.z, 0.0)));
                        z = uvec4(mm, f | (((x >> 13u) & 1u) << 4u) | (z.y & 192u) | 32u, l, (modus >> 8u) & 127u);
                    }
                }
            }
        }
    }
    if (z.y != alt.y) { z.y = z.y | 32u; }
    return z;
}
`;

/* ---------- the map: 160 x 128 fields for sounds, animals, discoveries ----------
   x a material found there | y fell (high half) and liquid (low half) | z number of a reaction | w solid (high) and changed (low) */
export const KARTE = GEMEINSAM + `
uvec4 karte(ivec2 k) {
    int f = i_breite / 160;
    uint n = uint(f * f);
    uint bm = 0u;
    uint bw = 0u;
    uint rm = 0u;
    uint rw = 0u;
    uint fall = 0u;
    uint nass = 0u;
    uint fst = 0u;
    uint neu = 0u;
    uint salz = wuerfel(uint(k.x), uint(k.y), i_schritt);
    for (int y = 0; y < f; y++) {
        for (int x = 0; x < f; x++) {
            uvec4 z = zelle(ivec2(k.x * f + x, k.y * f + y));
            salz = salz * 1664525u + 1013904223u;
            if ((z.y & 32u) != 0u) { neu = neu + 1u; }
            if (z.x != 0u) {
                uint w = 1u + (salz >> 20u);
                if (w > bw) { bw = w; bm = z.x; }
                if ((z.w & 127u) != 0u) { uint v = 1u + ((salz >> 8u) & 4095u); if (v > rw) { rw = v; rm = z.w & 127u; } }
                if ((z.w & 128u) != 0u) { fall = fall + 1u; }
                uint art = reg(z.x * 3u).x;
                if (art == 2u) { nass = nass + 1u; }
                if (art == 1u || art == 3u) { fst = fst + 1u; }
            }
        }
    }
    uint a = min(15u, (fall * 15u + n - 1u) / n);
    uint b = (nass * 15u + n / 2u) / n;
    uint c = min(15u, (fst * 15u + n / 2u) / n);
    uint d = min(15u, (neu * 15u + n - 1u) / n);
    return uvec4(bm, (a << 4u) | b, rm, (c << 4u) | d);
}
`;

/* ---------- which 16 x 16 tiles are awake ---------- */
export const WACH = `
uint wachTile(ivec2 k) {
    int g = 2560 / i_breite;
    uint s = 0u;
    for (int y = 0 - 2; y < g + 2; y++) {
        for (int x = 0 - 2; x < g + 2; x++) {
            ivec2 q = ivec2(clamp(k.x * 16 * 160 / i_breite + x, 0, 159), clamp(k.y * 16 * 160 / i_breite + y, 0, 127));
            s = s | (kartenfeld(q).w & 15u);
        }
    }
    if (s != 0u) { return 255u; }
    // the quiet ones get a turn now and then, so that slow things still happen
    uint t = uint(k.x * 7 + k.y * 13);
    if (((t + (i_schritt >> 3u)) & 7u) < 2u) { return 255u; }
    return 0u;
}
`;
