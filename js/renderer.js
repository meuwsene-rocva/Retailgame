// =====================================================================
//  BOEKHOUD SORTEERDER PRO — 2D Layered Studio Renderer (js/renderer.js)
//  Backdrop Cache · 2-Pass 3D Ordners & Prullenbak · Parabolic Flyers · VFX
// =====================================================================
(function () {
    'use strict';
    const DSort = window.DSort = window.DSort || {};

    let canvas = null;
    let ctx = null;
    let container = null;
    let a11yLayer = null;
    let W = 0, H = 0, DPR = 1;

    let backdropCanvas = null;
    let backdropKey = '';

    const folderNodes = new Map();
    const docNodes = new Map();

    function ensureRefs() {
        if (!canvas) {
            canvas = document.getElementById('gameCanvas');
            ctx = canvas ? canvas.getContext('2d') : null;
            container = document.getElementById('game-container');
            a11yLayer = document.getElementById('a11y-layer');
        }
        return !!ctx;
    }

    function getMetrics() {
        return { W, H, DPR, topbarH: getTopbarH() };
    }

    function getTopbarH() {
        if (W >= 2400) return 74;
        if (H <= 720) return 48;
        return 54;
    }

    function folderGeom(G, settings) {
        const mode = G ? G.mode : 'classic';
        const cfg = settings || DSort.settings || DSort.DEFAULT_SETTINGS;
        const hasDock = mode !== 'duo' && cfg.powerups;
        const dockReserve = hasDock ? (W >= 2400 ? 80 : H <= 720 ? 54 : 62) : (W >= 2400 ? 24 : 16);
        const fh = Math.round(Math.max(82, Math.min(W >= 2400 ? 176 : 126, H * 0.132)));
        return { top: Math.max(getTopbarH() + 140, H - dockReserve - fh), h: fh, dockReserve };
    }

    function docSizeForLane(lane, G, settings) {
        const g = folderGeom(G, settings);
        const clearFallH = Math.max(180, g.top - getTopbarH());
        const fw = lane && lane.folders && lane.folders[0] ? lane.folders[0].w : (lane ? lane.w / 7 : 140);
        const maxByFolder = fw * 0.88; // Strictly <= fw * 0.90 across all viewports (incl. 768x1024 Duo)
        const maxByHeight = (clearFallH / 3.05) / 1.24;
        const absCap = W >= 2400 ? 230 : 152;
        const w = Math.max(38, Math.floor(Math.min(absCap, maxByFolder, maxByHeight)));
        const h = Math.round(w * 1.24);
        return { w, h };
    }

    function getLabelPlateGeom(catId, bx, bw, compact) {
        if (catId === 'prullenbak') {
            const pw = Math.max(28, bw - (compact ? 10 : 18));
            return {
                plateX: bx + (bw - pw) / 2,
                plateW: pw,
                showSpine: false,
                spineOffset: 0
            };
        }
        const showSpine = bw >= 98 && !compact;
        const spineOffset = showSpine ? 14 : 0;
        const inset = compact ? 1.5 : 5;
        return {
            plateX: bx + spineOffset + inset,
            plateW: Math.max(26, bw - spineOffset - inset * 2),
            showSpine,
            spineOffset
        };
    }

    function layout(G, settings) {
        G = G || DSort.G;
        settings = settings || DSort.settings || DSort.DEFAULT_SETTINGS;
        if (!ensureRefs() || !G || !G.lanes) return;

        const n = G.lanes.length || 1;
        const cats = DSort.activeCats(settings);
        const g = folderGeom(G, settings);
        const railW = n === 2 ? 12 : 0;
        const sans = `'Figtree', 'Segoe UI', system-ui, sans-serif`;

        G.lanes.forEach((lane, i) => {
            if (n === 2) {
                lane.x = i === 0 ? 0 : (W + railW) / 2;
                lane.w = (W - railW) / 2;
            } else {
                lane.x = 0;
                lane.w = W;
            }
            const fw = lane.w / cats.length;
            const compact = fw < 108;
            lane.compactFolders = compact;

            const padX = Math.max(3, fw * 0.045);
            const bw = fw - padX * 2;

            // Compute uniform folder font size from actual narrowest etiket plateW across active categories
            let uniformFs = compact
                ? Math.max(7.6, Math.min(13, fw * 0.165))
                : Math.max(10.5, Math.min(W >= 2400 ? 21 : 15.5, fw * 0.115));

            cats.forEach(c => {
                const lbl = (compact ? c.shortLabel : c.label).toUpperCase();
                const { plateW } = getLabelPlateGeom(c.id, 0, bw, compact);
                const maxLabelW = Math.max(18, Math.min(plateW - 5, plateW * 0.88));
                ctx.font = `900 ${uniformFs.toFixed(1)}px ${sans}`;
                let tw = ctx.measureText(lbl).width;
                if (tw > maxLabelW) {
                    uniformFs = Math.max(7.5, Math.floor(uniformFs * (maxLabelW / tw) * 10) / 10);
                }
                while (uniformFs > 7.5) {
                    ctx.font = `900 ${uniformFs.toFixed(1)}px ${sans}`;
                    if (ctx.measureText(lbl).width <= maxLabelW) break;
                    uniformFs = Math.max(7.5, Math.round((uniformFs - 0.1) * 10) / 10);
                }
            });
            lane.folderFontSize = Number(uniformFs.toFixed(1));

            lane.folders = cats.map((c, j) => {
                const old = lane.folders ? lane.folders.find(f => f.cat.id === c.id) : null;
                return {
                    cat: c,
                    idx: j,
                    x: lane.x + j * fw,
                    y: g.top,
                    w: fw,
                    h: g.h,
                    flash: old ? old.flash : 0,
                    err: old ? old.err : 0,
                    hint: old ? old.hint : 0,
                    press: old ? old.press : 0,
                    openAmt: old ? old.openAmt : 0,
                    dragHover: false
                };
            });

            // Clamp any active falling documents after resize so none overflow lane or folders
            const sz = docSizeForLane(lane, G, settings);
            if (lane.docs) {
                lane.docs.forEach(d => {
                    d.w = sz.w;
                    d.h = sz.h;
                    d.x = Math.max(lane.x + 4, Math.min(lane.x + lane.w - d.w - 4, d.x));
                });
            }
        });

        backdropKey = '';
        syncDomOverlay(G);
    }

    function resize() {
        if (!ensureRefs()) return;
        DPR = Math.min(window.devicePixelRatio || 1, 2);
        W = container.clientWidth || window.innerWidth;
        H = container.clientHeight || window.innerHeight;
        canvas.width = Math.round(W * DPR);
        canvas.height = Math.round(H * DPR);
        canvas.style.width = W + 'px';
        canvas.style.height = H + 'px';
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

        if (DSort.Graphics) DSort.Graphics.clearSpriteCache();
        backdropKey = '';
        if (DSort.G) {
            layout(DSort.G, DSort.settings);
            if (DSort.wakeLoop) DSort.wakeLoop();
            else drawFrame(DSort.G, DSort.settings);
        }
    }

    // -----------------------------------------------------------------
    //  1. Offscreen Studio Backdrop Cache (Plaster Wall, Window Light,
    //     Lane Hairlines, 3D Oak Sorting Shelf & Contact Shadows)
    // -----------------------------------------------------------------
    function getBackdrop(G, settings) {
        const cats = DSort.activeCats(settings);
        const bossOn = !!(G && G.boss && G.boss.active);
        const mode = G ? G.mode : 'classic';
        const key = `${W}|${H}|${DPR}|${mode}|${cats.length}|${bossOn ? 1 : 0}|${settings && settings.powerups ? 1 : 0}`;
        if (backdropCanvas && backdropKey === key) return backdropCanvas;

        backdropCanvas = document.createElement('canvas');
        backdropCanvas.width = Math.max(1, Math.round(W * DPR));
        backdropCanvas.height = Math.max(1, Math.round(H * DPR));
        const b = backdropCanvas.getContext('2d');
        b.setTransform(DPR, 0, 0, DPR, 0, 0);

        // Warm sunlit plaster wall gradient (or warm crimson audit lighting in Level 10 Boss)
        const wallGrad = b.createLinearGradient(0, 0, 0, H);
        if (bossOn) {
            wallGrad.addColorStop(0, '#FBF0ED');
            wallGrad.addColorStop(0.65, '#EFE0DA');
            wallGrad.addColorStop(1, '#E3CECA');
        } else {
            wallGrad.addColorStop(0, '#FAF6EE');
            wallGrad.addColorStop(0.68, '#F2ECE0');
            wallGrad.addColorStop(1, '#EAE3D7');
        }
        b.fillStyle = wallGrad;
        b.fillRect(0, 0, W, H);

        // Soft diagonal architectural window light beam from top-left (3-4% contrast)
        const beamGrad = b.createLinearGradient(0, 0, W * 0.65, H * 0.75);
        beamGrad.addColorStop(0, 'rgba(255, 254, 250, 0.52)');
        beamGrad.addColorStop(1, 'rgba(255, 254, 250, 0)');
        b.fillStyle = beamGrad;
        b.beginPath();
        b.moveTo(0, 0);
        b.lineTo(W * 0.44, 0);
        b.lineTo(W * 0.76, H * 0.85);
        b.lineTo(W * 0.08, H * 0.85);
        b.closePath();
        b.fill();

        if (bossOn) {
            const auditWash = b.createLinearGradient(0, getTopbarH(), 0, getTopbarH() + 130);
            auditWash.addColorStop(0, 'rgba(216, 24, 53, 0.09)');
            auditWash.addColorStop(1, 'rgba(216, 24, 53, 0)');
            b.fillStyle = auditWash;
            b.fillRect(0, getTopbarH(), W, 130);
        }

        const g = folderGeom(G, settings);
        const shelfTop = g.top + g.h - 10;

        // Subtle Duo ambient studio tints
        if (mode === 'duo' && G.lanes.length === 2) {
            b.fillStyle = 'rgba(29, 78, 216, 0.025)';
            b.fillRect(0, 0, G.lanes[0].w, shelfTop);
            b.fillStyle = 'rgba(234, 88, 12, 0.025)';
            b.fillRect(G.lanes[1].x, 0, G.lanes[1].w, shelfTop);
        }

        // Subtle vertical sorting lane hairlines (NO horizontal lines / NO grid!)
        b.strokeStyle = 'rgba(110, 95, 78, 0.085)';
        b.lineWidth = 1;
        if (G && G.lanes) {
            G.lanes.forEach(lane => {
                for (let j = 1; j < lane.folders.length; j++) {
                    const lx = Math.round(lane.folders[j].x) + 0.5;
                    b.beginPath();
                    b.moveTo(lx, getTopbarH() + 6);
                    b.lineTo(lx, g.top + 8);
                    b.stroke();
                }
            });
        }

        // Grounded 3D Oak Sorting Shelf
        const lipY = g.top + g.h + 2;
        const lipH = 10;
        const oakPlane = b.createLinearGradient(0, shelfTop, 0, lipY);
        oakPlane.addColorStop(0, '#E4D4C0');
        oakPlane.addColorStop(1, '#D5C0A5');
        b.fillStyle = oakPlane;
        b.fillRect(0, shelfTop, W, lipY - shelfTop);

        b.fillStyle = '#EFE3D3';
        b.fillRect(0, lipY, W, 1.5);
        b.fillStyle = '#C1A383';
        b.fillRect(0, lipY + 1.5, W, lipH);

        const underGrad = b.createLinearGradient(0, lipY + lipH, 0, H);
        underGrad.addColorStop(0, '#967451');
        underGrad.addColorStop(1, '#7D5F40');
        b.fillStyle = underGrad;
        b.fillRect(0, lipY + lipH, W, Math.max(0, H - (lipY + lipH)));

        // Soft elliptical contact shadows beneath all folders/bins
        if (G && G.lanes) {
            G.lanes.forEach(lane => {
                lane.folders.forEach(f => {
                    b.fillStyle = 'rgba(24, 32, 44, 0.18)';
                    b.beginPath();
                    b.ellipse(f.x + f.w / 2, f.y + f.h - 1, f.w * 0.43, 5.5, 0, 0, Math.PI * 2);
                    b.fill();
                });
            });
        }

        // Physical Oak/Slate Center Divider Moulding Rail in Duo-battle
        if (mode === 'duo') {
            const rx = (W - 12) / 2;
            const railGrad = b.createLinearGradient(rx, 0, rx + 12, 0);
            railGrad.addColorStop(0, '#1B2432');
            railGrad.addColorStop(0.25, '#334155');
            railGrad.addColorStop(0.5, '#475569');
            railGrad.addColorStop(0.75, '#334155');
            railGrad.addColorStop(1, '#1B2432');
            b.fillStyle = railGrad;
            b.fillRect(rx, getTopbarH(), 12, H - getTopbarH());
        }

        backdropKey = key;
        return backdropCanvas;
    }

    // -----------------------------------------------------------------
    //  2. Two-Pass Layered 3D Ordners & Animated Prullenbak
    //     Pass 1: Back Cover + Staggered Tab + Throat + Progressive Papers
    // -----------------------------------------------------------------
    function folderTransform(ctx, f, reduced) {
        const flash = f.flash > 0;
        const err = f.err > 0;
        const press = f.press > 0;
        const cx = f.x + f.w / 2;
        const cy = f.y + f.h;
        let sx = 1, sy = 1, dx = 0;
        if (flash) {
            const p = Math.min(1, f.flash / 18);
            sx = 1 + 0.055 * p;
            sy = 1 - 0.05 * p;
        } else if (err) {
            const p = Math.min(1, f.err / 18);
            dx = reduced ? 0 : Math.sin(f.err * 1.4) * 4 * p;
            sx = 0.96;
            sy = 0.96;
        } else if (press) {
            sx = 0.96;
            sy = 0.95;
        }
        ctx.translate(cx + dx, cy);
        ctx.scale(sx, sy);
        ctx.translate(-cx, -cy);
    }

    function drawFoldersBack(lane, G, reduced) {
        lane.folders.forEach(f => {
            const padX = Math.max(3, f.w * 0.045);
            const bx = f.x + padX;
            const bw = f.w - padX * 2;
            const by = f.y;
            const bh = f.h;
            const open = f.openAmt || 0;

            // Warm overhead spotlight cone for Hint state (zero neon shadowBlur!)
            if (f.hint > 0) {
                const alpha = Math.min(1, f.hint / 25) * 0.34;
                const spot = ctx.createLinearGradient(0, by - 115, 0, by + bh);
                spot.addColorStop(0, 'rgba(250, 204, 21, 0)');
                spot.addColorStop(0.55, `rgba(250, 204, 21, ${alpha})`);
                spot.addColorStop(1, `rgba(250, 204, 21, ${alpha * 0.45})`);
                ctx.fillStyle = spot;
                ctx.beginPath();
                ctx.moveTo(bx + bw * 0.2, by - 115);
                ctx.lineTo(bx + bw * 0.8, by - 115);
                ctx.lineTo(bx + bw + 8, by + bh);
                ctx.lineTo(bx - 8, by + bh);
                ctx.closePath();
                ctx.fill();
            }

            ctx.save();
            folderTransform(ctx, f, reduced);

            if (f.cat.id === 'prullenbak') {
                // Prullenbak Rear Rim, Dark Interior & Progressive Crumpled Paper Balls (0..4)
                const topY = by + 16;
                ctx.fillStyle = '#24303D';
                ctx.beginPath();
                ctx.ellipse(bx + bw / 2, topY + 4, bw * 0.45, 7, 0, 0, Math.PI * 2);
                ctx.fill();

                const trashCount = Math.min(4, Math.ceil(((lane.stats.prullenbak && lane.stats.prullenbak.correct) || 0) / 2));
                const ballOffsets = [-0.24, 0.16, -0.05, 0.28];
                for (let k = 0; k < trashCount; k++) {
                    const px = bx + bw * (0.5 + ballOffsets[k]);
                    const py = topY + 2 - (k % 2) * 3;
                    const pr = Math.max(5, Math.min(10, bw * 0.095));
                    ctx.fillStyle = k % 2 === 0 ? '#FAF8F2' : '#E2E8F0';
                    ctx.strokeStyle = '#94A3B8';
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.moveTo(px - pr, py);
                    ctx.lineTo(px - pr * 0.4, py - pr * 0.9);
                    ctx.lineTo(px + pr * 0.6, py - pr * 0.75);
                    ctx.lineTo(px + pr, py + pr * 0.1);
                    ctx.lineTo(px + pr * 0.3, py + pr * 0.6);
                    ctx.closePath();
                    ctx.fill();
                    ctx.stroke();
                }

                // Hinged Pedal-Bin Swing Lid pivoting open (-26 deg * open) around left rim hinge
                ctx.save();
                ctx.translate(bx + bw * 0.06, topY + 1);
                ctx.rotate(-0.46 * Math.max(0.08, open));
                const lidW = bw * 0.88;
                ctx.fillStyle = '#647589';
                ctx.beginPath();
                ctx.roundRect(0, -5, lidW, 6.5, 3);
                ctx.fill();
                ctx.strokeStyle = '#33404F';
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.roundRect(lidW * 0.38, -9.5, lidW * 0.24, 4.5, 2);
                ctx.stroke();
                ctx.restore();
            } else {
                // Dutch Ring-Binder Ordner Back Cover & Staggered Index Tab
                const tabW = Math.min(bw * 0.48, 66);
                const tabSlot = f.idx % 3;
                const tabX = tabSlot === 0 ? bx + 4 : tabSlot === 1 ? bx + (bw - tabW) / 2 : bx + bw - tabW - 4;

                ctx.fillStyle = f.cat.dark;
                ctx.beginPath();
                ctx.roundRect(tabX, by, tabW, 18, 5);
                ctx.fill();
                // Ivory tab insert strip
                ctx.fillStyle = '#FCFBF7';
                ctx.fillRect(tabX + 4, by + 3, Math.max(8, tabW - 8), 5);

                // Back cover board
                ctx.fillStyle = f.cat.dark;
                ctx.beginPath();
                ctx.roundRect(bx, by + 10, bw, bh - 10, 8);
                ctx.fill();

                // Dark interior throat shadow
                ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
                ctx.beginPath();
                ctx.roundRect(bx + 3, by + 12, bw - 6, 22, 5);
                ctx.fill();

                // Progressive Paper Stack Fill (0..5 stepped sheets based on correct count)
                const correctN = (lane.stats[f.cat.id] && lane.stats[f.cat.id].correct) || 0;
                const sheets = Math.min(5, Math.ceil(correctN / 2));
                for (let s = sheets - 1; s >= 0; s--) {
                    const lift = s * 2.6 + open * 3;
                    const angle = ((s % 2 === 0 ? 1 : -1) * 0.018);
                    ctx.save();
                    ctx.translate(bx + bw / 2, by + 20 - lift);
                    ctx.rotate(angle);
                    ctx.fillStyle = '#FDFCF8';
                    ctx.strokeStyle = '#D5CFC4';
                    ctx.lineWidth = 0.9;
                    ctx.beginPath();
                    ctx.roundRect(-(bw - 14) / 2, -6, bw - 14, 18, 2);
                    ctx.fill();
                    ctx.stroke();
                    ctx.restore();
                }
            }

            ctx.restore();
        });
    }

    // -----------------------------------------------------------------
    //  Pass 2: Parabolic Paper-Tuck Flyers (Drawn BETWEEN Back & Front!)
    // -----------------------------------------------------------------
    function drawFlyers(G) {
        if (!G.flyers || !G.flyers.length) return;
        G.flyers.forEach(fl => {
            if (fl.delay > 0) return;
            const t = Math.max(0, Math.min(1, fl.t));
            const inv = 1 - t;
            // Quadratic Bezier arc rising gracefully then tucking down into folder throat
            const cx = (fl.x0 + fl.tx) * 0.5;
            const cy = Math.min(fl.y0, fl.ty) - 58;
            const px = inv * inv * fl.x0 + 2 * inv * t * cx + t * t * fl.tx;
            const py = inv * inv * fl.y0 + 2 * inv * t * cy + t * t * fl.ty;
            const scale = 1 - t * 0.58;
            const rot = (fl.rot0 || 0) * inv;

            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(rot);
            ctx.scale(scale, scale);
            ctx.globalAlpha = Math.max(0.25, 1 - t * 0.25);
            if (fl.sprite) {
                ctx.drawImage(fl.sprite, -fl.w / 2, -fl.h / 2, fl.w, fl.h);
            } else {
                ctx.fillStyle = '#FDFCF8';
                ctx.beginPath();
                ctx.roundRect(-fl.w / 2, -fl.h / 2, fl.w, fl.h, 6);
                ctx.fill();
            }
            ctx.restore();
        });
    }

    // -----------------------------------------------------------------
    //  Pass 3: Front Bookcloth Cover, Spine Grijpgat, Ivory Etiket & Bin Mesh
    // -----------------------------------------------------------------
    function drawFoldersFront(lane, G, reduced) {
        const sans = `'Figtree', 'Segoe UI', system-ui, sans-serif`;
        const fs = lane.folderFontSize || 13;
        const compact = !!lane.compactFolders;

        lane.folders.forEach(f => {
            const padX = Math.max(3, f.w * 0.045);
            const bx = f.x + padX;
            const bw = f.w - padX * 2;
            const by = f.y;
            const bh = f.h;
            const open = f.openAmt || 0;
            const isErr = f.err > 0;

            ctx.save();
            folderTransform(ctx, f, reduced);

            if (f.cat.id === 'prullenbak') {
                // Tapered Brushed-Steel Wire-Mesh Trapezoid Bin
                const topY = by + 18 + open * 3;
                const botY = by + bh;
                const topInset = bw * 0.04;
                const botInset = bw * 0.14;

                ctx.beginPath();
                ctx.moveTo(bx + topInset, topY);
                ctx.lineTo(bx + bw - topInset, topY);
                ctx.lineTo(bx + bw - botInset, botY);
                ctx.lineTo(bx + botInset, botY);
                ctx.closePath();

                const steelGrad = ctx.createLinearGradient(bx, topY, bx + bw, botY);
                steelGrad.addColorStop(0, isErr ? '#DC2626' : '#64768A');
                steelGrad.addColorStop(0.5, isErr ? '#B91C1C' : '#4A5B6E');
                steelGrad.addColorStop(1, isErr ? '#991B1B' : '#354353');
                ctx.fillStyle = steelGrad;
                ctx.fill();

                // Diagonal wire-mesh crosshatch band clipped inside trapezoid
                ctx.save();
                ctx.clip();
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.13)';
                ctx.lineWidth = 1;
                for (let d = -bh; d < bw + bh; d += 9) {
                    ctx.beginPath();
                    ctx.moveTo(bx + d, topY + 8);
                    ctx.lineTo(bx + d - bh * 0.6, botY - 6);
                    ctx.moveTo(bx + d, topY + 8);
                    ctx.lineTo(bx + d + bh * 0.6, botY - 6);
                    ctx.stroke();
                }
                ctx.restore();

                // Brushed top collar rim
                ctx.fillStyle = '#7C8EA3';
                ctx.beginPath();
                ctx.roundRect(bx + topInset - 2, topY - 3, bw - topInset * 2 + 4, 6, 3);
                ctx.fill();

                // Front Ivory Badge Plate on Bin
                const { plateX: px, plateW: pw } = getLabelPlateGeom('prullenbak', bx, bw, compact);
                const ph = Math.min(bh - 30, compact ? 48 : 54);
                const py = topY + (botY - topY - ph) * 0.48;

                ctx.fillStyle = '#FCFBF7';
                ctx.beginPath();
                ctx.roundRect(px, py, pw, ph, 6);
                ctx.fill();

                const lbl = (compact ? f.cat.shortLabel : f.cat.label).toUpperCase();
                DSort.Graphics.drawCatVector(ctx, 'prullenbak', px + pw / 2, py + ph * 0.34, Math.min(9.5, ph * 0.21), '#33404F');
                ctx.fillStyle = '#1B2432';
                ctx.font = `900 ${fs.toFixed(1)}px ${sans}`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(lbl, px + pw / 2, py + ph * 0.74);
            } else {
                // Front Bookcloth Cover (foreshortens & opens top mouth on hover/approach)
                const frontTop = by + 16 + open * 6.5;
                const flare = open * 3.2;
                const r = 8;

                ctx.beginPath();
                ctx.moveTo(bx - flare + r, frontTop);
                ctx.lineTo(bx + bw + flare - r, frontTop);
                ctx.quadraticCurveTo(bx + bw + flare, frontTop, bx + bw + flare * 0.5, frontTop + r);
                ctx.lineTo(bx + bw, by + bh - r);
                ctx.quadraticCurveTo(bx + bw, by + bh, bx + bw - r, by + bh);
                ctx.lineTo(bx + r, by + bh);
                ctx.quadraticCurveTo(bx, by + bh, bx, by + bh - r);
                ctx.lineTo(bx - flare * 0.5, frontTop + r);
                ctx.quadraticCurveTo(bx - flare, frontTop, bx - flare + r, frontTop);
                ctx.closePath();

                const clothGrad = ctx.createLinearGradient(0, frontTop, 0, by + bh);
                if (isErr) {
                    clothGrad.addColorStop(0, '#EF4444');
                    clothGrad.addColorStop(1, '#991B1B');
                } else {
                    clothGrad.addColorStop(0, f.cat.hi);
                    clothGrad.addColorStop(0.55, f.cat.color);
                    clothGrad.addColorStop(1, f.cat.dark);
                }
                ctx.fillStyle = clothGrad;
                ctx.fill();

                // Inner stitched bookcloth highlight
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
                ctx.lineWidth = 1;
                ctx.stroke();

                // Left Spine Crease & Silver Grijpgat Finger Eyelet (on wider folders)
                const { plateX, plateW, showSpine } = getLabelPlateGeom(f.cat.id, bx, bw, compact);
                if (showSpine) {
                    ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
                    ctx.lineWidth = 1.2;
                    ctx.beginPath();
                    ctx.moveTo(bx + 13, frontTop + 2);
                    ctx.lineTo(bx + 13, by + bh - 2);
                    ctx.stroke();

                    // Silver grijpgat eyelet near lower spine
                    const gx = bx + 7.2, gy = by + bh - 15;
                    ctx.fillStyle = '#E2E8F0';
                    ctx.beginPath();
                    ctx.arc(gx, gy, 4.2, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = '#1E293B';
                    ctx.beginPath();
                    ctx.arc(gx, gy, 2.3, 0, Math.PI * 2);
                    ctx.fill();
                }

                // Crisp Ivory Spine Etiket Label Plate + Custom Vector Emblem
                const frontH = by + bh - frontTop;
                const plateH = Math.min(frontH - 12, compact ? 50 : 56);
                const plateY = frontTop + (frontH - plateH) * 0.46;

                ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
                ctx.beginPath();
                ctx.roundRect(plateX, plateY + 1.5, plateW, plateH, 5);
                ctx.fill();

                ctx.fillStyle = '#FCFBF7';
                ctx.beginPath();
                ctx.roundRect(plateX, plateY, plateW, plateH, 5);
                ctx.fill();

                // Colored top accent bar inside ivory etiket
                ctx.fillStyle = f.cat.color;
                ctx.fillRect(plateX + 4, plateY + 3, plateW - 8, 2.5);

                const lbl = (compact ? f.cat.shortLabel : f.cat.label).toUpperCase();
                DSort.Graphics.drawCatVector(
                    ctx,
                    f.cat.id,
                    plateX + plateW / 2,
                    plateY + plateH * 0.37,
                    Math.min(9.5, plateH * 0.20),
                    f.cat.color
                );

                ctx.fillStyle = '#1B2432';
                ctx.font = `900 ${fs.toFixed(1)}px ${sans}`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(lbl, plateX + plateW / 2, plateY + plateH * 0.76);
            }

            ctx.restore();

            // Floating Bouncing HIERHEEN ↓ Badge on Hint Folder (Zero shadowBlur)
            if (f.hint > 0) {
                const bounce = reduced ? 0 : Math.sin(f.hint * 0.25) * 5;
                const badgeW = Math.min(Math.max(76, f.w * 0.84), 116);
                const badgeH = 24;
                const badgeX = f.x + (f.w - badgeW) / 2;
                const badgeY = f.y - 34 + bounce;

                ctx.save();
                ctx.fillStyle = '#1B2432';
                ctx.beginPath();
                ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 12);
                ctx.fill();
                ctx.fillStyle = '#FACC15';
                ctx.font = `900 11px ${sans}`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('HIERHEEN ↓', badgeX + badgeW / 2, badgeY + badgeH / 2 + 0.5);
                ctx.restore();
            }
        });
    }

    // -----------------------------------------------------------------
    //  3. Falling Documents, Focus Brackets, Buff Overlays & Ink Stamps
    // -----------------------------------------------------------------
    function drawFallingDoc(d, lane, G, isTarget) {
        const star = G.effects.star > 0;
        const glasses = G.effects.glasses > 0 || d.hinted;
        const magnet = G.effects.magnet > 0;
        const sans = `'Figtree', 'Segoe UI', system-ui, sans-serif`;

        // Magnet curved dashed trajectory guide line into matching folder
        if (magnet && !d.dragging) {
            const tf = lane.folders.find(fo => fo.cat.id === d.cat);
            if (tf) {
                ctx.save();
                ctx.strokeStyle = tf.cat.color;
                ctx.globalAlpha = 0.42;
                ctx.lineWidth = 2;
                ctx.setLineDash([6, 5]);
                ctx.beginPath();
                const sx = d.x + d.w / 2, sy = d.y + d.h * 0.85;
                const tx = tf.x + tf.w / 2, ty = tf.y + 12;
                ctx.moveTo(sx, sy);
                ctx.quadraticCurveTo(sx, (sy + ty) * 0.55, tx, ty);
                ctx.stroke();
                ctx.setLineDash([]);
                ctx.restore();
            }
        }

        const sprite = DSort.Graphics.getDocSprite(d.tpl, d.w, d.h, DPR, d.boss);

        ctx.save();
        ctx.translate(d.x + d.w / 2, d.y + d.h / 2);
        ctx.rotate(d.dragging ? d.rot * 0.25 : d.rot);
        if (d.dragging) ctx.scale(1.04, 1.04);

        ctx.drawImage(sprite, -d.w / 2, -d.h / 2, d.w, d.h);

        // Star Buff: Gold certificate shimmer frame + 4-point sparkles (no shadowBlur!)
        if (star) {
            ctx.strokeStyle = '#F59E0B';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.roundRect(-d.w / 2 + 1, -d.h / 2 + 1, d.w - 2, d.h - 2, 6);
            ctx.stroke();

            ctx.fillStyle = '#FACC15';
            [[-d.w * 0.42, -d.h * 0.42], [d.w * 0.42, rSpark(d)]].forEach(([sx, sy]) => {
                ctx.beginPath();
                ctx.moveTo(sx, sy - 5); ctx.lineTo(sx + 1.8, sy - 1.8);
                ctx.lineTo(sx + 5, sy); ctx.lineTo(sx + 1.8, sy + 1.8);
                ctx.lineTo(sx, sy + 5); ctx.lineTo(sx - 1.8, sy + 1.8);
                ctx.lineTo(sx - 5, sy); ctx.lineTo(sx - 1.8, sy - 1.8);
                ctx.closePath();
                ctx.fill();
            });
        }

        // Active targetDoc Focus Brackets + NU SORTEREN Tab when multiple docs are present
        if (isTarget && lane.docs.length > 1 && !d.dragging) {
            const L = -d.w / 2 - 4, T = -d.h / 2 - 4, R = d.w / 2 + 4, B = d.h / 2 + 4;
            const arm = Math.min(11, d.w * 0.14);
            ctx.strokeStyle = '#1B2432';
            ctx.lineWidth = 2.4;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(L, T + arm); ctx.lineTo(L, T); ctx.lineTo(L + arm, T);
            ctx.moveTo(R - arm, T); ctx.lineTo(R, T); ctx.lineTo(R, T + arm);
            ctx.moveTo(L, B - arm); ctx.lineTo(L, B); ctx.lineTo(L + arm, B);
            ctx.moveTo(R - arm, B); ctx.lineTo(R, B); ctx.lineTo(R, B - arm);
            ctx.stroke();

            if (d.w >= 86) {
                const tw = Math.min(d.w * 0.76, 86);
                ctx.fillStyle = '#1B2432';
                ctx.beginPath();
                ctx.roundRect(-tw / 2, B - 2, tw, 14, 4);
                ctx.fill();
                ctx.fillStyle = '#FFFFFF';
                ctx.font = `800 8.5px ${sans}`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('NU SORTEREN', 0, B + 5);
            }
        }

        // Glasses / Hinted Physical Top Paperclip Ledger Tag
        if (glasses) {
            const cat = DSort.catById(d.cat);
            if (cat) {
                ctx.font = `900 10.5px ${sans}`;
                const lbl = cat.label.toUpperCase();
                const tagW = Math.min(d.w + 8, ctx.measureText(lbl).width + 26);
                const tagH = 20;
                const tagX = -tagW / 2;
                const tagY = -d.h / 2 - tagH + 4;

                ctx.fillStyle = cat.color;
                ctx.beginPath();
                ctx.roundRect(tagX, tagY, tagW, tagH, 6);
                ctx.fill();

                // Silver paperclip wire loop clamping tag onto top edge of paper
                ctx.strokeStyle = '#E2E8F0';
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.roundRect(tagX + 6, tagY + 4, 6, 15, 3);
                ctx.stroke();

                ctx.fillStyle = '#FFFFFF';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(lbl, tagX + tagW / 2 + 4, tagY + tagH / 2 + 0.5);
            }
        }

        ctx.restore();
    }

    function rSpark(d) {
        return d.h * 0.32;
    }

    // Non-blocking Mistake Clipboard Card (in 'short' or Duo mode — left crimson strip, zero colored outline!)
    function drawShortMistakeCard(lane, G) {
        const c = lane.card;
        if (!c) return;
        const sans = `'Figtree', 'Segoe UI', system-ui, sans-serif`;
        const alpha = Math.min(1, c.t / 350);
        const w = Math.min(lane.w * 0.88, 430);
        const x = lane.x + (lane.w - w) / 2;
        const y = getTopbarH() + (G.mode === 'duo' ? 78 : 14);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = `600 12.5px ${sans}`;
        const whyLines = DSort.Graphics.wrapText(ctx, c.tpl.why, w - 34).slice(0, 3);
        const h = 68 + whyLines.length * 16;

        // Neutral elevation shadow
        ctx.fillStyle = 'rgba(20, 28, 40, 0.16)';
        ctx.beginPath();
        ctx.roundRect(x + 2, y + 4, w, h, 12);
        ctx.fill();

        ctx.fillStyle = '#FCFBF7';
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 12);
        ctx.fill();

        // Left crimson binding strip (6px)
        ctx.fillStyle = '#D31733';
        ctx.beginPath();
        ctx.roundRect(x, y, 7, h, 4);
        ctx.fill();

        const headFit = DSort.Graphics.fitTextBlock(ctx, `${c.tpl.t} — ${c.tpl.s}`, w - 30, 14, 10.5, 800, sans, 1);
        ctx.fillStyle = '#1B2432';
        ctx.font = `800 ${headFit.size}px ${sans}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(headFit.lines[0] || c.tpl.t, x + 17, y + 23);

        const verb = c.viaAutoFall ? 'Gevallen in' : 'Jij koos';
        const pre = `${verb}: ${c.chosen.label}   →   Juist: `;
        ctx.font = `700 12.5px ${sans}`;
        ctx.fillStyle = '#5F6F82';
        ctx.fillText(pre, x + 17, y + 43);
        const preW = ctx.measureText(pre).width;

        const okCat = DSort.catById(c.tpl.cat);
        if (okCat) {
            ctx.fillStyle = okCat.color;
            ctx.font = `900 12.5px ${sans}`;
            ctx.fillText(okCat.label.toUpperCase(), x + 17 + preW, y + 43);
        }

        ctx.fillStyle = '#384557';
        ctx.font = `600 12.5px ${sans}`;
        whyLines.forEach((ln, idx) => {
            ctx.fillText(ln, x + 17, y + 62 + idx * 16);
        });

        ctx.restore();
    }

    // Angled Rubber Ink-Stamp Pops (GEBOEKT, BEWAARD, WEG ERMEE, FOUT GEBOEKT)
    function drawStamps(G) {
        if (!G.stamps || !G.stamps.length) return;
        const mono = `'JetBrains Mono', ui-monospace, monospace`;
        G.stamps.forEach(st => {
            if (st.delay > 0) return;
            const p = Math.max(0, Math.min(1, st.life / st.max));
            const popScale = p > 0.8 ? 1 + (1 - p) * 0.9 : 1;
            ctx.save();
            ctx.translate(st.x, st.y);
            ctx.rotate(st.angle);
            ctx.scale(popScale, popScale);
            ctx.globalAlpha = Math.min(1, p * 1.4);

            ctx.font = `800 12px ${mono}`;
            const tw = ctx.measureText(st.text).width + 26;
            const th = 26;

            ctx.fillStyle = 'rgba(252, 251, 247, 0.92)';
            ctx.strokeStyle = st.color;
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.roundRect(-tw / 2, -th / 2, tw, th, 4);
            ctx.fill();
            ctx.stroke();

            // Vector check or cross mark inside stamp
            ctx.beginPath();
            const ix = -tw / 2 + 11;
            if (st.ok) {
                ctx.moveTo(ix - 4, 0.5);
                ctx.lineTo(ix - 1, 3.8);
                ctx.lineTo(ix + 4.5, -3.5);
            } else {
                ctx.moveTo(ix - 3.5, -3.5); ctx.lineTo(ix + 3.5, 3.5);
                ctx.moveTo(ix + 3.5, -3.5); ctx.lineTo(ix - 3.5, 3.5);
            }
            ctx.stroke();

            ctx.fillStyle = st.color;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(st.text, -tw / 2 + 20, 0.5);
            ctx.restore();
        });
    }

    // Freezer Corner Frost Vignette & Gentle Snow Motes
    function drawFreezerOverlay(G) {
        if (!G.effects || G.effects.freezer <= 0) return;
        const alpha = Math.min(0.28, (G.effects.freezer / 90) * 0.28);
        ctx.save();
        const topbarH = getTopbarH();
        const grad = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.32, W / 2, H / 2, Math.max(W, H) * 0.72);
        grad.addColorStop(0, 'rgba(186, 230, 253, 0)');
        grad.addColorStop(1, `rgba(56, 189, 248, ${alpha})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, topbarH, W, H - topbarH);

        // Subtle deterministic drifting snow motes
        ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
        const tick = (G.effects.freezer * 0.7) % 100;
        for (let i = 0; i < 10; i++) {
            const mx = ((i * 173 + tick * 2.2) % W);
            const my = topbarH + ((i * 97 + (480 - G.effects.freezer) * 1.1) % Math.max(80, H - topbarH));
            ctx.beginPath();
            ctx.arc(mx, my, 2.5 + (i % 2), 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    function drawFrame(G, settings) {
        G = G || DSort.G;
        settings = settings || DSort.settings || DSort.DEFAULT_SETTINGS;
        if (!ensureRefs() || !G || !W || !H) return;

        const reduced = DSort.reducedMotion ? DSort.reducedMotion() : false;
        const bg = getBackdrop(G, settings);
        ctx.drawImage(bg, 0, 0, W, H);

        drawFreezerOverlay(G);

        // Pass 1: Back of all folders/bins
        G.lanes.forEach(lane => drawFoldersBack(lane, G, reduced));

        // Pass 2: Parabolic paper-tuck flyers arcing INTO open folder throats
        drawFlyers(G);

        // Pass 3: Front bookcloth covers, spine grijpgat, etiket plates & wire-mesh Prullenbak
        G.lanes.forEach(lane => drawFoldersFront(lane, G, reduced));

        // Pass 4: Falling documents (drawn in spawn order, dragged doc on top)
        G.lanes.forEach(lane => {
            const tgt = DSort.targetDoc ? DSort.targetDoc(lane) : null;
            lane.docs.forEach(d => {
                if (!d.dragging) drawFallingDoc(d, lane, G, d === tgt);
            });
            lane.docs.forEach(d => {
                if (d.dragging) drawFallingDoc(d, lane, G, d === tgt);
            });
        });

        // Pass 5: Non-blocking short mistake clipboard cards
        G.lanes.forEach(lane => drawShortMistakeCard(lane, G));

        // Pass 6: Rubber ink stamps, shredded paper & celebration particles, score floats
        drawStamps(G);

        if (G.particles && G.particles.length) {
            G.particles.forEach(p => {
                ctx.save();
                ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 36));
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rot);
                ctx.fillStyle = p.color;
                if (p.shred) {
                    ctx.fillRect(-p.size * 0.9, -p.size * 0.22, p.size * 1.8, p.size * 0.44);
                } else {
                    ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
                }
                ctx.restore();
            });
        }

        if (G.floats && G.floats.length) {
            const mono = `'JetBrains Mono', ui-monospace, monospace`;
            G.floats.forEach(ft => {
                const a = Math.max(0, Math.min(1, ft.life / 45));
                ctx.save();
                ctx.fillStyle = `rgba(${ft.color}, ${a})`;
                ctx.font = `800 22px ${mono}`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(ft.text, ft.x, ft.y);
                ctx.restore();
            });
        }
    }

    // -----------------------------------------------------------------
    //  4. Synchronized Semantic DOM Overlay (#a11y-layer)
    //     Reuses keyed DOM nodes to prevent detachment during clicks!
    // -----------------------------------------------------------------
    function syncDomOverlay(G) {
        G = G || DSort.G;
        if (!ensureRefs() || !a11yLayer || !G) return;

        const activeFolderKeys = new Set();
        const activeDocKeys = new Set();

        (G.lanes || []).forEach(lane => {
            (lane.folders || []).forEach(f => {
                const key = `${lane.id}:${f.cat.id}`;
                activeFolderKeys.add(key);
                let btn = folderNodes.get(key);
                if (!btn) {
                    btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'a11y-folder';
                    btn.dataset.lane = String(lane.id);
                    btn.dataset.folder = f.cat.id;
                    btn.setAttribute('aria-label', `${f.cat.label}`);
                    folderNodes.set(key, btn);
                    a11yLayer.appendChild(btn);
                }
                const lx = Math.round(f.x) + 'px';
                const ly = Math.round(f.y) + 'px';
                const lw = Math.round(f.w) + 'px';
                const lh = Math.round(f.h) + 'px';
                if (btn.style.left !== lx) btn.style.left = lx;
                if (btn.style.top !== ly) btn.style.top = ly;
                if (btn.style.width !== lw) btn.style.width = lw;
                if (btn.style.height !== lh) btn.style.height = lh;
            });

            const tgt = DSort.targetDoc ? DSort.targetDoc(lane) : null;
            (lane.docs || []).forEach(d => {
                const key = String(d.uid);
                activeDocKeys.add(key);
                let marker = docNodes.get(key);
                if (!marker) {
                    marker = document.createElement('div');
                    marker.className = 'a11y-doc';
                    marker.dataset.lane = String(lane.id);
                    marker.dataset.docId = String(d.uid);
                    marker.dataset.docCat = d.cat;
                    marker.dataset.docArchetype = d.tpl.archetype || 'invoice';
                    marker.dataset.docTitle = d.tpl.t;
                    docNodes.set(key, marker);
                    a11yLayer.appendChild(marker);
                }
                const isTgt = d === tgt ? 'true' : 'false';
                if (marker.dataset.docTarget !== isTgt) marker.dataset.docTarget = isTgt;
                marker.style.left = Math.round(d.x) + 'px';
                marker.style.top = Math.round(d.y) + 'px';
                marker.style.width = Math.round(d.w) + 'px';
                marker.style.height = Math.round(d.h) + 'px';
            });
        });

        folderNodes.forEach((node, key) => {
            if (!activeFolderKeys.has(key)) {
                node.remove();
                folderNodes.delete(key);
            }
        });
        docNodes.forEach((node, key) => {
            if (!activeDocKeys.has(key)) {
                node.remove();
                docNodes.delete(key);
            }
        });
    }

    DSort.Renderer = {
        resize,
        layout,
        drawFrame,
        syncDomOverlay,
        getMetrics,
        folderGeom,
        docSizeForLane,
        getLabelPlateGeom
    };
})();
