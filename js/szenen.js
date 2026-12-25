/* MatschLAB - szenen.js: twelve small worlds to choose from. No tasks: each has a wish that makes something nice happen when it comes true.
   { id, name (spoken), links/rechts: first jars, tag: day 0..1, ton: colour of the light in the laboratory, bau(T): builds the field (bau.js), dinge: tools that stand there, tiere,
     immer(dt, t): goes on by itself, wunsch(z): counts of the map -> true, satz: what is said then } */
import { F, LUFT, FLUESSIG, PULVER } from './feld.js';
import { S } from './stoffe.js';
import { TIERE } from './tiere.js';
import { huegel } from './bau.js';
import { ML } from './kern.js';
function zuf(a, b) { return a + Math.random() * (b - a); }
export const SZENEN = [
    { id: 'leer', name: 'Leeres Feld', links: 'WASSER', rechts: 'SAND', tag: 0.95, bau: function () { }, hamster: [625, 900] },
    { id: 'vulkan', ton: [1.45, 0.95, 0.72], name: 'Vulkaninsel', links: 'WASSER', rechts: 'LAVA', tag: 0.42, hamster: [250, 700],
        bau: function (T) {
            var h = function (x) { return 905 - 175 * Math.exp(-Math.pow((x - 640) / 300, 2)) + 12 * Math.sin(x * 0.03); }; T.boden(h, 'STEIN'); T.boden(function (x) { return h(x) + (x < 480 || x > 830 ? 0 : 400); }, 'SAND', { nur: 'STEIN', dichte: 1 }); T.boden(function (x) { return h(x) + 36; }, 'STEIN');
            T.vieleck([440, 780, 590, 390, 700, 390, 850, 780], 'STEIN'); T.vieleck([590, 760, 612, 400, 678, 400, 700, 760], 'LAVA'); T.vieleck([600, 402, 618, 370, 674, 372, 690, 402], 'LAVA');
            T.feld(function (x, y) { return y > 838; }, 'WASSER', { nur: 'LUFT' });
            [[300, 1], [930, -1], [1010, 1]].forEach(function (p) { var y = h(p[0]); T.strich([p[0], y + 14, p[0] + 10 * p[1], y - 60, p[0] + 32 * p[1], y - 118], [10, 6], 'HOLZ'); for (var i = 0; i < 6; i++) { var a = -2.9 + i * 0.52; T.strich([p[0] + 32 * p[1], y - 118, p[0] + 32 * p[1] + Math.cos(a) * 38, y - 126 + Math.sin(a) * 24, p[0] + 32 * p[1] + Math.cos(a) * 66, y - 96 + Math.sin(a) * 14], [8, 3], 'BLATT'); } });
            T.oval(640, 90, 210, 34, 'RAUCH', { dichte: 0.35, leben: 60 });
        },
        immer: function (dt, t) { if (Math.random() < dt * 5) { F.oval(644 + zuf(-16, 16), 376, 14, 9, 'LAVA', LUFT, { dichte: 0.4 }); } if (Math.random() < dt * 2.5) { F.oval(644 + zuf(-24, 24), 330, 22, 14, 'RAUCH', LUFT, { dichte: 0.3 }); } if (Math.random() < dt * 0.25) { F.strich(640, 740, 640, 420, 18, 'LAVA', LUFT); } },
        wunsch: function (z) { return z[S.STEIN] > 5600; }, satz: 'Die Insel wächst!', zauber: 'regenbogen' },
    { id: 'aquarium', ton: [0.80, 1.35, 1.10], name: 'Aquarium', links: 'WASSER', rechts: 'FISCH', tag: 0.9, hamster: [80, 850],
        bau: function (T) {
            T.kasten(0, 940, 1250, 1000, 'HOLZ'); T.kasten(130, 330, 150, 940, 'GLAS'); T.kasten(1100, 330, 1120, 940, 'GLAS'); T.kasten(130, 920, 1120, 940, 'GLAS'); T.kasten(112, 322, 160, 338, 'EISEN'); T.kasten(1090, 322, 1138, 338, 'EISEN');
            var h = huegel(872, 34, 3.1); T.feld(function (x, y) { return y > h(x) && y < 920 && x > 150 && x < 1100; }, 'NASSSAND', { leben: 255 }); T.feld(function (x, y) { return y > h(x) + 26 && y < 920 && x > 150 && x < 1100; }, 'KIES');
            // small castle, arch and weed
            T.kasten(270, 740, 330, 890, 'STEIN'); T.kasten(400, 700, 450, 890, 'STEIN'); T.kasten(330, 790, 400, 890, 'STEIN'); T.tor(365, 872, 23, 50); T.vieleck([262, 740, 300, 668, 338, 740], 'ZIEGEL'); T.vieleck([392, 700, 425, 624, 458, 700], 'ZIEGEL'); T.kreis(300, 780, 9, 'LUFT', { farbe: 0 }); T.kreis(425, 745, 9, 'LUFT', { farbe: 0 });
            T.strich([780, 890, 800, 790, 880, 760, 950, 800, 965, 890], 21, 'STEIN'); T.strich([800, 780, 880, 746, 950, 788], 9, 'MOOS', { nur: 'LUFT' });
            [560, 610, 690, 1010, 1050, 210].forEach(function (x, i) { var y = h(x), l = 120 + i * 41 % 130, p = []; for (var k = 0; k < 9; k++) { p.push(x + Math.sin(k * 0.9 + i) * 11, y + 8 - l * k / 8); } T.strich(p, [8, 3], 'ALGE'); });
            T.feld(function (x, y) { return y > 610 && x > 150 && x < 1100 && y < 920; }, 'WASSER', { nur: 'LUFT' });
        },
        tiere: function () { TIERE.fisch(520, 720); TIERE.fisch(700, 780); }, wunsch: function (z) { return z[S.WASSER] > 8600 && TIERE.fische.length > 4; }, satz: 'So ein schönes Aquarium!', zauber: 'wal' },
    { id: 'garten', ton: [0.92, 1.50, 0.80], name: 'Garten', links: 'WOLKE', rechts: 'SAMEN', tag: 1, hamster: [620, 600],
        bau: function (T) {
            var h = function (x) { return x < 380 ? 760 : x < 830 ? 690 + 0 * x : 770; }; T.boden(function (x) { return h(x) + 7 * Math.sin(x * 0.05); }, 'ERDE'); T.boden(function (x) { return h(x) + 130 + 12 * Math.sin(x * 0.02); }, 'STEIN');
            [[372, 690, 930], [830, 690, 940]].forEach(function (m) { T.kasten(m[0], m[1] - 14, m[0] + 26, m[2], 'ZIEGEL'); }); T.kasten(0, 742, 22, 900, 'HOLZ'); T.kasten(1228, 750, 1250, 900, 'HOLZ');
            for (var i = 0; i < 6; i++) { T.kasten(900 + i * 52, 640, 922 + i * 52, 790, 'HOLZ'); T.vieleck([900 + i * 52, 640, 911 + i * 52, 620, 922 + i * 52, 640], 'HOLZ'); } T.kasten(892, 668, 1200, 682, 'HOLZ'); T.kasten(892, 726, 1200, 740, 'HOLZ');
            T.kasten(90, 560, 270, 576, 'HOLZ'); T.kasten(100, 576, 114, 764, 'HOLZ'); T.kasten(246, 576, 260, 764, 'HOLZ'); T.vieleck([120, 560, 128, 516, 230, 516, 238, 560], 'ZIEGEL'); T.kasten(130, 520, 228, 552, 'HUMUS'); T.feld(function (x, y) { return y < h(x) + 26 && y >= h(x) - 6 && (x < 372 || x > 860); }, 'MOOS', { nur: 'ERDE', dichte: 0.5, leben: 3 });
            [440, 520, 600, 690, 770].forEach(function (x) { T.kreis(x, 684, 6, 'SAMEN', { nur: 'LUFT' }); }); T.oval(620, 80, 190, 34, 'WOLKE', { dichte: 0.6, leben: 90 });
        },
        tiere: function () { TIERE.wurm(540, 760); TIERE.wurm(700, 740); }, wunsch: function (z) { return z[S.BLUETE] + z[S.LEUCHTBLUETE] > 130; }, satz: 'Der ganze Garten blüht!', zauber: 'regenbogen' },
    { id: 'eis', ton: [0.75, 1.15, 1.25], name: 'Eishöhle', links: 'LAVA', rechts: 'SCHNEE', tag: 0.12, hamster: [900, 700],
        bau: function (T) {
            var d = huegel(150, 60, 2.2), h = huegel(845, 46, 0.7); T.feld(function (x, y) { return y < d(x) || y > h(x) || x < 40 + 26 * Math.sin(y * 0.02) || x > 1206 + 24 * Math.sin(y * 0.017); }, 'EIS'); T.boden(function (x) { return h(x) + 50; }, 'OBSIDIAN'); T.feld(function (x, y) { return y < d(x) - 60; }, 'OBSIDIAN');
            [[120, 150], [230, 230], [330, 120], [470, 260], [560, 140], [700, 200], [830, 300], [930, 160], [1050, 220], [1140, 130]].forEach(function (z, i) { var y = d(z[0]) - 12; T.vieleck([z[0] - 26 - i % 3 * 6, y, z[0] + 4, y + z[1], z[0] + 26 + i % 2 * 8, y], 'EIS'); });
            T.boden(function (x) { return h(x) - 17 - 9 * Math.sin(x * 0.04); }, 'SCHNEE', { nur: 'LUFT' }); [[420, 800], [980, 800], [1040, 830]].forEach(function (k) { [-0.7, -0.2, 0.35, 0.8].forEach(function (a) { T.strich([k[0], k[1] + 20, k[0] + Math.sin(a) * 62, k[1] - Math.cos(a) * 82], [15, 3], 'KRISTALL', {}); }); });
            // something glitters in the ice
            T.oval(640, 760, 118, 96, 'EIS'); T.oval(640, 772, 46, 34, 'GLITZER'); T.kreis(640, 768, 13, 'BUNTGLAS'); T.kreis(300, 640, 70, 'GLUEH', { dichte: 0.012 });
        }, wunsch: function (z) { return z[S.EIS] < 4300; }, satz: 'Das Eis schmilzt, da ist der Schatz!', zauber: 'feuerwerk' },
    { id: 'schleim', ton: [1.05, 1.45, 0.70], name: 'Schleimfabrik', links: 'SCHLEIM', rechts: 'GLITZER', tag: 0.55, hamster: [1140, 900],
        bau: function (T) {
            T.kasten(0, 950, 1250, 1000, 'EISEN'); T.kasten(60, 300, 330, 318, 'EISEN'); T.vieleck([60, 170, 78, 170, 150, 300, 60, 300], 'EISEN'); T.vieleck([330, 170, 312, 170, 240, 300, 330, 300], 'EISEN'); T.weg(195, 309, 26, 30); T.vieleck([80, 180, 310, 180, 240, 296, 150, 296], 'SCHLEIM');
            T.strich([195, 330, 195, 420, 300, 470, 470, 500], 32, 'ROHR'); T.strich([195, 300, 195, 420, 300, 470, 500, 505], 20, 'LUFT', { farbe: 0 });
            T.kasten(470, 640, 486, 860, 'GLAS'); T.kasten(760, 640, 776, 860, 'GLAS'); T.kasten(470, 846, 776, 862, 'GLAS'); T.kasten(480, 862, 500, 950, 'EISEN'); T.kasten(746, 862, 766, 950, 'EISEN'); T.feld(function (x, y) { return x > 486 && x < 760 && y > 760 && y < 846; }, 'SCHLEIM');
            T.kasten(900, 400, 1200, 418, 'EISEN'); T.kasten(900, 320, 916, 400, 'EISEN'); T.kasten(1184, 320, 1200, 400, 'EISEN'); T.kasten(930, 336, 1170, 398, 'GLITZER'); T.kasten(900, 418, 914, 950, 'EISEN'); T.kasten(1186, 418, 1200, 950, 'EISEN');
            [[950, 700, 'LAUGE'], [1090, 700, 'LIMO']].forEach(function (g) { T.kasten(g[0] - 46, g[1], g[0] - 36, g[1] + 130, 'GLAS'); T.kasten(g[0] + 36, g[1], g[0] + 46, g[1] + 130, 'GLAS'); T.kasten(g[0] - 46, g[1] + 122, g[0] + 46, g[1] + 132, 'GLAS'); T.kasten(g[0] - 36, g[1] + 50, g[0] + 36, g[1] + 122, g[2]); }); T.kasten(914, 832, 1186, 846, 'EISEN');
        },
        immer: function (dt, t) { if (t % 9 < 3 && Math.random() < dt * 9) { F.oval(195, 200, 34, 16, 'SCHLEIM', LUFT, { dichte: 0.25 }); } }, wunsch: function (z) { return z[S.GLITZERSCHLEIM] > 420; }, satz: 'Die Fabrik macht Glitzerschleim!', zauber: 'monster' },
    { id: 'burg', ton: [1.00, 1.45, 1.10], name: 'Sandburg am Meer', links: 'WASSER', rechts: 'SAND', tag: 0.95, hamster: [1130, 640],
        bau: function (T) {
            var h = function (x) { return 700 + 190 * ML.weich(620, 150, x) + 8 * Math.sin(x * 0.04); }; T.boden(h, 'NASSSAND', { leben: 255 }); T.feld(function (x, y) { return y > h(x) && y < h(x) + 24 && x > 640; }, 'SAND'); T.boden(function (x) { return h(x) + 90; }, 'STEIN');
            function turm(x, b, o, g) { T.kasten(x - b, o, x + b, g, 'NASSSAND', { leben: 255 }); for (var i = -1; i < 2; i++) { T.kasten(x + i * b * 0.74 - 8, o - 20, x + i * b * 0.74 + 8, o, 'NASSSAND', { leben: 255 }); } } turm(760, 40, 540, 712); turm(980, 40, 540, 712); turm(870, 50, 470, 712); T.kasten(760, 610, 980, 712, 'NASSSAND', { leben: 255 }); T.tor(870, 712, 27, 66, 'HOLZ'); [[760, 604], [980, 604], [870, 540]].forEach(function (f) { T.tor(f[0], f[1], 10, 28, 'OBSIDIAN'); });
            T.kasten(867, 400, 873, 452, 'HOLZ'); T.vieleck([873, 402, 920, 414, 873, 428], 'BONBON'); T.feld(function (x, y) { return y > 762 && x < 640; }, 'WASSER', { nur: 'LUFT' }); [[1090, 706, 20], [1150, 708, 14]].forEach(function (s) { T.kreis(s[0], s[1], s[2], 'STEIN'); });
        },
        immer: function (dt, t) { var w = Math.max(0, Math.sin(t * 0.75)); if (w > 0.25) { F.blase(140, 740, 190, dt * 6 * w, -dt * 2.4 * w); F.blase(330, 740, 150, dt * 4.5 * w, -dt * 1.6 * w); } }, tiere: function () { TIERE.fisch(130, 850); }, wunsch: function (z) { return z[S.NASSSAND] + z[S.SAND] > 7600; }, satz: 'Was für eine tolle Burg!', zauber: 'burg' },
    { id: 'wueste', ton: [1.75, 1.32, 0.68], name: 'Wüste', links: 'WASSER', rechts: 'SAMEN', tag: 1, hamster: [300, 600],
        bau: function (T) {
            var h = function (x) { return 730 - 90 * Math.sin(x * 0.0072 + 0.6) - 26 * Math.sin(x * 0.019); }, g = function (x) { return h(x) + 80 + 20 * Math.sin(x * 0.013); }; T.boden(h, 'SAND'); T.boden(g, 'ERDE'); T.boden(function (x) { return g(x) + 90; }, 'STEIN');
            [[170, 1.1], [1010, 1.3], [1120, 0.8]].forEach(function (k) { var x = k[0], y = h(x) + 6, s = k[1]; T.strich([x, y, x, y - 120 * s], 17 * s, 'KAKTUS'); T.strich([x, y - 50 * s, x + 40 * s, y - 50 * s, x + 40 * s, y - 92 * s], 10 * s, 'KAKTUS'); T.strich([x, y - 66 * s, x - 36 * s, y - 66 * s, x - 36 * s, y - 100 * s], 9 * s, 'KAKTUS'); T.kreis(x, y - 140 * s, 9 * s, 'BLUETE', { farbe: 0 }); });
            T.oval(642, h(642) - 26, 66, 54, 'STEIN'); T.oval(712, h(712) - 12, 48, 38, 'STEIN'); T.oval(660, h(660) - 84, 34, 28, 'STEIN'); [[420, 24], [840, 18]].forEach(function (s) { T.oval(s[0], h(s[0]) - 4, s[1] * 1.4, s[1], 'STEIN'); });
        }, wunsch: function (z) { return z[S.BLUETE] + z[S.STIEL] + z[S.MOOS] + z[S.BLATT] > 260; }, satz: 'Die Wüste wird grün!', zauber: 'blume' },
    { id: 'rohre', ton: [1.40, 1.12, 0.95], name: 'Rohr-Labyrinth', links: 'WASSER', rechts: 'MURMEL', tag: 0.7, hamster: [120, 900],
        bau: function (T) {
            T.kasten(0, 960, 1250, 1000, 'HOLZ'); var P = [[250, 90, 250, 190, 420, 260, 640, 250, 700, 340, 700, 430], [980, 90, 980, 200, 900, 300, 940, 420, 1080, 470, 1080, 560], [480, 470, 400, 540, 210, 560, 170, 650, 260, 740, 420, 740], [860, 620, 760, 660, 640, 640, 560, 700]];
            P.forEach(function (p) { T.strich(p, 44, 'ROHR'); }); P.forEach(function (p) { var q = p.slice(), n = q.length; q.unshift(p[0] + (p[0] - p[2]) * 0.4, p[1] + (p[1] - p[3]) * 0.4); q.push(p[n - 2] + (p[n - 2] - p[n - 4]) * 0.5, p[n - 1] + (p[n - 1] - p[n - 3]) * 0.5); T.strich(q, 33, 'LUFT', { farbe: 0 }); });
            [[250, 70, 1], [980, 70, 1]].forEach(function (t) { T.vieleck([t[0] - 118, t[1] - 40, t[0] - 100, t[1] - 40, t[0] - 34, t[1] + 34, t[0] - 46, t[1] + 34], 'ROHR'); T.vieleck([t[0] + 118, t[1] - 40, t[0] + 100, t[1] - 40, t[0] + 34, t[1] + 34, t[0] + 46, t[1] + 34], 'ROHR'); });
            T.strich([640, 480, 560, 460], 9, 'EISEN'); T.strich([760, 460, 860, 540, 900, 590], 9, 'EISEN'); T.strich([1160, 600, 980, 660], 9, 'EISEN'); T.kasten(340, 860, 356, 960, 'GLAS'); T.kasten(700, 860, 716, 960, 'GLAS'); T.kasten(340, 944, 716, 960, 'GLAS');
        }, dinge: [['WASSERRAD', 900, 800]], wunsch: function (z) { return z[S.WASSER] > 1150; }, satz: 'Alles ist durch die Rohre geflossen!', zauber: 'brunnen' },
    { id: 'tiefsee', ton: [0.70, 1.10, 1.20], name: 'Unterwasser-Vulkan', links: 'LAVA', rechts: 'FISCH', tag: 0.3, hamster: [240, 60],
        bau: function (T) {
            var h = huegel(860, 60, 1.9); T.boden(h, 'NASSSAND', { leben: 255 }); T.boden(function (x) { return h(x) + 34; }, 'OBSIDIAN'); T.vieleck([470, 890, 580, 640, 680, 640, 790, 890], 'OBSIDIAN'); T.vieleck([590, 900, 606, 650, 654, 650, 670, 900], 'LAVA'); T.vieleck([596, 650, 604, 626, 660, 628, 666, 650], 'STEIN');
            T.vieleck([1010, 890, 1050, 740, 1092, 740, 1130, 890], 'OBSIDIAN'); T.vieleck([1054, 890, 1060, 750, 1082, 750, 1088, 890], 'LAVA'); T.vieleck([1050, 750, 1056, 734, 1088, 734, 1094, 750], 'STEIN');
            [110, 170, 240, 330, 400, 850, 900, 960, 1180].forEach(function (x, i) { var p = [], l = 140 + i * 57 % 190; for (var k = 0; k < 10; k++) { p.push(x + Math.sin(k * 0.8 + i) * 13, h(x) + 8 - l * k / 9); } T.strich(p, [9, 3], 'ALGE'); }); [[300, 860], [940, 850]].forEach(function (k) { for (var i = 0; i < 5; i++) { T.strich([k[0], k[1] + 10, k[0] - 50 + i * 26, k[1] - 40 - (i % 2) * 28], [9, 6], i % 2 ? 'GUMMI' : 'BUNTGLAS', {}); } });
            T.feld(function (x, y) { return y > 130; }, 'WASSER', { nur: 'LUFT' });
        }, tiere: function () { TIERE.fisch(260, 500); TIERE.fisch(900, 420); TIERE.fisch(1000, 600); },
        immer: function (dt) { if (Math.random() < dt * 1.3) { F.oval(630 + zuf(-14, 14), 618, 12, 12, 'DAMPF', FLUESSIG, { dichte: 0.5 }); TIERE.spritz(630, 600, 2, 'blaeschen'); } if (Math.random() < dt * 0.35) { F.oval(632, 622, 13, 13, 'LUFT', 4); F.strich(632, 700, 632, 628, 12, 'LAVA', LUFT + FLUESSIG, { dichte: 0.6 }); } },
        wunsch: function (z) { return z[S.STEIN] > 330; }, satz: 'Unter Wasser wächst ein Berg!', zauber: 'wal' },
    { id: 'pilze', ton: [0.80, 1.25, 0.85], name: 'Pilzwald', links: 'SPORE', rechts: 'GLUEH', tag: 0.05, hamster: [560, 700],
        bau: function (T) {
            var h = huegel(800, 44, 4.2); T.boden(h, 'HUMUS'); T.boden(function (x) { return h(x) + 90; }, 'STEIN'); T.feld(function (x, y) { return y > h(x) - 9 && y < h(x) + 15; }, 'MOOS', { dichte: 0.85 });
            [[110, 46, 1], [470, 34, -1], [1130, 54, -1]].forEach(function (b) { var x = b[0], w = b[1], y = h(x); T.vieleck([x - w * 1.7, y + 30, x - w, y - 120, x - w * 0.86, 0, x + w * 0.86, 0, x + w, y - 130, x + w * 1.8, y + 30], 'HOLZ'); T.strich([x, 330, x + 90 * b[2], 270, x + 160 * b[2], 262], [17, 8], 'HOLZ'); T.strich([x + 30 * b[2], 302, x + 100 * b[2], 256, x + 156 * b[2], 250], 8, 'MOOS', { nur: 'LUFT' }); T.kreis(x, y - 190, w * 0.44, 'HUMUS'); });
            T.strich([650, h(650) - 22, 900, h(900) - 26], 30, 'HOLZ'); T.strich([640, h(650) - 52, 890, h(900) - 58], 7, 'MOOS');
            [[300, 1], [360, 0.7], [760, 0.9], [985, 1.2]].forEach(function (p) { var x = p[0], s = p[1], y = x === 760 ? h(x) - 54 : h(x); T.strich([x, y + 8, x, y - 64 * s], 12 * s, 'PILZ', { farbe: 10 }); T.oval(x, y - 62 * s, 46 * s, 7 * s, 'PILZ', { farbe: 14 }); T.feld(function (a, b) { return b <= y - 62 * s && Math.pow((a - x) / (52 * s), 2) + Math.pow((b - y + 62 * s) / (44 * s), 2) <= 1; }, 'PILZ', { farbe: 2 }); [[-24, 13, 7], [4, 26, 9], [28, 11, 6]].forEach(function (d) { T.kreis(x + d[0] * s, y - 62 * s - d[1] * s, d[2] * s, 'PILZ', { farbe: 6 }); }); });
            T.oval(620, 420, 420, 210, 'GLUEH', { dichte: 0.0016, nur: 'LUFT' });
        }, wunsch: function (z) { return z[S.LEUCHTPILZ] > 90; }, satz: 'Der ganze Wald leuchtet!', zauber: 'herz' },
    { id: 'murmeln', ton: [1.55, 1.05, 1.05], name: 'Murmelrutsche', links: 'MURMEL', rechts: 'MURMEL', tag: 0.85, hamster: [1180, 900],
        bau: function (T) {
            T.kasten(0, 960, 1250, 1000, 'HOLZ'); T.strich([40, 190, 380, 262, 560, 270], 11, 'HOLZ'); T.strich([1210, 190, 900, 250, 730, 262], 11, 'HOLZ'); T.strich([330, 480, 470, 440, 640, 430, 820, 452, 930, 490], 11, 'EISEN'); T.strich([30, 420, 120, 560, 280, 640], 11, 'HOLZ'); T.strich([1220, 420, 1130, 560, 980, 640], 11, 'HOLZ');
            T.strich([20, 150, 20, 420], 9, 'HOLZ'); T.strich([1230, 150, 1230, 420], 9, 'HOLZ'); T.strich([372, 900, 412, 790], 9, 'EISEN'); T.strich([878, 900, 838, 790], 9, 'EISEN'); T.kasten(372, 892, 878, 906, 'EISEN'); [[430, 720], [820, 720]].forEach(function (n) { T.kreis(n[0], n[1], 17, 'GUMMI'); });
            [[250, 300], [1000, 300]].forEach(function (n) { T.kasten(n[0] - 7, n[1] - 40, n[0] + 7, n[1] - 30, 'LUFT'); });
        }, dinge: [['WIPPE', 625, 808, { y: 808, a: 0.24 }]], tiere: function () { TIERE.murmel(110, 120); TIERE.murmel(1140, 120); }, wunsch: function () { return TIERE.murmeln.filter(function (m) { return m.y > 760 && m.x > 380 && m.x < 870; }).length > 2; }, satz: 'Alle Murmeln sind im Ziel!', zauber: 'feuerwerk' }
];
SZENEN.finde = function (id) { return SZENEN.filter(function (s) { return s.id === id; })[0] || SZENEN[0]; };

/* the start picture: the name of the game out of grains; it crumbles with the first touch */
export function bauTitel(T) {
    var c = document.createElement('canvas'); c.width = 1250; c.height = 1000; var x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.strokeStyle = '#fff';
    x.font = '900 215px "Arial Rounded MT Bold", "Nunito", "Avenir Next", "Segoe UI", system-ui, sans-serif'; x.lineWidth = 16; x.strokeText('Matsch', 625, 335, 1080); x.fillText('Matsch', 625, 335, 1080); x.font = '900 250px "Arial Rounded MT Bold", "Nunito", "Avenir Next", "Segoe UI", system-ui, sans-serif'; x.lineWidth = 20; x.strokeText('LAB', 625, 560, 1000); x.fillText('LAB', 625, 560, 1000);
    var d = x.getImageData(0, 0, 1250, 1000).data; T.feld(function (a, b) { return d[((b | 0) * 1250 + (a | 0)) * 4 + 3] > 120; }, 'LOGO', { rahmen: [40, 160, 1210, 740] });
    var h = huegel(880, 40, 2.6); T.boden(h, 'SAND'); T.boden(function (q) { return h(q) + 42; }, 'ERDE'); T.oval(210, 880, 150, 74, 'LUFT', { farbe: 0 }); T.feld(function (q, w) { return w > 846; }, 'WASSER', { nur: 'LUFT', rahmen: [40, 800, 400, 1000] }); T.oval(1040, 890, 150, 66, 'STEIN'); T.oval(1040, 866, 118, 56, 'LUFT', { farbe: 0 }); T.oval(1040, 872, 118, 56, 'LAVA'); T.oval(625, 70, 260, 40, 'WOLKE', { dichte: 0.5, leben: 120 });
}
