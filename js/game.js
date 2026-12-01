// =====================================================================
//  BOEKHOUD SORTEERDER PRO — Core State Machine & Physics (js/game.js)
//  Classic / Tijdrace / Duo-battle · Boss Audit · Idle-Aware rAF Loop
// =====================================================================
(function () {
    'use strict';
    const DSort = window.DSort = window.DSort || {};

    DSort.settings = DSort.loadSettings();

    const G = {
        mode: 'classic',
        running: false,
        paused: false,
        lanes: [],
        level: 1,
        maxDiff: 1,
        timeLeft: 0,
        elapsed: 0,
        boss: { active: false, toSpawn: 0, total: 20 },
        bossMood: 'inspecting',
        inventory: [],
        hints: 1,
        effects: { star: 0, glasses: 0, freezer: 0, magnet: 0 },
        particles: [],
        floats: [],
        flyers: [],
        stamps: [],
        shake: 0,
        sequence: [],
        lastTime: 0,
        lastTick: -1,
        endReason: '',
        modalKind: 'none',
        frameCount: 0,
        rafActive: false
    };

    let nextDocUid = 1;
    let bossMoodTimer = null;

    function reducedMotion() {
        return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }

    function makeLane(id, name, color) {
        const stats = {};
        DSort.CATEGORIES.forEach(c => { stats[c.id] = { correct: 0, wrong: 0 }; });
        return {
            id,
            name,
            color,
            x: 0,
            w: 0,
            folders: [],
            docs: [],
            score: 0,
            combo: 0,
            bestCombo: 0,
            lives: DSort.settings.lives,
            correct: 0,
            wrong: 0,
            stats,
            mistakes: [],
            spawnAcc: 0,
            seq: 0,
            card: null,
            folderFontSize: 13,
            compactFolders: false
        };
    }

    const diffForLevel = L => (L <= 2 ? 1 : L <= 5 ? 2 : 3);

    function levelSpeed() {
        const L = G.level;
        const { H } = DSort.Renderer.getMetrics();
        const base = L >= 10 ? 2.3 : 1.05 + (L - 1) * 0.14;
        return base * DSort.settings.speed * Math.max(0.7, (H || 900) / 900);
    }

    function levelInterval() {
        const L = G.level;
        const base = L >= 10 ? 1500 : 4300 - (L - 1) * 260;
        return (base / DSort.settings.speed) * (G.effects.star > 0 ? 0.8 : 1);
    }

    // -----------------------------------------------------------------
    //  1. Shared Sequence Document Spawning & Target Selection
    // -----------------------------------------------------------------
    function pickTemplate() {
        const catsFilter = DSort.settings.cats;
        let pool = DSort.DOCS.filter(d => catsFilter.includes(d.cat) && d.d <= G.maxDiff);
        if (!pool.length) pool = DSort.DOCS.filter(d => catsFilter.includes(d.cat));
        const cats = [...new Set(pool.map(d => d.cat))];
        const last = G.sequence[G.sequence.length - 1];
        let choice = pool[0];
        let tries = 0;
        do {
            const cat = cats[Math.floor(Math.random() * cats.length)];
            const ofCat = pool.filter(d => d.cat === cat);
            const hard = ofCat.filter(d => d.d === G.maxDiff);
            const src = (hard.length && Math.random() < 0.45) ? hard : ofCat;
            choice = src[Math.floor(Math.random() * src.length)];
            tries++;
        } while (choice === last && tries < 6);
        return choice;
    }

    function templateAt(i) {
        while (G.sequence.length <= i) G.sequence.push(pickTemplate());
        return G.sequence[i];
    }

    function spawnDoc(lane) {
        if (!lane || !lane.folders.length) return null;
        const tpl = templateAt(lane.seq++);
        const { w, h } = DSort.Renderer.docSizeForLane(lane, G, DSort.settings);
        const doc = {
            uid: nextDocUid++,
            tpl,
            cat: tpl.cat,
            w,
            h,
            x: lane.x + 8 + Math.random() * Math.max(0, lane.w - w - 16),
            y: -h,
            rot: (Math.random() - 0.5) * 0.14,
            speed: levelSpeed(),
            hinted: false,
            boss: G.boss.active,
            dragging: false
        };
        lane.docs.push(doc);
        DSort.Renderer.syncDomOverlay(G);
        return doc;
    }

    function targetDoc(lane) {
        if (!lane || !lane.docs || !lane.docs.length) return null;
        const free = lane.docs.filter(d => !d.dragging);
        const src = free.length ? free : lane.docs;
        return src.reduce((a, b) => ((b.y + b.h > a.y + a.h) ? b : a));
    }

    function launchFlyer(doc, folder, delayFrames = 0) {
        if (!doc || !folder) return;
        const { DPR } = DSort.Renderer.getMetrics();
        const sprite = DSort.Graphics.getDocSprite(doc.tpl, doc.w, doc.h, DPR, doc.boss);
        G.flyers.push({
            x0: doc.x + doc.w / 2,
            y0: doc.y + doc.h / 2,
            w: doc.w,
            h: doc.h,
            rot0: doc.rot || 0,
            tx: folder.x + folder.w / 2,
            ty: folder.y + 24,
            t: 0,
            delay: delayFrames,
            folder,
            sprite
        });
        wakeLoop();
    }

    // -----------------------------------------------------------------
    //  2. Particles, Shreds, Confetti & Stamp FX
    // -----------------------------------------------------------------
    function burst(x, y, n, colors, isShred = false) {
        if (reducedMotion()) return;
        for (let i = 0; i < n; i++) {
            G.particles.push({
                x: x + (Math.random() - 0.5) * (isShred ? 22 : 8),
                y,
                vx: (Math.random() - 0.5) * (isShred ? 5.5 : 7.5),
                vy: -Math.random() * (isShred ? 5.2 : 6.8) - 1.8,
                g: isShred ? 0.18 : 0.27,
                size: isShred ? (6 + Math.random() * 5) : (4 + Math.random() * 4.5),
                color: colors[i % colors.length],
                life: 44 + Math.random() * 26,
                max: 72,
                rot: Math.random() * 6,
                vr: (Math.random() - 0.5) * 0.35,
                shred: isShred
            });
        }
        wakeLoop();
    }

    function confetti(n) {
        if (reducedMotion()) return;
        const { W } = DSort.Renderer.getMetrics();
        const colors = ['#1A62D6', '#CC700F', '#12965E', '#D81835', '#3340AC', '#FACC15', '#128596'];
        for (let i = 0; i < n; i++) {
            G.particles.push({
                x: Math.random() * (W || 1200),
                y: -10 - Math.random() * 80,
                vx: (Math.random() - 0.5) * 3,
                vy: Math.random() * 3 + 2,
                g: 0.05,
                size: 6 + Math.random() * 6,
                color: colors[i % colors.length],
                life: 150 + Math.random() * 60,
                max: 210,
                rot: Math.random() * 6,
                vr: (Math.random() - 0.5) * 0.28,
                shred: false
            });
        }
        wakeLoop();
    }

    // -----------------------------------------------------------------
    //  3. Resolution, Level Progression, Boss & Power-Ups
    // -----------------------------------------------------------------
    function resolve(lane, doc, catId, viaAutoFall = false, opts = {}) {
        if (!lane || !doc) return;
        const idx = lane.docs.indexOf(doc);
        if (idx > -1) lane.docs.splice(idx, 1);

        const resolvedCatId = typeof catId === 'string' ? catId : (catId && catId.cat ? catId.cat.id : catId && catId.id);
        const folder = lane.folders.find(f => f.cat.id === resolvedCatId) || lane.folders[0];
        if (!folder) return;

        const ok = !!(opts.force || G.effects.star > 0 || folder.cat.id === doc.cat);
        const cx = folder.x + folder.w / 2;
        const cy = folder.y;

        if (ok) {
            lane.correct++;
            if (lane.stats[doc.cat]) lane.stats[doc.cat].correct++;
            if (!opts.noCombo) {
                lane.combo++;
                lane.bestCombo = Math.max(lane.bestCombo, lane.combo);
            }
            const pts = 10 + 2 * Math.min(5, Math.floor(lane.combo / 4));
            lane.score += pts;

            G.floats.push({ x: cx, y: cy - 16, text: `+${pts}`, color: '18, 150, 94', life: 48 });
            G.stamps.push({
                x: cx,
                y: cy - 6,
                text: folder.cat.stamp || 'GEBOEKT',
                ok: true,
                color: folder.cat.id === 'prullenbak' ? '#33404F' : '#12965E',
                angle: -0.14,
                life: 28,
                max: 28,
                delay: opts.delayFrames || 0
            });
            folder.flash = 18;

            if (folder.cat.id === 'prullenbak') {
                burst(cx, cy + 16, 12, ['#FAF8F2', '#CBD5E1', '#FEF3C7'], true);
            } else {
                burst(cx, cy + 18, 12, [folder.cat.color, '#FCFBF7', '#FACC15'], false);
            }

            DSort.Sound.correct(lane.combo);
            if (G.boss.active) {
                G.bossMood = lane.combo >= 5 ? 'sweating' : 'inspecting';
            }

            if (!opts.noCombo && lane.combo > 0 && lane.combo % 4 === 0 && G.mode !== 'duo' && DSort.settings.powerups) {
                awardPowerUp();
            }
            if (!opts.noCombo && lane.combo > 0 && lane.combo % 10 === 0) {
                DSort.UI.toast(`${lane.combo}x COMBO!`, 'power');
                confetti(36);
            }

            DSort.UI.updateHud();
            DSort.Renderer.syncDomOverlay(G);
            wakeLoop();

            if (G.boss.active && G.boss.toSpawn <= 0 && lane.docs.length === 0) {
                endGame('victory');
                return;
            }
            checkLevel(lane);
            return;
        }

        // Mistake handling
        lane.wrong++;
        if (lane.stats[doc.cat]) lane.stats[doc.cat].wrong++;
        lane.mistakes.push({ tpl: doc.tpl, chosen: folder.cat.id });
        lane.combo = 0;
        folder.err = 20;

        const correctF = lane.folders.find(f => f.cat.id === doc.cat);
        if (correctF) correctF.hint = 80;

        G.stamps.push({
            x: cx,
            y: cy - 6,
            text: 'FOUT GEBOEKT',
            ok: false,
            color: '#D31733',
            angle: 0.12,
            life: 32,
            max: 32,
            delay: 0
        });

        DSort.Sound.wrong();
        if (!reducedMotion()) {
            G.shake = 12;
            DSort.UI.flashDamage();
        }

        if (G.boss.active) {
            G.bossMood = 'error';
            clearTimeout(bossMoodTimer);
            bossMoodTimer = setTimeout(() => {
                if (G.boss.active) {
                    G.bossMood = 'inspecting';
                    DSort.UI.updateHud();
                }
            }, 1100);
        }

        if (G.mode === 'classic') {
            lane.lives--;
            G.floats.push({ x: cx, y: cy - 16, text: '-1 LEVEN', color: '211, 23, 51', life: 50 });
        } else if (G.mode === 'race') {
            G.timeLeft = Math.max(0, G.timeLeft - 3000);
            G.floats.push({ x: cx, y: cy - 16, text: '-3 sec', color: '211, 23, 51', life: 50 });
        } else {
            lane.score = Math.max(0, lane.score - 5);
            G.floats.push({ x: cx, y: cy - 16, text: '-5', color: '211, 23, 51', life: 50 });
        }

        DSort.UI.updateHud();
        DSort.Renderer.syncDomOverlay(G);
        wakeLoop();

        if (G.mode === 'classic' && lane.lives <= 0) {
            endGame('lives');
            return;
        }
        if (G.boss.active && G.boss.toSpawn <= 0 && lane.docs.length === 0) {
            endGame('victory');
            return;
        }

        if (DSort.settings.explain === 'pause' && G.mode !== 'duo') {
            DSort.UI.showExplain(doc.tpl, folder.cat.id, !!viaAutoFall);
        } else if (DSort.settings.explain !== 'off') {
            lane.card = { tpl: doc.tpl, chosen: folder.cat, viaAutoFall: !!viaAutoFall, t: 4500 };
        } else {
            DSort.UI.toast('FOUT GEBOEKT', 'error');
        }
    }

    function checkLevel(lane) {
        if (G.mode === 'duo' || G.boss.active || !G.running) return;
        const maxL = G.mode === 'classic' ? 10 : 9;
        const L = Math.min(maxL, DSort.settings.startLevel + Math.floor(lane.correct / 10));
        if (L <= G.level) return;

        const oldDiff = G.maxDiff;
        G.level = L;
        G.maxDiff = diffForLevel(L);
        G.hints++;
        DSort.UI.updateHud();

        if (G.mode === 'classic' && L === 10) {
            startBoss();
            return;
        }
        DSort.Sound.levelUp();
        confetti(65);
        if (G.mode === 'race') {
            DSort.UI.toast(`LEVEL ${L}`, 'level');
            return;
        }
        DSort.UI.showLevelUp(L, G.maxDiff > oldDiff);
    }

    function startBoss() {
        if (DSort.Input && DSort.Input.cancelActiveDrags) DSort.Input.cancelActiveDrags();
        G.boss = { active: true, toSpawn: 20, total: 20 };
        G.bossMood = 'inspecting';
        if (G.lanes[0]) {
            G.lanes[0].docs = [];
            G.lanes[0].spawnAcc = 0;
        }
        DSort.Sound.boss();
        if (!reducedMotion()) G.shake = 18;
        DSort.Renderer.layout(G, DSort.settings);
        DSort.UI.setupHud();
        DSort.UI.updateHud();
        DSort.UI.showBossIntro();
        wakeLoop();
    }

    function awardPowerUp() {
        const type = DSort.POWERUPS[Math.floor(Math.random() * DSort.POWERUPS.length)];
        DSort.Sound.powerUp();
        if (type.id === 'hint') {
            G.hints++;
            DSort.UI.updateHud();
            DSort.UI.showPowerUpBanner(type);
            return;
        }
        if (type.id === 'life') {
            if (G.mode === 'race') {
                G.timeLeft += 10000;
                DSort.UI.updateTimerHud();
                DSort.UI.showPowerUpBanner({ id: 'time', label: 'Extra tijd', tip: '+10 seconden op de klok!' });
            } else {
                const maxL = Math.max(5, DSort.settings.lives);
                G.lanes[0].lives = Math.min(maxL, G.lanes[0].lives + 1);
                DSort.UI.updateHud();
                DSort.UI.showPowerUpBanner(type);
            }
            return;
        }
        if (G.inventory.length < 5) {
            G.inventory.push({ ...type });
            DSort.UI.renderInventory();
            DSort.UI.showPowerUpBanner(type);
        } else {
            DSort.UI.toast('Bureaulade vol!', 'power');
        }
    }

    function useInventoryItem(slotIdx) {
        if (!G.running || G.paused || G.mode === 'duo') return;
        if (slotIdx < 0 || slotIdx >= G.inventory.length) return;
        const item = G.inventory.splice(slotIdx, 1)[0];
        DSort.UI.renderInventory();
        DSort.Sound.powerUp();

        const lane = G.lanes[0];
        if (item.duration > 0) {
            G.effects[item.id] = item.duration;
            DSort.UI.updatePowerUpBar();
            DSort.UI.toast(item.label, 'power');
            wakeLoop();
        } else if (item.id === 'sorter') {
            let booked = 0;
            for (let i = 0; i < 3; i++) {
                const d = targetDoc(lane);
                if (!d) break;
                const f = lane.folders.find(fo => fo.cat.id === d.cat);
                if (!f) break;
                const delay = reducedMotion() ? 0 : i * 5;
                launchFlyer(d, f, delay);
                booked++;
                resolve(lane, d, f.cat.id, false, { force: true, noCombo: true, delayFrames: delay });
                if (!G.running) break;
            }
            if (G.running) DSort.UI.toast(`Sorteermachine: ${booked} geboekt!`, 'power');
        }
    }

    function useHint() {
        if (!G.running || G.paused || G.mode === 'duo' || G.hints <= 0) return;
        const lane = G.lanes[0];
        const d = targetDoc(lane);
        if (!d) return;
        G.hints--;
        d.hinted = true;
        const f = lane.folders.find(fo => fo.cat.id === d.cat);
        if (f) f.hint = 130;
        DSort.Sound.click();
        DSort.UI.updateHud();
        wakeLoop();
    }

    function toggleSound() {
        DSort.settings.sound = !DSort.settings.sound;
        DSort.saveSettings(DSort.settings);
        DSort.Sound.init();
        DSort.Sound.click();
        DSort.UI.updateSoundIcon();
    }

    function resume() {
        DSort.UI.hideModal();
        G.paused = false;
        G.lastTime = 0;
        DSort.Sound.click();
        wakeLoop();
    }

    function endGame(reason) {
        if (!G.running) return;
        if (DSort.Input && DSort.Input.cancelActiveDrags) DSort.Input.cancelActiveDrags();
        G.running = false;
        G.paused = false;
        G.endReason = reason;
        G.lanes.forEach(l => {
            l.docs = [];
            l.card = null;
        });
        G.effects = { star: 0, glasses: 0, freezer: 0, magnet: 0 };
        DSort.UI.updatePowerUpBar();
        DSort.UI.setupHud();
        DSort.Renderer.syncDomOverlay(G);

        if (reason === 'victory' || G.mode === 'duo') {
            DSort.Sound.victory();
            confetti(160);
        } else if (reason === 'time') {
            DSort.Sound.levelUp();
            confetti(70);
        } else {
            DSort.Sound.gameOver();
        }

        if (G.mode === 'duo') DSort.UI.showDuoEnd();
        else DSort.UI.showEnd(reason);
        wakeLoop();
    }

    // -----------------------------------------------------------------
    //  4. Physics Step & Idle-Aware 60fps requestAnimationFrame Loop
    // -----------------------------------------------------------------
    function step(dtMs, f) {
        for (const k in G.effects) {
            if (G.effects[k] > 0) G.effects[k] = Math.max(0, G.effects[k] - f);
        }
        if (G.mode !== 'duo') DSort.UI.updatePowerUpBar();

        if (G.mode === 'race' || G.mode === 'duo') {
            G.timeLeft -= dtMs;
            G.elapsed += dtMs;
            const sec = Math.ceil(G.timeLeft / 1000);
            if (sec <= 10 && sec > 0 && sec !== G.lastTick) {
                G.lastTick = sec;
                DSort.Sound.tick();
            }
            if (G.mode === 'duo') {
                const L = Math.min(9, 1 + Math.floor(G.elapsed / 20000));
                if (L !== G.level) {
                    G.level = L;
                    G.maxDiff = diffForLevel(L);
                    DSort.UI.toast(`Tempo omhoog! Level ${L}`, 'level');
                    DSort.Sound.levelUp();
                }
            }
            DSort.UI.updateTimerHud();
            if (G.timeLeft <= 0) {
                G.timeLeft = 0;
                DSort.UI.updateTimerHud();
                endGame('time');
                return;
            }
        }

        for (const lane of G.lanes) {
            if (!G.boss.active || G.boss.toSpawn > 0) {
                lane.spawnAcc += dtMs;
                if (lane.spawnAcc >= levelInterval()) {
                    lane.spawnAcc = 0;
                    spawnDoc(lane);
                    if (G.boss.active) {
                        G.boss.toSpawn--;
                        DSort.UI.updateHud();
                    }
                }
            }

            const top = lane.folders[0] ? lane.folders[0].y : 600;
            for (let i = lane.docs.length - 1; i >= 0; i--) {
                const d = lane.docs[i];
                if (!d || d.dragging) continue;
                d.y += d.speed * f * (G.effects.freezer > 0 ? 0.5 : 1);
                if (G.effects.magnet > 0) {
                    const tf = lane.folders.find(fo => fo.cat.id === d.cat);
                    if (tf) {
                        d.x += (tf.x + tf.w / 2 - d.w / 2 - d.x) * Math.min(1, 0.055 * f);
                    }
                }
                if (d.y + d.h > top) {
                    const idx = Math.floor((d.x + d.w / 2 - lane.x) / lane.folders[0].w);
                    const folder = lane.folders[Math.max(0, Math.min(lane.folders.length - 1, idx))];
                    resolve(lane, d, folder.cat.id, true);
                    if (!G.running || G.paused) return;
                }
            }

            if (lane.card) {
                lane.card.t -= dtMs;
                if (lane.card.t <= 0) lane.card = null;
            }
        }

        if (G.boss.active && G.lanes[0]) {
            DSort.UI.updateHud();
            if (G.boss.toSpawn <= 0 && G.lanes[0].docs.length === 0) {
                endGame('victory');
            }
        }
    }

    function updateFx(f) {
        const { H } = DSort.Renderer.getMetrics();
        const reduced = reducedMotion();

        if (!G.paused) {
            for (let i = G.particles.length - 1; i >= 0; i--) {
                const p = G.particles[i];
                p.vy += p.g * f;
                p.x += p.vx * f;
                p.y += p.vy * f;
                p.rot += p.vr * f;
                p.life -= f;
                if (p.life <= 0 || p.y > (H || 1000) + 24) G.particles.splice(i, 1);
            }

            for (let i = G.floats.length - 1; i >= 0; i--) {
                const ft = G.floats[i];
                ft.y -= 1.15 * f;
                ft.life -= f;
                if (ft.life <= 0) G.floats.splice(i, 1);
            }

            for (let i = G.flyers.length - 1; i >= 0; i--) {
                const fl = G.flyers[i];
                if (fl.delay > 0) {
                    fl.delay = Math.max(0, fl.delay - f);
                    continue;
                }
                fl.t += f / (reduced ? 7 : 13);
                if (fl.t >= 1) G.flyers.splice(i, 1);
            }

            for (let i = G.stamps.length - 1; i >= 0; i--) {
                const st = G.stamps[i];
                if (st.delay > 0) {
                    st.delay = Math.max(0, st.delay - f);
                    continue;
                }
                st.life -= f;
                if (st.life <= 0) G.stamps.splice(i, 1);
            }
        }

        G.lanes.forEach(lane => {
            lane.folders.forEach(fo => {
                if (!G.paused) {
                    if (fo.flash > 0) fo.flash = Math.max(0, fo.flash - f);
                    if (fo.err > 0) fo.err = Math.max(0, fo.err - f);
                    if (fo.hint > 0) fo.hint = Math.max(0, fo.hint - f);
                    if (fo.press > 0) fo.press = Math.max(0, fo.press - f);

                    let wantOpen = fo.dragHover ? 1 : 0;
                    if (!wantOpen && G.running) {
                        const approaching = lane.docs.some(d =>
                            (d.x + d.w / 2 >= fo.x && d.x + d.w / 2 <= fo.x + fo.w) &&
                            (d.y + d.h >= fo.y - 120)
                        );
                        if (approaching) wantOpen = 0.82;
                    }
                    if (!wantOpen && G.flyers.some(fl => fl.folder === fo && fl.delay <= 0)) {
                        wantOpen = 1;
                    }
                    const cur = fo.openAmt || 0;
                    const next = cur + (wantOpen - cur) * Math.min(1, 0.28 * f);
                    fo.openAmt = Math.abs(next - wantOpen) < 0.01 ? wantOpen : next;
                }
            });
        });

        if (!G.paused && G.shake > 0) {
            G.shake = reduced ? 0 : Math.max(0, G.shake - f);
        }
        const container = document.getElementById('game-container');
        if (container) {
            if (!reduced && G.shake > 0 && !G.paused) {
                const dx = ((Math.random() - 0.5) * 9).toFixed(1);
                const dy = ((Math.random() - 0.5) * 9).toFixed(1);
                container.style.transform = `translate(${dx}px, ${dy}px)`;
            } else if (container.style.transform) {
                container.style.transform = '';
            }
        }
    }

    function hasActiveVisuals() {
        if (G.paused) return false;
        if (G.particles.length || G.floats.length || G.flyers.length || G.stamps.length || G.shake > 0) {
            return true;
        }
        for (const lane of G.lanes) {
            for (const fo of lane.folders) {
                if (fo.flash > 0 || fo.err > 0 || fo.hint > 0 || fo.press > 0) return true;
                const want = fo.dragHover ? 1 : 0;
                if (Math.abs((fo.openAmt || 0) - want) > 0.015) return true;
            }
        }
        return false;
    }

    function loop(now) {
        if (!G.lastTime) G.lastTime = now;
        const dtMs = Math.min(50, Math.max(0, now - G.lastTime));
        G.lastTime = now;
        const f = dtMs / 16.667 || 1;

        G.frameCount++;
        if (G.running && !G.paused) {
            step(dtMs, f);
        }
        updateFx(f);
        DSort.Renderer.drawFrame(G, DSort.settings);
        if (G.running && !G.paused) {
            DSort.Renderer.syncDomOverlay(G);
        }

        // Throttle/stop continuous rAF redraws when idle/paused with zero active FX!
        if ((G.running && !G.paused) || hasActiveVisuals()) {
            requestAnimationFrame(loop);
        } else {
            G.rafActive = false;
            G.lastTime = 0;
        }
    }

    function wakeLoop() {
        if (!G.rafActive) {
            G.rafActive = true;
            G.lastTime = 0;
            requestAnimationFrame(loop);
        }
    }

    // -----------------------------------------------------------------
    //  5. Start Game & Bootstrap
    // -----------------------------------------------------------------
    function startGame(mode) {
        DSort.settings = DSort.loadSettings();
        DSort.Sound.init();
        DSort.Sound.click();
        if (DSort.Input && DSort.Input.cancelActiveDrags) DSort.Input.cancelActiveDrags();
        if (DSort.UI && DSort.UI.clearTransientBanners) DSort.UI.clearTransientBanners();
        DSort.UI.hideModal();

        G.mode = mode || 'classic';
        G.running = true;
        G.paused = false;
        G.endReason = '';
        G.level = G.mode === 'duo' ? 1 : DSort.settings.startLevel;
        G.maxDiff = diffForLevel(G.level);
        G.boss = { active: false, toSpawn: 0, total: 20 };
        G.bossMood = 'inspecting';
        G.inventory = [];
        G.hints = 1;
        G.effects = { star: 0, glasses: 0, freezer: 0, magnet: 0 };
        G.particles = [];
        G.floats = [];
        G.flyers = [];
        G.stamps = [];
        G.sequence = [];
        G.elapsed = 0;
        G.lastTick = -1;
        G.timeLeft = G.mode === 'race'
            ? DSort.settings.raceTime * 1000
            : G.mode === 'duo'
                ? DSort.settings.duoTime * 1000
                : 0;

        G.lanes = G.mode === 'duo'
            ? [
                makeLane(0, DSort.settings.team1, '#1D4ED8'),
                makeLane(1, DSort.settings.team2, '#EA580C')
            ]
            : [makeLane(0, 'Speler', '#1A62D6')];

        DSort.Renderer.layout(G, DSort.settings);
        G.lanes.forEach(l => { l.spawnAcc = levelInterval() - 700; });

        DSort.UI.setupHud();
        DSort.UI.updateHud();
        DSort.UI.updateTimerHud();
        DSort.UI.renderInventory();
        DSort.UI.updatePowerUpBar();
        DSort.Renderer.syncDomOverlay(G);
        G.lastTime = 0;
        wakeLoop();
    }

    function boot() {
        DSort.settings = DSort.loadSettings();
        DSort.Input.init();
        window.addEventListener('resize', () => DSort.Renderer.resize());
        document.addEventListener('visibilitychange', () => {
            if (document.hidden && G.running && !G.paused) {
                DSort.UI.showPause();
            }
        });
        DSort.Renderer.resize();
        DSort.UI.showMenu();
    }

    DSort.G = G;
    DSort.makeLane = makeLane;
    DSort.targetDoc = targetDoc;
    DSort.spawnDoc = spawnDoc;
    DSort.launchFlyer = launchFlyer;
    DSort.reducedMotion = reducedMotion;
    DSort.wakeLoop = wakeLoop;
    DSort.startGame = startGame;
    DSort.resolve = resolve;
    DSort.useHint = useHint;
    DSort.useInventoryItem = useInventoryItem;
    DSort.toggleSound = toggleSound;
    DSort.resume = resume;
    DSort.endGame = endGame;
    DSort.boot = boot;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();
