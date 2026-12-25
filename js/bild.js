/* MatschLAB - bild.js: how the grains look. Same small language as regel.js, one source for WebGPU and WebGL 2.
   farben   every cell -> four pictures in field size: solid, liquid, gas (colour x cover) and light (glow, foam, glitter, opacity of the liquid)
   weich    soft copies of the four (for smooth edges)
   licht    160 x 128: light of lava, fire, glow worms spreads round corners; w = depth below the surface of a liquid
   bild     the finished picture on the screen: laboratory, tank, grains, water, light */
const RAUSCHEN = `
float zuf(ivec2 p) {
    uint h = uint(p.x + 4096) * 374761393u + uint(p.y + 4096) * 668265263u;
    h = (h ^ (h >> 13u)) * 1274126177u;
    return float((h ^ (h >> 16u)) & 65535u) / 65535.0;
}
// from 1 at b down to 0 at a (a > b); smoothstep with the edges swapped is not defined everywhere
float faell(float a, float b, float x) {
    return 1.0 - smoothstep(b, a, x);
}
float rau(vec2 p) {
    vec2 g = floor(p);
    vec2 f = p - g;
    f = f * f * (vec2(3.0) - 2.0 * f);
    ivec2 i = ivec2(int(g.x), int(g.y));
    float a = mix(zuf(i), zuf(i + ivec2(1, 0)), f.x);
    float b = mix(zuf(i + ivec2(0, 1)), zuf(i + ivec2(1, 1)), f.x);
    return mix(a, b, f.y);
}
float wolk(vec2 p) {
    return rau(p) * 0.55 + rau(p * 2.13 + vec2(17.3, 5.1)) * 0.3 + rau(p * 4.31 + vec2(3.7, 41.9)) * 0.15;
}
// stones: x distance to the edge, y number of the stone
vec2 waben(vec2 p) {
    ivec2 g = ivec2(int(floor(p.x)), int(floor(p.y)));
    float d1 = 9.0;
    float d2 = 9.0;
    float nr = 0.0;
    for (int y = 0 - 1; y < 2; y++) {
        for (int x = 0 - 1; x < 2; x++) {
            ivec2 k = g + ivec2(x, y);
            float z = zuf(k);
            vec2 m = vec2(float(k.x), float(k.y)) + vec2(0.15 + 0.7 * z, 0.15 + 0.7 * zuf(k + ivec2(57, 113)));
            float d = length(p - m);
            if (d < d1) { d2 = d1; d1 = d; nr = z; } else if (d < d2) { d2 = d; }
        }
    }
    return vec2(d2 - d1, nr);
}
vec3 bunt(float h) {
    vec3 k = abs(fract(vec3(h, h + 0.6667, h + 0.3333)) * 6.0 - vec3(3.0)) - vec3(1.0);
    return clamp(k, vec3(0.0), vec3(1.0));
}
`;

export const FARBEN = RAUSCHEN + `
vec4 f0, f1, f2, f3;

vec3 bluete(uint s) {
    if (s == 0u) { return vec3(1.0, 0.42, 0.68); }
    if (s == 1u) { return vec3(1.0, 0.62, 0.82); }
    if (s == 2u) { return vec3(1.0, 0.78, 0.1); }
    if (s == 3u) { return vec3(1.0, 0.9, 0.36); }
    if (s == 4u) { return vec3(0.96, 0.97, 1.0); }
    if (s == 5u) { return vec3(0.82, 0.88, 1.0); }
    if (s == 6u) { return vec3(0.62, 0.3, 0.95); }
    if (s == 7u) { return vec3(0.8, 0.55, 1.0); }
    if (s == 8u) { return vec3(1.0, 0.42, 0.14); }
    if (s == 9u) { return vec3(1.0, 0.62, 0.26); }
    if (s == 10u) { return vec3(0.22, 0.52, 1.0); }
    if (s == 11u) { return vec3(0.45, 0.76, 1.0); }
    if (s == 12u) { return vec3(0.92, 0.12, 0.2); }
    if (s == 13u) { return vec3(0.42, 0.22, 0.1); }
    if (s == 14u) { return vec3(1.0, 0.74, 0.12); }
    return vec3(1.0, 0.95, 0.7);
}
bool nachbar(ivec2 p) {
    if (p.x < 0 || p.y < 0 || p.x >= i_breite || p.y >= i_hoehe) { return false; }
    return zelle(p).x == M_GLUEH;
}
void farben(ivec2 p) {
    uvec4 z = zelle(p);
    f0 = vec4(0.0);
    f1 = vec4(0.0);
    f2 = vec4(0.0);
    f3 = vec4(0.0);
    if ((z.y & 64u) != 0u) {
        // sieve: a brass mesh, whatever falls through is seen between the wires
        vec2 sq = vec2(float(p.x), float(p.y)) * (480.0 / float(i_breite));
        if (z.x == 0u || fract(sq.x / 3.0) < 0.34) { f0 = vec4(mix(vec3(0.55, 0.36, 0.16), vec3(1.0, 0.86, 0.52), smoothstep(0.2, 0.6, fract(sq.x / 3.0))), 1.0) * 0.86; return; }
    }
    if (z.x == 0u) {
        // round glow worms: the places around one shine along
        int r = max(1, i_breite / 480);
        uvec4 n = uvec4(0u, 0u, 0u, 0u);
        if (nachbar(p + ivec2(r, 0)) || nachbar(p - ivec2(r, 0)) || nachbar(p + ivec2(0, r)) || nachbar(p - ivec2(0, r))) { n.x = 2u; }
        else if (nachbar(p + ivec2(r, r)) || nachbar(p - ivec2(r, r)) || nachbar(p + ivec2(r, 0 - r)) || nachbar(p + ivec2(0 - r, r))) { n.x = 1u; }
        if (n.x == 0u) { return; }
        float gl = 0.45 + 0.55 * sin(u_zeit * 1.9 + float((p.x / 9 + p.y / 7) & 7));
        f0 = vec4(vec3(0.88, 1.0, 0.42), 1.0) * wahlF(n.x == 2u, 0.95, 0.55);
        f3 = vec4(0.5 + 0.5 * gl, 0.0, 0.0, 0.0);
        return;
    }
    vec4 a = aus(z.x * 3u);
    vec4 b = aus(z.x * 3u + 1u);
    vec4 c = aus(z.x * 3u + 2u);
    uint s = z.y & 15u;
    float t = float(s) / 15.0;
    // place in units of the smallest field, so that patterns have the same size at every fineness
    vec2 q = vec2(float(p.x), float(p.y)) * (480.0 / float(i_breite));
    uint m = uint(c.z);
    float w = (t - 0.5) * c.w + 0.5;
    float hell = 1.0;
    float glut = c.x;
    float funkel = c.y;
    vec3 f = mix(a.xyz, b.xyz, w);
    if (m == 1u) {
        float j = rau(vec2(q.x * 0.035, q.y * 0.42)) + 0.35 * rau(vec2(q.x * 0.11, q.y * 1.3));
        float ring = fract(j * 3.6);
        f = mix(a.xyz, b.xyz, 0.15 + 0.85 * smoothstep(0.0, 0.75, ring) * (0.75 + 0.25 * t));
    } else if (m == 2u) {
        vec2 v = waben(q * 0.085);
        vec2 v2 = waben(q * 0.24 + vec2(7.0));
        f = mix(a.xyz, b.xyz, 0.12 + 0.62 * v.y + 0.2 * v2.y + 0.14 * t);
        hell = 0.56 + 0.44 * smoothstep(0.02, 0.16, v.x);
    } else if (m == 3u) {
        vec2 v3 = waben(q * 0.055 + vec2(rau(q * 0.05) * 0.6));
        f = mix(a.xyz, b.xyz, 0.18 + 0.5 * v3.y * 0.8 + 0.2 * t);
        hell = 1.0 + 0.5 * (1.0 - smoothstep(0.0, 0.05, v3.x));
    } else if (m == 4u) {
        f = mix(a.xyz, b.xyz, 0.3 + 0.7 * smoothstep(0.35, 0.65, fract((q.x + q.y) * 0.016 + 0.2 * rau(q * 0.03))));
    } else if (m == 5u) {
        f = mix(a.xyz, b.xyz, 0.35 + 0.2 * t);
    } else if (m == 6u) {
        float zeile = floor(q.y / 9.0);
        float x = q.x / 19.0 + fract(zeile * 0.5);
        float fuge = min(smoothstep(0.0, 0.09, fract(x)) * faell(1.0, 0.95, fract(x) + 0.001), smoothstep(0.0, 0.17, fract(q.y / 9.0)));
        f = mix(vec3(0.82, 0.72, 0.62), mix(a.xyz, b.xyz, 0.75 * zuf(ivec2(int(floor(x)), int(zeile))) + 0.25 * t), fuge);
    } else if (m == 7u) {
        float zeit = u_zeit;
        float n = wolk(q * 0.06 + vec2(zeit * 0.05, 0.0 - zeit * 0.08) + vec2(rau(q * 0.05 + vec2(zeit * 0.1)) * 1.4));
        float h = smoothstep(0.34, 0.66, n);
        f = mix(vec3(0.26, 0.03, 0.02), vec3(0.98, 0.2, 0.02), smoothstep(0.0, 0.42, h));
        f = mix(f, vec3(1.0, 0.62, 0.08), smoothstep(0.4, 0.78, h));
        f = mix(f, vec3(1.0, 0.95, 0.55), smoothstep(0.8, 1.0, h));
        glut = glut * (0.3 + 0.7 * h);
        if (z.x == M_GLUT) { f = mix(f * 0.8, vec3(0.2, 0.07, 0.05), 0.55 * (1.0 - t)); }
    } else if (m == 8u) {
        f = bluete(s);
        if (z.x == M_LEUCHTBLUETE) { f = mix(f, vec3(0.6, 1.0, 0.86), 0.45); }
    } else if (m == 9u) {
        f = mix(a.xyz, b.xyz, 0.55 * rau(q * 0.32) + 0.45 * t);
    } else if (m == 10u) {
        f = mix(bunt(t + u_zeit * 0.06 + rau(q * 0.02)), vec3(1.0), 0.32);
    } else if (m == 11u) {
        f = mix(a.xyz, b.xyz, 0.25 + 0.75 * smoothstep(0.25, 0.75, rau(q * 0.34) * 0.7 + t * 0.3));
    } else if (m == 12u) {
        f = mix(a.xyz, b.xyz, t);
        if (s < 3u) { f = mix(f, vec3(0.62, 0.45, 0.36), 0.7); }
    } else if (m == 13u) {
        f = mix(mix(a.xyz, b.xyz, 0.4), bunt(wolk(q * 0.05 + vec2(u_zeit * 0.12)) * 2.0), 0.34);
    } else if (m == 14u) {
        float bl = step(0.93, rau(vec2(q.x * 0.7, q.y * 0.7 + u_zeit * 9.0)));
        f = mix(a.xyz, b.xyz, 0.35 + 0.5 * rau(q * 0.05)) + vec3(0.35) * bl;
    } else if (m == 15u) {
        f = mix(a.xyz, b.xyz, 0.2 + 0.6 * rau(vec2(q.x * 0.03, q.y * 0.9)) + 0.15 * t);
    } else if (m == 16u) {
        vec2 v4 = waben(q * 0.075);
        f = mix(bunt(v4.y * 3.0), vec3(1.0), 0.25);
        hell = 0.45 + 0.55 * smoothstep(0.02, 0.1, v4.x);
    } else if (m == 17u) {
        f = mix(a.xyz, vec3(1.0, 0.95, 0.96), smoothstep(0.42, 0.5, abs(fract((q.x + q.y) * 0.045) - 0.5) * 2.0 - 0.1));
    } else if (m == 18u) {
        f = mix(bunt(clamp((float(p.x) / float(i_breite) - 0.16) * 1.24, 0.0, 0.86) + 0.02), vec3(1.0, 0.97, 0.85), 0.24 + 0.2 * t);
    } else if (m == 19u) {
        if (s < 5u) { f = mix(a.xyz, a.xyz * 1.35, t * 3.0); }
        else if (s < 8u) { f = vec3(1.0, 0.98, 0.94); }
        else if (s < 13u) { f = mix(vec3(0.93, 0.86, 0.74), vec3(1.0, 0.96, 0.88), (t - 0.53) * 3.0); }
        else { f = vec3(0.84, 0.62, 0.52); }
        if (z.x == M_LEUCHTPILZ && s > 7u) { f = f * vec3(0.7, 1.0, 1.05); }
    } else if (m == 20u) {
        f = mix(a.xyz, b.xyz, 0.2 + 0.7 * smoothstep(0.3, 0.7, abs(fract(q.x * 0.17) - 0.5) * 2.0) + 0.1 * t);
    }
    f = f * hell;
    if (z.x == M_GLUEH) { glut = glut * (0.35 + 0.65 * smoothstep(0.1, 0.9, 0.5 + 0.5 * sin(u_zeit * (1.6 + 0.12 * float(s)) + float(s) * 2.4))); }
    if (z.x == M_FEUER) { f = mix(vec3(1.0, 0.28, 0.04), vec3(1.0, 0.92, 0.45), clamp(float(z.z) / 14.0, 0.0, 1.0)); }
    if (z.x == M_RAUCH) { glut = 0.0; }
    // glitter: single grains flash up now and then
    if (funkel > 0.0) {
        float ph = fract(zuf(p + ivec2(int(s) * 7, 3)) + u_zeit * (0.10 + 0.05 * t));
        funkel = funkel * smoothstep(0.93, 0.965, ph) * (1.0 - smoothstep(0.965, 1.0, ph));
    }
    float kl = a.w;
    float schaum = wahlF((z.w & 128u) != 0u, 1.0, 0.0);
    if (kl < 1.5) { f0 = vec4(f, 1.0); f3 = vec4(glut, 0.0, funkel, 0.0); }
    else if (kl < 2.5) { f1 = vec4(f, 1.0); f3 = vec4(glut, schaum, funkel, b.w); }
    else {
        float d = b.w * wahlF(z.x == M_RAUCH || z.x == M_DAMPF, clamp(0.35 + float(z.z) / 50.0, 0.0, 1.0), 1.0);
        f2 = vec4(f * d, d);
        f3 = vec4(glut, 0.0, funkel, 0.0);
    }
}
`;

export const WEICH = `
vec4 f0, f1, f2, f3;
void weich(ivec2 p) {
    ivec2 d = ivec2(1 - i_quer, i_quer);
    float g0 = 0.30;
    float g1 = 0.235;
    float g2 = 0.115;
    f0 = r0(p) * 0.40 + (r0(p - d) + r0(p + d)) * 0.24 + (r0(p - d * 2) + r0(p + d * 2)) * 0.06;
    f1 = r1(p) * g0 + (r1(p - d) + r1(p + d)) * g1 + (r1(p - d * 2) + r1(p + d * 2)) * g2;
    f2 = r2(p) * 0.18 + (r2(p - d) + r2(p + d)) * 0.16 + (r2(p - d * 2) + r2(p + d * 2)) * 0.12 + (r2(p - d * 3) + r2(p + d * 3)) * 0.08 + (r2(p - d * 4) + r2(p + d * 4)) * 0.05;
    f3 = r3(p) * g0 + (r3(p - d) + r3(p + d)) * g1 + (r3(p - d * 2) + r3(p + d * 2)) * g2;
}
`;

export const LICHT = `
vec4 licht(ivec2 k) {
    vec2 uv = (vec2(float(k.x), float(k.y)) + vec2(0.5)) / vec2(160.0, 128.0);
    vec4 s = w0(uv);
    vec4 q = w1(uv);
    vec4 g = w2(uv);
    vec4 l = w3(uv);
    vec3 e = (s.xyz + q.xyz + g.xyz) * l.x * 1.9;
    vec4 a = alt(k + ivec2(1, 0));
    vec4 b = alt(k - ivec2(1, 0));
    vec4 c = alt(k + ivec2(0, 1));
    vec4 d = alt(k - ivec2(0, 1));
    vec3 n = (a.xyz + b.xyz + c.xyz + d.xyz) * 0.19 + (alt(k + ivec2(1, 1)).xyz + alt(k + ivec2(1, 0 - 1)).xyz + alt(k + ivec2(0 - 1, 1)).xyz + alt(k - ivec2(1, 1)).xyz) * 0.06;
    float durch = 0.972 - 0.13 * s.w - 0.02 * q.w;
    vec3 neu = max(n * durch - vec3(0.0009), e);
    float tief = 0.0;
    if (q.w > 0.35) { tief = min(1.0, d.w + 0.022); }
    return vec4(max(neu, vec3(0.0)), tief);
}
`;

export const BILD = RAUSCHEN + `
vec3 himmel(vec2 p) {
    // p: 0..1 inside the window. day 1, night 0
    float h = p.y;
    vec3 tag = mix(vec3(0.25, 0.60, 0.98), vec3(0.80, 0.93, 1.0), h);
    vec3 abend = mix(vec3(0.32, 0.18, 0.52), vec3(1.0, 0.55, 0.30), h);
    vec3 nacht = mix(vec3(0.02, 0.03, 0.13), vec3(0.10, 0.13, 0.36), h);
    float ab = 1.0 - abs(u_tag * 2.0 - 1.0);
    vec3 f = mix(nacht, tag, smoothstep(0.25, 0.75, u_tag));
    f = mix(f, abend, ab * 0.85);
    // stars
    vec2 sp = p * 46.0;
    ivec2 g = ivec2(int(floor(sp.x)), int(floor(sp.y)));
    float st = zuf(g);
    vec2 sm = vec2(float(g.x), float(g.y)) + vec2(0.2 + 0.6 * zuf(g + ivec2(5, 9)), 0.2 + 0.6 * zuf(g + ivec2(31, 2)));
    float ster = faell(0.16, 0.0, length(sp - sm)) * step(0.86, st) * (0.6 + 0.4 * sin(u_zeit * (1.0 + 2.0 * st) + st * 60.0));
    f = f + vec3(0.9, 0.95, 1.0) * ster * faell(0.55, 0.2, u_tag) * (1.0 - h * 0.6);
    // sun and moon cross the window
    vec2 so = vec2(0.5 + 0.34 * cos(u_uhr), 0.62 - 0.44 * sin(u_uhr));
    float ds = length((p - so) * vec2(1.0, 1.25));
    f = f + vec3(1.0, 0.80, 0.36) * 0.36 * exp(0.0 - ds * 7.0) * smoothstep(0.3, 0.6, u_tag);
    f = mix(f, vec3(1.35, 1.08, 0.42), (1.0 - smoothstep(0.085, 0.095, ds)) * smoothstep(0.3, 0.6, u_tag));
    vec2 mo = vec2(0.5 - 0.34 * cos(u_uhr), 0.62 + 0.44 * sin(u_uhr));
    float dm = length((p - mo) * vec2(1.0, 1.25));
    float dk = length((p - mo - vec2(0.035, 0.0 - 0.02)) * vec2(1.0, 1.25));
    f = f + vec3(0.95, 0.95, 0.82) * faell(0.082, 0.074, dm) * smoothstep(0.066, 0.076, dk) * faell(0.6, 0.3, u_tag) + vec3(0.3, 0.36, 0.6) * 0.35 * exp(0.0 - dm * 6.0) * faell(0.6, 0.3, u_tag);
    // clouds drift by
    float w = smoothstep(0.52, 0.78, wolk(vec2(p.x * 3.4 + u_zeit * 0.02, p.y * 6.0)));
    f = mix(f, mix(vec3(0.16, 0.18, 0.36), vec3(1.0, 0.99, 0.97), smoothstep(0.2, 0.7, u_tag)), w * 0.55 * faell(0.95, 0.4, p.y));
    return f;
}
vec3 ton(vec3 f) {
    vec3 x = max(f * u_belichtung, vec3(0.0));
    // soft shoulder: bright light turns to white slowly, dark tones stay as they are
    vec3 y = x / (vec3(1.0) + max(x - vec3(0.62), vec3(0.0)) * 0.72);
    return clamp(y, vec3(0.0), vec3(1.0));
}
float durchsicht(vec2 zp) {
    uvec4 z = zelle(ivec2(int(clamp(zp.x, 0.0, float(i_breite - 1))), int(clamp(zp.y, 0.0, float(i_hoehe - 1)))));
    vec4 a = aus(z.x * 3u);
    if (a.w < 1.5 && z.x != 0u) { return aus(z.x * 3u + 1u).w; }
    return 1.0;
}
vec4 bild(vec2 pix) {
    vec2 su = pix / vec2(u_bildb, u_bildh);
    vec2 c = (pix - vec2(u_feldx, u_feldy)) * u_mass;           // cells
    vec2 gr = vec2(float(i_breite), float(i_hoehe));
    vec2 uv = c / gr;
    float zk = 480.0 / gr.x;
    vec3 umgebung = mix(vec3(0.34, 0.38, 0.66), vec3(0.98, 0.95, 0.90), smoothstep(0.1, 0.85, u_tag));

    bool innen = uv.x > 0.0 && uv.y > 0.0 && uv.x < 1.0 && uv.y < 1.0;
    vec4 s = vec4(0.0);
    vec4 q = vec4(0.0);
    vec4 g = vec4(0.0);
    vec4 l = vec4(0.0);
    vec4 li = vec4(0.0);
    float sa = 0.0;
    float qa = 0.0;
    vec2 biegung = vec2(0.0);
    vec2 ns = vec2(0.0);
    vec2 nq = vec2(0.0);
    vec2 e = 1.3 / gr;
    if (innen) {
        s = w0(uv);
        q = w1(uv);
        g = w2(uv);
        l = w3(uv);
        li = wl(uv);
        ns = vec2(w0(uv + vec2(e.x, 0.0)).w - w0(uv - vec2(e.x, 0.0)).w, w0(uv + vec2(0.0, e.y)).w - w0(uv - vec2(0.0, e.y)).w);
        nq = vec2(w1(uv + vec2(e.x, 0.0)).w - w1(uv - vec2(e.x, 0.0)).w, w1(uv + vec2(0.0, e.y)).w - w1(uv - vec2(0.0, e.y)).w);
        // liquid and solid touch without a gap: the liquid goes on behind the solid
        qa = smoothstep(0.36, 0.60, q.w + min(s.w, q.w * 2.2) * 0.9);
        if (q.w > 0.02) {
            float wo = u_zeit * 1.3;
            biegung = vec2(sin(c.y * zk * 0.12 + wo) + 0.6 * sin(c.x * zk * 0.07 - wo * 1.3), cos(c.x * zk * 0.10 + wo * 0.9)) * 0.0022 * qa + nq * 0.012 * qa;
        }
        biegung = biegung + ns * 0.004;
    }

    // ---- the laboratory behind the tank
    vec4 la = labor(su + biegung);
    vec3 fern = wl(clamp(uv, vec2(0.02), vec2(0.98))).xyz;
    vec2 ab = max(max(vec2(0.0) - uv, uv - vec2(1.0)), vec2(0.0));
    fern = fern * exp(0.0 - (ab.x + ab.y) * 5.0);
    float mittel = u_lichtstaerke;
    // every scene has its own light in the laboratory; the brass frame round the tank keeps its colour
    float rahmen = wahlF(!innen && uv.x > 0.0 - 0.0215 && uv.x < 1.0215 && uv.y > 0.0 - 0.0145 && uv.y < 1.0215, 0.0, 1.0);
    vec3 hinten = la.xyz * mix(vec3(1.0), vec3(u_tonr, u_tong, u_tonb), rahmen) * (umgebung * 1.12 + fern * 1.6 + u_lichtfarbe * mittel * 0.35);
    if (la.w < 0.75) {
        vec2 fp = (su + biegung - vec2(u_fensterx, u_fenstery)) / vec2(u_fensterb, u_fensterh);
        vec3 him = himmel(fp);
        hinten = mix(him, hinten, smoothstep(0.25, 0.75, la.w));
    }
    if (!innen) {
        return vec4(ton(hinten), 1.0);
    }
    // inside the tank: a breath of glass, darker towards the floor
    hinten = hinten * (0.80 - 0.18 * uv.y) + fern * 0.055 + vec3(0.012, 0.016, 0.04);
    vec3 farbe = hinten;
    vec3 lichtS = umgebung * 1.04 + li.xyz * 1.15 + u_lichtfarbe * mittel * 0.2;

    // ---- gas behind liquids
    float ga = smoothstep(0.03, 0.62, g.w);
    if (g.w > 0.004) {
        vec3 gf = g.xyz / max(g.w, 0.001);
        float puff = wolk(c * zk * 0.05 + vec2(u_zeit * 0.12, u_zeit * 0.05));
        float ob = w2(uv - vec2(0.0, 7.0 / zk / gr.y)).w - w2(uv + vec2(0.0, 7.0 / zk / gr.y)).w;
        vec3 gl = gf * (umgebung * (0.86 - ob * 0.32) * (0.80 + 0.36 * puff) + li.xyz * 0.8);
        float gluehen = clamp(l.x / max(g.w + s.w + q.w, 0.05), 0.0, 1.0);
        gl = mix(gl, gf * 1.35, gluehen);
        farbe = mix(farbe, gl, clamp(ga * (0.72 + 0.34 * puff), 0.0, 1.0));
    }

    // ---- liquids
    if (qa > 0.003) {
        vec3 qf = q.xyz / max(q.w, 0.001);
        float deck = clamp(l.w / max(q.w, 0.001), 0.0, 1.0);
        float gluehen = clamp(l.x / max(q.w + s.w * 0.5, 0.05), 0.0, 1.0);
        float tief = li.w;
        float oben = smoothstep(0.03, 0.62, w1(uv + vec2(0.0, 1.6 / gr.y)).w - w1(uv - vec2(0.0, 2.6 / zk / gr.y)).w - s.w * 0.7);
        float klar = 1.0 - smoothstep(0.6, 0.84, deck);
        // see-through ones: tinted laboratory, darker below, dancing light
        vec2 kp = vec2(c.x * zk * 0.115, c.y * zk * 0.085);
        float ka = rau(kp + vec2(u_zeit * 0.55, 0.0 - u_zeit * 0.3)) + rau(kp * 1.37 - vec2(u_zeit * 0.42, u_zeit * 0.36));
        float kaustik = faell(0.16, 0.0, abs(ka - 1.0)) * (1.0 - tief) * (1.0 - tief) * klar * 0.42;
        vec3 wasser = mix(farbe * mix(vec3(1.0), qf * 1.5, 0.75), qf * lichtS, clamp(deck + tief * 0.22, 0.0, 1.0));
        wasser = wasser * mix(1.16, 0.56, tief * klar) + qf * kaustik * 0.42 * lichtS;
        // mirror image of what stands above the surface
        float sp = tief / 0.022 / 128.0;
        vec4 rs = w0(uv - vec2(sin(c.y * zk * 0.5 + u_zeit * 3.0) * 0.004, sp * 2.0 + 0.012));
        wasser = mix(wasser, rs.xyz * lichtS, rs.w * 0.42 * klar * exp(0.0 - tief * 5.0));
        // thick ones: shiny skin
        vec3 dick = qf * lichtS * (1.0 - 0.22 * tief) + qf * wolk(c * zk * 0.03) * 0.10;
        vec3 f = mix(dick, wasser, klar);
        float glanz = pow(clamp(dot(normalize(vec3(nq.x, nq.y, 0.42)), normalize(vec3(0.30, 0.62, 0.62))), 0.0, 1.0), 14.0);
        float rand = clamp(length(nq) * 1.7, 0.0, 1.0);
        f = f + (umgebung * 0.6 + li.xyz * 0.6) * (glanz * 0.5 * rand + oben * (0.30 + 0.34 * klar));
        // foam where it falls and hits
        float foam = clamp(l.y / max(q.w, 0.05), 0.0, 1.0) * smoothstep(0.35, 0.75, rau(c * zk * 0.55 + vec2(0.0, 0.0 - u_zeit * 5.0)) + 0.18);
        f = mix(f, vec3(0.93, 0.98, 1.0) * lichtS, foam * 0.62 * klar);
        f = mix(f, qf * (1.02 + 0.65 * gluehen), smoothstep(0.02, 0.5, gluehen));
        farbe = mix(farbe, f, qa);
    }

    // ---- solids and grains
    vec2 zp = floor(c);
    vec2 zr = c - zp;
    // sharp grains with a one pixel soft border
    vec2 bk = clamp((zr - vec2(0.5)) / vec2(max(u_mass, 0.001)) * 0.9, vec2(0.0 - 0.5), vec2(0.5));
    vec4 k0 = c0((zp + vec2(0.5) + bk) / gr);
    float korn = clamp(0.30 * zk * 2.0, 0.22, 0.5);
    sa = smoothstep(0.40, 0.62, s.w * (1.0 - korn * 0.5) + k0.w * korn * 0.5);
    if (sa > 0.003) {
        vec3 fs = s.xyz / max(s.w, 0.001);
        vec3 fk = mix(fs, k0.xyz / max(k0.w, 0.001), smoothstep(0.3, 0.9, k0.w));
        vec3 n = normalize(vec3(ns.x, ns.y, 0.55));
        float lam = clamp(dot(n, normalize(vec3(0.0 - 0.42, 0.0 - 0.80, 0.0)) * (0.0 - 1.0)) , 0.0 - 1.0, 1.0);
        float weit = w0(uv - vec2(0.0, 5.0 / zk / gr.y)).w;
        float tiefe = 1.04 - 0.15 * weit - 0.09 * w0(uv - vec2(5.0 / zk / gr.x, 9.0 / zk / gr.y)).w;
        vec4 kl = c3((zp + vec2(0.5)) / gr);
        float gluehen = clamp(l.x / max(s.w + q.w, 0.05), 0.0, 1.0);
        vec3 f = fk * lichtS * tiefe * (1.12 + 0.66 * lam);
        // light edge on top
        f = f + fk * (umgebung + li.xyz) * 0.34 * smoothstep(0.15, 0.7, ns.y);
        f = f + li.xyz * fk * 0.55 * clamp(length(ns), 0.0, 1.0);
        f = mix(f, fk * (0.95 + 0.6 * gluehen), smoothstep(0.02, 0.6, gluehen));
        f = f + vec3(1.0, 0.97, 0.88) * kl.z * 1.25 * sa;
        float alpha = sa * u_eins;
        // ice, glass and crystals let something through: opacity is stored in the colour picture's own table (see durchsicht)
        float dq = durchsicht(zp);
        vec3 glas = farbe * mix(vec3(1.0), fk * 1.25, 0.6) * 0.92 + f * 0.25 + (umgebung + li.xyz) * (0.16 + 0.9 * smoothstep(0.10, 0.75, length(ns)));
        glas = glas + vec3(1.0) * kl.z;
        f = mix(glas, f, dq);
        farbe = mix(farbe, f, alpha);
    }
    // ---- light in the air, front glass
    farbe = farbe + li.xyz * 0.13 + vec3(1.0, 0.95, 0.85) * l.z * 0.12;
    float schein = smoothstep(0.30, 0.33, fract(uv.x * 0.9 + uv.y * 0.36 + 0.42)) * faell(0.45, 0.40, fract(uv.x * 0.9 + uv.y * 0.36 + 0.42));
    farbe = farbe + umgebung * 0.018 * schein;
    float ecke = smoothstep(0.0, 0.035, min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y) * 0.8));
    farbe = farbe * (0.72 + 0.28 * ecke);
    return vec4(ton(farbe), 1.0);
}
`;
