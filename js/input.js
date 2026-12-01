// =====================================================================
//  BOEKHOUD SORTEERDER PRO — Multi-Touch Drag, Tap & Keyboard (js/input.js)
//  Map<pointerId, DragState> · Bounded Folder Tap · Fullscreen · Shortcuts
// =====================================================================
(function () {
    'use strict';
    const DSort = window.DSort = window.DSort || {};

    const activeDrags = new Map();
    let initialized = false;

    function clientToPlayfield(clientX, clientY) {
        const canvas = document.getElementById('gameCanvas');
        if (!canvas) return { x: clientX, y: clientY };
        const r = canvas.getBoundingClientRect();
        return {
            x: clientX - r.left,
            y: clientY - r.top
        };
    }

    function laneAtX(G, x) {
        if (!G || !G.lanes || !G.lanes.length) return null;
        if (G.lanes.length === 1) return G.lanes[0];
        const mid = DSort.Renderer.getMetrics().W / 2;
        return x < mid ? G.lanes[0] : G.lanes[1];
    }

    function folderAtPoint(lane, x, y, topAllowance = 24) {
        if (!lane || !lane.folders || !lane.folders.length) return null;
        const f0 = lane.folders[0];
        if (y < f0.y - topAllowance || y > f0.y + f0.h) return null;
        if (x < lane.x || x > lane.x + lane.w) return null;
        const idx = Math.max(0, Math.min(lane.folders.length - 1, Math.floor((x - lane.x) / f0.w)));
        return lane.folders[idx] || null;
    }

    function pickDocAtPoint(lane, x, y) {
        if (!lane || !lane.docs || !lane.docs.length) return null;
        const pad = 10;
        // Prefer lowest (closest-to-bottom) document when overlapping
        const sorted = lane.docs.slice().sort((a, b) => (b.y + b.h) - (a.y + a.h));
        for (const d of sorted) {
            if (d.dragging) continue;
            if (x >= d.x - pad && x <= d.x + d.w + pad && y >= d.y - pad && y <= d.y + d.h + pad) {
                return d;
            }
        }
        return null;
    }

    function clearDragHover(lane) {
        if (!lane || !lane.folders) return;
        lane.folders.forEach(f => { f.dragHover = false; });
        activeDrags.forEach(st => {
            if (st.lane === lane && st.hoverFolder) {
                st.hoverFolder.dragHover = true;
            }
        });
    }

    function cancelPointerDrag(pointerId) {
        const st = activeDrags.get(pointerId);
        if (!st) return;
        const container = document.getElementById('game-container');
        if (st.doc) st.doc.dragging = false;
        activeDrags.delete(pointerId);
        if (container && container.releasePointerCapture) {
            try { container.releasePointerCapture(pointerId); } catch (e) {}
        }
        clearDragHover(st.lane);
        if (DSort.G && DSort.Renderer && DSort.Renderer.syncDomOverlay) {
            DSort.Renderer.syncDomOverlay(DSort.G);
        }
        if (DSort.wakeLoop) DSort.wakeLoop();
    }

    function cancelActiveDrags(laneIdx) {
        const container = document.getElementById('game-container');
        activeDrags.forEach((st, pid) => {
            if (laneIdx === undefined || laneIdx === null || st.lane.id === laneIdx) {
                if (st.doc) st.doc.dragging = false;
                activeDrags.delete(pid);
                if (container && container.releasePointerCapture) {
                    try { container.releasePointerCapture(pid); } catch (e) {}
                }
                clearDragHover(st.lane);
            }
        });
        if (DSort.wakeLoop) DSort.wakeLoop();
    }

    function sortTargetIntoFolder(lane, folder) {
        if (!lane || !folder) return;
        folder.press = 9;
        if (DSort.wakeLoop) DSort.wakeLoop();
        const doc = DSort.targetDoc(lane);
        if (!doc) return;
        // Cancel any active drag if this doc was somehow grabbed
        activeDrags.forEach((st, pid) => {
            if (st.doc === doc) cancelPointerDrag(pid);
        });
        DSort.launchFlyer(doc, folder);
        DSort.resolve(lane, doc, folder.cat.id, false);
    }

    function onPointerDown(e) {
        const G = DSort.G;
        if (!G || !G.running || G.paused) return;
        if (e.button !== undefined && e.button !== 0) return;

        // Ignore clicks on HUD buttons, dock slots, or modals
        const targetEl = e.target;
        if (targetEl && targetEl.closest && (
            targetEl.closest('#studio-topbar') ||
            targetEl.closest('#inventory-panel') ||
            targetEl.closest('#modal-backdrop')
        )) {
            return;
        }

        DSort.Sound.init();
        const pt = clientToPlayfield(e.clientX, e.clientY);
        const lane = laneAtX(G, pt.x);
        if (!lane || !lane.folders.length) return;

        const folderTop = lane.folders[0].y;

        // 1. Check if pointer grabbed a falling document above the folder strip -> start Multi-Touch Drag!
        if (pt.y < folderTop) {
            const hitDoc = pickDocAtPoint(lane, pt.x, pt.y);
            if (hitDoc) {
                hitDoc.dragging = true;
                const dragState = {
                    pointerId: e.pointerId,
                    lane,
                    doc: hitDoc,
                    offsetX: pt.x - hitDoc.x,
                    offsetY: pt.y - hitDoc.y,
                    hoverFolder: null
                };
                activeDrags.set(e.pointerId, dragState);
                const container = document.getElementById('game-container');
                if (container && container.setPointerCapture) {
                    try { container.setPointerCapture(e.pointerId); } catch (err) {}
                }
                if (DSort.wakeLoop) DSort.wakeLoop();
                e.preventDefault();
                return;
            }
        }

        // 2. Bounded Tap-on-Folder: folder.y - 24 <= y <= folder.y + folder.h
        const tappedFolder = folderAtPoint(lane, pt.x, pt.y, 24);
        if (tappedFolder) {
            sortTargetIntoFolder(lane, tappedFolder);
            e.preventDefault();
        }
    }

    function onPointerMove(e) {
        const st = activeDrags.get(e.pointerId);
        if (!st) return;
        const G = DSort.G;
        if (!G || !G.running || G.paused || !st.lane.docs.includes(st.doc)) {
            cancelActiveDrags(st.lane.id);
            return;
        }

        const pt = clientToPlayfield(e.clientX, e.clientY);
        const { H, topbarH } = DSort.Renderer.getMetrics();
        const d = st.doc;
        const lane = st.lane;

        // Clamp strictly to this team's lane bounds (Duo multi-touch safe!)
        d.x = Math.max(lane.x + 4, Math.min(lane.x + lane.w - d.w - 4, pt.x - st.offsetX));
        d.y = Math.max(topbarH + 4, Math.min(H - d.h - 4, pt.y - st.offsetY));

        // Magnetic open choreography on hovered folder
        const f0 = lane.folders[0];
        let hovered = null;
        if (f0 && (d.y + d.h >= f0.y - 32 || pt.y >= f0.y - 24)) {
            const centerX = Math.max(lane.x + 1, Math.min(lane.x + lane.w - 1, d.x + d.w / 2));
            const idx = Math.max(0, Math.min(lane.folders.length - 1, Math.floor((centerX - lane.x) / f0.w)));
            hovered = lane.folders[idx] || null;
        }
        st.hoverFolder = hovered;
        clearDragHover(lane);
        DSort.Renderer.syncDomOverlay(G);
        if (DSort.wakeLoop) DSort.wakeLoop();
    }

    function onPointerUp(e) {
        const st = activeDrags.get(e.pointerId);
        if (!st) return;
        const container = document.getElementById('game-container');
        if (container && container.releasePointerCapture) {
            try { container.releasePointerCapture(e.pointerId); } catch (err) {}
        }
        activeDrags.delete(e.pointerId);

        const G = DSort.G;
        const { lane, doc } = st;
        if (doc) doc.dragging = false;
        clearDragHover(lane);

        if (!G || !G.running || G.paused || !lane.docs.includes(doc)) return;

        const pt = clientToPlayfield(e.clientX, e.clientY);
        const f0 = lane.folders[0];
        if (f0 && (doc.y + doc.h >= f0.y - 28 || pt.y >= f0.y - 24)) {
            const dropX = (pt.x >= lane.x && pt.x <= lane.x + lane.w && pt.y >= f0.y - 24)
                ? pt.x
                : (doc.x + doc.w / 2);
            const idx = Math.max(0, Math.min(lane.folders.length - 1, Math.floor((dropX - lane.x) / f0.w)));
            const folder = lane.folders[idx];
            if (folder) {
                folder.press = 9;
                DSort.launchFlyer(doc, folder);
                DSort.resolve(lane, doc, folder.cat.id, false);
                return;
            }
        } else if (f0) {
            // Released in mid-air above folders: ensure it stays above auto-fall line & resumes gravity
            doc.y = Math.min(doc.y, f0.y - doc.h - 6);
        }
        DSort.Renderer.syncDomOverlay(G);
        if (DSort.wakeLoop) DSort.wakeLoop();
    }

    function onA11yClick(e) {
        const btn = e.target && e.target.closest ? e.target.closest('button.a11y-folder') : null;
        if (!btn) return;
        // Physical mouse/touch/pen presses carry e.detail > 0 and are already handled by onPointerDown;
        // keyboard Enter/Space and programmatic .click() carry e.detail === 0.
        if (e.detail > 0) return;

        const G = DSort.G;
        if (!G || !G.running || G.paused) return;
        const laneIdx = parseInt(btn.dataset.lane, 10) || 0;
        const lane = G.lanes[laneIdx];
        if (!lane) return;
        const folder = lane.folders.find(f => f.cat.id === btn.dataset.folder);
        if (folder) {
            DSort.Sound.init();
            sortTargetIntoFolder(lane, folder);
        }
    }

    function toggleFullscreen() {
        const root = document.documentElement;
        try {
            if (!document.fullscreenElement && !document.webkitFullscreenElement) {
                const req = root.requestFullscreen || root.webkitRequestFullscreen;
                if (req) {
                    const p = req.call(root);
                    if (p && typeof p.catch === 'function') p.catch(() => {});
                }
            } else {
                const exit = document.exitFullscreen || document.webkitExitFullscreen;
                if (exit) {
                    const p = exit.call(document);
                    if (p && typeof p.catch === 'function') p.catch(() => {});
                }
            }
        } catch (e) {}
        if (DSort.UI && DSort.UI.updateFullscreenIcon) {
            setTimeout(() => DSort.UI.updateFullscreenIcon(), 60);
        }
    }

    function onKeyDown(e) {
        const tag = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : '';
        const inField = tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || (e.target && e.target.isContentEditable);
        if (inField && e.key !== 'Escape') return;

        const G = DSort.G;
        if (!G) return;
        const k = (e.key || '').toLowerCase();

        // Fullscreen shortcut: F (when not typing in input and no Ctrl/Meta)
        if (k === 'f' && !e.ctrlKey && !e.metaKey && !e.altKey && !inField) {
            e.preventDefault();
            toggleFullscreen();
            return;
        }

        // Escape: closes menu sub-modals when !G.running, or toggles pause / closes pause-cheat when G.running
        if (e.key === 'Escape') {
            if (!G.running) {
                if (['help', 'cheat', 'scores', 'settings'].includes(G.modalKind)) {
                    e.preventDefault();
                    DSort.UI.showMenu();
                }
                return;
            }
            e.preventDefault();
            if (G.modalKind === 'cheat') {
                G.paused = false;
                DSort.UI.showPause();
            } else if (G.paused && G.modalKind === 'pause') {
                DSort.resume();
            } else if (!G.paused) {
                DSort.UI.showPause();
            }
            return;
        }

        if (!G.running) return;

        // Case-insensitive P: pause / resume
        if (k === 'p' && !e.ctrlKey && !e.metaKey && !e.altKey) {
            e.preventDefault();
            if (G.paused && G.modalKind === 'pause') DSort.resume();
            else if (!G.paused) DSort.UI.showPause();
            return;
        }

        if (G.paused) return;

        // Case-insensitive H: Hint strictly blocked in Duo mode!
        if (k === 'h' && !e.ctrlKey && !e.metaKey && !e.altKey) {
            if (G.mode === 'duo') return;
            e.preventDefault();
            DSort.useHint();
            return;
        }

        // Solo-only shortcuts: 1-5 power-up slots, Alt+1..7 or Q W E R T Y U direct folder sort, Arrow keys
        if (G.mode !== 'duo') {
            // Alt+1..7 direct folder sort
            if (e.altKey && /^Digit[1-7]$/.test(e.code || '')) {
                const idx = parseInt(e.code.slice(5), 10) - 1;
                const lane = G.lanes[0];
                if (lane && lane.folders[idx]) {
                    e.preventDefault();
                    sortTargetIntoFolder(lane, lane.folders[idx]);
                }
                return;
            }

            // Q W E R T Y U direct folder sort (1..7)
            const qwertyIdx = ['q', 'w', 'e', 'r', 't', 'y', 'u'].indexOf(k);
            if (qwertyIdx !== -1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
                const lane = G.lanes[0];
                if (lane && lane.folders[qwertyIdx]) {
                    e.preventDefault();
                    sortTargetIntoFolder(lane, lane.folders[qwertyIdx]);
                }
                return;
            }

            // 1-5 inventory slots
            if (['1', '2', '3', '4', '5'].includes(e.key) && !e.altKey && !e.ctrlKey && !e.metaKey) {
                e.preventDefault();
                DSort.useInventoryItem(parseInt(e.key, 10) - 1);
                return;
            }

            const lane = G.lanes[0];
            const d = DSort.targetDoc(lane);
            if (!d) return;
            if (e.key === 'ArrowLeft') {
                e.preventDefault();
                d.x = Math.max(lane.x + 4, d.x - 60);
                DSort.Renderer.syncDomOverlay(G);
                if (DSort.wakeLoop) DSort.wakeLoop();
            } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                d.x = Math.min(lane.x + lane.w - d.w - 4, d.x + 60);
                DSort.Renderer.syncDomOverlay(G);
                if (DSort.wakeLoop) DSort.wakeLoop();
            } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                d.y += 150;
                DSort.Renderer.syncDomOverlay(G);
                if (DSort.wakeLoop) DSort.wakeLoop();
            }
        }
    }

    function init() {
        if (initialized) return;
        initialized = true;
        const container = document.getElementById('game-container');
        const a11y = document.getElementById('a11y-layer');
        if (container) {
            container.addEventListener('pointerdown', onPointerDown);
            container.addEventListener('pointermove', onPointerMove);
            container.addEventListener('pointerup', onPointerUp);
            container.addEventListener('pointercancel', e => cancelPointerDrag(e.pointerId));
        }
        if (a11y) {
            a11y.addEventListener('click', onA11yClick);
        }
        window.addEventListener('keydown', onKeyDown);
        document.addEventListener('fullscreenchange', () => {
            if (DSort.UI && DSort.UI.updateFullscreenIcon) DSort.UI.updateFullscreenIcon();
            DSort.Renderer.resize();
        });
    }

    DSort.Input = {
        init,
        toggleFullscreen,
        cancelActiveDrags
    };
})();
