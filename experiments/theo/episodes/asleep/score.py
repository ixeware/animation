"""The score of episode 3: one function for each stretch of music. Every time in it is a time of the film, taken from lines, words, shots and cues (times.py)."""
from times import *
import mk_music as M
from mk_music import beats, EPIC, GRIM, TIGHT, WALK, SOFT, BRIGHT, HOPE, ONE, WAIT, WON, LULLABY, A3, B3, C3, D3, THEME4, major, up, voicing
PIECES = {}
def piece(fn): PIECES[fn.__name__] = fn; return fn


# ==== the hook: a stadium hums a lullaby; an orchestra for every blow, and a music box for the one who sleeps through it ====================================
@piece
def hook_hum():
    p = 'hook'; a, z = 1.95, Q(p, 'buzzer'); B = M.Band(a, z, 0.3); bt = 0.62; mel = LULLABY + LULLABY; h = Q(p, 'impact_huge')
    for o, g in ((0, .11), (-1, .12)): B.tune(a, mel, bt, 'ens', g, z, oct=o, kind='m', leg=1.0)
    B.lullaby(a, z, bt, 'ens', 0, mel=[], ug=1.6); B.ens((38, 50), a, z, .03, 'm', 1.0, .02)
    B.ride((a, -7), (3, -5), (5.4, -2), (8.6, 0), (13.2, 0), (13.4, -9), (15.5, -9), (15.7, -1), (17.2, -1), (17.5, -9), (19.9, -9), (20.2, 0), (22.5, 1), (23.4, 6), (26, 6), (28.1, 5), (28.3, -14), (33, -14), (33.4, -4), (37.5, -2), (40.6, 2), (43.7, 4), (z, 7)); return a, B.done(-29, (2.6, .4))
@piece
def hook():
    p = 'hook'; z = Q(p, 'buzzer'); B = M.Band(0, z, 0.4); s = lambda n: SH(p, n); h = Q(p, 'impact_huge'); D = (38, 50, 57, 62, 65)
    B.timproll(0, h, 38, .3, .9).roll(0, h, .12, .7).rise(0, h, .7).stab(0, D, .14, 1.6, .9, 1700).hit(0, .9, D).cut(h, .008).hit(h, 1.8, D).boom(h, 1.3).ens((62, 69, 74), h, s('stop') + 1.4, .05, 'a', .01, 1.2)
    B.low(s('stop'), s('calm'), .12, .5, .1); [B.add(M.timp(38), s('dent') + .55 * k, .35 + .05 * k).add(M.S.taiko(.7 + .05 * k, k), s('dent') + .55 * k, .4) for k in range(4)]; B.cut(s('calm'), .05)
    B.sly(s('calm') + .05, s('bed') - .02, 132, .8, brush=False).cut(s('bed'), .12); B.lullaby(s('bed') + .1, s('wind'), .62, 'box', .16, oct=1, under=False).low(s('bed'), s('wind'), .05)
    for w, t, e in ((s('wind'), Q(p, 'impact_huge', 1), s('rolled')), (s('hook'), s('roof'), s('blanket'))):
        B.cut(w, .06).rise(w, t, .6).roll(w, t, .1, .65).trem(w, t, .03, (62, 65, 68), up=1.8).cut(t, .008).hit(t, 1.5, D, int(t)); B.battle(t, e, 172, [(38, 'm'), (34, 'M')], g=1.0, fill=False, first=False, seed=int(t)); B.cut(e, .03)
    B.lullaby(s('rolled') + .12, s('hook'), .5, 'box', .17, up(C3, 0), False); B.lullaby(s('blanket') + .1, s('stands'), .5, 'box', .17, D3, False)
    B.ens((38, 45, 50, 57, 62, 65), s('stands'), s('rule'), .055, 'strings', .9, .5).ens((62, 65, 69, 74), s('stands') + .3, s('rule') + .3, .05, 'a', 1.0, .6).boom(s('stands'), .8).boom(s('singers'), .7, 34).swell(s('stands'), 1.0, .4)
    a, m, e = s('asleep'), s('awake'), s('hours'); B.rise(a - .7, a, .5).cut(a, .01).battle(a, m, 180, [(38, 'm'), (41, 'M')], [(69, 1), (74, 2), (72, .5), (70, .5), (69, 2), (77, 2)], 1.15, fill=False, chugs=.05).cut(m, .02)
    B.stab(m, (38, 44, 50), .12, .6, .3, 900).tune(m + .25, [(65, .6), (64, .6), (63, .6), (62, 2)], .42, 'low', .11, e, f=900, oct=-1).cut(e, .04)
    a, m = e, s('feet'); B.chase(a, s('blank'), 150, .8, WAIT, top=False).ticking(a, s('blank'), .14, 1.3).cut(s('blank'), .03).add(M.box(86, 2.2), s('blank') + .05, .22).air(s('blank'), m, .05, (57, 63, 69), 900, .2, .1)
    a, al, c = m, s('alone'), s('clench'); B.boom(a + .24, 1.0).battle(s('rise'), al, 152, [(38, 'm'), (39, 'M')], None, .85, fill=True, first=True, choir=.03).cut(al, .05).dread(al, c, 1.3, .8)
    [B.add(M.S.taiko(.5 + .05 * k, k), Q(p, 'ticks10') + .1 * k, .5) for k in range(10)]
    B.trem(c, z, .035, (62, 63, 69), 12, 2600, .3, .01, 2.4).roll(c + .6, z, .05, .7).rise(c + 1.0, z, .8).low(c, z, .12); t = c; k = 0
    while t < z - .05: u = (t - c) / (z - c); B.add(M.S.taiko(.7 + .6 * u, 40 + k), t, .8).add(M.timp(38 + int(4 * u)), t, .4); t += .5 - .36 * u; k += 1
    B.cut(z, .004); return 0, B.done(-22.5, (1.6, .17))
@piece
def hook_end():                                                                # the humming stops: a ring in the ears, a heart; he wakes, and it is a chord nobody wants to hear
    p = 'hook'; a, w, z = SH(p, 'hush') + .1, Q(p, 'gasp'), SE(p, 'wake'); B = M.Band(a, z + .05, .3); t = M.T(z - a); B.add(M.fade(M.np.sin(2 * M.np.pi * 2637 * t) * .012, .8, .1), a).low(SH(p, 'half'), w, .16, .6, .02).rise(SH(p, 'half') + .4, w, .35)
    B.cut(w, .008).hit(w, 1.3, (38, 50, 51, 57, 62, 63)).trem(w, z, .05, (62, 63, 68, 74), 13, 3000, .02, .4, .5).ens((62, 63, 69), w, z, .04, 'a', .02, .5); return a, B.done(-24, (1.8, .2))

# ==== I. Your mother's bed ==============================================================================================================================
@piece
def bed_a():                                                                   # two in the morning: a clock, a low string, a man who is polite
    p = 'bed'; a, z = SH(p, 'same'), SH(p, 'twelve'); B = M.Band(a, z, 1.5).dread(a, z, .9).ticking(a, z, .5, .9); g = V('a014a'); B.add(M.felt(38), g - .1, .3).add(M.felt(45), g - .1, .16).lullaby(SH(p, 'other'), z, .8, 'box', .06, A3, False, 0); B.add(M.felt(39), V('a014b') + 1.3, .28).add(M.felt(51), V('a014b') + 1.3, .14); return a, B.done(-30, (1.8, .24))
@piece
def bed_b():                                                                   # twelve champions, one for every hour: each of them is a step up
    p = 'bed'; a, c, d, n, z = (SH(p, k) for k in ('twelve', 'clock', 'aday', 'never', 'brass')); B = M.Band(a, z, 1.0); L_ = [38, 40, 41, 43, 45, 46, 48, 50, 52, 53, 55, 57]; q = (c - a) / 12
    for k, m in enumerate(L_): t = a + k * q; B.stab(t, (m, m + 12, m + 19), .09 + .004 * k, .3, .1, 2100).add(M.S.taiko(.6 + .05 * k, k), t, .8).add(M.pizz(m + 24, .4), t, .2)
    B.rise(a + 1.2, c, .5).roll(a + 1.6, c, .05, .6).cut(c, .01).hit(c, 1.7, (38, 50, 57, 62, 65), 3).battle(c, d, 150, [(38, 'm')], [(69, .5), (74, 3.5)], 1.0, fill=False, first=False).pulse(d, n, 150, 1.1, (38, 41), oss=True).cut(n, .03).boom(n, .9, 33).low(n, z, .1).air(n, z, .04, (57, 58, 64)); return a, B.done(-24)
@piece
def bed_c():                                                                   # the mother: his lullaby as a battle call
    p = 'bed'; a, z = SH(p, 'brass'), SH(p, 'ceiling'); B = M.Band(a, z, .6).rise(a - .01, a + .3, .2).battle(a, z, 168, EPIC, [(69, .5), (74, 1.5), (72, .5), (70, .5), (69, 1), (65, 1), (69, 1), (72, 1), (74, 2), (77, 2)], 1.0, choir=.06, fill=False)
    for k, t in enumerate(Q(p, 'impact_huge', i) for i in range(3)): B.hit(t, 1.2 + .15 * k, (38 + (0, 3, 7)[k], 50 + (0, 3, 7)[k], 62 + (0, 3, 7)[k], 65 + (0, 4, 8)[k]), 5 + k)
    B.cut(z, .02); return a, B.done(-22.5)
@piece
def bed_d():                                                                   # he fills the room
    p = 'bed'; a, z = SH(p, 'ceiling'), Q(p, 'lights_out'); B = M.Band(a, z, .2).boom(a + .1, 1.4, 38).hit(a + .1, 1.0, (26, 38, 44, 50)).low(a, z, .13, .1, .02).ens((50, 51, 56), a + .3, z, .05, 'dark', 1.0, .02).ens((62, 63, 68), SH(p, 'fills') - .5, z, .05, 'a', 2.0, .02).trem(SH(p, 'fills'), z, .03, (62, 63, 69), 12, 2400, 1.0, .01, 2.2).rise(SH(p, 'scream'), z, .55)
    for k in range(9):
        t = a + .9 + .82 * k
        if t < z - .1: B.add(M.timp(38), t, .34 + .04 * k).add(M.S.heart(), t, .5)
    B.add(M.box(74 + 12), SH(p, 'six') + .1, .14).add(M.box(81), SH(p, 'six') + .55, .12).cut(z, .004); return a, B.done(-26, (1.8, .2))
@piece
def bed_e():                                                                   # the morning after
    p = 'bed'; a, z = SH(p, 'morn') + .3, SH(p, 'card'); B = M.Band(a, z, 1.5).tune(a, [(62, 1), (69, 1), (74, 2), (72, 1), (70, 1), (69, 2), (65, 1), (64, 1), (62, 3)], .56, 'felt', .2, z).chords(a, z, [(38, 'm'), (34, 'M'), (31, 'm'), (33, 's')], .56, 'felt', .07, 4, .5, 50).ens((50, 57, 62, 65), a + .5, z, .04, 'strings', 2.0, 1.0); return a, B.done(-30, (2.0, .3))
@piece
def bed_f():                                                                   # they call him Noon: a slow procession; then he stops the clock and the music with it
    p = 'bed'; a, r, j, t0, st, y, z = SH(p, 'card'), SH(p, 'right'), SH(p, 'june'), SH(p, 'tower'), Q(p, 'clock_stop'), SH(p, 'years'), SE(p, 'years'); B = M.Band(a, z, .5); q = (r - a) / 8
    for k, (n, c) in enumerate([(38, 'm'), (34, 'M'), (31, 'm'), (33, 'M')]): t = a + 2 * k * q; v = voicing(n, c, 50); B.boom(t, .9, n if n > 32 else n + 12).ens(v, t, t + 2 * q + .1, .055, 'brass', .06, .2, 9).ens(tuple(m + 12 for m in v), t, t + 2 * q + .1, .03, 'a', .2, .3).add(M.timp(n + 12 if n < 36 else n), t + q, .3).add(M.timp(n + 12 if n < 36 else n), t + 1.75 * q, .2)
    B.tune(a, [(69, 1.5), (74, .5), (72, 1), (70, 1), (67, 1.5), (65, .5), (64, 2)], q, 'horn', .07, r).cut(r, .12).ens((74, 75), r, j, .022, 'strings', .3, .4, 7).add(M.felt(50), r + .3, .22).low(r, j, .06); B.ens((50, 57, 62), j, t0, .04, 'dark', .3, .3)
    B.ticking(t0 + .1, st, .5, 2.2).trem(t0, st, .03, (62, 65, 69), 11, 2200, .6, .01, 2.0).rise(t0 + .4, st, .4).cut(st, .004).add(M.S.taiko(1.4, 3), st, 1.0).add(M.timp(26 + 12), st, .7)
    for k in range(9): B.add(M.lead((62, 65, 69, 74, 77, 81, 86, 89, 93)[k], .3), y + .16 * k, .16, .5 * (-1) ** k)
    B.swell(z, 1.4, .4).cut(z, .03); return a, B.done(-25.5, (2.0, .24))

# ==== II. Number seven ====================================================================================================================================
@piece
def seven_a():                                                                 # over a laundromat: a tired record; it stops when the dryer starts
    p = 'seven'; a, z = PARTS[p][0], Q(p, 'hum_on'); B = M.Band(a, z, .6).lofi(a + .05, z, 80, [(38, 'm7'), (34, 'M7'), (31, 'm7'), (33, '7')], 1.0).ens((57, 62), a, z, .02, 'dark', .5, .3); B.ride((a, 0), (z - .5, 0), (z, -4)); B.cut(z, .25); return a, B.done(-29, (1.0, .16))
@piece
def seven_b():                                                                 # "it's just laundry": the lullaby for the first time as she sings it, on the note of the machine
    p = 'seven'; a, m, z = SH(p, 'three') + .1, SH(p, 'rules'), PARTS[p][1]; B = M.Band(a, z + .02, .8).lullaby(a, m, .52, 'box', .13, A3 + B3, True, 1).hum(a + .02, A3 + B3[:2], .52, .1, 1, False).cut(m, .4, .15).lofi(m, z, 84, [(38, 'm7'), (41, 'M7'), (34, 'M7'), (33, '7')], 1.1); return a, B.done(-29, (1.0, .18))

# ==== III. An iron ==========================================================================================================================================
@piece
def iron_a():                                                                  # two in the morning; he comes down with his eyes closed; the socks
    p = 'iron'; a, sw, dr, st, z = PARTS[p][0], SH(p, 'steps'), SH(p, 'drop'), SH(p, 'still'), SH(p, 'grip'); B = M.Band(a, z, .5).lofi(a, sw, 72, [(38, 'm7'), (34, 'M7')], .7, drums=False).ens((62, 69), SH(p, 'seven'), dr + .6, .03, 'dark', 1.0, .1).ens((74, 75), sw, dr + .6, .016, 'strings', 1.2, .05, 8)
    c = Q(p, 'catch', 0); [B.add(M.pizz(n, .5), c + o, .5, q) for n, o, q in ((62, 0, 0), (69, 0, .2), (74, .0, -.2), (50, .22, 0))]; B.tune(SH(p, 'look') - .7, [(62, .5), (65, .5), (64, .5), (61, 1)], .36, 'pizz', .3).sly(st, z - .1, 116, .75, (38, 38, 39, 36), (50, 53, 57, 53, 50, 53, 58, 57), snaps=True, brush=False)
    for k in (1, 2): t = Q(p, 'catch', k); B.cut(t - .02, .02, .3).add(M.pizz(74 + k, .5), t, .5, .2).add(M.pizz(62 + k, .5), t, .5, -.2)
    B.cut(z - .05, .06); return a, B.done(-29, (1.0, .18))
@piece
def iron_b():                                                                  # because she has to know: everything winds up behind one iron; and he catches it
    p = 'iron'; a, w, m, c, z = SH(p, 'grip'), SH(p, 'wind'), Q(p, 'impact'), SH(p, 'caught'), SH(p, 'champion'); B = M.Band(a, z, 1.0).low(a, m, .13, .5, .01).trem(a, m, .034, (62, 65, 68), 12, 2400, .8, .01, 2.6).swellch((50, 56, 62), a, m, .05)
    t = a + .2; k = 0
    while t < m - .05: u = (t - a) / (m - a); B.add(M.S.taiko(.5 + .7 * u, 70 + k), t, .8).add(M.timp(38), t, .3); t += .62 - .48 * u; k += 1
    B.roll(w, m, .08, .7).rise(w, m, .7).cut(m, .006).hit(m, 1.4, (38, 50, 57, 62, 66), 4).ens((50, 57, 62, 66, 69, 74), c + .05, z - .2, .06, 'a', .25, .8).ens((38, 50, 57, 62), c, z - .2, .05, 'strings', .2, .8).tune(c + .15, [(69, 1), (74, 3)], .34, 'horn', .06); return a, B.done(-24, (1.8, .22))
@piece
def iron_c():                                                                  # June was a champion once: an old newsreel
    p = 'iron'; a, z = SH(p, 'champion'), SH(p, 'awake'); B = M.Band(a, z, .5).march(a, z, 132, .8, [(69, 1), (74, 1.5), (72, .5), (70, 1), (69, 1), (65, 1), (69, 2)], mg=.08); B.b[:] = M.np.stack([M.bp(B.b[:, k], 320, 3400) for k in range(2)], 1); B.cut(z - .03, .05); return a, B.done(-28, (.7, .15))
@piece
def iron_d():                                                                  # a lesson: see, think, move; then the reflex, three times as fast; the buzzer breaks it off
    p = 'iron'; a, r, n, z = SH(p, 'awake'), SH(p, 'reflex'), SH(p, 'nobody'), Q(p, 'buzzer'); B = M.Band(a, z, .3).clockwork(a, r, 120, .9, (62, 65, 69, 74)).clockwork(r, z, 184, 1.0, (62, 67, 70, 74)).ens((57, 62), r, z, .03, 'dark', .4, .01).lofi(n, z, 92, ONE, .5)
    for k in range(3): t = Q(p, 'pen', k); B.add(M.pizz(50 + 3 * k, .5), t, .4).add(M.box(74 + 3 * k), t, .2)
    B.cut(z, .004); return a, B.done(-29, (.8, .15))
@piece
def iron_e():                                                                  # he wakes up holding an iron
    p = 'iron'; a, z = SH(p, 'holding'), PARTS[p][1]; B = M.Band(a, z, 1.2).tune(SH(p, 'kind') + .1, [(69, 1), (74, .5), (72, 1), (70, .5), (69, 1), (65, .5), (62, 2)], .52, 'felt', .2, z + .5).ens((50, 57, 65), SH(p, 'kind'), z, .035, 'dark', .5, .3); B.add(M.pizz(50), a + .1, .3).add(M.pizz(49), a + .5, .3); return a, B.done(-31, (1.2, .22))

# ==== IV. The plan ==============================================================================================================================================
@piece
def plan():
    p = 'plan'; a, aw, m, rb, el, gm, nw, un, hr, z = (*(SH(p, k) for k in ('wall', 'awake', 'map', 'rib', 'elbow', 'morning', 'news', 'unless', 'hours')), PARTS[p][1]); B = M.Band(a, z, .6).hit(a, .7, (38, 50, 53, 57)).heist(a, m, 116, 1.0).cut(m, .04).heist(m, rb, 116, .7, (38, 39), stabs=False).cut(rb, .02)
    for k, t in enumerate((Q(p, 'bone1'), Q(p, 'bone2'))): B.hit(t, .8, (38 + k, 44 + k, 50 + k, 56 + k), k + 2).ens((62 + k, 63 + k), t, t + .8, .04, 'strings', .01, .6, 8)
    B.low(rb, nw, .13, .3, .6).ens((57, 58, 63), gm - .2, nw, .05, 'dark', .3, .6).add(M.felt(38), gm + .05, .3)
    B.add(M.felt(50), nw + 1.6, .16).ens((62, 69, 74), un - .2, z, .05, 'm', .9, .02).ens((50, 57, 62, 66), un, z, .04, 'strings', 1.0, .02).heist(SH(p, 'pencil'), z, 132, 1.0, (38, 41), stabs=True).rise(hr - .2, z, .5).roll(hr, z, .05, .55).cut(z, .01); return a, B.done(-26)

# ==== V. The night shift ==========================================================================================================================================
@piece
def shift_a():                                                                 # a new sign: the shop opens
    p = 'shift'; a, t2, tq, dn, tm, z = (SH(p, k) for k in ('sign', 'two', 'quarter', 'donot', 'timer', 'nine')); B = M.Band(a, z, .5).montage(a + .02, z, 124, [(38, 'm'), (41, 'M'), (34, 'M'), (36, 'M')], 1.0, arp=.045)
    for k, t in enumerate((t2, tq, dn)): B.hit(t, 1.0 + .1 * k, ((38, 50, 57, 62), (41, 53, 57, 60), (34, 46, 53, 58, 62))[k], k)
    B.rise(z - .9, z, .4).cut(z, .02); return a, B.done(-25)
@piece
def shift_boxer():                                                             # he sings while he hits: an aria, a waltz of tremolo strings, and a clothes peg
    p = 'shift'; a, bx, hn, pg, tb, dy, z = SH(p, 'nine'), SH(p, 'boxer'), Q(p, 'high_note'), Q(p, 'peg_snap'), SH(p, 'timber'), SH(p, 'dry'), SE(p, 'dry'); B = M.Band(a, z, .5); q = (hn - bx - .3) / 21; t0 = bx + .3; P = [(38, 'M'), (38, 'M'), (33, '7'), (33, '7'), (31, 'M'), (33, '7'), (38, 'M')]
    B.timproll(a, bx, 45, .1, .5)
    for i, (r, c) in enumerate(P):
        t = t0 + 3 * q * i; v = voicing(r, c, 57); B.add(M.upright(r + 12 if r < 36 else r), t, .4); B.trem(t, t + 3 * q, .016, v, 14, 2600, .02, .05)
        for j in (1, 2): [B.add(M.pizz(n, .3, 9), t + j * q, .13) for n in v]
        B.add(M.S.taiko(.6, i), t, .5)
    aria = [(57, 1.5, 'o'), (59, .5, 'o'), (61, 1, 'a'), (62, 3, 'a'), (66, 1.5, 'o'), (64, .5, 'e'), (62, 1, 'o'), (61, 3, 'a'), (59, 1, 'e'), (62, 1, 'o'), (66, 1, 'a'), (69, 2, 'a'), (66, 1, 'o'), (64, 3, 'a')]; B.add(M.singer(aria, q, 1), t0, .55)
    B.add(M.singer([(74, 1, 'a')], pg - hn, 2, .03), hn, .8).trem(hn, pg, .035, (62, 66, 69), 14, 3000, .02, .01).roll(hn, pg, .05, .5).cut(pg, .008); B.add(M.singer([(73, 1, 'n'), (68, .8, 'n'), (62, 1.4, 'n')], (tb + .55 - pg) / 3.2, 3, .035), pg + .03, .55)
    for k, n in enumerate((62, 58, 53, 49, 46)): B.add(M.pizz(n, .4), tb + .1 * k, .4)
    B.hit(Q(p, 'thud_big'), .8, (26, 38, 50, 54), 6); B.tune(dy + .25, [(69, .5), (74, .5), (78, .5), (74, .5), (81, 1)], .3, 'pizz', .35).add(M.pizz(50, .5), dy + 1.45, .4).add(M.pizz(38, .6), dy + 1.75, .5); return a, B.done(-25, (1.4, .2))
@piece
def shift_sumo():
    p = 'shift'; a, sq_, st, ch, me, pb, into, sl, dg, z = SH(p, 'eleven'), Q(p, 'wood_burst'), Q(p, 'stomp'), Q(p, 'charge_steps'), SH(p, 'meet'), SH(p, 'pinball'), SH(p, 'into'), Q(p, 'door_slam'), Q(p, 'ding'), SH(p, 'tired'); B = M.Band(a, z, .5).sumo(a, sq_, .9).cut(sq_, .03).hit(sq_, 1.1, (38, 45, 50), 2).tune(sq_ + .2, [(62, .5), (63, .5), (69, 1)], .3, 'flute', .1).hit(st, 1.2, (38, 39, 50), 3)
    B.ninja(ch, me, 168, 1.1).roll(ch, me, .1, .7).rise(ch + .3, me, .5).cut(me, .01).add(M.timp(33), me, .8)
    for k in range(6): B.add(M.pizz((62, 65, 69, 67, 70, 74)[k], .4), (Q(p, 'boing') if k == 0 else Q(p, 'bounce', k - 1)), .5, .5 * (-1) ** k).add(M.tuba((38, 41, 45, 43, 46, 50)[k], .22), (Q(p, 'boing') if k == 0 else Q(p, 'bounce', k - 1)), .6)
    B.rise(into + .2, sl, .5).cut(sl, .01).hit(sl, .8, (38, 50, 57), 1).march(sl + .15, dg, 150, .9, None, True).cut(dg, .03).tune(dg + .35, [(74, .5), (69, .5), (71, .5), (73, .5), (74, 1.5)], .26, 'pizz', .35).add(M.box(86), dg, .3); return a, B.done(-25.5, (1.2, .18))
@piece
def shift_tired():
    p = 'shift'; a, z = SH(p, 'tired'), SH(p, 'twelve'); B = M.Band(a, z, .4).lofi(a, z, 76, [(38, 'm7'), (34, 'M7')], 1.0).tune(a + .8, [(74, 1.5), (72, .5), (69, 1), (65, 1), (67, 2)], .76, 'whistle', .02, z); B.cut(z - .02, .04); return a, B.done(-29, (.9, .15))
@piece
def shift_fencer():                                                            # he has never missed: a waltz for an accordion; it hurries, it stops between two fingers
    p = 'shift'; a, sa, pt, fs, ir, h, z = SH(p, 'twelve'), SH(p, 'salute'), Q(p, 'thrust'), Q(p, 'fingers_stop'), Q(p, 'iron_hiss'), SH(p, 'home'), PARTS[p][1]; B = M.Band(a, z, .5).musette(a + .05, SH(p, 'point'), 190, 1.0).cut(SH(p, 'point'), .03).trem(SH(p, 'point'), pt, .03, (62, 65, 69), 12, 2600, .1, .01, 2.0)
    q = (fs - pt) / 12; run = (62, 65, 69, 74, 77, 74, 69, 65, 63, 67, 70, 75); [B.add(M.harpsi(run[k] + 12, .4), pt + q * k, .3, .3 * (-1) ** k).add(M.accordion(run[k], round(q * .9, 3)), pt + q * k, .06).add(M.S.snare(k), pt + q * k, .2) for k in range(12)]; B.cut(fs, .006)
    B.ens((74, 77), fs + .1, ir, .018, 'strings', .1, .2, 8).add(M.pizz(50), ir, .4).add(M.pizz(49), ir + .3, .4).musette(h, z, 140, .8, [(69, 1), (74, 1), (72, 1), (70, 2), (69, 1), (65, 3)]).cut(z - .05, .06); return a, B.done(-26, (.9, .16))
@piece
def shift2_day():                                                              # a school day: a tune that falls down with him; the lights go out one after another
    p = 'shift2'; a, f, th, of, lo, z = PARTS[p][0], SH(p, 'fall'), Q(p, 'thud'), SH(p, 'office'), Q(p, 'power_down'), SH(p, 'again'); B = M.Band(a, z, .4).sly(a, f, 132, .9, (38, 43, 38, 33), (62, 66, 69, 66, 64, 67, 71, 67), snaps=True).cut(f, .03)
    [B.add(M.pizz(n, .4), f + .06 * k, .35) for k, n in enumerate((69, 66, 62, 61, 60, 59, 58, 57, 55))]; B.add(M.tuba(38, .4), th, .7).sly(SH(p, 'look') + .2, of, 120, .6, (38, 38), brush=False); B.chase(of, lo, 176, .75, ONE, top=False)
    i, k = M.ns(lo - .02 - a), M.ns(.9); u = M.np.linspace(0, 1, k); src = B.b[max(0, i - k):i].copy(); B.cut(lo - .02, .02); n = len(src); idx = M.np.clip(M.np.cumsum(1 - u ** .7), 0, n - 1).astype(int)[:k]; B.add(src[idx] * (1 - u[:, None]) ** 1.2, lo - .02, .9); return a, B.done(-28, (.8, .14))
@piece
def shift2_hum():                                                              # everything with a plug hums the same note: the machine, the wires, his head; the chord of the mains, then one finger
    p = 'shift2'; a, z = Q(p, 'hum_in'), SH(p, 'inside'); T_ = [Q(p, k) for k in ('hum_in', 'hum_dryer', 'hum_soda', 'hum_wires', 'hum_head', 'hum_loud')]; h = Q(p, 'crash_glass_far'); B = M.Band(a, z, 1.0)
    for t, n, k in zip(T_, (50, 62, 57, 69, 74, 66), 'mmmaaa'): B.ens((n,), t, h, .05, k, .35, .01, 10)
    B.low(T_[1], h, .09, 1.0, .01).tune(T_[4], [(69, 1), (74, 2), (76, 1), (78, 2)], .42, 'horn', .05, h).timproll(T_[5], h, 38, .08, .6).rise(T_[5], h, .5).swell(h, 1.2, .4).cut(h, .006).hit(h, 1.5, (38, 50, 57, 62, 66), 3).ens((62, 66, 69), h, h + .7, .05, 'a', .01, .5); return a, B.done(-26, (1.4, .2))
@piece
def shift2_rescue():
    p = 'shift2'; a, z = SH(p, 'inside') + .15, SH(p, 'thirteen'); B = M.Band(a, z, .6).march(a, SH(p, 'rescue'), 120, .8).cut(SH(p, 'rescue') + .3, .05).tune(SH(p, 'rescue') + 1.55, [(62, .5), (61, .5), (60, .5), (59, 1.2)], .22, 'pizz', .4); return a, B.done(-29, (.8, .14))
@piece
def shift2_texas():                                                            # noon on Main Street, at two in the morning, with a towel
    p = 'shift2'; a, tx, so, ea, eb, sn, cl, z = (*(SH(p, k) for k in ('thirteen', 'texas', 'standoff', 'eyesA', 'eyesB', 'snap', 'clash')), SH(p, 'empty')); w = Q(p, 'whip_crack', 0); bo = Q(p, 'sonic_boom'); B = M.Band(a, z, .5).add(M.twang(38, 2.0), a + .1, .35).add(M.twang(45, 2.0), a + .35, .25).add(M.twang(50, 2.0), a + .6, .25).western(tx, so, 1.0, 92).low(tx, so, .05)
    for k in range(int((so - tx) / .65)): B.add(M.upright(38 if k % 2 == 0 else 45), tx + .65 * k, .35).add(M.kit('shaker', k % 3), tx + .65 * k + .32, .15)
    B.hit(w, .6, (38, 45, 50)).cut(so, .08).tune(so + .1, [(69, .5), (74, .5), (69, 1.4)], .42, 'whistle', .16, ea + .3, oct=1).add(M.S.reverb(M.box(50, 2.5), 2.5, .6), so + .05, .35).trem(ea, sn, .03, (62, 63, 69), 14, 2400, .02, .01, 1.6).add(M.twang(63, 1.5), ea, .3).cut(sn, .01)
    B.hit(Q(p, 'towel_crack'), .8, (50, 57, 62), 2).rise(sn + .25, bo, .5).cut(bo, .006).hit(bo, 1.7, (26, 38, 50, 57, 62), 7).ens((62, 69, 74), bo, bo + 1.0, .04, 'a', .01, .8)
    g = SH(p, 'glass1') + .9; B.add(M.twang(38, 2.4), g, .3).add(M.twang(50, 2.4), g + .12, .2).add(M.twang(57, 2.4), g + .24, .2).add(M.twang(62, 2.4), g + .36, .2); h = SH(p, 'hail'); B.tune(h + .2, [(74, .5), (78, .5), (76, .5), (69, 1)], .3, 'pizz', .3).add(M.pizz(50, .5), h + 1.35, .35).add(M.pizz(38, .5), h + 1.6, .4); return a, B.done(-26, (1.5, .22))
@piece
def shift2_ninja():
    p = 'shift2'; a, ab, tr, sc, z = SH(p, 'empty'), Q(p, 'blink_sting'), SH(p, 'trap'), SH(p, 'scruff'), SH(p, 'morning'); B = M.Band(a, z, .5).ninja(a + .15, SH(p, 'above'), 140, 1.0).cut(SH(p, 'above'), .03).tune(ab, [(74, .5), (75, .5), (74, 1.5)], .3, 'flute', .16).add(M.koto(62), ab, .4).add(M.koto(63), ab + .08, .4).add(M.koto(69), ab + .16, .4)
    B.tune(tr, [(70, .5), (69, .5), (67, .5), (63, .5), (62, .5)], .24, 'koto', .4).add(M.S.taiko(.9, 3), Q(p, 'puff'), .8).add(M.pizz(38), sc + .15, .4).trem(sc + .25, Q(p, 'sneeze') + .25, .02, (69, 70), 13, 2600, .1, .01, 2.0); return a, B.done(-28, (1.2, .2))
@piece
def shift2_ticket():
    p = 'shift2'; a, z = SH(p, 'morning'), PARTS[p][1]; B = M.Band(a, z, .5).lofi(a, z, 80, [(38, 'm7'), (34, 'M7')], .8).tune(SH(p, 'ticket') + .1, [(81, .5), (86, .5), (84, .5), (77, 1.5)], .4, 'box', .16); B.cut(z - .02, .04); return a, B.done(-30, (.9, .16))
@piece
def shift3_circus():                                                           # seven brothers: a gallop; they come down; they are folded, seven times
    p = 'shift3'; a, fa, to, ct, cb, fo, pi, sl, z = PARTS[p][0], SH(p, 'fan'), SH(p, 'tower'), Q(p, 'creak_tower'), Q(p, 'crash_bodies'), SH(p, 'foldtop'), SH(p, 'pile'), Q(p, 'paper_slap'), SH(p, 'nap'); B = M.Band(a, z, .4).circus(a + .05, fa, 160, .8).roll(fa, fa + .42, .1, .5).cut(fa + .42, .01).hit(fa + .42, .8, (38, 50, 57, 62)).circus(fa + .62, ct, 184, 1.0).cut(ct, .04)
    [B.add(M.accordion(n, .16), ct + .1 * k, .06) for k, n in enumerate((81, 77, 74, 70, 67, 62, 58))]; B.hit(cb, 1.1, (26, 38, 44, 50), 2)
    for k in range(7): t = Q(p, 'fold_flap', k); n = (62, 65, 69, 74, 77, 81, 86)[k]; B.add(M.pizz(n, .4), t, .4, .4 * (-1) ** k).add(M.kit('snap'), t, .15); t2 = Q(p, 'thup', k); B.add(M.pizz((50, 53, 57, 62, 65, 69, 74)[k], .4), t2, .4).add(M.upright(38), t2, .3)
    B.add(M.pizz(50), sl, .4).add(M.pizz(38), sl, .5).add(M.pizz(62), sl, .4); return a, B.done(-25.5, (1.0, .16))
@piece
def shift3_nap():                                                              # June sleeps; or does not
    p = 'shift3'; a, c, z = SH(p, 'nap') + .1, Q(p, 'catch_cloth'), SH(p, 'door'); B = M.Band(a, z, .6).lullaby(a, c, .5, 'felt', .16, A3, True, 0).cut(c, .03).add(M.box(86), c + .05, .2).add(M.box(81), c + .2, .16).lullaby(SH(p, 'old'), z, .5, 'felt', .12, D3, True, 0); return a, B.done(-30, (1.0, .2))
@piece
def shift3_bear():
    p = 'shift3'; a, b, w, st, dg, z = SH(p, 'door'), Q(p, 'boop'), SH(p, 'wool'), Q(p, 'washer_start'), Q(p, 'ding'), SH(p, 'fifteen'); B = M.Band(a, z, .4).ens((62, 63), a, b, .03, 'strings', .5, .01, 8); g = Q(p, 'steps_huge')
    for k in range(6): t = a + .3 + .42 * k; t < b - .1 and B.add(M.tuba((38, 39, 38, 41, 39, 44)[k], .34), t, .6).add(M.S.taiko(.8 + .08 * k, k), t, .7)
    B.cut(b, .01).add(M.box(86), b + .02, .3).add(M.pizz(74), b + .02, .4).waltz(w + .1, dg, 204, g=1.1, mel=[(69, 1), (74, 1), (77, 1), (76, 1), (72, 1), (69, 1), (74, 3)], inst='accordion', mg=.05).cut(dg, .03).add(M.pizz(74), dg + .15, .35).add(M.pizz(62), dg + .35, .35).add(M.pizz(50), dg + .55, .45); return a, B.done(-26.5, (1.0, .16))
@piece
def shift3_all():                                                              # all of them at once: a march that grows; bare feet; then everything
    p = 'shift3'; a, cr, bell, tk, hu, bu, fw, z = SH(p, 'fifteen'), SH(p, 'crane'), Q(p, 'door_bell', 1), SH(p, 'take'), Q(p, 'hush', 1), Q(p, 'burst'), Q(p, 'fall_wave'), SE(p, 'take'); B = M.Band(a, z, 1.0).battle(a, cr, 116, TIGHT, None, .8, drums=(0, 1, 2, 3), snares=(1, 3), choir=.03, fill=False, first=True, seed=2)
    B.battle(cr, bell, 128, [(38, 'm'), (39, 'M')], [(62, 1), (63, 1), (65, 1), (68, 1.5)], 1.1, drums=(0, 1, 2, 3), fill=True, first=False, seed=3).rise(cr, bell, .5).cut(bell, .02).low(bell + .3, tk, .07, .3, .02).add(M.timp(38), tk - .75, .35).add(M.timp(38), tk - .35, .45)
    B.metal(tk, hu, 176, 1.0, top=[(62, 1), (65, 1), (69, 2), (68, 1), (65, 1), (62, 3)]).battle(tk, hu, 176, TIGHT, None, .6, bass=0, first=True, fill=False, seed=4)
    for k in range(2): B.hit(Q(p, 'hit_body', k), .9, (38 + k, 50 + k, 57 + k), k)
    B.cut(hu, .02).rise(hu + .1, bu, .5).cut(bu, .006).hit(bu, 1.9, (26, 38, 50, 57, 62, 66), 9).battle(bu, z - .1, 178, WON, [(69, 1), (74, 2), (73, .5), (71, .5), (69, 2), (74, 1), (76, 1), (78, 3), (81, 3)], 1.25, choir=.07, chugs=.05, first=False, fill=True, seed=5).hit(z - .1, 1.0, (38, 50, 57, 62, 66), 3); return a, B.done(-22, (1.5, .18))
@piece
def shift3_count():                                                            # clothespins; zero and sixty-one, on a tuba; two hundred and thirteen, in one breath
    p = 'shift3'; a, vi, d1, nv, se, sh_, z = SH(p, 'empty_bag'), SH(p, 'vista'), SH(p, 'down1'), SH(p, 'never'), SH(p, 'secret'), SH(p, 'shh'), PARTS[p][1]; B = M.Band(a, z, .8).tune(a + .5, [(74, .5), (73, .5), (74, .5), (69, 1)], .28, 'pizz', .3).tune(vi, [(69, .5), (74, 1), (72, .5), (69, 1.5)], .4, 'whistle', .05)
    for k in range(3): B.add(M.tuba((45, 41, 38)[k], .35), SH(p, ('down1', 'down2', 'down3')[k]) + .17, .7).add(M.pizz((57, 53, 50)[k]), SH(p, ('down1', 'down2', 'down3')[k]) + .17, .4)
    B.lofi(SH(p, 'sixty'), se, 84, ONE, .5).cut(se, .05).ens((38, 50), se, z, .06, 'm', .8, .6).tune(se + .15, [(69, 1), (74, 2), (76, 1), (78, 4)], .5, 'ens', .06, sh_ + .6, kind='m').ens((50, 57, 62, 66, 69), se + 1.4, sh_, .045, 'strings', .5, .3).hit(Q(p, 'chalk', 1), .5, (50, 57, 62, 66)).ens((62, 66, 69), se + 1.5, sh_ + .2, .035, 'a', .4, .3); return a, B.done(-28, (1.6, .24))

# ==== VI. The white robe =====================================================================================================================================================
@piece
def robe():
    p = 'robe'; a, fr, ln, lo, rd, a7, a11, a16, la, ow, tn, sp, z = (*(SH(p, k) for k in ('bell', 'four', 'lean')), Q(p, 'lights_out'), *(SH(p, k) for k in ('reads', 'at7', 'at11', 'at16', 'laugh', 'ownjar', 'ten', 'spends')), PARTS[p][1]); B = M.Band(a, z, 1.0)
    B.dread(a + .3, fr, .9).ens((38, 45, 50), a + .8, fr, .05, 'brass', 1.0, .3, 8).tune(a + .9, [(69, 1.5), (74, .5), (72, 1), (70, 1)], .85, 'low', .03, fr, f=900, oct=-1).add(M.box(74), a + .36, .2)      # his procession, very quiet, in a shop
    B.clockwork(fr, ln, 108, .8, (62, 63, 69, 74)).ens((50, 56), fr, ln, .03, 'dark', .5, .2).dread(ln, lo, 1.2, .5).trem(ln + .8, lo, .03, (62, 63, 68), 12, 2400, .8, .01, 2.2).rise(ln + 1.2, lo, .4).cut(lo, .006)
    B.pulse(rd, a7, 112, .7, (38, 39)).ens((62, 63), rd, a7, .02, 'strings', .6, .1, 8).add(M.pizz(74), SH(p, 'never') + .62, .3).add(M.pizz(69), SH(p, 'never') + .8, .3)
    for k, t in enumerate((a7, a11, a16)): n = 38 + (0, 1, 3)[k]; B.cut(t, .03, .2).hit(t, .9 + .15 * k, (n, n + 7, n + 12, n + 15), k).ens((n, n + 12, n + 15, n + 18), t, (a11, a16, la)[k], .05 + .01 * k, 'brass', .05, .1, 9)
    B.cut(la, .1, .1).ens((74, 75), la, tn, .014, 'strings', .6, .6, 8).low(la, tn, .05).add(M.felt(38), ow + .47, .3).add(M.felt(50), ow + .47, .2).chords(tn, z, [(38, 'm'), (34, 'M')], .56, 'felt', .1, 4, .5, 50).tune(tn + .1, [(69, 1), (74, 2), (72, 1), (69, 3)], .56, 'felt', .12, z).ens((50, 57), tn, z, .03, 'dark', 1.0, .5); return a, B.done(-28, (1.6, .22))

# ==== VII. Heavy duty ==========================================================================================================================================================
@piece
def heavy_a():                                                                 # the big washer: a machine that turns faster and faster, and a child asleep inside it
    p = 'heavy'; a, f, cl, sx, dn, wl, te, fc, st, z = PARTS[p][0], Q(p, 'blackout'), SH(p, 'climb'), SH(p, 'sixteen'), SH(p, 'dance'), SH(p, 'wall'), SH(p, 'tea'), SH(p, 'face'), Q(p, 'machine_stop'), SH(p, 'lamp'); B = M.Band(a, z, .5)
    B.low(a, f, .12, .2, .05).pulse(a + .1, f, 104, .9, (38, 38, 39)).rise(Q(p, 'machine_up'), f, .4).cut(f, .01).add(M.timp(38), f, .5).lullaby(f + .25, sx - .05, .5, 'box', .13, [(69, 1), (74, 2), (72, 1), (70, 1), (69, 2)], False).low(cl, sx, .05)
    t = sx; k = 0; R = (38, 38, 38, 41, 38, 38, 39, 37)
    while t < st - .02:                                                        # the drum: every turn a stroke, and the turns get shorter
        u = (t - sx) / (st - sx); r = R[(k // 8) % 8]; B.add(M.chug(r, .16, .05), t, (.05 + .06 * u) if k % 4 else .13).add(M.kit('kick'), t, .5 if k % 4 == 0 else .2).add(M.kit('hat'), t, .05 + .04 * u)
        if k % 8 == 4: B.add(M.S.snare(k % 7), t, .5).add(M.kit('clap'), t, .15)
        if k % 16 == 0: B.stab(t, (r + 12, r + 19, r + 24, r + 27), .07 + .03 * u, .5, .2, 2000)
        t += .21 - .095 * u ** .8; k += 1
    B.trem(dn, st, .03, (62, 65, 69), 13, 2600, 1.0, .01, 2.2).ens((50, 57, 62), dn, st, .05, 'brass', 2.0, .01, 9).ens((74, 77), wl, st, .03, 'a', 1.0, .01).rise(fc, st, .5); i = M.ns(te - a); j = M.ns(fc - a); B.b[i:j] *= .22      # inside, where the tea is: hardly anything
    B.cut(st, .1).add(M.timp(38), st + .1, .4); return a, B.done(-24.5, (1.1, .16))
@piece
def heavy_b():                                                                 # street lights hum too; a driver whistles; no brakes
    p = 'heavy'; a, dr, li, sl, ink, lf, dp, q_, z = SH(p, 'lamp'), SH(p, 'driver'), SH(p, 'lights'), SH(p, 'asleep'), SH(p, 'ink2'), SH(p, 'lift'), Q(p, 'truck_slam'), SH(p, 'quiet'), SH(p, 'shh'); B = M.Band(a, z, .8).ens((50, 57, 62), a, dr, .05, 'm', .5, .3).ens((62, 65, 69), a + 1.3, dr + .3, .035, 'strings', .6, .4)
    [B.add(M.box((74, 77, 81, 86, 89)[k]), Q(p, 'lamps_row') + .12 * k, .14) for k in range(5)]
    for k in range(8): t = dr + .42 * k; t < li - .4 and B.add(M.upright((38, 45)[k % 2]), t, .4).add(M.twang((50, 57, 62, 57)[k % 4], 1.0), t + .21, .16)
    B.tune(dr + .1, [(69, .5), (74, .5), (76, .5), (78, 1), (76, .5), (74, .5), (69, 1), (71, .5), (69, 1.5)], .42, 'whistle', .1, li - .6, oct=0).cut(li - .35, .04).chase(li - .35, sl, 184, 1.0, TIGHT).trem(li, sl, .03, (62, 63, 69), 13, 3000, .2, .01, 2.2).roll(li, sl, .1, .7).rise(li, sl, .6).cut(sl, .01)
    B.add(M.box(86), sl + .06, .2).add(M.box(81), sl + .3, .16).cut(ink, .006).hit(ink, 1.7, (26, 38, 50, 57, 62, 65), 4).low(ink, dp, .13, .02, .05); D = (dp - ink) / 4
    for k, (r, c) in enumerate([(38, 'm'), (34, 'M'), (36, 'M'), (38, 'M')]): t = ink + .12 + k * D; v = voicing(r, c, 53); B.ens(v + (r + 12,), t, t + D + .1, .06 + .008 * k, 'brass', .08, .1, 9).ens(tuple(n + 12 for n in v), t, t + D + .1, .04 + .01 * k, 'a', .1, .15).boom(t, .7 + .1 * k, r if r > 35 else r + 12)
    B.tune(lf - .1, [(69, 1), (74, 1.5), (76, .5), (78, 2)], .5, 'horn', .07, dp).rise(SH(p, 'over'), dp, .35).cut(dp, .01).hit(dp, 1.0, (26, 38, 50), 2).add(M.pizz(74), Q(p, 'hubcap') + .5, .35); return a, B.done(-25, (1.5, .2))
@piece
def heavy_c():                                                                 # quietly
    p = 'heavy'; a, z = V('a076a') - .1, PARTS[p][1]; m = Q(p, 'mattress_fall'); B = M.Band(a, z, .8).sly(SH(p, 'subscribe') - .05, m, 104, .45, (38, 34), (50, 57, 62, 65, 62, 57, 53, 57), snaps=False, brush=False).tune(a + .1, [(69, 1), (74, 1.5), (72, .5), (70, .5), (69, 1.5), (65, 1), (69, 2), (67, 1), (70, 1), (69, 2)], .5, 'box', .13, m, oct=1).cut(m, .02).add(M.felt(50), m + .5, .14).add(M.felt(62), m + .5, .1); return a, B.done(-31, (1.0, .2))

# ==== VIII. June ==============================================================================================================================================================================
NUM = (38, 39, 41, 42, 43, 45, 46, 47, 49, 50, 51)                             # a card for every hour, each a little higher
def card(B, t, k, big=1.0): n = NUM[k - 1]; return B.cut(t, .015).hit(t, .85 * big, (n, n + 12, n + 15, n + 19), k).add(M.timp(n), t, .3)
@piece
def june_a():                                                                  # she signs up, the country laughs; One, Two, Three
    p = 'june'; s = lambda n: SH(p, n); a, d1, z = PARTS[p][0], s('day1'), s('card4'); B = M.Band(a, z, .4).march(a + .05, s('cover8') + .3, 118, .75, [(69, .5), (70, .5), (69, 1), (65, 1), (62, 1), (64, .5), (65, .5), (64, 2), (69, .5), (70, .5), (69, 1), (72, 1), (74, 2)], mg=.05).cut(s('cover8') + .3, .06)
    c1 = Q(p, 'card_slam', 0); B.roll(d1, c1, .08, .5).cut(c1, .01); card(B, c1, 1); B.ens((38, 45), c1, s('fist1'), .05, 'dark', .1, .1).tune(c1 + .35, [(74, 1), (75, .5), (74, .5), (69, 2)], .42, 'flute', .09, s('fist1')).add(M.koto(62), s('old1'), .35).add(M.koto(69), s('old1') + .2, .3)
    w = Q(p, 'air_cannon'); f = s('fist1'); B.low(f, w, .13, .1, .01).trem(f, w, .03, (62, 63, 68), 12, 2400, .2, .01, 2.6).rise(f, w, .5).cut(w, .006).hit(w, 1.3, (26, 38, 50, 57), 3).cut(s('far1') + .15, .1, .2); [B.add(M.pizz(74 - 2 * k), Q(p, 'pop', k), .35) for k in range(5)]; B.add(M.pizz(50), Q(p, 'one_clap'), .3)
    c2, bt, bl, cc, tt = Q(p, 'card_slam', 1), s('between2'), s('blades2'), Q(p, 'coconut'), Q(p, 'two_thuds'); card(B, c2, 2); q = .165; t = c2 + .5; k = 0
    while t < s('step2') - .02: n = (62, 65, 69, 74, 72, 69, 67, 64)[k % 8]; B.add(M.harpsi(n), t, .17, -.6).add(M.harpsi(n + 12), t + q / 2, .13, .6); (k % 4 == 0) and B.add(M.upright(38 + (k // 4 % 3)), t, .4).add(M.S.taiko(.6, k), t, .5); t += q; k += 1      # two people: every note twice
    B.cut(s('step2'), .02).add(M.kit('wood'), cc, .3).add(M.pizz(74), cc, .3, -.5).add(M.pizz(75), cc, .3, .5).rise(s('hook2'), tt, .3).cut(tt, .01).add(M.tuba(38, .3), tt, .7).add(M.tuba(37, .4), tt + .17, .7)
    c3, br, on, ai, mu, sl = Q(p, 'card_slam', 2), s('breath3'), Q(p, 'opera_note'), s('aid3'), Q(p, 'mute'), s('slap3'); card(B, c3, 3); B.trem(c3 + .3, on, .025, (62, 66, 69), 14, 2800, .2, .02).add(M.singer([(69, 1, 'a'), (74, 1, 'a'), (78, 2, 'a')], (br - c3 - .2) / 4, 5, .02, 1.25), c3 + .15, .5)
    B.add(M.singer([(86, 1, 'a')], mu - on, 6, .016, 1.3), on, .7).ens((62, 66, 69, 74), on, mu, .05, 'strings', .05, .02).timproll(on, mu, 38, .1, .4); i = M.ns(ai + .36 - a); j = M.ns(mu - a); u = M.np.linspace(0, 1, j - i)[:, None]; B.b[i:j] = B.b[i:j] * (1 - u) + M.np.stack([M.lp(B.b[i:j, c], 300) for c in range(2)], 1) * u * .5; B.cut(mu, .06)      # she turns it down
    B.add(M.pizz(62), Q(p, 'soft_slap'), .4).add(M.pizz(50), Q(p, 'body_fall_soft'), .5); return a, B.done(-26, (1.2, .18))
@piece
def june_b():                                                                  # Four, Five, Six
    p = 'june'; s = lambda n: SH(p, n); a, z = Q(p, 'card_slam', 3), PARTS[p][1]; B = M.Band(a, z, .4); card(B, a, 4); si = Q(p, 'finger_up')
    t = a + .4; k = 0
    while t < si: B.add(M.S.taiko((1.0, .5, .6, .9, .5, .7)[k % 6], 20 + k), t, .8).add(M.kit('tom'), t + .1, .2).add(M.kit('shaker', k % 3), t + .1, .25); t += .2; k += 1
    B.trem(s('run4'), si, .025, (50, 53, 56), 9, 1600, .2, .01, 2.0).cut(si, .01).add(M.pizz(62), si + .02, .4).tune(s('why4') + .1, [(65, .5), (69, 1)], .26, 'pizz', .35).tune(Q(p, 'snap'), [(74, .5), (78, .5), (81, 1)], .24, 'pizz', .35)
    c5, of, cl, ne = Q(p, 'card_slam', 4), s('offer5'), Q(p, 'iron_clamp'), Q(p, 'running_scream'); card(B, c5, 5)
    for k in range(8): t = c5 + .5 + .42 * k; t < cl - .05 and B.add(M.tuba((38, 38, 41, 38, 38, 38, 44, 43)[k], .36), t, .6).add(M.S.taiko(.7, k), t, .6).add(M.kit('kick'), t + .21, .3)
    B.cut(cl, .02).add(M.box(86), Q(p, 'click') + .02, .25).trem(s('on5') + .2, ne, .03, (69, 70), 13, 3000, .3, .01, 3.0).rise(s('climb5'), ne, .4).cut(ne, .01).chase(ne, Q(p, 'card_slam', 5), 200, .8, ONE, top=False)
    c6, sd, wb, pg, fc, im, wo = Q(p, 'card_slam', 5), s('side6'), Q(p, 'wall_burst', 1), s('page6'), s('face6'), Q(p, 'impact_belly'), Q(p, 'wall_burst', 2); card(B, c6, 6, 1.1); B.metal(c6 + .3, wb, 138, .9, (38, 38, 41, 38, 38, 44, 43, 41)).cut(wb, .01).hit(wb, 1.1, (26, 38, 50), 5)
    B.tune(pg + .05, [(62, .5), (69, .5), (62, .5), (69, .5)], .5, 'upright', .5).ticking(pg, fc, .275, 2.0).cut(fc, .03).low(fc, im, .12, .1, .01).trem(fc, im, .03, (62, 68), 12, 2400, .2, .01, 2.4)
    [B.add(M.kit('wood'), Q(p, 'tick', k + 1), .25) for k in range(3)]; B.cut(im, .006).hit(im, 1.4, (38, 50, 57, 62, 66), 6).hit(wo, 1.2, (31, 43, 50, 55, 59), 7).tune(s('calm6') + .15, [(74, .5), (69, .5), (66, .5), (62, 1)], .2, 'pizz', .35).cut(z, .02); return a, B.done(-25, (1.2, .18))
@piece
def june_c():                                                                  # nobody laughs; Seven, Eight
    p = 'june2'; s = lambda n: SH(p, n); a, z = PARTS[p][0] + .2, Q(p, 'card_slam', 2); B = M.Band(a, z, .4).ens((50,), a, Q(p, 'card_slam', 0), .04, 'dark', .5, .1); c7 = Q(p, 'card_slam', 0); card(B, c7, 7); [B.add(M.koto((62, 63, 69, 67)[k]), c7 + .5 + .42 * k, .3) for k in range(4)]
    ct = Q(p, 'katana_slash'); B.tune(c7 + .6, [(69, 1), (70, .5), (69, .5), (62, 2)], .5, 'flute', .07, s('cut7')).cut(ct - .05, .03).add(M.S.taiko(1.2, 4), ct, .9).add(M.koto(74), ct + .02, .4).add(M.koto(75), ct + .06, .4); g = SH(p, 'slip7'); B.ens((74,), g, s('dark7'), .014, 'strings', .5, .05, 6).add(M.koto(62), g + .2, .3).add(M.koto(63), g + .8, .3).low(g, s('dark7'), .06, .5, .05); y = Q(p, 'sword_down'); B.add(M.koto(50), y, .4).add(M.koto(57), y + .06, .35).add(M.koto(62), y + .12, .35)
    c8, sq_, dp, hm = Q(p, 'card_slam', 1), s('squat8'), Q(p, 'stone_fall'), s('home8'); card(B, c8, 8, 1.15); q = .24
    for k in range(int((sq_ - c8 - .5) / q)): t = c8 + .5 + q * k; B.add(M.box((74, 77, 81, 77, 74, 79, 82, 79)[k % 8]), t, .14); (k % 4 == 0) and B.add(M.S.taiko(1.2, k), t, .9).add(M.tuba(38 if k % 8 == 0 else 33, .4), t, .5)      # a music box and the drum of a giant
    B.cut(sq_, .06).tune(sq_ + .1, [(77, 1), (74, 1), (72, 1), (69, 2)], .34, 'box', .13, dp).cut(dp, .01).add(M.timp(38), dp, .6).lullaby(hm, z, .42, 'felt', .12, [(69, 1), (74, 1), (72, .5), (70, .5), (69, 2)], False, 0); return a, B.done(-27.5, (1.3, .2))
@piece
def june_d():                                                                  # Nine, Ten, Eleven
    p = 'june2'; s = lambda n: SH(p, n); a, z = Q(p, 'card_slam', 2), s('board11'); B = M.Band(a, z, .3); card(B, a, 9); po, si = s('poke9'), Q(p, 'cushion')
    for k, r in enumerate((38, 36, 34, 33)): t = a + .45 + k * (po - a - .45) / 4; e = t + (po - a - .45) / 4; [B.add(M.organ(n, round(e - t + .05, 3)), t, .035) for n in voicing(r, ('m', 'M', 'M', 'M')[k], 57)]; B.add(M.organ(r, round(e - t, 3)), t, .06).add(M.twang(r + 24, 1.4), t, .16)
    B.cut(po, .03).add(M.tuba(38, .3), Q(p, 'body_plank'), .6).add(M.tuba(43, .3), si + .02, .6).add(M.tuba(38, .5), si + .22, .7); [B.add(M.pizz((62, 65, 69, 74)[k]), Q(p, 'pencil', k), .35) for k in range(4)]; t9 = Q(p, 'slap_floor'); [B.add(M.kit('snap'), t9 + .21 * k, .3).add(M.pizz(50 + k), t9 + .21 * k, .3) for k in range(3)]
    c10, tl, tie, st, rp, fl, sl = Q(p, 'card_slam', 3), s('tall10'), s('tie10'), Q(p, 'step_giant'), Q(p, 'rope_twang'), s('fall10'), Q(p, 'slam_giant'); card(B, c10, 10, 1.2); B.ens((26, 38, 50, 57), c10, tie, .06, 'brass', .1, .15, 9).ens((74, 77), c10 + .3, tie, .03, 'a', .8, .1); [B.add(M.timp(38 - 5 * (k % 2)), c10 + .55 + .55 * k, .7) for k in range(3)]
    B.sly(tie, st, 152, .8, (38, 39), snaps=False, brush=False).cut(st, .01).add(M.timp(33), st, .9).add(M.twang(74, .8), rp, .4).cut(rp + .3, .1)
    for k in range(8): B.add(M.timp(50 - k), fl + .085 * k, .3 + .04 * k)
    B.rise(fl, sl, .5).cut(sl, .006).hit(sl, 1.7, (26, 38, 50, 57, 62), 8).cut(sl + .85, .3, .1); c11, sw, sp, pl = Q(p, 'card_slam', 4), s('switch11'), s('sip11'), s('plop11'); card(B, c11, 11)
    q = .235; t = c11 + .4; k = 0; mel = (74, None, 77, 76, None, 72, None, 69, 70, None, 74, 72, None, 69, None, 65)      # a hotel bar
    while t < sp - .05:
        r = (38, 38, 31, 33)[(k // 8) % 4]; (k % 4 in (0, 3)) and B.add(M.upright((r + 12 if r < 33 else r) + (7 if k % 4 == 3 else 0)), t, .4); (k % 8 in (2, 5)) and [B.add(M.epiano(n, .5), t, .07) for n in voicing(r, 'm7' if r != 33 else '7', 57)]; B.add(M.kit('shaker', k % 3), t, .12); m = mel[k % 16]; m and t < sw and B.add(M.epiano(m, .8), t, .11, .2); (k % 8 == 3) and B.add(M.kit('rim'), t, .15); t += q; k += 1
    [B.add(M.pizz((69, 75, 69)[k]), Q(p, 'cup_slide', k), .4) for k in range(3)]; B.trem(sp, pl, .02, (62, 63), 12, 2200, .2, .02, 2.0).add(M.tuba(38, .4), Q(p, 'plop', 3), .7).tune(Q(p, 'plop', 3) + .3, [(65, .5), (62, 1)], .24, 'pizz', .35); return a, B.done(-26, (1.2, .18))
@piece
def june_e():                                                                  # eleven days; her mother did that once; then a door nobody closes well
    p = 'june2'; s = lambda n: SH(p, n); a, al, mo, no, of, st, un, an, z = s('board11'), s('all11'), s('mother11'), s('noon8'), Q(p, 'power_off'), s('stairs12'), s('unsaid12'), s('angry12'), PARTS[p][1]; B = M.Band(a, z, 1.0)
    for k in range(11): t = a + .1 + .075 * k; B.stab(t, (NUM[k] + 12, NUM[k] + 19), .07, .2, .06, 2400).add(M.S.taiko(.5 + .05 * k, k), t, .5)
    B.battle(al, mo, 160, [(38, 'M'), (34, 'M')], [(69, .5), (74, 1.5), (73, .5), (71, .5), (69, 1), (78, 2)], 1.0, choir=.06, fill=False).cut(mo, .2).ens((62, 66, 69), mo, of, .04, 'm', .3, .05).tune(mo + .1, [(69, 1), (74, 1.5), (72, .5), (70, 1)], .4, 'box', .12, of).trem(no, of, .02, (62, 63, 69), 12, 2400, .3, .01, 2.0).cut(of, .01).add(M.timp(38), of, .4)
    B.tune(st + .4, [(62, 1), (69, 2), (74, 2), (72, 1), (70, 1.5), (69, .5), (65, 3)], .62, 'cello', .13, an - .1).ens((38, 50, 57), st + .5, an, .035, 'dark', 1.2, .4).ens((53, 58), V('a093'), an, .03, 'dark', .8, .4).tune(V('a093') + .1, [(67, 1), (70, 2), (69, 1.5), (67, .5), (65, 2), (64, 2)], .6, 'cello', .11, an + 1.2)
    n9 = s('nine12'); B.add(M.felt(38), n9 + .3, .3).add(M.felt(50), n9 + .3, .16).ens((62, 63), n9 + .2, z, .018, 'strings', .6, .4, 8); return a, B.done(-27.5, (1.8, .24))

# ==== IX. Two a.m. ===========================================================================================================================================================================
OPEN5 = (38, 50, 57, 62, 65); MAJ5 = (38, 50, 57, 62, 66)
@piece
def night_a():                                                                 # right on time; but she wanted the visit
    p = 'night'; s = lambda n: SH(p, n); a, tr, ln, op, ta, fl, c1, st = PARTS[p][0], s('trap_top'), s('lean'), s('open'), s('taller'), s('flip'), s('coin1'), Q(p, 'coin_slot'); B = M.Band(a, st + .1, .6).dread(a, tr, 1.1, 1.05).ens((38, 45, 50), a + 1.0, tr, .05, 'brass', 1.5, .2, 8).tune(a + 1.2, [(69, 1.5), (74, .5), (72, 1), (70, 2)], .7, 'low', .035, tr, f=900, oct=-1)
    B.cut(tr, .05, .15).heist(tr, ln, 104, .8, (38, 41), stabs=False).cut(ln, .05).dread(ln, op, 1.0).trem(ln + .6, op, .022, (62, 63), 12, 2000, 1.0, .01, 1.8).cut(op, .02).add(M.pizz(50), V('a098a') + 1.3, .35).add(M.pizz(49), V('a098a') + 1.6, .35).add(M.pizz(38), V('a098a') + 1.9, .4)
    B.sly(ta + .1, fl, 112, .4, (38, 38), snaps=False, brush=False); f = Q(p, 'coin_flip')
    for k in range(int((st - f) / .16)): u = .16 * k / (st - f); B.add(M.box((62, 65, 69, 74, 77, 81, 86, 81, 77, 74, 69, 65)[k % 12], 1.2), f + .16 * k, .06 + .07 * u, .6 * M.np.sin(k * .7))      # a quarter across a whole room
    B.ens((62, 69, 74), c1, st, .03, 'a', .8, .02).swell(st, 1.2, .3).cut(st, .02); return a, B.done(-28.5, (1.8, .24))
@piece
def night_b():                                                                 # the drum of the dryer gives the beat; he comes down in time with it
    p = 'night'; s = lambda n: SH(p, n); a, bd, jb, gp, tw, wk, sk, pm, re = Q(p, 'dryer_start'), s('beds'), s('jab'), Q(p, 'glass_punch'), s('tear'), s('walk'), s('sock'), Q(p, 'palm_boom'), s('reads9'); B = M.Band(a, re, 1.0); b0 = Q(p, 'foot_drum', 0)
    B.low(a, gp, .09, 1.0, .02).ens((38, 50), a, gp, .05, 'm', 1.0, .02)
    for i, t in enumerate(M.np.arange(b0, gp - .1, .25)):                       # four to a second and a half: his feet, the drum, then the bass and the strings on top
        k = i % 8; (k % 2 == 0) and B.add(M.kit('kick'), t, .55).add(M.S.taiko(.6, i), t, .4); (k in (2, 6)) and B.add(M.kit('clap'), t, .16).add(M.kit('snare'), t, .16); i >= 6 and B.add(M.upright((38, 38, 41, 38, 36, 38, 43, 41)[k]), t, .3); i >= 8 and B.add(M.pizz((62, 69, 74, 69, 65, 69, 77, 69)[k], .4), t, .22, .3 * (-1) ** i)
    B.rise(jb, gp, .5).cut(gp, .008).hit(gp, 1.4, OPEN5, 2).battle(gp, wk, 160, TIGHT, None, 1.0, first=False, fill=False, chugs=.05, seed=21).hit(Q(p, 'pipes_rip'), .8, (39, 51, 58, 63), 3).cut(wk, .12)
    B.ens((38, 50, 57), wk, pm, .05, 'm', .3, .02).ens((62, 65, 69), wk + .2, sk, .04, 'a', .6, .3).tune(wk + .15, [(69, 1), (74, 2), (72, 1), (70, 1)], .52, 'box', .13, sk).add(M.timp(38), Q(p, 'drum_beat_slow', 0), .7).add(M.timp(38), Q(p, 'drum_beat_slow', 1), .7)
    B.add(M.pizz(74), Q(p, 'catch_soft'), .3).roll(sk + .5, pm, .08, .7).rise(sk + .4, pm, .7).trem(sk + .4, pm, .03, (62, 65, 69), 13, 2600, .2, .01, 2.0).cut(pm, .006).hit(pm, 1.8, MAJ5, 9).ens((50, 57, 62, 66, 69), pm + .05, re, .05, 'a', .03, .5).ens((38, 50, 57), pm + .05, re, .04, 'brass', .03, .5, 9); return a, B.done(-24, (1.4, .2))
@piece
def night_c():                                                                 # eyes that are closed: he has to guess
    p = 'night'; s = lambda n: SH(p, n); a, cl, g1, fs, ch, z = s('reads9'), s('closed'), s('guess1'), Q(p, 'floor_smash'), s('chest'), s('out9'); B = M.Band(a, z, .3).pulse(a, Q(p, 'scan_fail'), 126, .9, (38, 39)).cut(Q(p, 'scan_fail'), .02).ens((62, 63), Q(p, 'scan_fail') + .1, g1, .02, 'strings', .5, .05, 8).low(Q(p, 'scan_fail'), g1, .09).lullaby(cl + .1, g1, .42, 'box', .1, [(69, 1), (74, 2)], False)
    for k in range(3): t = Q(p, 'whiff', k) if k < 2 else fs; n = 50 + 2 * k; B.stab(t, (n, n + 6, n + 12, n + 15), .1, .3, .1, 2400).add(M.S.taiko(.8 + .2 * k, k), t, .9)
    B.trem(ch, z, .026, (62, 63, 69), 13, 2600, .1, .01, 2.6).rise(ch + .3, z, .6).roll(ch + .3, z, .08, .6); [B.add(M.timp(38), ch + .34 * k, .4 + .1 * k) for k in range(5) if ch + .34 * k < z - .05]; B.cut(z + .1, .006); return a, B.done(-25.5, (1.3, .18))
@piece
def night_d():                                                                 # out of one window, into another; then a fight in flour, black on white, with no drums at all
    p = 'night'; s = lambda n: SH(p, n); a, w2, w1, lf, bk, z = Q(p, 'windows_burst', 0), Q(p, 'windows_burst', 1), s('white1'), Q(p, 'catch_soft', 1), s('back9'), s('row9'); B = M.Band(a, z, .5).hit(a, 1.4, OPEN5, 4).battle(a, w1, 164, GRIM, [(69, 1), (74, 2), (72, .5), (70, .5), (69, 2), (65, 1), (69, 1)], 1.05, first=False, fill=False, chugs=.05, seed=31).hit(w2, 1.1, (38, 46, 53, 58, 62), 5).cut(w1, .04)
    B.air(w1, bk, .05, (62, 69, 76), 1400, .4, .3).ens((74, 81), w1 + .2, bk, .014, 'strings', .6, .3, 7); [B.add(M.koto((74, 75, 81, 79, 74, 70, 69, 74, 75)[k]), t, .4, .4 * (-1) ** k).add(M.S.taiko(.35, k), t, .3) for k, t in enumerate([s('white2') + .1, s('white2') + .4, s('white3') + .1, s('white4') + .16, s('white4') + .44, s('white4') + .72, s('white5') + .08])]
    B.tune(s('white1') + .3, [(74, 1), (75, .5), (74, .5), (70, 1), (69, 2)], .42, 'flute', .08, lf).add(M.pizz(74), lf, .35).add(M.pizz(69), Q(p, 'loaf_set'), .35).add(M.pizz(62), Q(p, 'loaf_set') + .12, .35).rise(bk - .3, Q(p, 'road_slide'), .4).hit(Q(p, 'road_slide'), 1.0, (38, 45, 50, 53), 6); return a, B.done(-23.5, (1.4, .2))
@piece
def night_e():                                                                 # the chord of the street lights; with every lamp he breaks, one voice of it is gone
    p = 'night'; s = lambda n: SH(p, n); a, gr, rp, z, dies = s('row9'), s('grab9'), Q(p, 'pavement_rip'), s('last9'), Q(p, 'hum_dies'); L_ = [Q(p, 'lamp_burst', k) for k in range(5)]; B = M.Band(a, dies, .05); V_ = [((38, 50), 'm', .06, L_[4]), ((57,), 'm', .06, L_[3]), ((62, 66), 'a', .05, L_[2]), ((69,), 'a', .05, L_[1]), ((74, 78), 'a', .045, L_[0])]
    for k, (n, kd, g, e) in enumerate(V_): B.ens(n, a + .28 * k, e, g, kd, .5, .03, 11)
    B.lullaby(a + 1.1, gr, .5, 'box', .1, [(69, 1), (74, 2), (72, 1)], False).trem(gr, rp, .03, (62, 65, 69), 12, 2200, .3, .01, 2.0).roll(gr + .5, rp, .06, .6).cut(rp, .01, .5).hit(rp, 1.2, (38, 45, 50, 53), 3)
    a2, z2 = rp, L_[3]; b = M.np.zeros_like(B.b); C = M.Band(B.a, B.z, .05).battle(a2, z2, 156, TIGHT, None, 1.0, choir=0, first=False, fill=False, seed=41); B.b += C.b                    # his swings
    for k in range(4): B.hit(L_[k] if k < 4 else L_[3], .9 - .1 * k, tuple(n - k for n in (50, 57, 62, 69)), k)
    B.cut(z2 + .5, .3, .25); t = s('thin9'); [B.add(M.S.heart(), t + .2 + .8 * k, .5) for k in range(4) if t + .2 + .8 * k < dies - .1]; B.ens((86,), t, dies, .008, 'strings', .6, .01, 5).cut(dies, .02); B.ride((a, 0), (z2, 0), (z2 + .6, -3), (dies, -8)); return a, B.done(-24, (1.5, .2))
@piece
def night_f():                                                                 # the first hit in ten years
    p = 'night'; s = lambda n: SH(p, n); a, w, h, bg, z = s('wind9'), s('drive9'), Q(p, 'first_hit'), Q(p, 'tank_bong'), PARTS[p][1]; B = M.Band(a, z + .6, 1.5).low(a + .1, h, .14, .5, .01).trem(a + .5, h, .03, (62, 63, 68, 69), 14, 3000, .6, .01, 3.0).rise(a + .3, h, .9).roll(w - .3, h, .1, .8).cut(h, .006).hit(h, 2.0, (26, 38, 44, 50, 56, 62), 11).ens((38, 44, 50, 57, 63), h, bg, .06, 'brass', .01, .6, 10).ens((62, 63, 68), h, bg, .05, 'a', .01, .6)
    for k in range(5): t = Q(p, f'wall_{k + 1}'); n = 50 - 2 * k; B.hit(t, .9, (n - 12, n, n + 6, n + 12), k)
    B.cut(s('comet9'), .1, .2).hit(bg, .8, (26, 38, 45), 1).add(M.S.reverb(M.timp(38, 2.0), 2.6, .6), bg, .5); return a, B.done(-22.5, (1.7, .22))
@piece
def night_g():                                                                 # an old woman pushes a dryer down Main Street
    p = 'night2'; s = lambda n: SH(p, n); a, hv, tt, cn, z = s('still10'), s('heave'), Q(p, 'cord_twang'), Q(p, 'coin_slot', 0), s('under'); B = M.Band(a, z, .4).ens((50,), a, hv + .4, .03, 'dark', .3, .2).add(M.felt(38), a + .1, .2); st = Q(p, 'casters_start'); q = .26; t = st; k = 0
    while t < tt - .05:
        u = (t - st) / (tt - st); B.add(M.S.taiko((1.0, .4, .5, .7, .4, .9, .4, .5)[k % 8] * (.7 + .4 * u), k), t, .8).add(M.S.snare(k % 7), t, (.1 + .15 * u) if k % 2 else .05)
        k % 2 == 0 and B.add(M.upright((38, 38, 41, 43, 38, 38, 45, 43)[(k // 2) % 8]), t, .4); k >= 8 and B.add(M.S.spic((50, 57, 62, 57, 53, 57, 65, 57)[k % 8]), t, .1).add(M.S.spic((62, 69, 74, 69, 65, 69, 77, 69)[k % 8]), t + q / 2, .07); t += q; k += 1
    B.tune(st + 8 * q, [(62, 1), (69, 1.5), (67, .5), (65, .5), (67, .5), (69, 2), (70, 1), (72, 2)], q * 2, 'horn', .07, tt).cut(tt, .03).add(M.twang(38, 1.5), tt, .3).add(M.box(86), cn, .2).swell(z, .8, .4); return a, B.done(-25.5, (1.2, .18))
@piece
def night_h():                                                                 # under water; the hum comes back through him, and the tower opens
    p = 'night2'; s = lambda n: SH(p, n); a, r, nn, bu = s('under'), Q(p, 'hum_return'), s('noonhears'), Q(p, 'tank_burst'); B = M.Band(a, bu, .05).ens((26, 38, 50), a, bu, .08, 'm', .6, .01).ens((57, 62), r, bu, .06, 'm', 1.2, .01).ens((66, 69, 74), r + .8, bu, .06, 'a', 1.6, .01).ens((50, 57, 62, 66), nn - .3, bu, .05, 'strings', 1.4, .01).timproll(nn, bu, 38, .05, .7).rise(nn + .2, bu, .8).roll(nn + .6, bu, .05, .6)
    n = len(B.b); u = M.np.clip(M.np.arange(n) / M.SR / (nn - a), 0, 1)[:, None]; dull = M.np.stack([M.lp(B.b[:, c], 420) for c in range(2)], 1); B.b[:] = dull * (1 - u) * 1.6 + B.b * u; B.ride((a, -8), (nn, -3), (bu, 3)); return a, B.done(-24, (2.0, .3))
@piece
def night_i():                                                                 # the roofs: the lullaby of his mother, at full height
    p = 'night2'; s = lambda n: SH(p, n); a, kn, wt, pp, z = Q(p, 'tank_burst'), s('ladder') + .1, Q(p, 'water_wall'), s('pop10'), s('record10'); B = M.Band(a, z, 1.0).hit(a, 1.9, MAJ5, 12).ens((50, 57, 62, 66, 69, 74), a, kn, .07, 'a', .01, .15).cut(kn, .05).sly(kn, wt - .35, 132, .5, (38, 37), snaps=False, brush=False).rise(wt - .5, wt, .5).cut(wt, .008)
    B.battle(wt, z - .02, 162, EPIC, THEME4, 1.2, choir=.065, chugs=.04, brass=.05, seed=51, fill=True); [B.hit(t, .7, OPEN5, k) for k, t in enumerate((Q(p, 'tiles_smash', 0), Q(p, 'tiles_smash', 1), Q(p, 'tile_burst', 0), Q(p, 'tiles_smash', 2), Q(p, 'fist_over')))]; return a, B.done(-21.5, (1.6, .2))
@piece
def night_j():                                                                 # a quarter, a blow, a quarter, a blow: every pair a step higher
    p = 'night2'; s = lambda n: SH(p, n); a, q1, z = s('record10'), Q(p, 'coin_slot', 1), Q(p, 'floor_boom'); B = M.Band(a, z, .4).pulse(a, q1, 138, 1.0, (38, 41), oss=True).ticking(a, q1, .217, 1.2).cut(q1, .02).battle(q1 + .1, Q(p, 'palm_boom'), 138, TIGHT, None, .75, choir=.03, first=False, fill=True, seed=61); T_ = [Q(p, k) for k in ('palm_boom', 'kick_boom', 'bonk', 'uppercut_boom', 'ninth_hit')]
    for k, t in enumerate(T_):
        n = (0, 2, 3, 5, 7)[k]; e = (T_ + [s('crash10')])[k + 1]; B.cut(t, .008).hit(t, 1.2 + .15 * k, tuple(m + n for m in (38, 50, 57, 62, 65 if k < 4 else 66)), 20 + k); q = (e - t) / 4 if k < 4 else .2
        for j in range(1, 4): B.add(M.S.taiko(.6 + .1 * j, k * 4 + j), t + j * q, .7).add(M.S.snare(j), t + j * q, .25)
        B.ens((50 + n, 57 + n, 62 + n), t, e, .05, 'brass', .02, .05, 9).trem(t, e, .02, (62 + n, 69 + n), 13, 2800, .02, .02, 1.6).add(M.box(86 + n), (Q(p, ('clock_jump', 'coin_up', 'coin_slot', 'clock_jump')[k], (1, 0, 4, 2)[k]) if k < 4 else t), .25)
    B.ens((62, 69, 74, 78), T_[4], z, .07, 'a', .01, .2).rise(s('back10'), z, .5).hit(z, 1.3, (26, 38, 45, 50), 7); return a, B.done(-22.5, (1.5, .2))
@piece
def night_k():                                                                 # the strongest man alive on one knee; one more, and it is over; the jar is empty; the buzzer takes the chord away in the middle
    p = 'night2'; s = lambda n: SH(p, n); a, kn, up_, on, jr, gl, tn, fe, z = s('skid10') + .4, s('knee10'), s('up10'), s('one10'), s('jar10'), Q(p, 'glass_tick'), s('ten10'), s('fear10'), Q(p, 'buzzer'); B = M.Band(a, z, .03).ens((38, 50, 57, 62), a, on, .05, 'strings', 1.0, .3).ens((62, 65, 69), kn, on, .04, 'a', 1.5, .3).tune(kn + .2, [(69, 1), (74, 2), (72, 1), (70, 1), (69, 1), (65, 1), (69, 3)], .52, 'horn', .055, on + .3).boom(kn, .7).boom(s('look10'), .7, 34)
    B.ens((50, 57, 62, 66), up_, gl, .06, 'm', 1.0, .05).ens((62, 66, 69, 74), on, gl, .05, 'a', 1.2, .05).timproll(on + .6, gl, 38, .06, .5).swellch((50, 57, 62, 66, 69), on, gl, .045).cut(gl, .02)
    B.ens((74, 75), gl, z, .02, 'strings', .1, .01, 8).add(M.felt(38), gl + .05, .3).low(gl, z, .1, .4, .01).ticking(tn, z, .25, 2.0, .12).swellch((50, 56, 62, 65, 68), tn, z, .09).trem(fe, z, .04, (62, 65, 68, 74), 14, 3000, .2, .003, 2.4).rise(fe - .3, z, .8).cut(z, .003); return a, B.done(-24, (1.5, .2))
@piece
def night_l():                                                                 # the bill for ten years, all at once
    p = 'night2'; s = lambda n: SH(p, n); a, aw = Q(p, 'pain', 0), s('awake10'); B = M.Band(a - .02, aw + 1.2, .5)
    for k in range(6): t = Q(p, 'pain', k); n = 62 + 2 * k; B.stab(t, (n, n + 1, n + 6), .12, .5, .2, 3600).add(M.S.taiko(.7 + .1 * k, k), t, .8)
    B.trem(a, aw, .035, (74, 75, 81), 15, 4000, .3, .01, 2.6).rise(a + .4, aw, .8).cut(aw, .01).add(M.fade(M.np.sin(2 * M.np.pi * 2637 * M.T(1.4)) * .02, .02, 1.0), aw + .02).hit(aw + .22, .7, (26, 38), 1); return a - .02, B.done(-24.5, (1.2, .16))
@piece
def night_m():                                                                 # the man from the doorway fills this room, too; then he understands
    p = 'night2'; s = lambda n: SH(p, n); a, mo, fi, kg, dr, ge, z = s('there10'), Q(p, 'memory'), Q(p, 'grow'), Q(p, 'knees_go'), s('drum10'), s('gets10'), s('between10'); B = M.Band(a, z, .6).low(a, kg, .14, .4, .05).ens((50, 51, 56), a + .3, kg, .06, 'dark', 1.0, .1).hit(mo, .8, (38, 44, 50, 56), 2).add(M.box(86), mo + .1, .16).add(M.box(81), mo + .5, .14).ens((62, 63, 68), fi - .4, kg, .06, 'a', 1.2, .1).trem(fi, kg, .035, (62, 63, 69), 13, 2600, .6, .02, 2.2)
    for k in range(9): t = a + .55 * k; t < kg - .1 and B.add(M.timp(38), t, .3 + .05 * k)
    B.cut(kg, .05).add(M.timp(33), kg, .7).add(M.timp(28 + 5), kg + .13, .5).ens((62,), dr, z, .03, 'strings', .6, .3, 7).add(M.felt(50), Q(p, 'eyes_move', 0), .25).add(M.felt(53), Q(p, 'eyes_move', 1), .25).ens((62, 63), ge, z, .03, 'strings', .4, .3, 7).low(dr, z, .07).add(M.felt(38), Q(p, 'smile_creak'), .4); return a, B.done(-26, (1.8, .24))
@piece
def night_n():                                                                 # go back to sleep
    p = 'night2'; s = lambda n: SH(p, n); a, th = s('between10') + .3, Q(p, 'thump'); B = M.Band(a, th, .02).tune(V('a115b') - .3, [(69, 1), (74, 2), (72, 1), (70, 1), (69, 1.5), (65, .5), (69, 2), (67, 1), (70, 1.5), (69, .5), (65, 1), (64, 3)], .62, 'felt', .2, th).tune(V('a115b') - .3, [(None, 6), (69, 3), (67, 1), (70, 2), (69, 1)], .62, 'cello', .06, th).ens((50, 57), a, th, .03, 'dark', 1.0, .02).ens((53, 62), V('a115b') + 2.2, th, .025, 'dark', 1.0, .02).cut(th - .06, .05); return a, B.done(-30, (1.6, .26))

# ==== X. Keep the boy awake ======================================================================================================================================================================
@piece
def siege_a():                                                                 # the morning; then a film from across the street
    p = 'siege'; s = lambda n: SH(p, n); a, fl, vw, w1, bn, rz, z = PARTS[p][0] + .4, s('film10'), s('views10'), s('watch101'), s('band10'), Q(p, 'realize'), s('left10'); B = M.Band(a, z, .6).tune(a + .3, [(62, 2), (69, 2), (65, 1), (64, 1), (62, 3)], .55, 'felt', .17, fl).ens((38, 50), a, fl, .035, 'dark', 1.5, .3).ens((57,), s('hole10'), fl, .02, 'strings', .8, .3, 7)
    B.pulse(fl + .3, w1, 120, .8, (38, 38, 34), oss=True).ens((50, 57, 62), fl + .3, w1, .03, 'strings', 1.0, .05); [B.add(M.box(74 + 2 * k), vw + .19 * k, .1, .5 * (-1) ** k) for k in range(8)]; B.cut(w1, .02)
    for k in range(3): t = s(('watch101', 'watch102', 'watch103')[k]); B.add(M.timp(38), t, .5).swell(s(('watch102', 'watch103', 'band10')[k]), .4, .35)
    B.low(bn, z, .1, .2, .3).ens((62, 69), bn, rz, .03, 'dark', .4, .01).cut(rz - .02, .02, .4).ens((62, 65, 68), rz, z, .05, 'strings', .01, .6).add(M.felt(38), rz, .4).add(M.felt(50), rz, .25); return a, B.done(-28.5, (1.7, .24))
@piece
def siege_b():                                                                 # one fight left; eleven days; a science fair; a soda she never saw
    p = 'siege'; s = lambda n: SH(p, n); a, ki, el, sy, wd, kd, cn, sg, z = (s(n) for n in ('left10', 'kin10', 'eleven10', 'says10', 'wide10', 'kid10', 'can10', 'sign10', 'gets11')); B = M.Band(a, z, .6).pulse(a, ki, 104, .9, (38, 39)).hit(Q(p, 'pen_circle'), .6, (38, 50, 57)).ens((38, 45, 50, 53), ki, kd, .05, 'brass', .4, .1, 9).tune(ki + .1, [(69, 1.5), (74, .5), (72, 1), (70, 1), (67, 1.5), (65, .5), (64, 2), (62, 3)], .62, 'low', .05, kd, f=1100, oct=-1)
    B.boom(el, .9).boom(sy, .6, 33).boom(wd, .8, 38).trem(wd, kd, .03, (62, 63, 69), 12, 2400, .2, .01, 2.2).cut(kd, .02).clockwork(kd, Q(p, 'stamp'), 150, .9, (62, 66, 69, 74)).cut(Q(p, 'stamp'), .02).add(M.tuba(38, .3), Q(p, 'stamp'), .7)
    B.tune(cn + .1, [(69, 1), (74, 1.5), (72, .5), (70, 1), (69, 2), (65, 1), (69, 2)], .54, 'felt', .16, sg).ens((50, 57), cn, sg + .3, .03, 'dark', .6, .3).low(sg, z, .1, .2, .3).hit(Q(p, 'pencil_dot'), .8, (26, 38, 45, 50), 2); return a, B.done(-28, (1.5, .2))
@piece
def siege_c():                                                                 # eleven champions, around the clock
    p = 'siege'; s = lambda n: SH(p, n); a, mp, sd, jb, ey, z = s('gets11'), s('map11'), s('sends11'), s('job11'), Q(p, 'eyes_snap'), PARTS[p][1]; B = M.Band(a, z, .4).lullaby(a + .1, mp, .42, 'box', .1, [(69, 1), (74, 2), (72, 1)], False).low(a, sd, .1).pulse(mp, sd, 126, .8, ONE and (38, 38)).cut(sd, .02)
    B.battle(sd, jb, 116, [(38, 'm'), (34, 'M'), (39, 'M')], [(62, 1.5), (62, .5), (69, 2), (68, 1), (65, 1), (63, 1)], 1.1, drums=(0, .5, 1, 2, 2.5, 3), snares=(1, 3, 3.5), choir=.05, fill=True, seed=71).cut(jb, .03).low(jb, z, .11, .1, .1).ens((62, 63), jb, ey, .03, 'strings', .2, .01, 8).ticking(jb, z, .25, 2.0).cut(ey, .02, .3).stab(ey, (62, 65, 68, 74), .14, .7, .3, 3200); return a, B.done(-25, (1.4, .18))
@piece
def siege_d():                                                                 # the lullaby begins; a finger knocks on the house; it begins again
    p = 'siege2'; s = lambda n: SH(p, n); a, rw, fl, z = PARTS[p][0], s('row5'), Q(p, 'gasp'), s('sing2'); B = M.Band(a, z, .4); K = sorted([Q(p, 'knock_house', k) for k in range(5)] + [Q(p, 'house_jump', k) for k in range(3)])
    B.hit(Q(p, 'numeral_on', 0), .7, (38, 50, 53, 57), 1); L_ = [Q(p, 'numeral_on', 0) + .1] + K + [rw]; mel = [69, 74, 72, 70, 69, 65, 69, 67, 70, 69, 65, 64, 62, 64]; m = 0
    for k in range(len(L_) - 1):
        t, e = L_[k] + (.12 if k else .3), L_[k + 1]
        if k: B.cut(L_[k], .008).add(M.timp(33 if k % 2 else 38), L_[k], .8).add(M.tuba((38, 37)[k % 2], .3), L_[k], .8)
        while t < e - .1: B.add(M.box(mel[m % 14] + 12), t, .16); m += 1; t += .24
    B.cut(rw, .05).ens((50, 57, 62, 66), rw, fl, .045, 'strings', .6, .01).tune(rw + .1, [(62, 1), (66, .5), (69, 1.5), (71, .5), (69, .5), (66, 1), (67, 1), (69, 3)], .46, 'horn', .055, fl).cut(fl - .01, .02).add(M.pizz(50), fl + .55, .4).add(M.pizz(49), fl + .8, .4); return a, B.done(-27, (1.2, .18))
@piece
def siege_e():                                                                 # the boxer's lullaby, until his jaw; Three's scale, all but the last note: it hangs in the air for the rest of the film
    p = 'siege2'; s = lambda n: SH(p, n); a, ly, jw, tw, hj, s3, sc, hg, tc, cl = s('sing2'), Q(p, 'lullaby'), Q(p, 'jaw_crack'), Q(p, 'two_thuds'), Q(p, 'hum_jaw'), s('sing3'), Q(p, 'scale_seven'), Q(p, 'music_hangs'), Q(p, 'nerve_twitch'), s('claw4'); B = M.Band(a, cl, .5); B.hit(Q(p, 'numeral_on', 1), .7, (39, 51, 54, 58), 2)
    B.add(M.singer([(57, 1, 'o'), (62, 2, 'a'), (60, 1, 'o'), (58, .5, 'u'), (57, 2, 'a')], .42, 1, soft=True), ly, .6).chords(ly, jw, [(38, 'm'), (31, 'm')], .42, 'felt', .1, 4, .5, 57).cut(jw, .006); [B.add(M.tuba(n, .35), Q(p, 'two_thuds') + o, .7) for n, o in ((38, 0), (37, .17))]
    B.add(M.singer([(57, 1, 'n'), (62, 1.6, 'n')], .4, 4, .03), hj, .4).cut(s3, .05).hit(Q(p, 'numeral_on', 2), .7, (41, 53, 57, 60), 3); SC = (62, 64, 66, 67, 69, 71, 73); q = (hg - sc) / 7; B.add(M.singer([(n + 12, 1, v) for n, v in zip(SC, 'aeaoaea')], q, 6, .018, 1.28), sc, .55)
    [B.add(M.pizz(n), sc + q * k, .2).add(M.pizz(n + 12), sc + q * k, .14) for k, n in enumerate(SC)]; B.ens((61, 73, 85), hg - .05, cl + .3, .03, 'strings', .05, .4, 9).trem(hg, cl + .2, .024, (61, 67, 73), 13, 3000, .1, .2, 1.8).ens((45, 57), hg, cl + .3, .05, 'dark', .1, .4).add(M.singer([(85, 1, 'a')], 1.1, 6, .02, 1.28), hg - .02, .4); return a, B.done(-26, (1.6, .22))
@piece
def siege_f():                                                                 # Four, Five, Six, and the sumo wrestler who catches the ball and leaves with it
    p = 'siege2'; s = lambda n: SH(p, n); a, wb, gg, pr, tt, yk, fy, rf, z = s('claw4'), Q(p, 'wall_burst'), Q(p, 'belly_gong'), s('proud6'), s('taut6'), Q(p, 'yanked'), s('fly6'), Q(p, 'roof_off'), PARTS[p][1]; B = M.Band(a, z, .5).ninja(a, s('swing6'), 170, .9).chase(s('swing6'), wb, 180, 1.0, ONE).cut(wb, .008).hit(wb, 1.4, (26, 38, 45, 50, 56), 5).battle(wb, gg, 168, TIGHT, None, .9, first=False, fill=False, seed=81).cut(gg, .02).add(M.S.reverb(M.timp(33, 2.0), 2.0, .5), gg, .8)
    B.tune(pr + .1, [(62, .5), (66, .5), (69, .5), (74, 1.5)], .34, 'horn', .08, tt).cut(tt, .04).ens((62, 63), tt, yk, .03, 'strings', .1, .01, 8).rise(yk, fy + .3, .5).chase(yk, rf, 190, 1.0, TIGHT); [B.add(M.box(98 - 2 * k), fy + .4 + .08 * k, .1) for k in range(10)]
    B.cut(rf, .008).hit(rf, 1.1, (26, 38, 50), 6).cut(Q(p, 'night_wind'), .2, .1).add(M.pizz(62), Q(p, 'night_wind') + .15, .4).add(M.pizz(61), Q(p, 'night_wind') + .45, .4); return a, B.done(-25, (1.3, .18))
@piece
def siege_g():                                                                 # Seven to Eleven; a mop; mornings
    p = 'siege3'; s = lambda n: SH(p, n); a, tw, hm, e8, n9, st, nn, tr, cf, sp, bw, mp, m0, z = PARTS[p][0], Q(p, 'hook_twist'), s('home7'), s('swing8'), s('nine9'), s('steps10'), s('none10'), s('tower10'), s('coffee11'), s('sip11'), s('bow12'), Q(p, 'mop_nod'), s('morn130'), s('one13'); B = M.Band(a, z, .5)
    B.hit(Q(p, 'numeral_on', 0), .7, (45, 57, 60, 64), 7); C = [Q(p, 'clash', k) for k in range(4)] + [tw]
    for k in range(4): n = (74, 77, 81, 86)[k]; q = (C[k + 1] - C[k]) / 4; [B.add(M.accordion(n - 12 - (0, 3, 5, 8)[j], round(q, 3)), C[k] + q * j, .06).add(M.koto(n - (0, 1, 5, 7)[j]), C[k] + q * j, .3) for j in range(4)]; B.add(M.S.taiko(.9, k), C[k], .8)
    B.cut(tw, .02).add(M.box(74), Q(p, 'three_pings'), .2).add(M.box(76), Q(p, 'three_pings') + .13, .2).add(M.box(78), Q(p, 'three_pings') + .26, .2).musette(hm, e8, 160, .8, [(69, 1), (74, 1), (77, 1), (76, 2), (74, 1)]).cut(e8, .02).hit(e8 + .1, .8, (46, 58, 62, 65), 8).tune(e8 + .1, [(77, .5), (81, .5), (86, 1)], .2, 'box', .16).hit(n9 + .1, .6, (47, 59, 62, 66), 9).ens((74, 75), n9 + .1, st, .03, 'strings', .01, .1, 8).cut(st, .02)
    G = [Q(p, 'giant_step', k) for k in range(5)]
    for k, t in enumerate(G): B.add(M.timp(38 - 5 * (k % 2)), t, .9).add(M.tuba((38, 33, 38, 33, 38)[k], .5), t, .8).add(M.S.taiko(1.2, k), t, .7)
    B.ens((62, 63), G[2] + .3, nn, .02, 'strings', .1, .02, 8).add(M.pizz(74), nn + .35, .35).circus(tr - .5, cf - .1, 190, .6).cut(Q(p, 'crash_bodies') + .3, .1).hit(Q(p, 'numeral_on', 2), .6, (49, 61, 64, 68), 11)
    q = .235; t = cf + .5; k = 0
    while t < Q(p, 'eyes_snap') - .05:
        r = (38, 31)[(k // 8) % 2]; (k % 4 in (0, 3)) and B.add(M.upright((r + 12 if r < 33 else r) + (7 if k % 4 == 3 else 0)), t, .4); (k % 8 in (2, 5)) and [B.add(M.epiano(n, .5), t, .07) for n in voicing(r, 'm7', 57)]; B.add(M.kit('shaker', k % 3), t, .12); m = (74, None, 77, 76, None, 72, None, 69)[k % 8]; m and B.add(M.epiano(m, .8), t, .11, .2); t += q; k += 1
    e = Q(p, 'eyes_snap'); B.cut(e, .01).stab(e, (62, 65, 68, 74), .14, .6, .25, 3400).sly(bw, m0, 116, .6, (38, 34), snaps=False).cut(m0, .03)
    for k in range(4): t = s(f'morn13{k}'); n = (0, 1, 3, 4)[k]; B.stab(t, (50 + n, 57 + n, 62 + n, 65 + n), .1, .5, .2, 2200).add(M.S.taiko(.8 + .1 * k, k), t, .8).ticking(t, t + .55, .09, 1.5)
    return a, B.done(-26, (1.2, .18))
@piece
def siege_h():                                                                 # the last night: nobody is left at his door but Brick; he holds it, and the sun comes up
    p = 'siege3'; s = lambda n: SH(p, n); a, bt, am, sn, z = s('one13'), Q(p, 'brick_theme'), Q(p, 'eleven_steps'), Q(p, 'dawn_chord'), PARTS[p][1]; B = M.Band(a, z, 2.0).ens((62, 69), a, bt, .03, 'strings', .8, .2, 7).ens((38, 50), a, am, .04, 'dark', 1.0, .3)
    B.tune(bt, [(62, .75), (62, .25), (69, 1), (67, .5), (69, .5), (74, 2), (72, .5), (69, .5), (70, 1), (69, 1.5)], .44, 'horn', .1, Q(p, 'iron_hit') - .05, f=2200); H = [Q(p, 'iron_hit'), Q(p, 'two_thuds', 0), Q(p, 'giant_kick'), Q(p, 'hand_wood', 0)]
    for k in range(int((H[0] - am) / .22)): B.add(M.S.taiko(.5 + .05 * k, k), am + .22 * k, .7).add(M.timp(38), am + .22 * k, .2)
    B.roll(am, H[0], .06, .5).ens((50, 57, 62), H[0], sn, .05, 'brass', .05, .05, 9).ens((62, 65, 69), H[0], sn, .05, 'a', .5, .05)
    for k, t in enumerate(H): B.hit(t, 1.0 + .1 * k, tuple(n + (0, 1, 3, 5)[k] for n in (38, 50, 57, 62)), 30 + k)
    B.tune(Q(p, 'brick_rises'), [(69, .5), (74, 1), (76, .5), (78, 1)], .36, 'horn', .1, sn).rise(sn - .8, sn, .5).cut(sn, .05, .3).ens((38, 50, 57, 62, 66, 69), sn, z + 1.2, .06, 'strings', .08, 1.4).ens((62, 66, 69, 74), sn, z + 1.0, .05, 'a', .2, 1.2).tune(sn, [(74, 1), (78, 3)], .4, 'horn', .08).cym(sn, .3); return a, B.done(-24.5, (1.8, .24))

# ==== XI. The pocket ==================================================================================================================================================================================
@piece
def pocket_a():                                                                # four hundred G, wide awake; then the pajamas go in instead, and there is a ticket
    p = 'pocket'; s = lambda n: SH(p, n); a, rv, ch, bo, ou, pk, tl, tk, mo, tn, z = (s(n) for n in ('nine11', 'rev11', 'chart11', 'bored11', 'out11', 'pocket11', 'told11', 'ticket11', 'mo11_1', 'turn11', 'pen11')); B = M.Band(a, z, .8).pulse(a, rv, 120, .8, (38, 39)); t = rv; k = 0
    while t < bo - .03: u = (t - rv) / (bo - rv); B.add(M.chug((38, 38, 41, 38, 39, 38, 43, 41)[(k // 4) % 8], .15, .05), t, .06 + .05 * u).add(M.kit('kick'), t, .45 if k % 4 == 0 else .15).add(M.kit('hat'), t, .05); (k % 8 == 4) and B.add(M.S.snare(k % 7), t, .4); t += .2 - .09 * u; k += 1
    B.trem(ch, bo, .03, (62, 65, 69), 13, 2600, 1.5, .01, 2.2).rise(ch + 2.2, bo, .5).cut(bo, .02).add(M.tuba(38, .5), bo + .05, .6).add(M.pizz(62), s('bored11') + .75, .35).add(M.pizz(61), s('bored11') + 1.0, .35).sly(ou, pk, 100, .5, (38, 36), snaps=False, brush=False).cut(pk, .15)
    B.tune(pk, [(69, 1), (74, 1.5), (72, .5), (70, 1)], .55, 'felt', .13, tk).ens((50, 57, 62), tl - .3, tn, .035, 'strings', 1.0, .4).add(M.box(81), tk + .05, .15); [B.add(M.box((77, 74, 72, 69)[k]), s(f'mo11_{k + 1}'), .15) for k in range(4)]; q = Q(p, 'note_soft'); B.ens((62, 66, 69), q - .4, z + .4, .04, 'a', .6, .6).add(M.felt(50), q, .25).add(M.felt(62), q + .02, .18).add(M.felt(66), q + .04, .16).add(M.felt(74), q + .3, .16); return a, B.done(-28, (1.4, .22))
@piece
def pocket_b():                                                                # her letter, first page: how your mother got to the doorway
    p = 'pocket'; s = lambda n: SH(p, n); a, dd, th, wv, wk, z = s('pen11') + .2, s('did11'), Q(p, 'thump'), s('wave11'), Q(p, 'eyes_snap'), PARTS[p][1]; B = M.Band(a, z, .8).chords(a, th, [(38, 'm'), (34, 'M'), (31, 'm'), (33, '7')], .52, 'felt', .09, 4, .5, 50).tune(a + .1, [(69, 1), (74, 2), (72, 1), (70, 2), (69, 1), (65, 1), (67, 1)], .52, 'cello', .1, th, oct=0).ens((50, 57), a, th, .02, 'dark', 1.0, .05).cut(th, .03)
    B.add(M.timp(38), th, .4).ens((62, 69), wv, wk, .03, 'strings', .6, .01, 7).add(M.S.reverb(M.box(62, 2.4), 2.4, .5), wv, .22).low(wv, wk, .07, .5, .01).rise(wk - .7, wk, .4).cut(wk, .01).ens((50, 57, 62, 66), wk, z + .4, .05, 'a', .1, .5).timproll(s('iris11') - .2, z, 38, .05, .5); return a, B.done(-27, (1.7, .24))
@piece
def pocket_c():                                                                # four seconds: the whole battle of his mother, by a stopwatch
    p = 'pocket2'; s = lambda n: SH(p, n); a, ck, ct, wd, ht, c2, xr, z = PARTS[p][0], Q(p, 'watch_click', 0), Q(p, 'catch_huge'), s('wind4'), Q(p, 'impact_huge'), Q(p, 'watch_click', 1), Q(p, 'bone_crack', 1), PARTS[p][1]; B = M.Band(a, z, 1.0).ens((38, 50), a, ck, .05, 'dark', .3, .02).ticking(a + .3, ck, .25, 1.6).cut(ck, .01).rise(ck, ct, .5).battle(ct, ht, 172, [(38, 'm'), (34, 'M')], [(69, .5), (74, 1.5), (76, .5), (77, 1.5), (81, 2)], 1.25, choir=.07, fill=False, seed=91).roll(wd, ht, .1, .7).cut(ht, .006).hit(ht, 1.9, MAJ5, 13)
    B.battle(ht, c2, 172, [(38, 'M')], [(78, 1), (81, 5)], 1.1, choir=.08, first=False, fill=False, seed=92).ticking(ct, c2, .25, 2.0).cut(c2, .006).add(M.box(86), c2 + .05, .15).hit(xr, .9, (26, 38, 44, 50), 3).ens((50, 56, 62), xr, z + .3, .05, 'strings', .01, .8).low(xr, z, .1, .02, .4); return a, B.done(-23.5, (1.6, .22))
@piece
def pocket_d():                                                                # the same arm; "I will"
    p = 'pocket3'; s = lambda n: SH(p, n); a, fe, tu, wl, tp, wi, z = PARTS[p][0], s('fear11'), s('tuck11'), s('will11'), s('tip11'), s('wind11'), s('post11'); B = M.Band(a, z, .6); q = (tu - a) / 12
    for k, (r, c) in enumerate([(34, 'M'), (36, 'M'), (38, 'm'), (38, 'M')]): t = a + 3 * q * k; v = voicing(r, c, 53); B.ens(v, t, t + 3 * q + .15, .035 + .008 * k, 'strings', .3, .3).add(M.felt(r if r > 35 else r + 12), t, .2); [B.add(M.felt(v[j % 3] + (12 if j > 2 else 0)), t + q * .5 * j, .1) for j in range(6)]
    B.tune(a + .1, [(65, 1.5), (67, .5), (69, 1), (67, 1.5), (69, .5), (72, 1), (69, 1), (74, 2), (78, 3)], q, 'cello', .1, tu).hit(Q(p, 'fist_paper', 1), .5, (38, 50, 57, 62, 66), 1).cut(tu, .5, .1)
    B.tune(tu + .1, [(69, 1), (74, 2), (72, 1), (70, 1), (69, 1.5), (65, .5), (69, 2.5), (67, 1), (66, 1), (62, 3)], .56, 'felt', .15, wi).ens((50, 57, 62), tu, wi, .025, 'dark', 1.0, .6).ens((62, 66), wl, wi, .025, 'm', 1.0, .6).lofi(wi, z, 88, [(34, 'M7'), (36, 'M')], .8); return a, B.done(-28.5, (1.7, .26))
@piece
def pocket_e():                                                                # ten years of nights: a waltz in photographs; he slept through all of them
    p = 'pocket3'; s = lambda n: SH(p, n); a, kn, nt, z = s('post11'), s('knees11'), Q(p, 'drop'), PARTS[p][1]; B = M.Band(a, z, .5).waltz(a, kn + .4, 176, ((38, 'M'), (33, 'M'), (35, 'm'), (31, 'M')), 1.0, [(69, 1), (74, 2), (73, 1), (71, 1), (69, 2), (66, 1), (69, 3), (67, 2), (71, 1), (69, 3)], 'ens', .05).cut(kn + .2, .5, .1).tune(kn + .3, [(69, 1.5), (66, 1), (62, 3)], .6, 'felt', .14, z).ens((50, 57), kn, z - .3, .025, 'dark', .6, .8).add(M.felt(38), nt, .25); B.cut(z - .25, .25); return a, B.done(-28.5, (1.7, .26))

# ==== XII. Not in the head =================================================================================================================================================================
MAR = [(62, 1.5), (62, .5), (69, 2), (68, 1), (65, 1), (63, 1), (62, 1)]        # the Clock on the march
@piece
def head_a():                                                                  # noon in the arena; then the lamps go, one block after another, and the music goes with them; after that, for the first time, nothing hums
    p = 'head'; s = lambda n: SH(p, n); a, ti, ev, sw, bl, th, pd = PARTS[p][0], s('tired'), s('everything'), Q(p, 'switch_big'), Q(p, 'clunks9'), s('threads'), Q(p, 'power_down'); B = M.Band(a, pd + .3, .1).hit(a + .02, 1.2, OPEN5, 1).ens((50, 57, 62, 66, 69), a, ti, .06, 'brass', .05, .3, 9).ens((62, 69, 74), a, ti + .3, .05, 'a', .3, .5).tune(a + .2, [(62, .5), (69, .5), (74, 1.5), (73, .5), (74, 2)], .42, 'horn', .1, ti).timproll(a, a + 1.0, 38, .5, .2)
    B.low(ti, pd, .12, .3, .3).tune(ti + .1, MAR, .46, 'low', .05, sw, f=1000, oct=-1).ens((50, 53, 57), ti, sw, .035, 'strings', .4, .02).boom(ti, .7).boom(ev, .7, 33).cut(sw, .01, .5).add(M.timp(33), sw, .7)
    N_ = (74, 69, 66, 62, 57, 53, 50, 45, 38)
    for k, n in enumerate(N_): B.ens((n,), sw + .05, bl + .15 * k, .05, 'strings', .1, .02, 9)       # nine voices, nine blocks
    B.cut(pd, .25); return a, B.done(-25, (1.8, .2))
@piece
def head_b():                                                                  # one battery, one buzzer; and a contract
    p = 'head'; s = lambda n: SH(p, n); a, dl, lt, ck, fr = s('battery'), s('deal'), s('letter'), s('clock'), s('friends'); B = M.Band(a, fr, .6); q = .31; t = a; k = 0
    while t < dl - .1: B.add(M.upright((38, 38, 39, 38, 41, 38, 39, 44)[k % 8]), t, .4 if k % 2 == 0 else .2); (k % 4 == 2) and B.add(M.kit('rim'), t, .2); t += q; k += 1
    B.pulse(dl, lt + 1.7, 112, .9, (38, 39, 41)).ens((62, 63), lt, lt + 1.7, .025, 'strings', .8, .02, 8)
    for k in range(5): t = Q(p, 'stomp', k); n = (38, 39, 41, 42, 44)[k]; B.hit(t, .8 + .1 * k, (n, n + 7, n + 12, n + 15), k)
    B.cut(ck, .01).hit(ck, 1.5, (26, 38, 45, 50, 53, 57), 9).ens((38, 45, 50, 53), ck, fr, .07, 'brass', .02, .4, 9).ens((62, 65, 69), ck, fr, .05, 'a', .1, .5).tune(ck + .2, [(62, 1), (69, 1.5), (68, .5), (65, 1)], .4, 'horn', .08, fr); return a, B.done(-26, (1.5, .2))
@piece
def head_c():                                                                  # they carry the bed in; he lies down; he has never been more awake
    p = 'head'; s = lambda n: SH(p, n); a, dn, br, li, cl, ab, wd, sh_ = s('friends'), Q(p, 'thud'), s('breath'), s('lie'), s('close'), s('above'), s('wide'), s('shade'); B = M.Band(a, sh_, .5).tune(a + .1, [(62, .75), (62, .25), (69, 1), (67, .5), (69, .5), (74, 2), (72, .5), (69, .5), (70, 1), (69, 2)], .47, 'horn', .08, dn, f=2100)
    for k in range(int((dn - a) / .47)): t = a + .1 + .47 * k; B.add(M.S.taiko(.6 if k % 2 == 0 else .35, k), t, .8).add(M.kit('march', k % 5), t + .235, .16).add(M.kit('march', k % 5), t + .35, .1)
    B.ens((50, 57, 62), a, dn, .035, 'strings', .5, .1).cut(dn, .05).lullaby(br + .3, wd, .6, 'box', .14, [(69, 2), (74, 1), (72, 2), (70, 1), (69, 2), (65, 1), (69, 1)], False).ens((50, 57), br, wd, .025, 'dark', 1.0, .02).cut(wd, .01).add(M.pizz(75), Q(p, 'eyes') + .02, .4).add(M.pizz(74), Q(p, 'eyes') + .02, .4).ticking(wd, sh_, .5, 1.6).ens((74, 75), wd + .1, sh_, .016, 'strings', .6, .1, 8); return a, B.done(-28.5, (1.6, .24))
@piece
def head_d():                                                                  # a shadow; one instruction; eleven stabs, then eleven blows on one beat, each a half tone higher
    p = 'head'; s = lambda n: SH(p, n); a, mo, fk, ru, nh, st, h1, se = s('shade'), s('morning'), Q(p, 'flick'), s('rule'), s('nohead'), Q(p, 'stabs11'), s('hit1'), s('see'); B = M.Band(a, se, .5).low(a, fk, .14, .3, .05).ens((50, 51, 56), a, fk, .055, 'dark', .6, .05).ens((62, 63), a + .6, fk, .03, 'strings', .8, .02, 8).cut(fk, .02).add(M.timp(38), fk, .8).add(M.pizz(62), fk, .4)
    B.pulse(ru, st - .02, 126, .9, (38, 38, 39)).hit(Q(p, 'stamp'), .7, (38, 50, 57), 1).cut(st - .02, .02); q = (h1 - .15 - st) / 11
    for k in range(11): n = 50 + k; B.stab(st + q * k, (n - 12, n, n + 7, n + 12), .08 + .004 * k, .18, .07, 2600).add(M.S.taiko(.5 + .05 * k, k), st + q * k, .7)
    H = [Q(p, k) for k in ('hit_belly', 'slash2', 'high_c', 'tackle', 'slam', 'iron', 'iai', 'hammer_up', 'headbutt', 'kick', 'bong')]; b = (H[-1] - H[0]) / 10; B.rise(h1 - .6, H[0], .5)
    for k, t in enumerate(H):
        n = 38 + k; B.hit(t, 1.0 + .06 * k, (n, n + 12, n + 19, n + 24, n + 27), k); [B.add(M.S.taiko(.45, k + j), t + b * j / 4, .5).add(M.S.spic(n + 12 + (0, 7, 12, 7)[j]), t + b * j / 4, .12) for j in range(1, 4)]; B.add(M.chug(n, .3, .16), t, .12).add(M.S.snare(k), t + b / 2, .4)
    B.cut(se, .02); return a, B.done(-23.5, (1.3, .18))
@piece
def head_e():                                                                  # row six; it hurts; four minutes
    p = 'head'; s = lambda n: SH(p, n); a, tk, rs, hu, m4, gl, ask = s('see'), s('think'), Q(p, 'crash_wood'), s('hurts'), s('minute4'), s('glance'), Q(p, 'silence_all'); B = M.Band(a, ask, .02).ens((38, 50, 57), a, rs, .05, 'dark', .1, .01).ens((74,), a, rs, .018, 'strings', .2, .01, 6).rise(tk + .3, rs, .4).cut(rs, .008).hit(rs, 1.1, (26, 38, 44, 50), 3)
    B.tune(hu + .2, [(69, 1), (70, 1), (69, 1), (65, 1.5), (64, .5), (62, 2)], .56, 'cello', .12, m4).ens((38, 50), hu, m4, .035, 'dark', .6, .3).ticking(m4, s('knees'), .1, 1.4).hit(Q(p, 'knees_stone'), .8, (26, 38, 45), 2).low(s('knees'), ask, .13, .3, .005).ens((50, 51), s('crouch'), ask, .05, 'dark', .8, .005).tune(s('crouch') + .1, MAR, .5, 'low', .04, gl, f=900, oct=-1).trem(gl, ask, .028, (62, 63), 12, 2200, .6, .004, 2.2)
    for k in range(9): t = s('knees') + .75 * k; t < ask - .1 and B.add(M.timp(38), t, .25 + .03 * k)
    B.cut(ask, .003); return a, B.done(-26, (1.5, .2))
@piece
def head_f():                                                                  # four seconds, that's all she needed: the tune of his mother, one horn, far away, nearer; he forgets his own instruction
    p = 'head'; s = lambda n: SH(p, n); a, fo, ne, mh, cl, ri, wu, co, sm, pu = s('drop'), s('four'), s('needed'), Q(p, 'memory_hit'), s('clench'), s('rise'), s('windup'), s('coming'), s('smile'), Q(p, 'BIG_punch'); B = M.Band(a, pu, .01).add(M.felt(38), a + .05, .5).add(M.felt(26 + 12), a + .05, .2).low(a, ri, .06, .5, .3).tune(fo, [(69, 1), (74, 2), (72, .5), (70, .5), (69, 2)], .52, 'horn', .07, mh, f=1500).timproll(ne, mh, 38, .04, .4).cut(mh, .01).hit(mh, 1.0, MAJ5, 5)
    q = (pu - cl) / 24
    for k in range(24): t = cl + q * k; u = k / 24; B.add(M.S.taiko(.5 + .8 * u, 40 + k), t, .8).add(M.timp(38 + (0, 0, 1, 3)[k // 6]), t, .25); [B.add(M.S.spic((50, 57, 62, 65)[j] + (0, 0, 1, 3)[k // 6] + (12 if k > 11 else 0)), t + q * j / 4, .1 + .05 * u) for j in range(4)]
    B.swellch((50, 57, 62, 65, 69), ri, pu, .07).ens((62, 65, 69, 74), wu, pu, .07, 'a', 1.2, .005).trem(co - .5, pu, .035, (62, 63, 69, 74), 14, 3200, .4, .005, 2.4).roll(wu, pu, .08, .8).rise(wu, pu, .9).cut(pu, .004); return a, B.done(-23.5, (1.4, .18))
@piece
def head_g():                                                                  # in the head; so he sleeps; and eleven people understand it one after another
    p = 'head'; s = lambda n: SH(p, n); a, dr, ca, rl, iw, sn, z = Q(p, 'BIG_punch') + .5, s('dropped'), Q(p, 'clang'), s('realise'), s('inwall'), Q(p, 'snore'), PARTS[p][1]; B = M.Band(a, z, .02).ens((62, 69, 74), a, dr, .03, 'a', .6, .6).add(M.box(86, 2.2), a + .1, .16).add(M.box(81, 2.2), a + .5, .13).add(M.box(74, 2.2), a + .95, .12).sly(dr + .1, iw, 108, .7, (38, 37, 36, 35), (50, 53, 57, 53, 49, 52, 57, 52), snaps=True).cut(iw, .05)
    B.add(M.pizz(62), Q(p, 'last_board'), .4).lullaby(sn - .1, z - .02, .48, 'box', .16, [(69, 1), (74, 2)], False).cut(z - .02, .02); return a, B.done(-27, (1.5, .22))

# ==== XIII. Halfway =====================================================================================================================================================================================
@piece
def half_a():                                                                  # nothing; a boy in a wall; Brick; and the only thing the man has ever done
    p = 'half1'; s = lambda n: SH(p, n); a, pl, tk, aw, st, on, ar, hm = s('remembers'), s('pull'), s('tuck'), s('away'), Q(p, 'step_stop'), Q(p, 'knuckles'), s('arms'), Q(p, 'hum_one'); B = M.Band(a, hm, .05).ens((38,), a, pl, .03, 'dark', 1.5, .5).tune(pl + .2, [(62, .75), (62, .25), (69, 1.5), (67, .5), (69, .5), (74, 2), (69, 2)], .56, 'cello', .13, aw + .3).ens((50, 57), pl, aw + .3, .03, 'dark', .8, .6).add(M.felt(50), tk + .35, .2).add(M.felt(57), tk + .5, .14)
    B.low(aw, hm - .3, .1, 1.0, .5).tune(aw + .3, MAR, .62, 'low', .035, st, f=800, oct=-1).ens((62, 63), st, ar + .3, .03, 'strings', .5, .5, 8).add(M.timp(38), st, .6).add(M.timp(38), on, .6).cut(hm - .35, .3); return a, B.done(-29, (1.8, .24))
@piece
def half_hum():                                                                # THE sound of the film: one closed mouth, slightly flat; three; a belly; a fork; seven brothers; a bear; a row; a sector; sixty thousand
    p = 'half1'; s = lambda n: SH(p, n); a, th, be, fk, br, bear, sx, gl, sf, sh_, fi, ink, z = Q(p, 'hum_one'), Q(p, 'hum_three'), Q(p, 'hum_belly'), Q(p, 'fork_ring'), Q(p, 'organ_steps'), Q(p, 'hum_bear'), Q(p, 'hum_stadium'), s('glass'), s('sunfist'), s('shadow'), s('finger'), Q(p, 'impact_huge', 0), Q(p, 'dead_air', 1); B = M.Band(a, z, .02); flat = 50 - .16
    say = lambda t, n, g, sd, pn, low=False: B.hum(t, [(n, max(1.0, ink - t))], 1.0, g, sd, low, pn, .06); say(a, flat, .5, 1, 0.0); say(th, flat + .07, .34, 2, -.5); say(th + .22, 57 - .1, .26, 3, .5); say(be, 38.04, .5, 4, -.25); B.add(M.fade(M.np.sin(2 * M.np.pi * 480 * M.T(3.0)) * M.decay(3.0, 1.3), .003, .3), fk, .16, .3); say(fk + .1, 62, .3, 5, .35)
    for k, n in enumerate((50, 54, 57, 62, 66, 69, 74)): say(br + .17 * k, n, .2, 10 + k, -.75 + .25 * k)
    say(bear, 38, .5, 21, .1); say(bear + .1, 38.1, .3, 22, .4)
    for k in range(10): t = sx - 3.2 + .34 * k; say(t, (50, 57, 62, 54, 66, 50, 69, 57, 62, 74)[k], .16, 30 + k, (-.9, .8, -.4, .5, -.7, .9, -.1, .3, -.6, .6)[k])      # the row, while Noon looks for something to turn off
    B.ens((38, 50, 57), sx, ink, .10, 'm', 1.6, .01, 18).ens((62, 66, 69), sx + .5, ink, .075, 'm', 1.6, .01, 18).ens((74, 78), sx + 1.0, ink, .035, 'm', 1.6, .01, 18); bt = .55; t0 = s('same1') - .2
    B.tune(t0, LULLABY, bt, 'ens', .11, ink, kind='m', leg=1.0).tune(t0, LULLABY, bt, 'ens', .10, ink, oct=-1, kind='m', leg=1.0).ens((50, 57, 62, 66), sf, ink, .055, 'strings', 3.0, .01).ens((62, 66, 69), sh_ - .5, ink, .05, 'u', 2.0, .01).timproll(sh_, ink, 38, .03, .6)
    B.ride((a, -5), (th, -4), (be, -3), (br, -2), (br + 1.2, 0), (sx - .2, 0), (sx + 1.8, 7), (t0, 6), (sf, 6), (fi, 6), (ink - .3, 9), (z, 9)); return a, B.done(-28, (2.6, .34), live=(br, sx))
@piece
def half_ink():                                                                # one finger: the mouths open
    p = 'half1'; s = lambda n: SH(p, n); w, ink, th, z = s('sunfist'), Q(p, 'impact_huge', 0), s('thumb'), Q(p, 'dead_air', 1); B = M.Band(ink - 1.1, z, .02).rise(ink - 1.1, ink, .8).roll(ink - .9, ink, .08, .7).cut(ink, .006).hit(ink, 2.0, MAJ5, 17).boom(ink, 1.4); D = (z - ink) / 4
    for k, (r, c) in enumerate([(38, 'M'), (43 - 12, 'M'), (45 - 12, 'M'), (38, 'M')]): t = ink + .08 + D * k; v = voicing(r, c, 57); B.ens(v, t, t + D + .1, .1, 'a', .05, .1).ens(tuple(n + 12 for n in v), t, t + D + .1, .075, 'a', .05, .1).ens(tuple(n - 12 for n in v), t, t + D + .1, .06, 'brass', .05, .1, 9).boom(t, .9, r if r > 35 else r + 12)
    B.tune(ink + .08, [(69, 1), (74, 2), (73, .5), (71, .5), (69, 1), (78, 1), (81, 2)], D * 4 / 8, 'horn', .13, z).ens((74, 81, 86), ink + .1, z, .05, 'strings', .2, .1).cym(ink + 2 * D, .3); return ink - 1.1, B.done(-19.5, (2.2, .28))
@piece
def half_again():                                                              # the ring, the roof, the blanket; and what he missed
    p = 'half1'; s = lambda n: SH(p, n); a, rf, bl, ff, ms, lh, z = Q(p, 'impact_huge', 1), s('roof2'), s('blanket2'), Q(p, 'tape_ff'), Q(p, 'tape_stop'), Q(p, 'low_hit'), PARTS[p][1]; B = M.Band(a - .02, z, .3).hit(a, 1.4, OPEN5, 3).battle(a, bl, 172, [(38, 'm'), (34, 'M')], None, .9, first=False, fill=False, seed=101).hit(rf, 1.3, (34, 46, 53, 58, 62), 4).cut(bl, .03).lullaby(bl + .1, ff, .4, 'box', .17, D3, False)
    for k in range(14): t = ff + (ms - ff) * k / 14; B.add(M.S.spic(62 + 2 * k), t, .12).add(M.S.taiko(.4 + .04 * k, k), t, .5)
    B.cut(ms, .03).add(M.timp(38), s('feet2') + .24, .5).rise(ms + .4, lh, .4).cut(lh, .01).hit(lh, 1.2, OPEN5, 5).ens((38, 50, 57), lh, z + .1, .06, 'm', .1, .1).timproll(lh + .3, z, 38, .1, .6); return a - .02, B.done(-24, (1.4, .2))
@piece
def fight_hum():                                                               # the stadium does not stop: the lullaby goes on under all eleven of them
    p = 'half2'; s = lambda n: SH(p, n); a, du, bk, z = PARTS[p][0], Q(p, 'silence_ring'), s('seven_hanger'), PARTS['half3'][0]; B = M.Band(a, z, .6); bt = .58
    for o, g in ((0, .1), (-1, .1)): B.tune(a + .1, major(LULLABY + LULLABY + LULLABY), bt, 'ens', g, z, oct=o, kind='m', leg=1.0)
    B.ens((38, 50), a, z, .05, 'm', .3, .4).cut(du, .02, 0); C = M.Band(a, z, .6)
    for o, g in ((0, .1), (-1, .1)): C.tune(bk, major(B3 + C3 + D3 + LULLABY), bt, 'ens', g, z, oct=o, kind='m', leg=1.0)
    C.ens((38, 50), bk, z, .05, 'm', .5, .4); B.b += C.b; B.ride((a, 0), (s('three_gold') - .1, 0), (s('three_gold'), 5), (s('four_run'), 1), (s('towel_brick'), 0), (s('towel_catch'), 4), (s('nine_lands'), 1), (z, 3)); return a, B.done(-30, (2.6, .36))
@piece
def fight_a():                                                                 # One, Two, Three
    p = 'half2'; s = lambda n: SH(p, n); a, h1, wh, sm, t2, bo, mi, fo, dn, t3, sc, st, gn, ro, z = PARTS[p][0], Q(p, 'impact_huge', 0), s('one_where'), Q(p, 'warm_note'), s('two_split'), s('two_both'), Q(p, 'blades_clash'), s('two_fold'), s('two_done'), s('three_scale'), Q(p, 'scale_up'), Q(p, 'breath_in', 1), Q(p, 'gold_note'), s('three_roses'), s('four_run'); B = M.Band(a, z, .4).rise(a, h1, .6).cut(h1, .006).hit(h1, 1.6, OPEN5, 1).battle(h1, wh, 160, TIGHT, None, .8, first=False, fill=False, choir=.02, seed=111)
    B.cut(wh, .03).add(M.koto(62), wh + .45, .4).add(M.koto(69), wh + .55, .35).ens((50, 57, 62, 66), sm, t2, .04, 'strings', .2, .3).add(M.timp(38), Q(p, 'pen_cross', 0), .5).battle(t2, mi, 172, [(38, 'm'), (41, 'M')], None, .9, first=True, fill=False, seed=112); [B.add(M.harpsi((74, 77, 81, 77, 74, 72, 69, 72)[k % 8]), t2 + .175 * k, .12, .6 * (-1) ** k) for k in range(int((mi - t2) / .175))]
    B.cut(mi, .01).hit(mi, .9, (38, 45, 50, 57), 2); [B.add(M.pizz(n), Q(p, 'cloth_flap', k), .5, .3 * (-1) ** k).add(M.S.taiko(.7, k), Q(p, 'cloth_flap', k), .7) for k, n in enumerate((62, 65, 69, 74))]; [B.add(M.timp(38 - 5 * k), Q(p, 'pen_cross', 2 + k), .5) for k in range(2)]; B.lofi(dn, t3, 116, ONE, .8)
    SC = (62, 64, 66, 67, 69, 71, 73); q = (st - sc) / 7; B.cut(t3, .02).add(M.singer([(n + 12, 1, v) for n, v in zip(SC, 'aeaoaea')], q, 6, .012, 1.28), sc, .6); [B.add(M.S.spic(n + 12), sc + q * k, .25).add(M.S.taiko(.4 + .08 * k, k), sc + q * k, .6) for k, n in enumerate(SC)]
    B.ens((61, 73), st, gn, .05, 'strings', .05, .01, 9).trem(st, gn, .04, (61, 67, 73, 85), 13, 3200, .1, .005, 2.0).timproll(st, gn, 33, .06, .7).rise(st + .5, gn, .6).cut(gn, .005)      # the note she never sang
    B.hit(gn, 1.8, MAJ5, 6).ens((38, 50, 57, 62, 66, 69), gn, ro + .3, .06, 'brass', .02, .4, 9).ens((62, 66, 69, 74, 78, 86), gn, ro + .5, .075, 'a', .02, .5).add(M.singer([(86, 1, 'a')], ro + .2 - gn, 6, .018, 1.28), gn, .5).add(M.box(98), gn, .15).tune(ro, [(74, .5), (78, .5), (81, 1)], .24, 'pizz', .4); return a, B.done(-23, (1.5, .2))
@piece
def fight_b():                                                                 # Four, Five, Six
    p = 'half2'; s = lambda n: SH(p, n); a, ro, gr, cy, ba, t5, pl, pw, go, dn, t6, hi, bi, z = s('four_run'), Q(p, 'roar'), Q(p, 'grab_fur'), s('four_cycle'), s('four_ball'), s('five_grab'), s('five_pull'), s('five_plough'), s('five_go'), Q(p, 'body_fall', 0), s('six_swing'), Q(p, 'impact_huge', 1), s('six_bits'), s('seven_meet'); B = M.Band(a, z, .4); t = a; k = 0
    while t < gr - .03: B.add(M.S.taiko((1.0, .5, .6, .9, .5, .7)[k % 6], 20 + k), t, .9).add(M.kit('tom'), t + .09, .25).add(M.chug(38 if k % 6 < 4 else 41, .15, .05), t, .1); t += .18; k += 1
    B.trem(a, gr, .025, (50, 53, 56), 9, 1800, .2, .01, 2.0).cut(gr, .01).waltz(cy, ba, 232, ((38, 'M'), (33, 'M')), 1.2, [(69, 1), (74, 1), (78, 1), (76, 1), (73, 1), (69, 1)], 'accordion', .06).cut(ba, .02); [B.add(M.pizz((74, 69, 62)[k]), ba + .28 + .16 * k, .45) for k in range(3)]
    B.metal(t5, go, 144, 1.0, (38, 38, 41, 38, 39, 38, 44, 43)).cut(go, .02); [B.add(M.pizz(74 - 2 * k), Q(p, 'iron_tick', k), .4) for k in range(5)]; B.add(M.timp(33), dn, .8).battle(t6, hi, 168, TIGHT, None, 1.0, first=False, fill=False, chugs=.05, seed=121).rise(t6 + .2, hi, .5).cut(hi, .006).hit(hi, 1.7, MAJ5, 8)
    B.ens((62, 66, 69, 74), hi, s('six_chain'), .06, 'a', .01, .5).ens((50, 57, 62), hi, s('six_chain'), .05, 'brass', .01, .5, 9).lullaby(bi + .3, s('six_down'), .36, 'box', .14, [(69, 1), (74, 2)], False).add(M.timp(38), Q(p, 'body_fall', 1), .6).add(M.timp(33), Q(p, 'body_fall', 1) + .26, .5); return a, B.done(-23.5, (1.4, .18))
@piece
def fight_c():                                                                 # Seven: a duel of two people with their eyes closed: wind, one string, a feather; then Eight, who is eight
    p = 'half2'; s = lambda n: SH(p, n); a, th, fe, ia, ha, ec, ct, tu, z = s('seven_meet'), s('theo_eyes'), Q(p, 'silence_ring'), Q(p, 'iai'), Q(p, 'hanger_ting'), s('eight_charge'), s('eight_catch'), s('eight_tuck'), s('nine_down'); B = M.Band(a, z, .4).add(M.koto(50, 2.0), a + .1, .5).add(M.koto(57, 2.0), a + .16, .4).tune(a + .5, [(69, 1), (70, .5), (69, 1.5)], .5, 'flute', .1, th).add(M.koto(63, 2.0), s('seven_eyes') + .1, .4).add(M.koto(62, 2.0), th + .1, .4).add(M.S.taiko(.8, 2), s('seven_eyes'), .7).add(M.S.taiko(.8, 3), th, .7).cut(fe, .05)
    B.add(M.S.taiko(1.3, 7), ia, 1.0).add(M.koto(74, 1.6), ia + .02, .5).add(M.koto(75, 1.6), ia + .05, .4).add(M.box(86), ha, .2).add(M.timp(38), s('seven_down') + .14, .7)
    q = .16; [B.add(M.box((74, 77, 81, 82)[k % 4]), ec + q * k, .16).add(M.S.taiko(1.0 if k % 2 == 0 else .5, k), ec + q * k, .8) for k in range(int((ct - ec) / q))]; B.cut(ct, .02).add(M.box(86), ct + .05, .2).add(M.timp(38), s('eight_drop') + .11, .7).lullaby(tu + .1, z, .4, 'box', .16, [(69, 1), (74, 1.5), (72, .5), (70, 1), (69, 2)], True, 1); return a, B.done(-26, (1.6, .24))
@piece
def fight_d():                                                                 # Nine, whom the crowd counts; a wet towel; Ten, on top of him; and Eleven, who excuses himself
    p = 'half2'; s = lambda n: SH(p, n); a, tb, tf, tw, tc, wd, sn, la, c8, tr, te, el, bo, z = s('nine_down'), s('towel_brick'), s('towel_fly'), s('towel_wet'), Q(p, 'towel_grab'), s('towel_wind'), Q(p, 'towel_crack'), s('nine_lands'), s('count8'), Q(p, 'tree_fall'), s('ten_cross'), s('eleven_look'), s('eleven_bow'), PARTS[p][1]; B = M.Band(a, z, .5).battle(a, tb, 150, [(38, 'm'), (39, 'M')], None, .9, first=True, fill=True, choir=.02, seed=131); C = [Q(p, 'crowd_count', k) for k in range(7)]
    for k, t in enumerate(C): n = 38 + k; B.stab(t, (n + 12, n + 19, n + 24), .06, .2, .07, 2200).add(M.S.taiko(.9, k), t, .7)
    B.cut(tb, .03).ens((50, 57, 62, 66, 69), tb, tc, .05, 'strings', .8, .02).tune(tb + .1, [(69, 1), (74, 2), (73, 1), (71, 1), (69, 1.5), (78, 2)], .42, 'ens', .07, tc, kind='a').timproll(tw, tc, 38, .04, .5).cut(tc, .01).add(M.box(86), tc + .02, .2).rise(tc + .5, sn, .7).roll(wd - .4, sn, .08, .6).cut(sn, .006).hit(sn, 1.9, MAJ5, 10).battle(sn, la + .1, 172, WON, [(78, 1), (81, 2)], 1.2, choir=.08, first=False, fill=False, seed=132).hit(la + .1, 1.2, (26, 38, 45, 50), 3)
    for k, t in enumerate((c8, s('count9') + .02, Q(p, 'chin_tok'))): B.cut(t, .02).hit(t, .8 + .15 * k, (45 + k, 52 + k, 57 + k, 61 + k), k)
    [B.add(M.timp(50 - k), s('ten_fall') + .06 * k, .3 + .05 * k) for k in range(8)]; B.cut(tr, .01).hit(tr, 1.6, (26, 38, 50, 57, 62), 12).cut(tr + .7, .3, .1); [B.add(M.timp(38 - 5 * (k % 2)), te + (.16, .22, .44, .5)[k], .45) for k in range(4)]
    q = .235; t = el + .2; k = 0
    while t < z - .1:
        r = (38, 38, 31, 33)[(k // 8) % 4]; (k % 4 in (0, 3)) and B.add(M.upright((r + 12 if r < 33 else r) + (7 if k % 4 == 3 else 0)), t, .4); (k % 8 in (2, 5)) and [B.add(M.epiano(n, .5), t, .07) for n in voicing(r, 'm7' if r != 33 else '7', 57)]; B.add(M.kit('shaker', k % 3), t, .12); m = (74, None, 77, 76, None, 72, None, 69, 70, None, 74, 72, None, 69, None, 65)[k % 16]; m and B.add(M.epiano(m, .8), t, .11, .2); t += q; k += 1
    B.cut(z, .05); return a, B.done(-23.5, (1.5, .2))
@piece
def last_a():                                                                  # one man left: eight seconds through the whole arena
    p = 'half3'; s = lambda n: SH(p, n); a, mn, h0, ol, ou, sun, i1, h1, h2, kn, tu, z = PARTS[p][0], s('last_man'), Q(p, 'impact_air', 0), s('last_ola'), Q(p, 'wall_out', 1), s('last_sun'), Q(p, 'impact_air', 1), Q(p, 'impact_huge', 0), Q(p, 'impact_huge', 1), s('last_knee'), s('last_tuck'), s('half_fist'); B = M.Band(a, z, .3).add(M.timp(38), a + .12, .6).add(M.timp(33), a + .62, .7).low(a, h0, .14, .3, .01).roll(mn, h0, .1, .7).rise(mn - .3, h0, .7).cut(h0, .006).hit(h0, 1.8, OPEN5, 14)
    B.battle(h0, sun, 174, EPIC, [(69, .5), (74, 1.5), (72, .5), (70, .5), (69, 1), (77, 1), (76, 1), (74, 1), (72, 1), (74, 1), (81, 4)], 1.35, choir=.08, chugs=.06, brass=.055, first=False, fill=False, seed=141); [B.hit(t, .9, (38, 50, 57, 62), k) for k, t in enumerate((Q(p, 'finger_flick'), Q(p, 'pat', 0), Q(p, 'towel_crack'), Q(p, 'wall_out', 0), ol + .06, ou))]
    B.cut(sun, .03).ens((62, 69, 74, 81), sun, h1, .05, 'a', .1, .01).rise(sun + .1, h1, .6).add(M.timp(38), i1, .9).cut(h1, .006).hit(h1, 1.8, MAJ5, 15).ens((62, 66, 69, 74), h1, h2, .06, 'a', .01, .01).hit(h2, 1.9, (26, 38, 50, 57, 62, 66), 16).ens((38, 50, 57, 62, 66), h2, tu, .06, 'brass', .02, .6, 9).ens((62, 66, 69, 74), h2, tu, .06, 'a', .02, .6).cut(tu - .05, .1).lullaby(tu + .05, z, .36, 'box', .17, D3[2:], False); return a, B.done(-21.5, (1.6, .2))
@piece
def last_b():                                                                  # the fist, the nod, the button: as in the hook; and it is cut in the same place
    p = 'half3'; s = lambda n: SH(p, n); c, z = s('half_fist'), Q(p, 'buzzer'); B = M.Band(c, z, .02).trem(c, z, .035, (62, 63, 69), 12, 2600, .3, .003, 2.4).roll(c + .4, z, .05, .7).rise(c + .6, z, .8).low(c, z, .13, .3, .003).swellch((50, 57, 62, 65), c, z, .06).ens((62, 66, 69, 74), c, z, .06, 'm', .5, .003); t = c; k = 0
    while t < z - .05: u = (t - c) / (z - c); B.add(M.S.taiko(.7 + .6 * u, 40 + k), t, .8).add(M.timp(38 + int(4 * u)), t, .4); t += .5 - .36 * u; k += 1
    B.cut(z, .003); return c, B.done(-22, (1.5, .18))
@piece
def last_c():                                                                  # he wakes; everything hurts; the man fills the sky; the lights begin to go
    p = 'half3'; s = lambda n: SH(p, n); a, g, hu, wh, ro, sk, dk, z = s('half_way') + .2, Q(p, 'gasp'), s('hurts'), s('where'), Q(p, 'memory'), Q(p, 'grow', 1), Q(p, 'power_down'), s('open1'); B = M.Band(a, z, .1).low(a, g, .14, .4, .01).ens((50, 51), a, g, .04, 'dark', .5, .01).rise(a + .5, g, .4).cut(g, .008).hit(g, 1.3, (38, 50, 51, 57, 62, 63), 2).trem(g, hu, .04, (62, 63, 68, 74), 13, 3000, .02, .1, .6)
    for k in range(4): t = Q(p, 'pain', k); n = 62 + 3 * k; B.stab(t, (n, n + 1, n + 6), .12, .5, .2, 3600).add(M.S.taiko(.8 + .1 * k, k), t, .8)
    B.low(wh, dk, .15, .4, .2).ens((50, 51, 56), wh, dk, .07, 'dark', .8, .3).hit(ro, .9, (38, 44, 50, 56), 3).add(M.box(86), ro + .1, .16).add(M.box(81), ro + .5, .14).ens((62, 63, 68, 74), sk - .3, dk, .08, 'a', 1.0, .3).trem(sk, dk, .035, (62, 63, 69), 13, 2800, .5, .3, 2.2).swellch((38, 44, 50, 56), sk, dk, .08).cut(dk, .5, .04).cut(dk + 1.2, .5); return a, B.done(-23.5, (1.8, .22))
@piece
def last_d():                                                                  # they don't: one clean chord; he is smaller than you remember; mother, grandmother, you: three chords that climb, and the last one waits for the fist
    p = 'half3'; s = lambda n: SH(p, n); a, sm, sw, lk, k1, k2, li, sk, mo, mv, sa, ju, oe, yo, gn, z = Q(p, 'lights_on'), Q(p, 'shrink'), s('shadow1'), s('look1'), s('knows1'), s('knows2'), s('lift'), Q(p, 'bone_crack'), Q(p, 'memory_hit'), s('moving'), s('same_a'), s('june2'), s('open_eyes'), Q(p, 'eye_light'), s('night_say'), Q(p, 'silence_all'); B = M.Band(a, z, .01).cym(a, .15).ens((50, 57, 62, 66, 69), a, lk, .055, 'strings', .15, .8).ens((74, 78), a + .1, lk, .03, 'a', .4, .8).add(M.felt(50), a, .3).add(M.felt(62), a + .02, .2).add(M.felt(66), a + .04, .2).add(M.felt(74), a + .06, .2)
    [B.add(M.pizz(74 - k), sm + .07 * k, .25) for k in range(8)]; B.tune(sw, [(69, 1), (74, 2)], .4, 'box', .14); [B.add(M.timp(38), t, .5).add(M.felt((62, 65, 69)[k]), t, .2) for k, t in enumerate((s('look_a'), s('look_b'), s('look_c')))]; B.ens((50, 57), lk, li, .05, 'dark', .4, .2).ens((62, 65), k1, li, .035, 'strings', .3, .2)
    for (r, c), t, e, g, tune_ in (((34, 'M'), li, mv, .045, [(65, 1), (70, 2), (69, .5), (67, .5), (65, 2), (70, 3)]), ((36, 'M'), mv, oe, .055, [(67, 1), (72, 2), (71, .5), (69, .5), (67, 2), (72, 1), (76, 3)]), ((38, 'M'), oe, z, .065, [(69, 1), (74, 2), (76, .5), (78, 4)])):      # Bb: your mother. C: your grandmother. D: you
        v = voicing(r, c, 53); B.ens(v + (r + 12,), t, e + .1, g, 'strings', .4, .08).ens(tuple(n + 12 for n in v), t + .5, e + .1, g * .8, 'm' if r == 34 else 'u' if r == 36 else 'a', .8, .08).add(M.timp(r + 12 if r < 36 else r), t, .5); q = (e - t) / beats(tune_) ; B.tune(t, tune_, q, 'horn' if r != 36 else 'cello', .075 if r != 36 else .13, e)
        for k in range(int((e - t) / (q / 2))): B.add(M.S.spic(v[k % 3] + 12 * (k // 3 % 2)), t + k * q / 2, .06 + (.05 if r == 38 else .02 if r == 36 else 0))
    B.hit(sk, .7, (34, 46, 53, 58), 2).hit(mo, .7, (34, 46, 53, 58, 62), 3).hit(ju, .7, (36, 48, 55, 60, 64), 4).timproll(oe, z, 38, .05, .5).rise(yo, z, .4).swellch((50, 57, 62, 66, 69), oe, z, .05).cut(z, .004); return a, B.done(-25, (2.0, .26))
@piece
def last_e():                                                                  # and the note that Three never sang
    p = 'half3'; s = lambda n: SH(p, n); a, sk, sm, z = s('night_hit'), s('night_sky'), s('night_small'), PARTS[p][1]; B = M.Band(a, z, 3.0).hit(a, 2.2, MAJ5, 19).boom(a, 1.6).ens((26, 38, 50, 57, 62, 66, 69), a, z + 1.6, .07, 'brass', .01, 3.2, 9).ens((62, 66, 69, 74, 78), a, z + 2.0, .1, 'a', .01, 3.0).ens((74, 81, 86), a, z + 2.2, .06, 'a', .02, 3.0).ens((74, 86), a, z + 2.2, .03, 'strings', .02, 3.0)
    B.add(M.singer([(86, 1, 'a')], z - a - 1.0, 6, .018, 1.28), a + .02, .4).tune(a + .1, [(69, 1), (74, 1), (78, 1), (81, 4)], .5, 'horn', .13, z).boom(sk + .5, .8).cym(sk + .5, .3, 2.4); B.ride((a, 0), (sm, -2), (z, -8), (z + 2.5, -16)); return a, B.done(-20.5, (3.0, .34))

# ==== XIV. After noon ==============================================================================================================================================================================================
@piece
def after_a():                                                                 # a robe, a clock that goes again, a man who catches up on his sleep
    p = 'after'; s = lambda n: SH(p, n); a, fr, st, jp, ln, fo, so, on, bd, co, z = Q(p, 'cloth_land'), Q(p, 'clock_smash_far'), s('stuck14'), s('jump14'), s('lane14'), s('four14'), s('sound14'), s('one14'), Q(p, 'chalk'), s('coin14'), s('belt14'); B = M.Band(a, z, .5).add(M.pizz(50), a + .05, .35).add(M.pizz(38), a + .3, .4).add(M.pizz(62), fr + .15, .3).ens((50, 57), s('inside14'), jp, .03, 'dark', .8, .3).tune(st + .2, [(69, 1), (74, 2), (73, 1), (71, 1), (69, 2)], .42, 'felt', .13, jp)
    B.ticking(jp, fo, .25, 1.0).waltz(jp + .1, fo - .1, 150, ((38, 'M'), (31, 'M'), (33, 'M'), (38, 'M')), .9, [(69, 2), (74, 1), (73, 2), (71, 1), (69, 2), (66, 1), (69, 3), (67, 2), (71, 1), (74, 3)], 'ens', .05).lullaby(fo, so, .5, 'box', .13, major([(69, 1), (74, 2), (72, 1), (70, 1), (69, 2), (65, 1), (62, 2)]), True, 1)
    B.sly(so + .1, on - .1, 112, .7, (38, 36), snaps=True).cut(on - .05, .05).tune(on + .1, [(62, .5), (66, .5), (69, .5), (74, 1.5), (73, .5), (74, 1)], .4, 'horn', .08, bd).ens((50, 57, 62, 66), on, bd, .035, 'strings', .1, .1).cut(bd, .05).add(M.pizz(62), bd + .05, .4).add(M.pizz(50), bd + .25, .4).tune(co + .15, [(74, 1), (78, 1), (76, .5), (74, .5), (69, 2)], .42, 'felt', .13, z).ens((50, 57), co, z, .025, 'dark', .5, .3); return a, B.done(-28.5, (1.5, .24))
@piece
def after_b():                                                                 # a belt; a quarter; goodnight; and the last notes of the score. After them there is only number seven
    p = 'after'; s = lambda n: SH(p, n); a, dr, sh_, on, ja, gd, sl, dk = s('belt14'), s('door14'), s('shut14'), Q(p, 'hum_on'), s('jar14'), s('good14'), s('sleep14'), s('dark14'); B = M.Band(a, dk + 1.5, 2.0).tune(a + .1, [(62, .5), (69, .5), (74, 1), (73, .5), (71, .5), (69, 1.5)], .38, 'horn', .08, dr + .4).ens((50, 57, 62, 66), a, dr + .4, .04, 'strings', .1, .3).sly(dr + .4, on - .2, 120, .5, (38, 33), snaps=False).cut(on - .15, .1)
    B.tune(ja + .1, major([(69, 2), (74, 2), (72, 1), (70, 1), (69, 3), (65, 1), (69, 4), (67, 2), (70, 1), (69, 2), (65, 1), (64, 2), (62, 5)]), .36, 'felt', .16, dk + 1.0).ens((50, 57), ja, sl, .022, 'dark', 1.0, 1.0).add(M.felt(38), sl + .1, .2).add(M.felt(50), sl + .12, .12); return a, B.done(-30, (1.8, .28))
