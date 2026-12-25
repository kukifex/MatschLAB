/* MatschLAB - stoffe.js: all materials and all reactions, as tables. The shaders read them as numbers, nothing about a single
   material is written anywhere else (except growing plants, embers and rain in regel.js).

   A material:  K: [name, kind, density, fall, side, slide, wind, look ...]
     kind   gas | pulver | fluss | fest | flieger          density: air = 100, heavier sinks, lighter rises
     fall   chance 0..255 to move up/down per step         side: chance 0..255 to run sideways (liquids, gases)
     slide  chance 0..255 to slide off a slope             wind: how easily wind moves it
   A reaction:  [id, 'A', 'B', 'A2', 'B2', rate, spoken sentence]      A touching B turns into A2 and B2 (always two grains into two)
     rate = how often per second for two grains side by side. */
var G = 0, PU = 1, FL = 2, FE = 3, FI = 4;
export const ART = { gas: G, pulver: PU, fluss: FL, fest: FE, flieger: FI };
export const GROB = 1, HEISS = 2, MAGNET_ZIEHT = 4, PFLANZE = 8, FLUECHTIG = 16;

// name, kind, density, fall, side, slide, wind, properties, viscosity (0 thin .. 255 thick)
var T = {};
var REIHE = [];
function stoff(k, name, art, dichte, fall, seit, rutsch, wind, eig, zaeh, farbe, farbe2, look, leben) {
    T[k] = REIHE.length;
    REIHE.push({ k: k, name: name, art: art, dichte: dichte, fall: fall, seit: seit, rutsch: rutsch, wind: wind, eig: eig || 0, zaeh: zaeh || 0, farbe: farbe, farbe2: farbe2, look: look || {}, leben: leben || null });
}
// look: { deck: opacity, glut: own light 0..1, funkel: glitter 0..1, muster: pattern number of bild.js, k: contrast between grains }
// leben: { rate: steps of life per second, ziel: what it becomes at the end, start: life at birth, sp: special rule number of regel.js }
stoff('LUFT', 'Luft', G, 100, 255, 0, 200, 0, 0, 0, '#000000', '#000000', { deck: 0 });
stoff('WAND', 'Wand', FE, 255, 0, 0, 0, 0, 0, 0, '#20183a', '#2a2050', {});
// ---- pour
stoff('SAND', 'Sand', PU, 180, 214, 0, 235, 90, 0, 0, '#e2a94c', '#ffe29a', { funkel: 0.35, k: 1 });
stoff('ERDE', 'Erde', PU, 175, 206, 0, 130, 50, 0, 0, '#4a2c1a', '#8a5a34', { k: 1 });
stoff('KIES', 'Kies', PU, 200, 226, 0, 100, 10, GROB, 0, '#6d7280', '#c3c8d2', { muster: 12, k: 1 });
stoff('SCHNEE', 'Schnee', PU, 120, 110, 0, 70, 220, 0, 0, '#cfe4ff', '#ffffff', { funkel: 0.3, k: 0.5 });
stoff('GLITZER', 'Glitzer', PU, 170, 220, 0, 240, 170, 0, 0, '#ff6fd0', '#7fe9ff', { funkel: 1, muster: 10, k: 1 });
stoff('SPAENE', 'Eisenspäne', PU, 210, 220, 0, 120, 30, MAGNET_ZIEHT, 0, '#4b5568', '#a9b6cc', { funkel: 0.5, k: 1 });
stoff('ASCHE', 'Asche', PU, 130, 150, 0, 200, 230, 0, 0, '#6a6570', '#b5b0ba', { k: 0.8 });
stoff('HUMUS', 'gute Erde', PU, 174, 206, 0, 110, 40, 0, 0, '#2c1a12', '#5c3a22', { k: 1 });
stoff('NASSSAND', 'nasser Sand', PU, 185, 220, 0, 0, 0, 0, 0, '#a8763a', '#c9974f', { funkel: 0.1, k: 0.8 }, { rate: 0.25, ziel: 'SAND', start: 40, sp: 3 });
stoff('POPCORN', 'Popcorn', PU, 112, 170, 0, 120, 200, GROB, 0, '#ffe9a8', '#fffdf2', { muster: 11, k: 0.9 });
stoff('ROST', 'Rost', PU, 190, 214, 0, 150, 30, 0, 0, '#9a4a1c', '#d4752c', { k: 1 });
stoff('SAMEN', 'Samen', PU, 165, 220, 0, 210, 120, 0, 0, '#7a4b1e', '#d9a45a', { k: 1 });
stoff('EISCREME', 'Eiscreme', PU, 140, 170, 0, 40, 10, 0, 0, '#ff9fc4', '#ffe0ec', { muster: 11, k: 0.4 });
// ---- flow
stoff('WASSER', 'Wasser', FL, 150, 238, 250, 250, 40, 0, 0, '#1f8fe8', '#4fc3ff', { deck: 0.55, k: 0.1 });
stoff('MATSCH', 'Matsch', FL, 168, 190, 34, 120, 0, 0, 110, '#6b4326', '#8a5a34', { deck: 1, k: 0.35 });
stoff('LAVA', 'Lava', FL, 190, 180, 18, 120, 0, HEISS, 150, '#c81e06', '#ffb52e', { deck: 1, glut: 1, muster: 7, k: 0.2 });
stoff('SCHLEIM', 'Schleim', FL, 160, 120, 5, 60, 0, 0, 200, '#3fae1e', '#8df23c', { deck: 0.86, glut: 0.1, k: 0.1 });
stoff('LAUGE', 'Seifenlauge', FL, 148, 250, 220, 220, 60, 0, 10, '#8fb8ff', '#e8b8ff', { deck: 0.5, muster: 13, k: 0.2 });
stoff('LIMO', 'Limonade', FL, 153, 236, 245, 245, 40, 0, 0, '#ffb01f', '#ffe35a', { deck: 0.62, muster: 14, k: 0.1 });
stoff('KARAMELL', 'Karamell', FL, 172, 150, 12, 90, 0, 0, 170, '#b8610c', '#ffb743', { deck: 0.92, glut: 0.08, k: 0.1 });
stoff('SCHOKO', 'Schokolade', FL, 170, 170, 20, 100, 0, 0, 150, '#4a2010', '#7a3d1c', { deck: 1, k: 0.08 });
stoff('LEUCHTWASSER', 'Leuchtwasser', FL, 151, 236, 245, 245, 40, 0, 0, '#12d6c4', '#9dffe0', { deck: 0.6, glut: 0.5, k: 0.2 });
stoff('GLITZERSCHLEIM', 'Glitzerschleim', FL, 161, 120, 5, 60, 0, 0, 200, '#a92be0', '#ff8af0', { deck: 0.9, funkel: 0.8, glut: 0.14, k: 0.3 });
stoff('LEUCHTSCHLEIM', 'Leuchtschleim', FL, 162, 130, 7, 70, 0, 0, 190, '#16e07a', '#d8ff5a', { deck: 0.88, glut: 0.6, k: 0.2 });
// ---- solid
stoff('HOLZ', 'Holz', FE, 230, 0, 0, 0, 0, 0, 0, '#8a5226', '#c98a4a', { muster: 1, k: 0.35 });
stoff('STEIN', 'Stein', FE, 240, 0, 0, 0, 0, 0, 0, '#5b6070', '#9aa0b2', { muster: 2, k: 0.4 });
stoff('EIS', 'Eis', FE, 220, 0, 0, 0, 0, 0, 0, '#8fd4ff', '#e4f7ff', { deck: 0.74, muster: 3, funkel: 0.2, k: 0.15 });
stoff('GLAS', 'Glas', FE, 235, 0, 0, 0, 0, 0, 0, '#a8e6e0', '#e9fffb', { deck: 0.42, muster: 4, funkel: 0.15, k: 0.08 });
stoff('MAGNET', 'Magnet', FE, 250, 0, 0, 0, 0, 0, 0, '#d2203a', '#ff5a5a', { muster: 5, k: 0.1 });
stoff('OBSIDIAN', 'Zauberglas', FE, 242, 0, 0, 0, 0, 0, 0, '#1a1030', '#5a3a9a', { muster: 4, funkel: 0.6, k: 0.3 });
stoff('ZIEGEL', 'Ziegel', FE, 238, 0, 0, 0, 0, 0, 0, '#a8432a', '#d9714a', { muster: 6, k: 0.3 });
stoff('EISEN', 'Eisen', FE, 249, 0, 0, 0, 0, 0, 0, '#7a8aa8', '#dfe8f8', { muster: 15, funkel: 0.3, k: 0.15 });
stoff('GUMMI', 'Gummi', FE, 215, 0, 0, 0, 0, 0, 0, '#ff5fa2', '#ff9ccb', { muster: 9, k: 0.2 });
stoff('BUNTGLAS', 'buntes Glas', FE, 236, 0, 0, 0, 0, 0, 0, '#ff5fb0', '#6fe0ff', { deck: 0.72, muster: 16, glut: 0.12, funkel: 0.5, k: 0.2 });
stoff('BONBON', 'Bonbon', FE, 233, 0, 0, 0, 0, 0, 0, '#ff3f6e', '#ffd0dc', { muster: 17, funkel: 0.2, k: 0.1 });
stoff('KRISTALL', 'Zuckerkristall', FE, 234, 0, 0, 0, 0, 0, 0, '#ffb8f4', '#ffffff', { deck: 0.8, muster: 3, funkel: 0.9, glut: 0.08, k: 0.3 });
stoff('ZUCKERWATTE', 'Zuckerwatte', FE, 205, 0, 0, 0, 0, 0, 0, '#ff9ad8', '#ffe1f6', { muster: 11, k: 0.3 });
stoff('ROHR', 'Rohr', FE, 252, 0, 0, 0, 0, 0, 0, '#a04a1a', '#e08a4c', { muster: 15, k: 0.05 });
stoff('LOGO', 'Schrift', FE, 251, 0, 0, 0, 0, 0, 0, '#ff9a2e', '#ffe08a', { glut: 0.25, funkel: 0.6, muster: 18, k: 0.4 });
stoff('GLUT', 'Glut', FE, 228, 0, 0, 0, 0, HEISS, 0, '#8a1c06', '#ff8a2a', { glut: 0.7, muster: 7, k: 0.6 }, { rate: 5, ziel: 'ASCHE', start: 45 });
// ---- life
stoff('MOOS', 'Moos', FE, 214, 0, 0, 0, 0, PFLANZE, 0, '#2f7a2a', '#8fd14a', { muster: 9, k: 0.9 });
stoff('SPROSS', 'Keim', FE, 212, 0, 0, 0, 0, PFLANZE, 0, '#9be24a', '#d8ff8a', { k: 0.5 });
stoff('STIEL', 'Stiel', FE, 211, 0, 0, 0, 0, PFLANZE, 0, '#3f9a34', '#6cc24a', { k: 0.4 });
stoff('BLATT', 'Blatt', FE, 210, 0, 0, 0, 0, PFLANZE, 0, '#38a03c', '#8fe05a', { k: 0.4 });
stoff('KNOSPE', 'Knospe', FE, 209, 0, 0, 0, 0, PFLANZE, 0, '#ffd0ea', '#ffffff', { k: 0.4 });
stoff('BLUETE', 'Blüte', FE, 208, 0, 0, 0, 0, PFLANZE, 0, '#ff6fb0', '#ffe08a', { muster: 8, k: 0.3 });
stoff('LEUCHTBLUETE', 'Leuchtblüte', FE, 207, 0, 0, 0, 0, PFLANZE, 0, '#8affd0', '#fff6a0', { muster: 8, glut: 0.65, k: 0.3 });
stoff('PILZ', 'Pilz', FE, 206, 0, 0, 0, 0, PFLANZE, 0, '#d8322a', '#fff2e0', { muster: 19, k: 0.2 });
stoff('LEUCHTPILZ', 'Leuchtpilz', FE, 204, 0, 0, 0, 0, PFLANZE, 0, '#2ad0ff', '#c0fff6', { muster: 19, glut: 0.6, k: 0.2 });
stoff('SPORE', 'Pilzspore', PU, 140, 150, 0, 160, 160, 0, 0, '#d8a0a0', '#fff0e6', { k: 0.8 });
stoff('BLUMENKERN', 'Blumensamen', PU, 141, 180, 0, 160, 140, 0, 0, '#ff8ac8', '#ffe27a', { k: 0.8 });
stoff('ALGTIP', 'Seegras', FE, 203, 0, 0, 0, 0, PFLANZE, 0, '#7ad24a', '#c8ff7a', { k: 0.4 });
stoff('ALGE', 'Seegras', FE, 202, 0, 0, 0, 0, PFLANZE, 0, '#1f8a4a', '#5ad06a', { muster: 9, k: 0.5 });
stoff('KAKTUS', 'Kaktus', FE, 201, 0, 0, 0, 0, PFLANZE, 0, '#2f8f4a', '#6fd07a', { muster: 20, k: 0.3 });
stoff('GLUEH', 'Glühwürmchen', FI, 101, 60, 60, 60, 120, 0, 0, '#c8ff3a', '#ffff9a', { glut: 0.9, k: 0.3 });
// ---- air
stoff('DAMPF', 'Dampf', G, 40, 150, 130, 200, 220, 0, 0, '#e6eefc', '#ffffff', { deck: 0.5, k: 0.1 }, { rate: 12, ziel: 'WOLKE', start: 50, sp: 1 });
stoff('WOLKE', 'Regenwolke', G, 30, 140, 40, 60, 120, 0, 0, '#aebbd8', '#f4f8ff', { deck: 0.95, k: 0.2 }, { rate: 5, ziel: 'WASSER', start: 60, sp: 2 });
stoff('RAUCH', 'Rauch', G, 50, 130, 120, 200, 230, FLUECHTIG, 0, '#4a4658', '#8a869a', { deck: 0.5, k: 0.1 }, { rate: 22, ziel: 'LUFT', start: 50 });
stoff('FEUER', 'Feuer', G, 60, 200, 60, 180, 160, HEISS + FLUECHTIG, 0, '#ff5a12', '#ffd84a', { deck: 0.85, glut: 1, k: 0.5 }, { rate: 60, ziel: 'RAUCH', start: 14, sp: 4 });
stoff('FUNKE', 'Blitz-Funken', FI, 104, 190, 200, 200, 200, HEISS + FLUECHTIG, 0, '#8fd8ff', '#ffffff', { deck: 1, glut: 1, funkel: 1, k: 0.5 }, { rate: 60, ziel: 'LUFT', start: 40 });
stoff('SCHAUM', 'Schaum', PU, 110, 90, 0, 60, 200, FLUECHTIG, 0, '#dfe8ff', '#ffffff', { deck: 0.9, muster: 11, k: 0.3 }, { rate: 8, ziel: 'LAUGE', start: 110 });
stoff('BUNTSCHAUM', 'Regenbogenschaum', PU, 109, 90, 0, 60, 200, FLUECHTIG, 0, '#ff9ad0', '#9af0ff', { deck: 0.92, muster: 10, funkel: 0.3, k: 0.6 }, { rate: 5, ziel: 'LAUGE', start: 160 });
stoff('GLITZERNEBEL', 'Glitzernebel', G, 88, 90, 150, 120, 230, FLUECHTIG, 0, '#ff9af0', '#8af4ff', { deck: 0.8, glut: 0.7, funkel: 1, muster: 10, k: 1 }, { rate: 26, ziel: 'LUFT', start: 80 });
export const S = T, STOFFE = REIHE, N = 80;       // N = columns of the shader tables (room for more)

/* Reactions. LUFT as a result only for things that fly away. The number is the mark every new grain carries (1..127) and the place in the book. */
export const REAKTIONEN = [
    // lava
    [1, 'LAVA', 'WASSER', 'STEIN', 'DAMPF', 26, 'Lava und Wasser werden zu Stein und Dampf!'],
    [2, 'LAVA', 'EIS', 'OBSIDIAN', 'DAMPF', 10, 'Lava und Eis werden zu schwarzem Zauberglas!'],
    [3, 'LAVA', 'SCHNEE', 'LAVA', 'WASSER', 30, 'Der Schnee schmilzt zu Wasser!'],
    [4, 'LAVA', 'SAND', 'LAVA', 'GLAS', 3, 'Heißer Sand wird zu Glas!'],
    [5, 'LAVA', 'ERDE', 'LAVA', 'ZIEGEL', 2, 'Heiße Erde wird zu Ziegelstein!'],
    [6, 'LAVA', 'KIES', 'LAVA', 'LAVA', 1.6, 'Die Lava schmilzt die Steinchen!'],
    [7, 'LAVA', 'GLITZER', 'LAVA', 'KARAMELL', 14, 'Heißer Zucker wird zu Karamell!'],
    [8, 'LAVA', 'SPAENE', 'LAVA', 'EISEN', 5, 'Die Eisenspäne schmelzen zu Eisen!'],
    [9, 'LAVA', 'HOLZ', 'LAVA', 'GLUT', 7, 'Das Holz brennt, ein Lagerfeuer!'],
    [10, 'LAVA', 'MATSCH', 'ZIEGEL', 'DAMPF', 8, 'Der Matsch wird hart wie ein Ziegel!'],
    [11, 'LAVA', 'SCHLEIM', 'LAVA', 'GUMMI', 8, 'Heißer Schleim wird zu Gummi!'],
    [12, 'LAVA', 'LAUGE', 'STEIN', 'SCHAUM', 14, 'Die Seife schäumt über!'],
    [13, 'LAVA', 'SAMEN', 'LAVA', 'POPCORN', 40, 'Plopp, Popcorn!'],
    // water
    [14, 'WASSER', 'ERDE', 'MATSCH', 'MATSCH', 5, 'Erde und Wasser werden zu Matsch!'],
    [15, 'WASSER', 'SAND', 'WASSER', 'NASSSAND', 9, 'Nasser Sand ist gut für Burgen!'],
    [16, 'WASSER', 'SCHNEE', 'WASSER', 'WASSER', 1.6, 'Der Schnee taut im Wasser!'],
    [17, 'WASSER', 'EIS', 'WASSER', 'WASSER', 0.12, 'Das Eis schmilzt langsam!'],
    [18, 'WASSER', 'GLITZER', 'LIMO', 'LIMO', 10, 'Zucker und Wasser werden zu Limonade!'],
    [19, 'WASSER', 'SPAENE', 'WASSER', 'ROST', 0.5, 'Nasses Eisen rostet!'],
    [20, 'WASSER', 'SCHLEIM', 'SCHLEIM', 'SCHLEIM', 0.35, 'Der Schleim trinkt Wasser und wächst!'],
    [21, 'WASSER', 'LAUGE', 'SCHAUM', 'LAUGE', 2.4, 'Seife und Wasser machen Schaum!'],
    [22, 'WASSER', 'SAMEN', 'WASSER', 'ALGTIP', 0.5, 'Unter Wasser wächst Seegras!'],
    // seeds
    [23, 'SAMEN', 'MATSCH', 'SPROSS', 'HUMUS', 2.5, 'Samen, Erde und Wasser, eine Blume wächst!', 1],
    [24, 'SAMEN', 'HUMUS', 'SPROSS', 'HUMUS', 1.2, 'In guter Erde wächst eine Sonnenblume!', 3],
    [25, 'SAMEN', 'NASSSAND', 'KNOSPE', 'NASSSAND', 0.8, 'Im Sand wächst ein Kaktus!', 13],
    [26, 'SAMEN', 'SCHNEE', 'SPROSS', 'SCHNEE', 0.5, 'Ein Schneeglöckchen!', 5],
    [27, 'SAMEN', 'SCHLEIM', 'SPROSS', 'SCHLEIM', 1, 'Eine Monsterblume!', 7],
    // moss, mushrooms, glow worms
    [28, 'MOOS', 'WASSER', 'MOOS', 'MOOS', 0.9, 'Das Moos trinkt und wächst!'],
    [29, 'MOOS', 'HOLZ', 'KNOSPE', 'HOLZ', 0.010, 'Auf dem Holz wächst ein Pilz!', 11],
    [30, 'GLUEH', 'PILZ', 'GLUEH', 'LEUCHTPILZ', 16, 'Der Pilz leuchtet jetzt!'],
    [31, 'GLUEH', 'WASSER', 'GLUEH', 'LEUCHTWASSER', 7, 'Das Wasser leuchtet!'],
    [32, 'GLUEH', 'BLUETE', 'GLUEH', 'LEUCHTBLUETE', 16, 'Die Blume leuchtet im Dunkeln!'],
    // sweets and slime
    [33, 'GLITZER', 'SCHLEIM', 'GLITZERSCHLEIM', 'GLITZERSCHLEIM', 5, 'Glitzerschleim!'],
    [34, 'GLITZER', 'SCHNEE', 'EISCREME', 'EISCREME', 3, 'Schnee und Zucker werden zu Eiscreme!'],
    [35, 'GLITZER', 'MATSCH', 'SCHOKO', 'SCHOKO', 4, 'Matsch und Zucker werden zu Schokolade!'],
    [36, 'GLITZER', 'WOLKE', 'ZUCKERWATTE', 'ZUCKERWATTE', 9, 'Zuckerwatte am Himmel!'],
    [37, 'LIMO', 'HOLZ', 'KRISTALL', 'HOLZ', 0.35, 'Am Holz wachsen Zuckerkristalle!'],
    [38, 'KARAMELL', 'WASSER', 'BONBON', 'WASSER', 5, 'Karamell und Wasser werden zu Bonbon!'],
    [39, 'KARAMELL', 'SCHNEE', 'BONBON', 'WASSER', 6, 'Kaltes Karamell wird zu Bonbon!'],
    [40, 'LAUGE', 'GLITZER', 'BUNTSCHAUM', 'BUNTSCHAUM', 6, 'Regenbogenschaum!'],
    [41, 'LAUGE', 'MATSCH', 'LAUGE', 'WASSER', 1.6, 'Die Seife macht den Matsch sauber!'],
    // lightning
    [42, 'FUNKE', 'SAND', 'LUFT', 'BUNTGLAS', 40, 'Der Blitz macht buntes Glas!'],
    [43, 'FUNKE', 'WASSER', 'FUNKE', 'DAMPF', 8, 'Blitz und Wasser machen Dampf!'],
    [44, 'FUNKE', 'HOLZ', 'LUFT', 'GLUT', 8, 'Der Funke zündet das Holz an!'],
    [45, 'FUNKE', 'SPAENE', 'FUNKE', 'FUNKE', 26, 'Eine Wunderkerze!'],
    [46, 'FUNKE', 'GLITZER', 'GLITZERNEBEL', 'GLITZERNEBEL', 40, 'Ein Glitzer-Feuerwerk!'],
    [47, 'FUNKE', 'WOLKE', 'FUNKE', 'WASSER', 26, 'Es gewittert und regnet!'],
    [48, 'FUNKE', 'SCHLEIM', 'LUFT', 'LEUCHTSCHLEIM', 30, 'Der Schleim leuchtet!'],
    // steam, clouds, ice
    [49, 'DAMPF', 'EIS', 'SCHNEE', 'EIS', 5, 'Kalter Dampf wird zu Schnee!'],
    [50, 'DAMPF', 'GLAS', 'WASSER', 'GLAS', 3, 'Am Glas wird der Dampf zu Tropfen!'],
    [51, 'WOLKE', 'EIS', 'SCHNEE', 'EIS', 5, 'Es schneit!'],
    // ash
    [52, 'ASCHE', 'ERDE', 'HUMUS', 'HUMUS', 2, 'Asche macht die Erde gut!'],
    [53, 'ASCHE', 'WASSER', 'LAUGE', 'LAUGE', 1.6, 'Asche und Wasser werden zu Seife!'],
    // fire
    [54, 'GLUT', 'WASSER', 'ASCHE', 'DAMPF', 26, 'Zisch, das Feuer ist gelöscht!'],
    // things that happen without a partner in the table: marked by regel.js or the animals
    [55, 'WOLKE', null, 'WASSER', null, 0, 'Dampf wird zur Wolke, und es regnet!'],
    [56, 'MAGNET', 'SPAENE', 'MAGNET', 'SPAENE', 0, 'Der Magnet zieht die Eisenspäne an!'],
    [57, 'LAUGE', null, null, null, 0, 'Seifenlauge und Wind machen Seifenblasen!'],
    [58, null, 'WASSER', null, null, 0, 'Die Fische schwimmen los!'],
    [59, null, 'ERDE', null, 'HUMUS', 0, 'Der Regenwurm macht gute Erde!'],
    [61, 'STEIN', null, 'KIES', null, 0, 'Aus Stein werden kleine Steinchen!'],
    [60, null, 'BLUETE', null, null, 0, 'Ein Schmetterling besucht die Blume!']
];
export const REGEN = 55, MAGNETISCH = 56, BLASEN = 57, FISCHE = 58, WURM = 59, SCHMETTERLING = 60, BROCKEN = 61;

// the same reaction with a relative (no own picture in the book): [id of the picture, A, B, A2, B2, rate]
export const VERWANDT = [
    [3, 'FEUER', 'SCHNEE', 'FEUER', 'WASSER', 30], [3, 'GLUT', 'SCHNEE', 'GLUT', 'WASSER', 20], [17, 'FEUER', 'EIS', 'FEUER', 'WASSER', 12],
    [1, 'LAVA', 'LIMO', 'STEIN', 'DAMPF', 26], [1, 'LAVA', 'LEUCHTWASSER', 'STEIN', 'DAMPF', 26], [3, 'LAVA', 'EISCREME', 'LAVA', 'SCHOKO', 12],
    [4, 'LAVA', 'NASSSAND', 'LAVA', 'GLAS', 2.4], [5, 'LAVA', 'HUMUS', 'LAVA', 'ZIEGEL', 2], [8, 'LAVA', 'ROST', 'LAVA', 'EISEN', 4],
    [9, 'LAVA', 'MOOS', 'LAVA', 'GLUT', 6], [9, 'LAVA', 'STIEL', 'LAVA', 'FEUER', 6], [9, 'LAVA', 'BLATT', 'LAVA', 'FEUER', 6], [9, 'LAVA', 'BLUETE', 'LAVA', 'FEUER', 5],
    [9, 'LAVA', 'KAKTUS', 'LAVA', 'FEUER', 3], [9, 'LAVA', 'PILZ', 'LAVA', 'FEUER', 4], [11, 'LAVA', 'GLITZERSCHLEIM', 'LAVA', 'GUMMI', 8], [11, 'LAVA', 'LEUCHTSCHLEIM', 'LAVA', 'GUMMI', 8],
    [7, 'LAVA', 'ZUCKERWATTE', 'LAVA', 'KARAMELL', 12], [7, 'LAVA', 'BONBON', 'LAVA', 'KARAMELL', 3], [7, 'LAVA', 'KRISTALL', 'LAVA', 'KARAMELL', 4],
    [13, 'LAVA', 'BLUMENKERN', 'LAVA', 'POPCORN', 40], [13, 'FEUER', 'SAMEN', 'FEUER', 'POPCORN', 60], [13, 'GLUT', 'SAMEN', 'GLUT', 'POPCORN', 40],
    [9, 'GLUT', 'HOLZ', 'GLUT', 'GLUT', 0.9], [9, 'FEUER', 'HOLZ', 'FEUER', 'GLUT', 1.4], [9, 'GLUT', 'MOOS', 'GLUT', 'GLUT', 1.5], [9, 'GLUT', 'STIEL', 'GLUT', 'FEUER', 3], [9, 'GLUT', 'BLATT', 'GLUT', 'FEUER', 3],
    [14, 'WASSER', 'HUMUS', 'WASSER', 'MATSCH', 0.5], [14, 'LEUCHTWASSER', 'ERDE', 'MATSCH', 'MATSCH', 4], [14, 'LIMO', 'ERDE', 'MATSCH', 'MATSCH', 4],
    [15, 'LEUCHTWASSER', 'SAND', 'LEUCHTWASSER', 'NASSSAND', 6], [15, 'LIMO', 'SAND', 'LIMO', 'NASSSAND', 6],
    [22, 'LEUCHTWASSER', 'SAMEN', 'LEUCHTWASSER', 'ALGTIP', 0.4], [28, 'MOOS', 'MATSCH', 'MOOS', 'MOOS', 0.4], [28, 'MOOS', 'LEUCHTWASSER', 'MOOS', 'MOOS', 0.6],
    [34, 'GLITZER', 'EIS', 'EISCREME', 'EISCREME', 0.6], [41, 'LAUGE', 'ROST', 'LAUGE', 'SPAENE', 1.5], [44, 'FUNKE', 'MOOS', 'LUFT', 'FEUER', 4],
    [42, 'FUNKE', 'GLAS', 'LUFT', 'BUNTGLAS', 30], [42, 'FUNKE', 'NASSSAND', 'LUFT', 'BUNTGLAS', 26], [48, 'FUNKE', 'GLITZERSCHLEIM', 'LUFT', 'LEUCHTSCHLEIM', 20],
    [47, 'FUNKE', 'DAMPF', 'FUNKE', 'WASSER', 10], [13, 'FUNKE', 'SAMEN', 'LUFT', 'POPCORN', 30],
    [54, 'FEUER', 'WASSER', 'DAMPF', 'WASSER', 40], [54, 'GLUT', 'LIMO', 'ASCHE', 'DAMPF', 26], [54, 'GLUT', 'MATSCH', 'ASCHE', 'ERDE', 10], [54, 'FEUER', 'SCHAUM', 'LUFT', 'SCHAUM', 40],
    [43, 'FUNKE', 'LIMO', 'FUNKE', 'DAMPF', 8], [31, 'GLUEH', 'LIMO', 'GLUEH', 'LEUCHTWASSER', 5],
    [35, 'GLITZER', 'ERDE', 'GLITZER', 'ERDE', 0], [24, 'SAMEN', 'ASCHE', 'SPROSS', 'HUMUS', 0.8, 3]
];

// what the shovel (and a marble) breaks a solid thing into
export const BROESEL = { STEIN: 'KIES', EIS: 'SCHNEE', GLAS: 'SAND', HOLZ: 'HUMUS', ZIEGEL: 'ERDE', OBSIDIAN: 'KIES', EISEN: 'SPAENE', BUNTGLAS: 'GLITZER', BONBON: 'GLITZER', KRISTALL: 'GLITZER', MAGNET: 'SPAENE',
    ZUCKERWATTE: 'GLITZER', GUMMI: 'SCHLEIM', MOOS: 'HUMUS', STIEL: 'SAMEN', BLATT: 'SAMEN', BLUETE: 'SAMEN', LEUCHTBLUETE: 'GLUEH', PILZ: 'SPORE', LEUCHTPILZ: 'SPORE', KAKTUS: 'SAMEN', ALGE: 'SAMEN', GLUT: 'ASCHE' };

function hex(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16) / 255; }); }

/* The tables as numbers. schritteProSek = simulation steps per second (depends on the fineness), so that everything takes the same time everywhere. */
export function tabellen(schritteProSek) {
    var reg = new Uint32Array(N * 3 * 4), rea = new Uint32Array(N * N * 2), aus = new Float32Array(N * 3 * 4), i;
    function p24(rate, haeufig) { return Math.min(16777215, Math.round(16777216 * Math.min(1, rate / (schritteProSek * haeufig)))); }
    for (i = 0; i < N; i++) { reg[i * 12] = FE; reg[i * 12 + 1] = 255; }
    REIHE.forEach(function (m, id) {
        var l = m.leben, o = id * 12;
        reg.set([m.art, m.dichte, m.fall, m.seit, m.rutsch, m.wind, m.eig, m.zaeh, l ? p24(l.rate, 1) : 0, l ? T[l.ziel] : 0, l ? l.start : 0, l && l.sp || (BROESEL[m.k] ? 0 : 0)], o);
        var c = hex(m.farbe), d = hex(m.farbe2), k = m.look, klasse = id === 0 ? 0 : m.art === G ? 3 : m.art === FL ? 2 : 1;
        aus.set([c[0], c[1], c[2], klasse, d[0], d[1], d[2], k.deck == null ? 1 : k.deck, k.glut || 0, k.funkel || 0, k.muster || 0, k.k == null ? 0.5 : k.k], o);
    });
    // life at birth for growing things
    reg[T.SPROSS * 12 + 10] = 90; reg[T.ALGTIP * 12 + 10] = 100;
    reg[T.MOOS * 12 + 10] = 5; reg[T.SCHLEIM * 12 + 10] = 1;       // how often moss and slime may still drink and grow (regel.js)
    function eintrag(a, b, a2, b2, id, rate, farbe) {
        // a pair next to each other shares a block every second step and is picked one time in six
        rea.set([a2 | b2 << 8 | id << 16 | (farbe || 0) << 24, p24(rate, 1 / 12)], (a * N + b) * 2);
    }
    REAKTIONEN.map(function (r) { return [r[0], r[1], r[2], r[3], r[4], r[5], r[7]]; }).concat(VERWANDT).forEach(function (r) {
        if (!r[1] || !r[2] || !r[5]) { return; }
        var a = T[r[1]], b = T[r[2]], a2 = T[r[3]], b2 = T[r[4]];
        if ([a, b, a2, b2].some(function (x) { return x == null; })) { throw new Error('Reaktion ' + r.join(' ')); }
        eintrag(a, b, a2, b2, r[0], r[5], r[6]);
        if (a !== b) { eintrag(b, a, b2, a2, r[0], r[5], r[6]); }
    });
    var bro = new Uint32Array(N * 4);
    for (i = 0; i < N; i++) { bro[i * 4] = i; }
    Object.keys(BROESEL).forEach(function (k) { bro[T[k] * 4] = T[BROESEL[k]]; });
    return { reg: reg, rea: rea, aus: aus, bro: bro };
}
