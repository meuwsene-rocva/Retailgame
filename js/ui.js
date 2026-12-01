// =====================================================================
//  BOEKHOUD SORTEERDER PRO — Studio HUD, Hero & Modals (js/ui.js)
//  Zero Raw OS Emojis · Max 2 Modal Elevation Layers · Podium & Previews
// =====================================================================
(function () {
    'use strict';
    const DSort = window.DSort = window.DSort || {};
    const $ = id => document.getElementById(id);

    let lastTimerText = '';
    let lastPowerBarHtml = '';
    let bannerTimer = null;
    let toastTimer = null;

    function vis(id, on, display = 'block') {
        const el = $(id);
        if (el) el.style.display = on ? display : 'none';
    }

    function updateSoundIcon() {
        const btn = $('mute-btn');
        if (!btn || !DSort.Graphics) return;
        const on = !!(DSort.settings && DSort.settings.sound);
        btn.innerHTML = DSort.Graphics.uiIconSvg(on ? 'sound-on' : 'sound-off', 20);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    }

    function updateFullscreenIcon() {
        const btn = $('fullscreen-btn');
        if (!btn || !DSort.Graphics) return;
        const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
        btn.innerHTML = DSort.Graphics.uiIconSvg(isFs ? 'exit-fullscreen' : 'fullscreen', 19);
        btn.setAttribute('aria-pressed', isFs ? 'true' : 'false');
    }

    // -----------------------------------------------------------------
    //  1. Unified Top Studio HUD, Boss Audit Bar & Desk Drawer Dock
    // -----------------------------------------------------------------
    function setupHud() {
        const G = DSort.G;
        const settings = DSort.settings || DSort.DEFAULT_SETTINGS;
        if (!G) return;
        const playing = G.running;

        const inBoss = !!(G.boss && G.boss.active);
        const hasCenterHud = playing && (G.mode === 'race' || G.mode === 'duo' || inBoss);

        vis('studio-topbar', playing, 'flex');
        vis('hud-single', playing && G.mode !== 'duo', 'flex');
        vis('hud-duo-brand', playing && G.mode === 'duo', 'flex');
        vis('hud-duo', playing && G.mode === 'duo', 'flex');
        vis('duo-vs-badge', playing && G.mode === 'duo', 'flex');
        vis('hud-center', hasCenterHud, 'flex');
        vis('hud-right-game', playing, 'flex');

        const levelPill = document.querySelector('#hud-single .level-pill');
        if (levelPill) {
            levelPill.style.display = (playing && G.mode !== 'duo' && !inBoss) ? 'flex' : 'none';
        }

        vis('inventory-panel', playing && G.mode !== 'duo' && settings.powerups, 'flex');
        vis('power-up-active-list', playing && G.mode !== 'duo', 'flex');
        vis('timer', playing && (G.mode === 'race' || G.mode === 'duo'), 'inline-flex');
        vis('lives-box', playing && G.mode === 'classic', 'flex');
        vis('hint-btn', playing && G.mode !== 'duo', 'inline-flex');
        vis('boss-bar', playing && inBoss, 'flex');

        const pauseBtn = $('pause-btn');
        if (pauseBtn && DSort.Graphics && !pauseBtn.dataset.ready) {
            pauseBtn.innerHTML = DSort.Graphics.uiIconSvg('pause', 19);
            pauseBtn.dataset.ready = '1';
        }
        const hintIcon = $('hint-btn-icon');
        if (hintIcon && DSort.Graphics && !hintIcon.dataset.ready) {
            hintIcon.innerHTML = DSort.Graphics.uiIconSvg('bulb', 18);
            hintIcon.dataset.ready = '1';
        }
        updateSoundIcon();
        updateFullscreenIcon();

        if (G.mode === 'duo') {
            if ($('duo-name-0')) $('duo-name-0').textContent = settings.team1;
            if ($('duo-name-1')) $('duo-name-1').textContent = settings.team2;
        }
    }

    function updateHud() {
        const G = DSort.G;
        const settings = DSort.settings || DSort.DEFAULT_SETTINGS;
        if (!G || !G.lanes || !G.lanes.length) return;
        const inBoss = !!(G.boss && G.boss.active);

        if (G.mode !== 'duo') {
            const l = G.lanes[0];
            if ($('score')) $('score').textContent = String(l.score);
            if ($('level-display')) {
                $('level-display').textContent = inBoss ? '10' : String(G.level);
            }

            const levelPill = document.querySelector('#hud-single .level-pill');
            if (levelPill) {
                levelPill.style.display = (G.running && !inBoss) ? 'flex' : 'none';
            }

            // Level x/10 progress bar
            const stepInLevel = inBoss
                ? Math.max(0, G.boss.total - G.boss.toSpawn - l.docs.length)
                : (l.correct % 10);
            const stepMax = inBoss ? G.boss.total : 10;
            if ($('level-step-text')) {
                $('level-step-text').textContent = `${stepInLevel}/${stepMax}`;
            }
            if ($('level-progress-fill')) {
                const pct = Math.max(0, Math.min(100, (stepInLevel / stepMax) * 100));
                $('level-progress-fill').style.width = `${pct}%`;
            }

            const comboEl = $('combo-display');
            const comboPill = $('combo-pill');
            if (comboEl) {
                comboEl.textContent = 'x' + l.combo;
                comboEl.classList.toggle('combo-active', l.combo >= 4);
            }
            if (comboPill) {
                comboPill.classList.toggle('combo-hot', l.combo >= 4);
            }

            // Custom SVG hearts (zero emoji text)
            const livesEl = $('lives');
            if (livesEl && DSort.Graphics) {
                const maxHearts = Math.max(settings.lives || 3, l.lives);
                let heartsHtml = '';
                for (let i = 0; i < maxHearts; i++) {
                    heartsHtml += DSort.Graphics.uiIconSvg(i < l.lives ? 'heart' : 'heart-empty', 19);
                }
                livesEl.innerHTML = heartsHtml;
                livesEl.setAttribute('aria-label', `${l.lives} levens`);
            }

            if ($('hints-display')) $('hints-display').textContent = String(G.hints);
            if ($('hint-btn')) $('hint-btn').disabled = G.hints <= 0;

            if (inBoss) {
                const done = Math.max(0, G.boss.total - G.boss.toSpawn - l.docs.length);
                if ($('boss-count')) $('boss-count').textContent = `${done}/${G.boss.total}`;
                if ($('boss-fill')) $('boss-fill').style.width = `${Math.max(0, (done / G.boss.total) * 100)}%`;
                if ($('boss-avatar') && DSort.Graphics) {
                    const mood = G.bossMood || (l.combo >= 5 || done >= 14 ? 'sweating' : 'inspecting');
                    if ($('boss-avatar').dataset.mood !== mood) {
                        $('boss-avatar').innerHTML = DSort.Graphics.bossSvg(mood, 36);
                        $('boss-avatar').dataset.mood = mood;
                    }
                }
            }
        } else {
            const [a, b] = G.lanes;
            G.lanes.forEach((l, i) => {
                if ($(`duo-score-${i}`)) $(`duo-score-${i}`).textContent = String(l.score);
                if ($(`duo-combo-${i}`)) $(`duo-combo-${i}`).textContent = 'x' + l.combo;
                if ($(`duo-stats-${i}`)) $(`duo-stats-${i}`).textContent = `${l.correct} goed · ${l.wrong} fout`;
            });
            if (a && b && DSort.Graphics) {
                const crown = DSort.Graphics.uiIconSvg('crown', 13);
                const lead0 = $('duo-lead-0');
                const lead1 = $('duo-lead-1');
                if (lead0) {
                    const on0 = a.score > b.score;
                    lead0.style.display = on0 ? 'inline-flex' : 'none';
                    if (on0 && !lead0.dataset.ready) {
                        lead0.innerHTML = `${crown}<span>Voorsprong</span>`;
                        lead0.dataset.ready = '1';
                    }
                }
                if (lead1) {
                    const on1 = b.score > a.score;
                    lead1.style.display = on1 ? 'inline-flex' : 'none';
                    if (on1 && !lead1.dataset.ready) {
                        lead1.innerHTML = `${crown}<span>Voorsprong</span>`;
                        lead1.dataset.ready = '1';
                    }
                }
            }
        }
        vis('boss-bar', G.running && inBoss, 'flex');
        vis('hud-center', G.running && (G.mode === 'race' || G.mode === 'duo' || inBoss), 'flex');
    }

    function updateTimerHud() {
        const G = DSort.G;
        if (!G || (G.mode !== 'race' && G.mode !== 'duo')) return;
        const s = Math.max(0, Math.ceil(G.timeLeft / 1000));
        const text = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
        const el = $('timer');
        if (el && text !== lastTimerText) {
            el.textContent = text;
            lastTimerText = text;
            el.classList.toggle('urgent', s <= 10);
        }
    }

    function updatePowerUpBar() {
        const G = DSort.G;
        const listEl = $('power-up-active-list');
        if (!G || !listEl || !DSort.Graphics) return;

        const circ = 2 * Math.PI * 11;
        const parts = Object.keys(G.effects)
            .filter(k => G.effects[k] > 0)
            .map(k => {
                const def = DSort.POWERUPS.find(p => p.id === k) || { id: k, label: k, duration: 480 };
                const maxDur = def.duration || 480;
                const frac = Math.max(0, Math.min(1, G.effects[k] / maxDur));
                const offset = (circ * (1 - frac)).toFixed(1);
                const secs = Math.ceil(G.effects[k] / 60);
                return `<div class="buff-pill" data-buff="${def.id}">
                    <span class="buff-ring-wrap">
                        <svg class="buff-ring-svg" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
                            <circle cx="14" cy="14" r="11" fill="none" stroke="#E2E8F0" stroke-width="2.5"/>
                            <circle cx="14" cy="14" r="11" fill="none" stroke="#D97706" stroke-width="2.5" stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${offset}" stroke-linecap="round"/>
                        </svg>
                        ${DSort.Graphics.powerupSvg(def.id, 20)}
                    </span>
                    <span>${DSort.esc(def.label)}</span>
                    <span class="mono">${secs}s</span>
                </div>`;
            });

        const html = parts.join('');
        if (html !== lastPowerBarHtml) {
            listEl.innerHTML = html;
            lastPowerBarHtml = html;
        }
    }

    function renderInventory() {
        const G = DSort.G;
        if (!G || !DSort.Graphics) return;
        for (let i = 0; i < 5; i++) {
            const slot = $(`slot-${i}`);
            if (!slot) continue;
            const item = G.inventory[i];
            slot.innerHTML = `<span class="key-label">${i + 1}</span>` + (item ? DSort.Graphics.powerupSvg(item.id, 28) : '');
            slot.classList.toggle('filled', !!item);
            slot.setAttribute('aria-label', item ? `Slot ${i + 1}: ${item.label}` : `Leeg power-up slot ${i + 1}`);
        }
    }

    function showPowerUpBanner(p) {
        const banner = $('discovery-banner');
        if (!banner || !p || !DSort.Graphics) return;
        if ($('discovery-icon')) $('discovery-icon').innerHTML = DSort.Graphics.powerupSvg(p.id || 'star', 34);
        if ($('discovery-name')) $('discovery-name').textContent = p.label || '';
        if ($('discovery-tip')) $('discovery-tip').textContent = p.tip || '';
        banner.classList.add('active');
        clearTimeout(bannerTimer);
        bannerTimer = setTimeout(() => banner.classList.remove('active'), 2800);
    }

    function toast(msg, kind = 'level') {
        const el = $('toast');
        if (!el) return;
        el.className = `toast ${kind} visible`;
        el.textContent = msg;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            el.classList.remove('visible');
        }, 1450);
    }

    function clearTransientBanners() {
        clearTimeout(bannerTimer);
        clearTimeout(toastTimer);
        bannerTimer = null;
        toastTimer = null;
        const banner = $('discovery-banner');
        if (banner) banner.classList.remove('active');
        const toastEl = $('toast');
        if (toastEl) toastEl.classList.remove('visible');
    }

    function flashDamage() {
        if (DSort.reducedMotion && DSort.reducedMotion()) return;
        const el = $('damage-flash');
        if (!el) return;
        el.style.opacity = '1';
        setTimeout(() => {
            el.style.opacity = '0';
        }, 160);
    }

    // -----------------------------------------------------------------
    //  2. Modal System (#modal[data-modal-kind="..."])
    // -----------------------------------------------------------------
    function showModal(kind, html) {
        // Defensive check in case arguments are swapped
        if (typeof kind === 'string' && kind.includes('<') && typeof html === 'string' && !html.includes('<')) {
            const tmp = kind; kind = html; html = tmp;
        }
        const modal = $('modal');
        if (!modal) return;
        if (DSort.Input && DSort.Input.cancelActiveDrags) DSort.Input.cancelActiveDrags();

        const normalizedKind = kind || 'menu';
        modal.innerHTML = html;
        modal.dataset.modalKind = normalizedKind;
        modal.scrollTop = 0;
        vis('modal-backdrop', true, 'flex');

        if (DSort.G) {
            DSort.G.modalKind = normalizedKind;
            if (DSort.G.running) DSort.G.paused = true;
        }

        const focusTarget = $('hs-name') || $('modal-primary-btn');
        if (focusTarget && typeof focusTarget.focus === 'function') {
            try { focusTarget.focus({ preventScroll: true }); } catch (e) {}
        }
    }

    function hideModal() {
        const modal = $('modal');
        if (modal) modal.dataset.modalKind = 'none';
        vis('modal-backdrop', false);
        const banner = $('discovery-banner');
        if (banner && (!DSort.G || !DSort.G.running)) banner.classList.remove('active');
        if (DSort.G) DSort.G.modalKind = 'none';
    }

    // -----------------------------------------------------------------
    //  3. Start Hero Screen, Pause, Mistake Explain, Level-Up & Boss Intro
    // -----------------------------------------------------------------
    function showMenu() {
        clearTransientBanners();
        const G = DSort.G;
        const settings = DSort.settings || DSort.DEFAULT_SETTINGS;
        if (G) {
            G.running = false;
            G.paused = false;
            G.mode = 'classic';
            G.boss = { active: false, toSpawn: 0, total: 20 };
            G.lanes = [DSort.makeLane(0, 'Speler', '#1A62D6')];
            G.effects = { star: 0, glasses: 0, freezer: 0, magnet: 0 };
            G.particles = [];
            G.floats = [];
            G.flyers = [];
            G.stamps = [];
        }
        lastTimerText = '';
        lastPowerBarHtml = '';
        DSort.Renderer.layout(G, settings);
        setupHud();
        updatePowerUpBar();
        if (DSort.wakeLoop) DSort.wakeLoop();
        else DSort.Renderer.drawFrame(G, settings);

        const Gfx = DSort.Graphics;
        showModal('menu', `
            <div class="hero-header">
                <div>
                    <div class="hero-brand-row">
                        <img src="assets/logo-westpoort.png" alt="MBO College Westpoort" class="hero-logo" width="60" height="60">
                        <div>
                            <div class="eyebrow">MBO College Westpoort · Retail &amp; Ondernemerschap</div>
                            <div style="font-size:12px;font-weight:700;color:var(--ink-muted);margin-top:2px">Praktijkstudio Bedrijfsadministratie</div>
                        </div>
                    </div>
                    <h1>Boekhoud Sorteerder PRO</h1>
                    <p class="sublead">Sorteer elk zakelijk bewijsstuk razendsnel in het juiste dagboek of de prullenbak.</p>
                </div>
                <div class="hero-illustration">${Gfx.heroStillLifeSvg()}</div>
            </div>

            <div class="mode-grid">
                <button type="button" class="mode-card mode-card-classic" data-mode="classic" onclick="DSort.startGame('classic')">
                    <div class="mode-card-top">
                        <span class="mode-icon-wrap">${Gfx.uiIconSvg('classic', 24)}</span>
                        <span class="mode-tag">10 Levels + Controle</span>
                    </div>
                    <div class="mode-title">Klassiek</div>
                    <div class="mode-desc">10 oplopende levels met aan het eind de <b>accountantscontrole</b>. Je start met ${settings.lives} ${settings.lives === 1 ? 'leven' : 'levens'}.</div>
                </button>

                <button type="button" class="mode-card mode-card-race" data-mode="race" onclick="DSort.startGame('race')">
                    <div class="mode-card-top">
                        <span class="mode-icon-wrap">${Gfx.uiIconSvg('race', 24)}</span>
                        <span class="mode-tag mono">${settings.raceTime} sec</span>
                    </div>
                    <div class="mode-title">Tijdrace</div>
                    <div class="mode-desc">Sorteer zoveel mogelijk boekstukken binnen ${settings.raceTime} seconden. Elke fout kost <b>3 seconden</b>.</div>
                </button>

                <button type="button" class="mode-card mode-card-duo" data-mode="duo" onclick="DSort.startGame('duo')">
                    <div class="mode-card-top">
                        <span class="mode-icon-wrap">${Gfx.uiIconSvg('duo', 24)}</span>
                        <span class="mode-tag mono">2 Teams · ${settings.duoTime}s</span>
                    </div>
                    <div class="mode-title">Duo-battle</div>
                    <div class="mode-desc">Twee teams naast elkaar op het smartboard met identieke documenten. Wie boekt het scherpst?</div>
                </button>
            </div>

            <div class="menu-actions-grid">
                <button type="button" id="menu-help-btn" class="btn btn-light" onclick="DSort.UI.showHelp()">${Gfx.uiIconSvg('help', 18)}<span>Hoe speel je?</span></button>
                <button type="button" id="menu-cheat-btn" class="btn btn-light" onclick="DSort.UI.showCheatSheet('menu')">${Gfx.uiIconSvg('cheat', 18)}<span>Spiekbriefje</span></button>
                <button type="button" id="menu-scores-btn" class="btn btn-light" onclick="DSort.UI.showHighscores('classic')">${Gfx.uiIconSvg('trophy', 18)}<span>Highscores</span></button>
                <button type="button" id="menu-settings-btn" class="btn btn-light" onclick="DSort.UI.showSettings()">${Gfx.uiIconSvg('settings', 18)}<span>Docent</span></button>
            </div>
        `);
    }

    function showPause() {
        const G = DSort.G;
        if (!G || !G.running || G.paused) return;
        const Gfx = DSort.Graphics;
        showModal('pause', `
            <div class="modal-center">
                <div class="eyebrow" style="margin-bottom:6px">Spel onderbroken</div>
                <h2 style="margin-bottom:20px">Gepauzeerd</h2>
                <div class="stack-sm" style="max-width:420px;margin:0 auto">
                    <button type="button" id="modal-primary-btn" class="btn btn-dark btn-lg btn-block" onclick="DSort.resume()">${Gfx.uiIconSvg('play', 18)}<span>Verder spelen</span></button>
                    <button type="button" class="btn btn-light btn-block" onclick="DSort.UI.showCheatSheet('pause')">${Gfx.uiIconSvg('cheat', 18)}<span>Spiekbriefje dagboeken</span></button>
                    <button type="button" class="btn btn-light btn-block" onclick="DSort.startGame(DSort.G.mode)">${Gfx.uiIconSvg('refresh', 18)}<span>Opnieuw beginnen</span></button>
                    <button type="button" class="btn btn-danger-soft btn-block" onclick="DSort.UI.showMenu()">Stoppen (hoofdmenu)</button>
                </div>
            </div>
        `);
    }

    function showExplain(tplOrDoc, chosenCatId, viaAutoFall = false) {
        const tpl = tplOrDoc && tplOrDoc.tpl ? tplOrDoc.tpl : tplOrDoc;
        if (!tpl) return;
        const chosenId = typeof chosenCatId === 'string' ? chosenCatId : (chosenCatId && chosenCatId.id);
        const chosen = DSort.catById(chosenId) || DSort.CATEGORIES[0];
        const correct = DSort.catById(tpl.cat) || DSort.CATEGORIES[0];
        const Gfx = DSort.Graphics;
        const chosenLabelVerb = viaAutoFall ? 'Gevallen in' : 'Jij koos';

        showModal('explain', `
            <div class="eyebrow" style="color:var(--err-crimson)">Boekingsfout gecontroleerd</div>
            <h2 style="margin-top:4px">${DSort.esc(tpl.t)}</h2>
            <p class="sublead">${DSort.esc(tpl.s)}</p>

            <div class="explain-layout">
                <div class="explain-preview">${Gfx.docPreviewSvg(tpl)}</div>
                <div>
                    <div class="compare-strip">
                        <div class="compare-box wrong">
                            <div class="compare-kicker" style="color:var(--err-crimson)">${chosenLabelVerb}</div>
                            <div class="compare-val" style="color:${chosen.color}">${Gfx.catSvg(chosen.id, 20)}<span>${DSort.esc(chosen.label)}</span></div>
                        </div>
                        <div class="compare-box right">
                            <div class="compare-kicker" style="color:var(--ok-emerald)">Juiste dagboek</div>
                            <div class="compare-val" style="color:${correct.color}">${Gfx.catSvg(correct.id, 20)}<span>${DSort.esc(correct.label)}</span></div>
                        </div>
                    </div>
                    <div class="callout-warm">
                        <div style="font-size:11px;font-weight:900;text-transform:uppercase;letter-spacing:0.07em;color:var(--warn-amber);margin-bottom:4px">Waarom hoort dit hier?</div>
                        <div style="font-size:15px;font-weight:600;line-height:1.45">${DSort.esc(tpl.why)}</div>
                    </div>
                </div>
            </div>

            <button type="button" id="modal-primary-btn" class="btn btn-dark btn-lg btn-block" onclick="DSort.resume()">Begrepen, verder!</button>
        `);
    }

    function showLevelUp(lvl, unlocked) {
        const G = DSort.G;
        const settings = DSort.settings || DSort.DEFAULT_SETTINGS;
        const Gfx = DSort.Graphics;
        const baseFactor = (lvl >= 10 ? 2.3 : 1.05 + (lvl - 1) * 0.14).toFixed(2);
        const newDocs = unlocked
            ? DSort.DOCS.filter(d => d.d === G.maxDiff && settings.cats.includes(d.cat)).slice(0, 4)
            : [];

        showModal('level', `
            <div class="modal-center" style="margin-bottom:14px">
                <div class="eyebrow" style="color:var(--cat-verkoop)">Volgende stap</div>
                <h2>Welkom in Level ${lvl}</h2>
            </div>

            <div class="grid-2" style="margin-bottom:14px">
                <div class="kpi-cell">
                    <div class="kpi-label">Valsnelheid</div>
                    <div class="kpi-value mono" style="color:var(--cat-verkoop)">x${baseFactor}</div>
                </div>
                <div class="kpi-cell">
                    <div class="kpi-label">Bonusbeloning</div>
                    <div class="kpi-value" style="color:var(--warn-amber)">+1 Hint</div>
                </div>
            </div>

            ${newDocs.length ? `
                <div style="font-weight:900;font-size:14px;color:var(--ink-strong);margin-bottom:8px">Nieuwe documenten in dit tempo:</div>
                <div class="grid-2" style="margin-bottom:14px">
                    ${newDocs.map(d => {
                        const c = DSort.catById(d.cat);
                        return `<div class="mistake-row" style="align-items:center">
                            <div style="width:44px;flex-shrink:0">${Gfx.docPreviewSvg(d)}</div>
                            <div>
                                <div style="font-weight:900;font-size:14px">${DSort.esc(d.t)}</div>
                                <div style="font-size:12px;color:var(--ink-muted)">${DSort.esc(d.s)}</div>
                                <div style="font-size:12px;font-weight:800;color:${c.color};margin-top:3px">→ ${DSort.esc(c.label)}</div>
                            </div>
                        </div>`;
                    }).join('')}
                </div>
            ` : ''}

            ${lvl === 9 ? `
                <div class="callout-err" style="margin-bottom:14px;font-weight:800;display:flex;align-items:center;gap:12px">
                    <div style="flex-shrink:0">${Gfx.bossSvg('inspecting', 44)}</div>
                    <div>Let op: na dit level volgt Level 10 — <b>De Accountantscontrole</b>!</div>
                </div>
            ` : ''}

            <button type="button" id="modal-primary-btn" class="btn btn-dark btn-lg btn-block" onclick="DSort.resume()">Start Level ${lvl}</button>
        `);
    }

    function showBossIntro() {
        const Gfx = DSort.Graphics;
        showModal('boss', `
            <div style="display:flex;align-items:center;gap:18px;margin-bottom:16px">
                <div style="flex-shrink:0">${Gfx.bossSvg('inspecting', 84)}</div>
                <div>
                    <div class="eyebrow">Level 10 · Eindbaas</div>
                    <h2>AANKONDIGING ACCOUNTANTSCONTROLE</h2>
                    <p class="sublead">De strenge registeraccountant controleert jouw administratie! Verwerk <b>20 controle-dossiers</b> van alle moeilijkheidsgraden op hoog tempo zonder al je levens te verliezen.</p>
                </div>
            </div>
            <div class="callout-warm" style="margin-bottom:18px;font-weight:700;font-size:14px">
                Strategische tip: zet nu je opgespaarde power-ups (toets 1–5) en hints slim in!
            </div>
            <button type="button" id="modal-primary-btn" class="btn btn-brand btn-lg btn-block" onclick="DSort.resume()">Start de accountantscontrole!</button>
        `);
    }

    // -----------------------------------------------------------------
    //  4. End Summary, Duo End, Podium & Highscores
    // -----------------------------------------------------------------
    function summaryHtml(lane) {
        const Gfx = DSort.Graphics;
        return DSort.activeCats().map(c => {
            const s = lane.stats[c.id] || { correct: 0, wrong: 0 };
            const t = s.correct + s.wrong;
            const okPct = t ? (s.correct / t) * 100 : 0;
            const errPct = t ? (s.wrong / t) * 100 : 0;
            return `<div class="ledger-bar-row">
                <span class="ledger-bar-name" style="color:${c.color}">${Gfx.catSvg(c.id, 17)}<span>${DSort.esc(c.label)}</span></span>
                <div class="ledger-bar-track">
                    ${t ? `<div class="ledger-bar-ok" style="width:${okPct}%"></div><div class="ledger-bar-err" style="width:${errPct}%"></div>` : ''}
                </div>
                <span class="ledger-bar-stat mono">${t ? `${s.correct}✓ ${s.wrong}✗` : '–'}</span>
            </div>`;
        }).join('');
    }

    function worstCatHtml(lane) {
        const worst = DSort.activeCats()
            .map(c => ({ c, w: (lane.stats[c.id] && lane.stats[c.id].wrong) || 0 }))
            .sort((a, b) => b.w - a.w)[0];
        if (!worst || worst.w === 0) {
            return `<div class="callout-ok" style="font-weight:800;font-size:14px;margin-bottom:14px">Foutloos gesorteerd. Uitstekend boekhoudwerk!</div>`;
        }
        return `<div class="callout-warm" style="font-size:14px;margin-bottom:14px">
            <div style="font-weight:900;margin-bottom:2px">Oefentip: <span style="color:${worst.c.color}">${DSort.esc(worst.c.label)}</span></div>
            <div>${DSort.esc(worst.c.info)}</div>
        </div>`;
    }

    function mistakesHtml(mistakes, max = 6, heading = 'Jouw fouten nog even op een rij') {
        const seen = new Map();
        (mistakes || []).forEach(m => {
            const key = `${m.tpl.t}|${m.tpl.s}|${m.chosen}`;
            if (!seen.has(key)) seen.set(key, { ...m, n: 0 });
            seen.get(key).n++;
        });
        const list = [...seen.values()].sort((a, b) => b.n - a.n).slice(0, max);
        if (!list.length) return '';
        const Gfx = DSort.Graphics;

        return `<div style="margin-top:14px">
            <div style="font-weight:900;font-size:15px;margin-bottom:8px">${DSort.esc(heading)}</div>
            <div class="mistake-list">
                ${list.map(m => {
                    const ch = DSort.catById(m.chosen) || DSort.CATEGORIES[0];
                    const ok = DSort.catById(m.tpl.cat) || DSort.CATEGORIES[0];
                    return `<div class="mistake-row">
                        <div style="width:42px;flex-shrink:0">${Gfx.docPreviewSvg(m.tpl)}</div>
                        <div style="flex:1">
                            <div style="font-weight:900;font-size:14px">${DSort.esc(m.tpl.t)} <span style="color:var(--ink-muted);font-weight:600">– ${DSort.esc(m.tpl.s)}</span>${m.n > 1 ? ` <span style="color:var(--err-crimson)">(${m.n}x)</span>` : ''}</div>
                            <div style="font-size:12px;font-weight:800;margin-top:3px">
                                <span style="color:${ch.color}">Gekozen: ${DSort.esc(ch.label)}</span>
                                &nbsp;→&nbsp;
                                <span style="color:${ok.color}">Juist: ${DSort.esc(ok.label)}</span>
                            </div>
                            <div style="font-size:12.5px;color:var(--ink-body);margin-top:3px">${DSort.esc(m.tpl.why)}</div>
                        </div>
                    </div>`;
                }).join('')}
            </div>
        </div>`;
    }

    function podiumHtml(list) {
        if (!list || !list.length) return '';
        const Gfx = DSort.Graphics;
        const slot = (idx, rankLabel, medalName, cls = '') => {
            const e = list[idx];
            if (!e) {
                return `<div class="podium-step ${cls}" style="opacity:0.55">
                    <div class="podium-rank">${Gfx.uiIconSvg(medalName, 18)}<span>${rankLabel}</span></div>
                    <div class="podium-name"> Vrij </div>
                    <div class="podium-score mono">–</div>
                </div>`;
            }
            return `<div class="podium-step ${cls}">
                <div class="podium-rank">${Gfx.uiIconSvg(medalName, 18)}<span>${rankLabel}</span></div>
                <div class="podium-name">${DSort.esc(e.name)}</div>
                <div class="podium-score mono">${DSort.esc(String(e.score))} pt</div>
            </div>`;
        };
        return `<div class="podium-row">
            ${slot(1, '2e plaats', 'medal-2')}
            ${slot(0, '1e plaats', 'medal-1', 'rank-1')}
            ${slot(2, '3e plaats', 'medal-3')}
        </div>`;
    }

    function scoreTable(mode, highlight = -1) {
        const list = DSort.loadScores()[mode] || [];
        if (!list.length) {
            return `<p style="color:var(--ink-muted);font-weight:600;padding:18px 0;text-align:center">Nog geen scores geregistreerd. Speel een ronde!</p>`;
        }
        const Gfx = DSort.Graphics;
        return `${podiumHtml(list)}
            <table class="hs">
                <thead><tr><th>Plaats</th><th>Naam</th><th>Score</th><th>Level</th><th>Goed %</th><th>Datum</th></tr></thead>
                <tbody>
                    ${list.map((e, i) => {
                        const rankBadge = i === 0 ? `${Gfx.uiIconSvg('medal-1', 18)} 1e`
                            : i === 1 ? `${Gfx.uiIconSvg('medal-2', 18)} 2e`
                            : i === 2 ? `${Gfx.uiIconSvg('medal-3', 18)} 3e`
                            : `${i + 1}e`;
                        return `<tr class="${i === highlight ? 'me' : ''}">
                            <td><span style="display:inline-flex;align-items:center;gap:4px">${rankBadge}</span></td>
                            <td><span style="display:inline-flex;align-items:center;gap:5px">${DSort.esc(e.name)}${e.win ? Gfx.uiIconSvg('trophy', 15) : ''}</span></td>
                            <td class="mono">${DSort.esc(String(e.score))}</td>
                            <td class="mono">${DSort.esc(String(e.level))}</td>
                            <td class="mono">${DSort.esc(String(e.acc))}%</td>
                            <td style="font-size:12px;color:var(--ink-muted)">${DSort.esc(e.date)}</td>
                        </tr>`;
                    }).join('')}
                </tbody>
            </table>`;
    }

    function showEnd(reason) {
        const G = DSort.G;
        if (!G || !G.lanes.length) return;
        const reasonVal = reason || G.endReason || 'lives';
        const l = G.lanes[0];
        const tot = l.correct + l.wrong;
        const acc = tot ? Math.round((l.correct / tot) * 100) : 0;
        const Gfx = DSort.Graphics;

        const title = reasonVal === 'victory'
            ? 'Accountantscontrole doorstaan!'
            : reasonVal === 'time'
                ? 'Tijd is om!'
                : 'Sessie beëindigd';
        const sub = reasonVal === 'victory'
            ? 'GOEDGEKEURD! Je hebt alle 10 levels inclusief de 20 controle-dossiers uitgespeeld.'
            : reasonVal === 'time'
                ? 'Bekijk hieronder je nauwkeurigheid per dagboek.'
                : 'Je levens zijn op. Bekijk hieronder welke boekstukken extra aandacht vragen.';

        const lastName = DSort.loadLastName();
        const existingScores = DSort.loadScores()[G.mode] || [];

        showModal('end', `
            <div style="display:flex;align-items:center;gap:16px;margin-bottom:6px">
                ${reasonVal === 'victory' ? `<div style="flex-shrink:0">${Gfx.bossSvg('victory', 66)}</div>` : ''}
                <div>
                    <div class="eyebrow">${G.mode === 'race' ? 'Eindstand Tijdrace' : 'Eindstand Klassiek'}</div>
                    <h2>${title}</h2>
                    <p class="sublead">${sub}</p>
                </div>
            </div>

            <div class="kpi-strip">
                <div class="kpi-cell"><div class="kpi-label">Score</div><div class="kpi-value mono" style="color:var(--cat-verkoop)">${l.score}</div></div>
                <div class="kpi-cell"><div class="kpi-label">Goed</div><div class="kpi-value mono" style="color:var(--ok-emerald)">${l.correct}</div></div>
                <div class="kpi-cell"><div class="kpi-label">Fout</div><div class="kpi-value mono" style="color:var(--err-crimson)">${l.wrong}</div></div>
                <div class="kpi-cell"><div class="kpi-label">Goed %</div><div class="kpi-value mono">${acc}%</div></div>
                <div class="kpi-cell"><div class="kpi-label">Beste combo</div><div class="kpi-value mono" style="color:var(--warn-amber)">x${l.bestCombo}</div></div>
                <div class="kpi-cell"><div class="kpi-label">Level</div><div class="kpi-value mono">${reasonVal === 'victory' ? '10' : G.level}</div></div>
            </div>

            ${DSort.qualifies(G.mode, l.score) ? `
                <div id="hs-form" class="callout-warm" style="margin-bottom:14px">
                    <div style="font-weight:900;font-size:15px;display:flex;align-items:center;gap:7px">
                        ${Gfx.uiIconSvg('trophy', 18)}
                        <span>Nieuwe Top-10 Highscore! Vul je naam in:</span>
                    </div>
                    <div class="hs-form-row">
                        <input id="hs-name" type="text" maxlength="16" class="hs-input" value="${DSort.esc(lastName)}" placeholder="Jouw naam">
                        <button type="button" id="hs-save-btn" class="btn btn-dark" onclick="DSort.UI.saveHighscore()">Opslaan</button>
                    </div>
                </div>
            ` : ''}
            ${existingScores.length ? `<div id="end-podium-wrap">${podiumHtml(existingScores)}</div>` : ''}

            <div style="font-weight:900;font-size:15px;margin-bottom:6px">Resultaat per dagboek</div>
            <div class="ledger-bars">${summaryHtml(l)}</div>
            ${worstCatHtml(l)}
            ${mistakesHtml(l.mistakes)}

            <div class="grid-3" style="margin-top:18px">
                <button type="button" id="modal-primary-btn" class="btn btn-blue btn-lg" onclick="DSort.startGame('${G.mode}')">${Gfx.uiIconSvg('refresh', 18)}<span>Opnieuw</span></button>
                <button type="button" class="btn btn-light" onclick="DSort.UI.showHighscores('${G.mode}')">${Gfx.uiIconSvg('trophy', 18)}<span>Highscores</span></button>
                <button type="button" class="btn btn-light" onclick="DSort.UI.showMenu()">Hoofdmenu</button>
            </div>
        `);
    }

    function saveHighscore() {
        const G = DSort.G;
        const input = $('hs-name');
        if (!G || !input) return;
        const name = (input.value.trim() || 'Anoniem').slice(0, 16);
        DSort.saveLastName(name);
        const l = G.lanes[0];
        const tot = l.correct + l.wrong;
        const entry = {
            name,
            score: l.score,
            level: G.endReason === 'victory' ? 10 : G.level,
            acc: tot ? Math.round((l.correct / tot) * 100) : 0,
            date: new Date().toLocaleDateString('nl-NL'),
            win: G.endReason === 'victory'
        };
        const idx = DSort.addScore(G.mode, entry);
        DSort.Sound.powerUp();
        const oldPodium = $('end-podium-wrap');
        if (oldPodium) oldPodium.remove();
        const form = $('hs-form');
        if (form) {
            form.className = '';
            form.style.marginBottom = '14px';
            form.innerHTML = `<div class="callout-ok" style="font-weight:900;margin-bottom:12px">Opgeslagen! Je staat op plaats ${idx + 1}.</div>${scoreTable(G.mode, idx)}`;
        }
    }

    function showDuoEnd() {
        const G = DSort.G;
        if (!G || G.lanes.length < 2) return;
        const [a, b] = G.lanes;
        const winner = a.score === b.score ? null : (a.score > b.score ? a : b);
        const Gfx = DSort.Graphics;

        const renderTeamCol = (l, idx) => {
            const tot = l.correct + l.wrong;
            const acc = tot ? Math.round((l.correct / tot) * 100) : 0;
            const headBg = idx === 0
                ? 'linear-gradient(135deg,#1D4ED8,#1E3A8A)'
                : 'linear-gradient(135deg,#EA580C,#B45309)';
            const rankBadge = winner === l
                ? `${Gfx.uiIconSvg('medal-1', 18)} 1e`
                : winner === null
                    ? 'Gelijk'
                    : `${Gfx.uiIconSvg('medal-2', 18)} 2e`;

            return `<div class="studio-panel">
                <div class="duo-end-head" style="background:${headBg}">
                    <span>${DSort.esc(l.name)}</span>
                    <span style="display:inline-flex;align-items:center;gap:4px;font-size:12px">${rankBadge}</span>
                </div>
                <div style="display:flex;align-items:baseline;justify-content:space-between;margin:12px 0">
                    <div class="mono" style="font-size:2.4rem;font-weight:900;line-height:1">${l.score}</div>
                    <div class="mono" style="font-size:13px;font-weight:700;color:var(--ink-muted)">${l.correct} goed · ${l.wrong} fout · ${acc}% · combo x${l.bestCombo}</div>
                </div>
                <div class="ledger-bars" style="margin-bottom:0">${summaryHtml(l)}</div>
            </div>`;
        };

        showModal('duo-end', `
            <div class="eyebrow">Eindstand Duo-battle</div>
            <h2>${winner ? `${DSort.esc(winner.name)} wint de Duo-battle!` : 'Gelijkspel op het smartboard!'}</h2>
            <p class="sublead">Beide teams kregen exact dezelfde reeks boekstukken voorgeschoteld.</p>

            <div class="duo-end-grid">
                ${renderTeamCol(a, 0)}
                ${renderTeamCol(b, 1)}
            </div>

            ${mistakesHtml([...a.mistakes, ...b.mistakes], 6, 'Bespreek samen: deze documenten gingen mis')}

            <div class="grid-2" style="margin-top:18px">
                <button type="button" id="modal-primary-btn" class="btn btn-brand btn-lg" onclick="DSort.startGame('duo')">${Gfx.uiIconSvg('refresh', 18)}<span>Revanche!</span></button>
                <button type="button" class="btn btn-light" onclick="DSort.UI.showMenu()">Hoofdmenu</button>
            </div>
        `);
    }

    // -----------------------------------------------------------------
    //  5. Help, Spiekbriefje, Highscores & Teacher Settings
    // -----------------------------------------------------------------
    function showHelp() {
        const Gfx = DSort.Graphics;
        showModal('help', `
            <div class="eyebrow">Speluitleg &amp; Besturing</div>
            <h2 style="margin-bottom:14px">Hoe speel je Boekhoud Sorteerder PRO?</h2>

            <div class="grid-2" style="margin-bottom:14px">
                <div class="studio-panel">
                    <div style="font-weight:900;color:var(--cat-verkoop);margin-bottom:4px">1. Sleep of tik op een ordner</div>
                    <div style="font-size:13.5px;color:var(--ink-body);line-height:1.45">Sleep een vallend document rechtstreeks naar het juiste dagboek, óf tik onderaan op een ordner om het <b>onderste document</b> direct op te bergen.</div>
                </div>
                <div class="studio-panel">
                    <div style="font-weight:900;color:var(--warn-amber);margin-bottom:4px">2. Combo's &amp; Power-ups</div>
                    <div style="font-size:13.5px;color:var(--ink-body);line-height:1.45">Elke 4 goede boekingen op rij levert extra punten én een <b>power-up</b> op in je bureaulade onderaan.</div>
                </div>
                <div class="studio-panel">
                    <div style="font-weight:900;color:var(--ok-emerald);margin-bottom:4px">3. Hints &amp; Spiekbriefje</div>
                    <div style="font-size:13.5px;color:var(--ink-body);line-height:1.45">Twijfel je? Gebruik de <b>Hint</b>-knop zodat een spotlight de juiste ordner aanwijst. Elk nieuw level geeft +1 hint.</div>
                </div>
                <div class="studio-panel">
                    <div style="font-weight:900;color:var(--err-crimson);margin-bottom:4px">4. Leren van fouten</div>
                    <div style="font-size:13.5px;color:var(--ink-body);line-height:1.45">Bij een vergissing zie je direct een preview van het document en <b>waarom</b> het in een ander dagboek thuishoort.</div>
                </div>
            </div>

            <div style="font-weight:900;font-size:14px;margin-bottom:8px">Power-ups in de bureaulade</div>
            <div class="grid-2" style="margin-bottom:14px">
                ${DSort.POWERUPS.map(p => `
                    <div class="mistake-row" style="align-items:center;padding:8px 12px">
                        ${Gfx.powerupSvg(p.id, 30)}
                        <div>
                            <div style="font-weight:900;font-size:13.5px">${DSort.esc(p.label)}</div>
                            <div style="font-size:12px;color:var(--ink-muted)">${DSort.esc(p.tip)}</div>
                        </div>
                    </div>
                `).join('')}
            </div>

            <div class="callout-warm" style="font-size:12.5px;font-weight:700;margin-bottom:16px">
                Toetsenbord (Solo): <b>1–5</b> = power-up · <b>Alt+1..7</b> of <b>Q W E R T Y U</b> = direct naar map 1–7 · <b>← → ↓</b> = sturen &amp; laten zakken · <b>H</b> = hint · <b>P / Esc</b> = pauze · <b>F</b> = volledig scherm.
            </div>

            <button type="button" id="modal-primary-btn" class="btn btn-dark btn-block" onclick="DSort.UI.showMenu()">Terug naar hoofdmenu</button>
        `);
    }

    function showCheatSheet(back = 'menu') {
        const Gfx = DSort.Graphics;
        const backAction = back === 'pause'
            ? 'DSort.G.paused=false;DSort.UI.showPause()'
            : 'DSort.UI.showMenu()';

        showModal('cheat', `
            <div class="eyebrow">Naslagwerk Bedrijfsadministratie</div>
            <h2>Spiekbriefje dagboeken</h2>
            <p class="sublead" style="margin-bottom:14px">Overzicht van alle 7 bestemmingen op het administratiekantoor.</p>

            <div class="cheat-list" style="margin-bottom:16px">
                ${DSort.CATEGORIES.map(c => `
                    <div class="cheat-row" style="border-left:6px solid ${c.color}">
                        <div style="margin-top:2px">${Gfx.catSvg(c.id, 24)}</div>
                        <div style="flex:1">
                            <div style="font-weight:900;font-size:16px;color:${c.color}">${DSort.esc(c.label)}</div>
                            <div style="font-size:13.5px;color:var(--ink-body);margin:2px 0 6px">${DSort.esc(c.info)}</div>
                            <div class="doc-tag-list">
                                ${DSort.DOCS.filter(d => d.cat === c.id).map(d => `
                                    <span class="doc-tag">${DSort.esc(d.t)}${d.t === 'Bankafschrift' ? ': ' + DSort.esc(d.s.toLowerCase()) : ''}</span>
                                `).join('')}
                            </div>
                        </div>
                    </div>
                `).join('')}
            </div>

            <button type="button" id="modal-primary-btn" class="btn btn-dark btn-block" onclick="${backAction}">Terug</button>
        `);
    }

    function showHighscores(mode = 'classic') {
        const Gfx = DSort.Graphics;
        const tabBtn = (m, icon, label) => `<button type="button" id="scores-tab-${m}" class="btn ${m === mode ? 'btn-dark' : 'btn-light'}" style="flex:1" onclick="DSort.UI.showHighscores('${m}')">${Gfx.uiIconSvg(icon, 18)}<span>${label}</span></button>`;

        showModal('scores', `
            <div class="eyebrow">Ranglijst op dit apparaat</div>
            <h2 style="margin-bottom:14px">Highscores</h2>
            <div style="display:flex;gap:8px;margin-bottom:10px">
                ${tabBtn('classic', 'classic', 'Klassiek')}
                ${tabBtn('race', 'race', 'Tijdrace')}
            </div>
            ${scoreTable(mode)}
            <p style="font-size:12px;color:var(--ink-muted);margin:12px 0 16px">Scores worden lokaal in deze browser bewaard.</p>
            <button type="button" id="modal-primary-btn" class="btn btn-dark btn-block" onclick="DSort.UI.showMenu()">Terug naar hoofdmenu</button>
        `);
    }

    function showSettings() {
        const settings = DSort.settings || DSort.DEFAULT_SETTINGS;
        const Gfx = DSort.Graphics;
        const opt = (val, cur, label) => `<option value="${val}" ${String(val) === String(cur) ? 'selected' : ''}>${label}</option>`;

        showModal('settings', `
            <div class="eyebrow">Klaslokaal Configuratie</div>
            <h2>Docentinstellingen</h2>
            <p class="sublead" style="margin-bottom:14px">Pas het spel aan voor jouw lesgroep. Instellingen blijven bewaard in deze browser.</p>

            <div class="field" style="margin-bottom:12px">
                <label>Welke dagboeken doen mee? (minimaal 2)</label>
                <div id="set-cats" class="ledger-chip-grid">
                    ${DSort.CATEGORIES.map(c => `
                        <label class="ledger-chip">
                            <input type="checkbox" value="${c.id}" ${settings.cats.includes(c.id) ? 'checked' : ''}>
                            ${Gfx.catSvg(c.id, 18)}
                            <span style="color:${c.color}">${DSort.esc(c.label)}</span>
                        </label>
                    `).join('')}
                </div>
            </div>

            <div class="settings-grid">
                <div class="field">
                    <label for="set-level">Startlevel</label>
                    <select id="set-level">
                        ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => opt(n, settings.startLevel, `Level ${n} (${n <= 2 ? 'basis' : n <= 5 ? 'gevorderd' : 'lastig'})`)).join('')}
                    </select>
                </div>
                <div class="field">
                    <label for="set-speed">Valsnelheid</label>
                    <select id="set-speed">
                        ${opt(0.6, settings.speed, 'Heel rustig (0.6x)')}
                        ${opt(0.8, settings.speed, 'Rustig (0.8x)')}
                        ${opt(1, settings.speed, 'Normaal (1.0x)')}
                        ${opt(1.25, settings.speed, 'Snel (1.25x)')}
                        ${opt(1.5, settings.speed, 'Turbo (1.5x)')}
                    </select>
                </div>
                <div class="field">
                    <label for="set-lives">Levens (Klassiek)</label>
                    <select id="set-lives">
                        ${[1, 2, 3, 4, 5].map(n => opt(n, settings.lives, `${n} ${n === 1 ? 'leven' : 'levens'}`)).join('')}
                    </select>
                </div>
                <div class="field">
                    <label for="set-explain">Uitleg na een fout</label>
                    <select id="set-explain">
                        ${opt('pause', settings.explain, 'Pauze + uitgebreide uitleg')}
                        ${opt('short', settings.explain, 'Kort klembord in beeld')}
                        ${opt('off', settings.explain, 'Alleen korte melding')}
                    </select>
                </div>
                <div class="field">
                    <label for="set-race">Tijdrace-duur</label>
                    <select id="set-race">
                        ${[60, 90, 120, 180].map(n => opt(n, settings.raceTime, `${n} sec`)).join('')}
                    </select>
                </div>
                <div class="field">
                    <label for="set-duo">Duo-battle-duur</label>
                    <select id="set-duo">
                        ${[60, 120, 180, 300].map(n => opt(n, settings.duoTime, `${n} sec`)).join('')}
                    </select>
                </div>
                <div class="field">
                    <label for="set-team1">Naam Team 1</label>
                    <input type="text" id="set-team1" maxlength="16" value="${DSort.esc(settings.team1)}">
                </div>
                <div class="field">
                    <label for="set-team2">Naam Team 2</label>
                    <input type="text" id="set-team2" maxlength="16" value="${DSort.esc(settings.team2)}">
                </div>
                <div class="field">
                    <label>Extra opties</label>
                    <div class="stack-sm" style="gap:6px">
                        <label class="switch-row"><span>Geluidseffecten</span><input type="checkbox" id="set-sound" ${settings.sound ? 'checked' : ''}></label>
                        <label class="switch-row"><span>Power-ups actief</span><input type="checkbox" id="set-powerups" ${settings.powerups ? 'checked' : ''}></label>
                    </div>
                </div>
            </div>

            <p id="set-error" style="color:var(--err-crimson);font-weight:800;font-size:13px;min-height:18px;margin:4px 0 10px"></p>

            <div class="grid-2">
                <button type="button" id="settings-save-btn" class="btn btn-dark btn-lg" onclick="DSort.UI.saveSettingsForm()">${Gfx.uiIconSvg('save', 18)}<span>Opslaan</span></button>
                <button type="button" id="settings-cancel-btn" class="btn btn-light" onclick="DSort.UI.showMenu()">Annuleren</button>
                <button type="button" id="settings-reset-btn" class="btn btn-light" onclick="DSort.UI.resetDefaultSettings()">Standaardinstellingen</button>
                <button type="button" id="clear-hs" class="btn btn-danger-soft" onclick="DSort.UI.clearHighscores(this)">${Gfx.uiIconSvg('trash', 18)}<span>Highscores wissen</span></button>
            </div>
        `);
    }

    function saveSettingsForm() {
        const cats = [...document.querySelectorAll('#set-cats input:checked')].map(i => i.value);
        if (cats.length < 2) {
            if ($('set-error')) $('set-error').textContent = 'Kies minimaal 2 dagboeken.';
            return;
        }
        const updated = {
            ...DSort.settings,
            cats,
            startLevel: parseInt($('set-level').value, 10) || 1,
            speed: parseFloat($('set-speed').value) || 1,
            lives: parseInt($('set-lives').value, 10) || 3,
            explain: $('set-explain').value || 'pause',
            raceTime: parseInt($('set-race').value, 10) || 90,
            duoTime: parseInt($('set-duo').value, 10) || 120,
            team1: ($('set-team1').value.trim() || 'Team Blauw').slice(0, 16),
            team2: ($('set-team2').value.trim() || 'Team Oranje').slice(0, 16),
            sound: !!$('set-sound').checked,
            powerups: !!$('set-powerups').checked
        };
        DSort.saveSettings(updated);
        DSort.Sound.init();
        DSort.Sound.click();
        showMenu();
    }

    function resetDefaultSettings() {
        const fresh = { ...DSort.DEFAULT_SETTINGS, cats: DSort.DEFAULT_SETTINGS.cats.slice() };
        DSort.saveSettings(fresh);
        showSettings();
    }

    function clearHighscores(btn) {
        if (!btn) return;
        if (btn.dataset.confirm === '1') {
            DSort.saveScores({ classic: [], race: [] });
            btn.textContent = 'Highscores gewist';
            delete btn.dataset.confirm;
            return;
        }
        btn.dataset.confirm = '1';
        btn.textContent = 'Zeker weten? Tik nogmaals';
    }

    DSort.UI = {
        setupHud,
        updateHud,
        updateTimerHud,
        updatePowerUpBar,
        renderInventory,
        showPowerUpBanner,
        toast,
        clearTransientBanners,
        flashDamage,
        showModal,
        hideModal,
        showMenu,
        showPause,
        showExplain,
        showLevelUp,
        showBossIntro,
        showEnd,
        saveHighscore,
        showDuoEnd,
        showHelp,
        showCheatSheet,
        showHighscores,
        showSettings,
        saveSettingsForm,
        resetDefaultSettings,
        clearHighscores,
        updateSoundIcon,
        updateFullscreenIcon
    };
})();
