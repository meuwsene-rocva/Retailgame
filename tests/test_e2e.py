# =====================================================================
#  Boekhoud Sorteerder PRO — Automated Playwright + Pillow E2E Suite
#  Covers F1–F14: Visual Craft, 8 Archetypes, 3 Modes, Drag+Tap, Boss,
#  Offline/file:// Parity, 7-Viewport Matrix, Reduced Motion & Idle rAF
# =====================================================================
import functools
import glob
import http.server
import io
import json
import pathlib
import re
import socketserver
import sys
import threading
import time

try:
    from PIL import Image
    from playwright.sync_api import sync_playwright
except ModuleNotFoundError:
    py_ver = f"{sys.version_info.major}.{sys.version_info.minor}"
    for sp in sorted(glob.glob(f"/opt/pyenv/versions/{py_ver}*/lib/python{py_ver}/site-packages"), reverse=True):
        if sp not in sys.path:
            sys.path.append(sp)
    from PIL import Image
    from playwright.sync_api import sync_playwright

import pytest


REPO_ROOT = pathlib.Path(__file__).resolve().parent.parent

# Regex matching raw color emoji codepoints (dingbats ✓ \u2713 / ✗ \u2717 / arrows → ↓ are permitted text glyphs)
RAW_EMOJI_RE = re.compile(
    "["
    "\U0001F300-\U0001FAFF"  # Misc Symbols/Pictographs, Emoticons, Transport, Supplemental
    "\U00002600-\U000026FF"  # Misc symbols (☀️, ⚙️, ⚠️, ⚡, etc.)
    "\U00002702-\U0000270D"  # ✅, ✉️, ✏️, etc.
    "\U00002728"             # ✨
    "\U0000274C"             # ❌
    "\U0000274E"             # ❎
    "\U00002753-\U00002757"  # ❓, ❗
    "\U00002764"             # ❤️
    "\U000023F0-\U000023FA"  # ⏱️, ⏸️
    "]"
)


class SubpathStaticHandler(http.server.SimpleHTTPRequestHandler):
    """Serves REPO_ROOT at both `/` and `/Retailgame/` (GitHub Pages subpath parity)."""

    def translate_path(self, path: str) -> str:
        if path == "/Retailgame":
            path = "/"
        elif path.startswith("/Retailgame/"):
            path = path[len("/Retailgame"):]
        return super().translate_path(path)

    def log_message(self, format: str, *args) -> None:
        pass


class ThreadedHTTPServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True


@pytest.fixture(scope="session")
def server_url():
    handler = functools.partial(SubpathStaticHandler, directory=str(REPO_ROOT))
    httpd = ThreadedHTTPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    yield f"http://127.0.0.1:{port}"
    httpd.shutdown()
    httpd.server_close()


@pytest.fixture(scope="session")
def browser():
    with sync_playwright() as pw:
        b = pw.chromium.launch(headless=True)
        yield b
        b.close()


@pytest.fixture()
def tracked_page(browser):
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    page = ctx.new_page()
    errors = []
    warnings = []

    def on_console(msg):
        if msg.type == "error":
            errors.append(msg.text)
        elif msg.type == "warning":
            warnings.append(msg.text)

    page.on("console", on_console)
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page._tracked_errors = errors
    page._tracked_warnings = warnings
    yield page
    assert errors == [], f"Unexpected console/page errors: {errors}"
    assert warnings == [], f"Unexpected console warnings: {warnings}"
    ctx.close()


def assert_no_raw_emojis(page, context_label: str):
    visible_text = page.evaluate("() => document.body.innerText || ''")
    found = RAW_EMOJI_RE.findall(visible_text)
    assert not found, f"Raw OS emojis {found} found in rendered UI ({context_label})"


def assert_max_two_modal_card_layers(page, context_label: str):
    depth = page.evaluate(
        """() => {
            const modal = document.getElementById('modal');
            if (!modal || getComputedStyle(modal).display === 'none') return 0;
            const cardCls = ['studio-panel', 'mode-card', 'kpi-cell', 'podium-step', 'mistake-row', 'cheat-row', 'compare-box', 'callout-warm', 'callout-ok', 'callout-err'];
            const isCard = el => cardCls.some(c => el.classList && el.classList.contains(c));
            let maxNested = 1; // #modal itself is layer 1
            modal.querySelectorAll('*').forEach(el => {
                if (!isCard(el)) return;
                let count = 1; // #modal
                let cur = el;
                while (cur && cur !== modal) {
                    if (isCard(cur)) count++;
                    cur = cur.parentElement;
                }
                if (count > maxNested) maxNested = count;
            });
            return maxNested;
        }"""
    )
    assert depth <= 2, f"Modal '{context_label}' exceeded 2 card elevation layers (depth={depth})"


# ---------------------------------------------------------------------
#  1. Design System, SEO, Subpath, Offline & file:// Parity (F1, F13)
# ---------------------------------------------------------------------
def test_design_system_seo_and_zero_tropes(tracked_page, server_url):
    # Load via /Retailgame/ subpath to verify GitHub Pages relative asset paths
    tracked_page.goto(f"{server_url}/Retailgame/", wait_until="networkidle")

    html_src = (REPO_ROOT / "index.html").read_text(encoding="utf-8")
    assert "cdn.tailwindcss.com" not in html_src

    # Verify zero forbidden ctx.shadowBlur or CSS gradient text keywords in source
    for js_name in ("renderer.js", "graphics.js"):
        src = (REPO_ROOT / "js" / js_name).read_text(encoding="utf-8")
        code_only = "\n".join(line.split("//")[0] for line in src.splitlines())
        assert "shadowBlur" not in code_only, f"Forbidden ctx.shadowBlur found in {js_name}"
    css_src = (REPO_ROOT / "css" / "styles.css").read_text(encoding="utf-8")
    assert "background-clip: text" not in css_src
    assert "-webkit-background-clip: text" not in css_src

    # SEO & semantic landmarks
    meta_desc = tracked_page.locator('meta[name="description"]').get_attribute("content")
    assert meta_desc and len(meta_desc) >= 50
    assert tracked_page.locator("h1").count() == 1
    assert tracked_page.locator("main#game-container").count() == 1
    assert tracked_page.locator("#modal").get_attribute("data-modal-kind") == "menu"

    # Hero illustration & mode cards present, zero raw emojis, max 2 card layers
    assert tracked_page.locator(".hero-illustration svg").count() == 1
    for mode in ("classic", "race", "duo"):
        assert tracked_page.locator(f'[data-mode="{mode}"]').is_visible()

    assert_no_raw_emojis(tracked_page, "Start Hero")
    assert_max_two_modal_card_layers(tracked_page, "menu")

    # Verify all secondary menu modals have zero raw emojis and <= 2 card layers
    for btn_id, kind in [
        ("#menu-help-btn", "help"),
        ("#menu-cheat-btn", "cheat"),
        ("#menu-scores-btn", "scores"),
        ("#menu-settings-btn", "settings"),
    ]:
        tracked_page.locator(btn_id).click()
        assert tracked_page.locator("#modal").get_attribute("data-modal-kind") == kind
        assert_no_raw_emojis(tracked_page, f"Modal {kind}")
        assert_max_two_modal_card_layers(tracked_page, kind)
        # Escape closes menu sub-modals back to menu!
        tracked_page.keyboard.press("Escape")
        assert tracked_page.locator("#modal").get_attribute("data-modal-kind") == "menu"


def test_offline_cdn_blocked_and_file_protocol_parity(browser, server_url):
    # A. Offline / blocked external HTTPS (simulates classroom Wi-Fi outage)
    ctx_off = browser.new_context(viewport={"width": 1280, "height": 800})
    page_off = ctx_off.new_page()
    errs = []
    page_off.on("pageerror", lambda e: errs.append(str(e)))
    page_off.route("https://**", lambda route: route.abort())

    page_off.goto(f"{server_url}/", wait_until="domcontentloaded")
    logo_box = page_off.locator(".hero-logo").bounding_box()
    assert logo_box is not None
    assert 48 <= logo_box["width"] <= 80 and 48 <= logo_box["height"] <= 80, f"Logo inflated offline: {logo_box}"

    grid_cols = page_off.evaluate("() => getComputedStyle(document.querySelector('.mode-grid')).gridTemplateColumns")
    assert len(grid_cols.split()) == 3, f"3-column mode grid collapsed offline: {grid_cols}"
    assert errs == []
    ctx_off.close()

    # B. Direct local file:// load parity (per README.md)
    ctx_file = browser.new_context(viewport={"width": 1280, "height": 800})
    page_file = ctx_file.new_page()
    file_errs = []
    page_file.on("pageerror", lambda e: file_errs.append(str(e)))
    page_file.route("https://**", lambda route: route.abort())

    file_uri = (REPO_ROOT / "index.html").resolve().as_uri()
    page_file.goto(file_uri, wait_until="domcontentloaded")
    assert page_file.locator("#modal").get_attribute("data-modal-kind") == "menu"
    page_file.locator('[data-mode="classic"]').click()
    page_file.wait_for_selector('#a11y-layer div[data-lane="0"][data-doc-target="true"]', state="attached", timeout=3000)

    shot = Image.open(io.BytesIO(page_file.screenshot()))
    assert shot.size == (1280, 800)
    assert file_errs == [], f"file:// raised errors: {file_errs}"
    ctx_file.close()


# ---------------------------------------------------------------------
#  2. Data Contract, 8 Document Archetypes & Zero Color Leak (F3, F13)
# ---------------------------------------------------------------------
def test_data_audio_contract_and_eight_archetypes_no_color_leak(tracked_page, server_url):
    tracked_page.goto(f"{server_url}/", wait_until="networkidle")

    report = tracked_page.evaluate(
        """() => {
            const D = window.DSort;
            // Test all 9 audio methods safely
            ['correct', 'wrong', 'click', 'levelUp', 'powerUp', 'boss', 'victory', 'tick', 'gameOver'].forEach(fn => {
                if (typeof D.Sound[fn] !== 'function') throw new Error('Missing Sound.' + fn);
                D.Sound[fn](2);
            });

            // Render sprites for all 8 archetypes and inspect pixel characteristics
            const archStats = {};
            for (const arch of D.ARCHETYPES) {
                const tpl = D.DOCS.find(d => d.archetype === arch);
                const sp = D.Graphics.getDocSprite(tpl, 140, 175, 2, false);
                const c = sp.getContext('2d');
                const img = c.getImageData(0, 0, sp.width, sp.height).data;
                let opaque = 0, edgeTransparent = 0;
                let rSum = 0, gSum = 0, bSum = 0;
                for (let i = 0; i < img.length; i += 4) {
                    if (img[i + 3] > 200) {
                        opaque++;
                        rSum += img[i]; gSum += img[i + 1]; bSum += img[i + 2];
                    }
                }
                // Check left margin alpha at x=12px (thermal-slip is narrower; journal-memo has punch holes)
                for (let y = 40; y < sp.height - 40; y++) {
                    const a = img[(y * sp.width + 12) * 4 + 3];
                    if (a < 30) edgeTransparent++;
                }
                archStats[arch] = {
                    w: sp.width,
                    h: sp.height,
                    opaque,
                    edgeTransparent,
                    meanRgb: [Math.round(rSum / opaque), Math.round(gSum / opaque), Math.round(bSum / opaque)]
                };
            }

            // Pedagogical check: Verkoopfactuur vs Inkoopfactuur header band color parity (zero category color leak!)
            const vTpl = D.DOCS.find(d => d.t === 'Verkoopfactuur');
            const iTpl = D.DOCS.find(d => d.t === 'Inkoopfactuur');
            const vSp = D.Graphics.getDocSprite(vTpl, 140, 175, 1, false).getContext('2d');
            const iSp = D.Graphics.getDocSprite(iTpl, 140, 175, 1, false).getContext('2d');
            const vHeaderPx = Array.from(vSp.getImageData(35, 14, 1, 1).data);
            const iHeaderPx = Array.from(iSp.getImageData(35, 14, 1, 1).data);

            const vcTpl = D.DOCS.find(d => d.t === 'Credit-verkoopfactuur');
            const icTpl = D.DOCS.find(d => d.t === 'Credit-inkoopfactuur');
            const vcHeaderPx = Array.from(D.Graphics.getDocSprite(vcTpl, 140, 175, 1, false).getContext('2d').getImageData(35, 14, 1, 1).data);
            const icHeaderPx = Array.from(D.Graphics.getDocSprite(icTpl, 140, 175, 1, false).getContext('2d').getImageData(35, 14, 1, 1).data);

            return {
                catCount: D.CATEGORIES.length,
                docCount: D.DOCS.length,
                powerupCount: D.POWERUPS.length,
                archCount: D.ARCHETYPES.length,
                memoriaalColor: D.catById('memoriaal').color,
                archStats,
                vHeaderPx,
                iHeaderPx,
                vcHeaderPx,
                icHeaderPx
            };
        }"""
    )

    assert report["catCount"] == 7
    assert report["docCount"] == 36
    assert report["powerupCount"] == 7
    assert report["archCount"] == 8
    assert report["memoriaalColor"] == "#3340AC"  # Deep Archival Indigo, not Tailwind purple

    # Every archetype sprite is 280x350 and substantially rendered
    for arch, st in report["archStats"].items():
        assert st["w"] == 280 and st["h"] == 350
        assert st["opaque"] > 45000, f"Archetype {arch} looks blank: {st}"

    # Thermal slip has transparent left/right side margins because it is a 0.84*w roll
    assert report["archStats"]["thermal-slip"]["edgeTransparent"] > 200
    assert report["archStats"]["invoice"]["edgeTransparent"] == 0

    # Zero color leak between Verkoop and Inkoop invoices & credit-notes!
    assert report["vHeaderPx"] == report["iHeaderPx"] == [38, 50, 68, 255]
    assert report["vcHeaderPx"] == report["icHeaderPx"]


# ---------------------------------------------------------------------
#  3. Tap, Drag-and-Drop, Keyboard, Hints, Power-Ups & Mistake Explain
# ---------------------------------------------------------------------
def test_classic_tap_drag_keyboard_hints_powerups_and_explain(tracked_page, server_url):
    tracked_page.goto(f"{server_url}/", wait_until="networkidle")
    tracked_page.locator('[data-mode="classic"]').click()
    assert tracked_page.locator("#modal").get_attribute("data-modal-kind") == "none"
    assert_no_raw_emojis(tracked_page, "Classic HUD")

    # Wait for first falling document in #a11y-layer
    doc_loc = tracked_page.locator('#a11y-layer div[data-lane="0"][data-doc-target="true"]')
    doc_loc.wait_for(state="attached", timeout=3000)

    # Bounded folder tap check: clicking below folder bottom on oak shelf flank must NOT sort
    shelf_click_noop = tracked_page.evaluate(
        """() => {
            const f0 = DSort.G.lanes[0].folders[0];
            return { x: Math.round(f0.x + 25), y: Math.round(f0.y + f0.h + 25), before: DSort.G.lanes[0].correct + DSort.G.lanes[0].wrong };
        }"""
    )
    tracked_page.mouse.click(shelf_click_noop["x"], shelf_click_noop["y"])
    after_noop = tracked_page.evaluate("() => DSort.G.lanes[0].correct + DSort.G.lanes[0].wrong")
    assert after_noop == shelf_click_noop["before"]

    # 1. Correct Tap-Sort via #a11y-layer folder button
    cat1 = doc_loc.get_attribute("data-doc-cat")
    tracked_page.locator(f'#a11y-layer button[data-lane="0"][data-folder="{cat1}"]').click()
    assert tracked_page.locator("#score").inner_text() == "10"
    assert "10%" in tracked_page.locator("#level-progress-fill").get_attribute("style")

    # 2. Spawn another doc and test real Pointer Drag-and-Drop into matching folder!
    tracked_page.evaluate("() => { if (!DSort.G.lanes[0].docs.length) DSort.spawnDoc(DSort.G.lanes[0]); DSort.G.lanes[0].docs[0].y = 160; DSort.Renderer.syncDomOverlay(DSort.G); }")
    doc_box = doc_loc.bounding_box()
    cat2 = doc_loc.get_attribute("data-doc-cat")
    folder_box = tracked_page.locator(f'#a11y-layer button[data-lane="0"][data-folder="{cat2}"]').bounding_box()

    tracked_page.mouse.move(doc_box["x"] + doc_box["width"] / 2, doc_box["y"] + doc_box["height"] / 2)
    tracked_page.mouse.down()
    # Hover over matching folder first -> folder mouth opens (openAmt > 0.3)
    tracked_page.mouse.move(folder_box["x"] + folder_box["width"] / 2, folder_box["y"] + 15, steps=6)
    tracked_page.wait_for_timeout(60)
    open_amt = tracked_page.evaluate(f"() => DSort.G.lanes[0].folders.find(f => f.cat.id === '{cat2}').openAmt")
    assert open_amt > 0.3, f"Hovered folder did not open on drag: {open_amt}"
    tracked_page.mouse.up()
    assert tracked_page.locator("#score").inner_text() == "20"

    # 3. Hint ('H' uppercase case-insensitivity), Pause ('P'), Fullscreen button, and Power-Up Cascade
    tracked_page.evaluate("() => { DSort.spawnDoc(DSort.G.lanes[0]); DSort.G.lanes[0].docs[0].y = 140; }")
    tracked_page.keyboard.press("H")
    hint_state = tracked_page.evaluate("() => ({ hints: DSort.G.hints, anyHint: DSort.G.lanes[0].folders.some(f => f.hint > 0) })")
    assert hint_state["hints"] == 0 and hint_state["anyHint"] is True

    # Test Pause via uppercase 'P' and resume
    tracked_page.keyboard.press("P")
    assert tracked_page.locator("#modal").get_attribute("data-modal-kind") == "pause"
    tracked_page.keyboard.press("p")
    assert tracked_page.locator("#modal").get_attribute("data-modal-kind") == "none"

    # Fullscreen button click (must handle headless rejection gracefully with zero errors)
    tracked_page.locator("#fullscreen-btn").click()

    # Seed timed buff + sorter in inventory and activate via keyboard '1' and '2'
    tracked_page.evaluate(
        """() => {
            DSort.G.inventory = [
                { ...DSort.POWERUPS.find(p => p.id === 'glasses') },
                { ...DSort.POWERUPS.find(p => p.id === 'sorter') }
            ];
            DSort.UI.renderInventory();
            while (DSort.G.lanes[0].docs.length < 3) {
                const d = DSort.spawnDoc(DSort.G.lanes[0]);
                d.y = 120 + DSort.G.lanes[0].docs.length * 20;
            }
        }"""
    )
    tracked_page.keyboard.press("1")
    assert tracked_page.locator('#power-up-active-list .buff-pill[data-buff="glasses"]').is_visible()
    before_correct = tracked_page.evaluate("() => DSort.G.lanes[0].correct")
    tracked_page.keyboard.press("1")
    after_correct = tracked_page.evaluate("() => DSort.G.lanes[0].correct")
    assert after_correct == before_correct + 3

    # 4. Mistake Explain Modal: tapped mistake ("Jij koos") vs auto-fall mistake ("Gevallen in")
    tracked_page.evaluate("() => { DSort.G.effects.star = 0; const d = DSort.spawnDoc(DSort.G.lanes[0]); d.y = 180; DSort.Renderer.syncDomOverlay(DSort.G); }")
    doc_cat = doc_loc.get_attribute("data-doc-cat")
    wrong_cat = "inkoop" if doc_cat != "inkoop" else "verkoop"
    tracked_page.locator(f'#a11y-layer button[data-lane="0"][data-folder="{wrong_cat}"]').click()

    assert tracked_page.locator("#modal").get_attribute("data-modal-kind") == "explain"
    assert tracked_page.locator(".explain-preview svg").count() == 1
    assert "Jij koos" in tracked_page.locator("#modal").inner_text()
    assert_no_raw_emojis(tracked_page, "Mistake Explain")
    assert_max_two_modal_card_layers(tracked_page, "explain")
    tracked_page.locator("#modal-primary-btn").click()

    # Simulate auto-fall wrong landing -> must show "Gevallen in"
    tracked_page.evaluate(
        """() => {
            const lane = DSort.G.lanes[0];
            const d = DSort.spawnDoc(lane);
            const wrongFolder = lane.folders.find(f => f.cat.id !== d.cat);
            d.x = wrongFolder.x + 10;
            d.y = wrongFolder.y - d.h + 5;
        }"""
    )
    tracked_page.wait_for_function("() => document.getElementById('modal').dataset.modalKind === 'explain'", timeout=2000)
    assert "Gevallen in" in tracked_page.locator("#modal").inner_text()


# ---------------------------------------------------------------------
#  4. Level 9 -> Level 10 Eindbaas 20-Dossier Victory & Highscores (F6, F11)
# ---------------------------------------------------------------------
def test_boss_level_10_victory_and_highscore_persistence(tracked_page, server_url):
    tracked_page.goto(f"{server_url}/", wait_until="networkidle")
    tracked_page.evaluate(
        """() => {
            localStorage.setItem('dsort-settings', JSON.stringify({ startLevel: 9, speed: 1.5, lives: 5 }));
            localStorage.removeItem('dsort-highscores');
        }"""
    )
    tracked_page.locator('[data-mode="classic"]').click()

    # Sort 10 docs at Level 9 to trigger Level 10 Eindbaas intro modal
    tracked_page.evaluate(
        """() => {
            const lane = DSort.G.lanes[0];
            for (let i = 0; i < 10; i++) {
                const d = DSort.spawnDoc(lane);
                DSort.resolve(lane, d, d.cat, false);
            }
        }"""
    )
    assert tracked_page.locator("#modal").get_attribute("data-modal-kind") == "boss"
    assert "AANKONDIGING ACCOUNTANTSCONTROLE" in tracked_page.locator("#modal").inner_text()
    assert_no_raw_emojis(tracked_page, "Boss Intro")
    tracked_page.locator("#modal-primary-btn").click()

    assert tracked_page.locator("#boss-bar").is_visible()
    assert tracked_page.locator("#boss-avatar svg").count() == 1

    # Spawn and sort all 20 boss audit dossiers
    tracked_page.evaluate(
        """() => {
            const lane = DSort.G.lanes[0];
            while (DSort.G.boss.toSpawn > 0) {
                DSort.spawnDoc(lane);
                DSort.G.boss.toSpawn--;
            }
            while (lane.docs.length > 0) {
                const d = lane.docs[0];
                if (!d.boss) throw new Error('Expected boss flag on Level 10 document');
                DSort.resolve(lane, d, d.cat, false);
            }
        }"""
    )

    assert tracked_page.locator("#modal").get_attribute("data-modal-kind") == "end"
    assert "Accountantscontrole doorstaan" in tracked_page.locator("#modal").inner_text()
    assert_no_raw_emojis(tracked_page, "Boss Victory End")
    assert_max_two_modal_card_layers(tracked_page, "end")

    # Save Highscore and verify localStorage schemas (dsort-highscores & dsort-lastname) + Top-3 Podium
    tracked_page.locator("#hs-name").fill("WestpoortPro")
    tracked_page.locator("#hs-save-btn").click()
    assert tracked_page.locator(".podium-row .podium-step.rank-1").is_visible()
    assert_max_two_modal_card_layers(tracked_page, "end-post-save")

    stored = tracked_page.evaluate(
        """() => ({
            lastName: localStorage.getItem('dsort-lastname'),
            scores: JSON.parse(localStorage.getItem('dsort-highscores') || '{}')
        })"""
    )
    assert stored["lastName"] == "WestpoortPro"
    assert len(stored["scores"]["classic"]) == 1
    assert stored["scores"]["classic"][0]["name"] == "WestpoortPro"
    assert stored["scores"]["classic"][0]["win"] is True
    assert stored["scores"]["classic"][0]["level"] == 10


# ---------------------------------------------------------------------
#  5. Tijdrace, Duo-Battle Arena, Lane Clamping & Teacher Settings (F10, F12)
# ---------------------------------------------------------------------
def test_duo_battle_shared_sequence_lane_clamping_and_settings(tracked_page, server_url):
    tracked_page.goto(f"{server_url}/", wait_until="networkidle")

    # Configure Teacher Settings via UI
    tracked_page.locator("#menu-settings-btn").click()
    assert tracked_page.locator("#modal").get_attribute("data-modal-kind") == "settings"

    # Uncheck all but 1 category -> must show validation error
    tracked_page.evaluate("() => document.querySelectorAll('#set-cats input').forEach((el, i) => { el.checked = i === 0; })")
    tracked_page.locator("#settings-save-btn").click()
    assert "minimaal 2" in tracked_page.locator("#set-error").inner_text()

    # Re-enable all categories, set custom team names, save
    tracked_page.evaluate("() => document.querySelectorAll('#set-cats input').forEach(el => { el.checked = true; })")
    tracked_page.locator("#set-team1").fill("Klas 1A")
    tracked_page.locator("#set-team2").fill("Klas 1B")
    tracked_page.locator("#settings-save-btn").click()
    assert tracked_page.locator("#modal").get_attribute("data-modal-kind") == "menu"

    # Start Duo-battle
    tracked_page.locator('[data-mode="duo"]').click()
    assert tracked_page.locator("#hud-duo").is_visible()
    assert tracked_page.locator("#duo-vs-badge").is_visible()
    assert tracked_page.locator("#duo-name-0").text_content() == "Klas 1A"
    assert tracked_page.locator("#duo-name-1").text_content() == "Klas 1B"
    assert not tracked_page.locator("#hint-btn").is_visible()

    # Spawn 1 doc per lane -> verify shared sequence parity & 'H' key strictly blocked in Duo!
    parity = tracked_page.evaluate(
        """() => {
            DSort.G.lanes.forEach(l => { l.docs = []; l.seq = 0; DSort.spawnDoc(l); l.docs[0].y = 180; });
            DSort.Renderer.syncDomOverlay(DSort.G);
            return {
                t0: DSort.G.lanes[0].docs[0].tpl.id,
                t1: DSort.G.lanes[1].docs[0].tpl.id,
                hintsBefore: DSort.G.hints
            };
        }"""
    )
    assert parity["t0"] == parity["t1"]

    tracked_page.keyboard.press("h")
    tracked_page.keyboard.press("H")
    hint_after = tracked_page.evaluate("() => ({ hints: DSort.G.hints, anyHint: DSort.G.lanes.some(l => l.folders.some(f => f.hint > 0)) })")
    assert hint_after["hints"] == parity["hintsBefore"] and hint_after["anyHint"] is False

    # Verify Lane 0 drag cannot cross into Lane 1 (clamped to lane 0 bounds!)
    doc0 = tracked_page.locator('#a11y-layer div[data-lane="0"][data-doc-target="true"]')
    b0 = doc0.bounding_box()
    tracked_page.mouse.move(b0["x"] + b0["width"] / 2, b0["y"] + b0["height"] / 2)
    tracked_page.mouse.down()
    tracked_page.mouse.move(1350, 220, steps=5)  # Far inside Lane 1!
    clamped_right = tracked_page.evaluate("() => DSort.G.lanes[0].docs[0].x + DSort.G.lanes[0].docs[0].w <= DSort.G.lanes[0].w")
    assert clamped_right is True
    tracked_page.mouse.up()

    # Sort Lane 0 doc via click -> Klas 1A takes lead ("Voorsprong" badge appears)
    cat0 = doc0.get_attribute("data-doc-cat")
    tracked_page.locator(f'#a11y-layer button[data-lane="0"][data-folder="{cat0}"]').click()
    assert tracked_page.locator("#duo-lead-0").is_visible()

    # Fast-forward Duo timer to 0 -> verify data-modal-kind="duo-end"
    tracked_page.evaluate("() => { DSort.G.timeLeft = 10; }")
    tracked_page.wait_for_function("() => document.getElementById('modal').dataset.modalKind === 'duo-end'", timeout=2000)
    assert "Klas 1A wint" in tracked_page.locator("#modal").inner_text()
    assert_no_raw_emojis(tracked_page, "Duo End")
    assert_max_two_modal_card_layers(tracked_page, "duo-end")


# ---------------------------------------------------------------------
#  6. Seven-Viewport Responsive Matrix, Reduced Motion & Idle rAF (F10, F14)
# ---------------------------------------------------------------------
@pytest.mark.parametrize(
    "vw,vh",
    [
        (3840, 2160),
        (1920, 1080),
        (1440, 900),
        (1366, 768),
        (1024, 650),
        (1024, 768),
        (768, 1024),
    ],
)
def test_seven_viewport_responsive_matrix(browser, server_url, vw, vh):
    ctx = browser.new_context(viewport={"width": vw, "height": vh})
    page = ctx.new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))
    page.goto(f"{server_url}/", wait_until="domcontentloaded")

    # Solo Classic metrics
    page.locator('[data-mode="classic"]').click()
    solo = page.evaluate(
        """() => {
            const cRect = document.getElementById('game-container').getBoundingClientRect();
            const topRect = document.getElementById('studio-topbar').getBoundingClientRect();
            const dockRect = document.getElementById('inventory-panel').getBoundingClientRect();
            const lane = DSort.G.lanes[0];
            const d = DSort.spawnDoc(lane);
            const f0 = lane.folders[0];
            return {
                cw: Math.round(cRect.width),
                ch: Math.round(cRect.height),
                cLeft: Math.round(cRect.left),
                topbarBottom: topRect.bottom,
                folderTop: f0.y,
                folderBottom: f0.y + f0.h,
                dockTop: dockRect.top,
                docW: d.w,
                docH: d.h,
                fw: f0.w
            };
        }"""
    )
    assert solo["cw"] == vw and solo["ch"] == vh and solo["cLeft"] == 0
    clear_fall = solo["folderTop"] - solo["topbarBottom"]
    assert clear_fall >= solo["docH"] * 2.8, f"Fall zone too short on {vw}x{vh}: {clear_fall} vs docH={solo['docH']}"
    if (vw, vh) == (1024, 650):
        assert clear_fall >= 420, f"LMS 650px embed fall zone < 420px: {clear_fall}"
    assert solo["folderBottom"] <= solo["dockTop"] + 2, f"Folders overlap dock on {vw}x{vh}: {solo}"
    assert solo["docW"] <= solo["fw"] * 0.90

    # Duo-battle 14-folder metrics
    page.evaluate("() => DSort.startGame('duo')")
    duo = page.evaluate(
        """() => {
            const lane0 = DSort.G.lanes[0];
            const lane1 = DSort.G.lanes[1];
            const d0 = DSort.spawnDoc(lane0);
            const f0 = lane0.folders[0];
            return {
                docW: d0.w,
                fw: f0.w,
                fs0: lane0.folderFontSize,
                fs1: lane1.folderFontSize,
                compact: lane0.compactFolders,
                rightEdge: lane1.x + lane1.w
            };
        }"""
    )
    assert duo["docW"] <= duo["fw"] * 0.90 + 0.01, f"Duo card overflows folder on {vw}x{vh}: {duo}"
    assert duo["fs0"] == duo["fs1"] and duo["fs0"] >= 7.5
    assert round(duo["rightEdge"]) == vw
    assert errs == []
    ctx.close()


def test_prefers_reduced_motion_and_idle_raf_throttling(browser, server_url):
    ctx = browser.new_context(viewport={"width": 1366, "height": 768}, reduced_motion="reduce")
    page = ctx.new_page()
    page.goto(f"{server_url}/", wait_until="networkidle")

    # 1. Idle rAF throttling on Start Menu (!G.running)
    page.wait_for_timeout(120)
    f_start = page.evaluate("() => DSort.G.frameCount")
    page.wait_for_timeout(320)
    f_end = page.evaluate("() => DSort.G.frameCount")
    assert f_end == f_start, f"rAF kept spinning while idle on menu: {f_start} -> {f_end}"

    # 2. Active rAF while playing + reduced motion suppression of shake/particles
    page.locator('[data-mode="classic"]').click()
    f_play0 = page.evaluate("() => DSort.G.frameCount")
    page.wait_for_timeout(280)
    f_play1 = page.evaluate("() => DSort.G.frameCount")
    assert f_play1 - f_play0 >= 6

    rm_state = page.evaluate(
        """() => {
            DSort.settings.explain = 'off';
            const lane = DSort.G.lanes[0];
            const d = DSort.spawnDoc(lane);
            const wrongCat = lane.folders.find(f => f.cat.id !== d.cat).cat.id;
            DSort.resolve(lane, d, wrongCat, false);
            return {
                reduced: DSort.reducedMotion(),
                shake: DSort.G.shake,
                particles: DSort.G.particles.length,
                transform: document.getElementById('game-container').style.transform
            };
        }"""
    )
    assert rm_state["reduced"] is True
    assert rm_state["shake"] == 0
    assert rm_state["particles"] == 0
    assert rm_state["transform"] == ""

    # 3. Idle rAF throttling when Paused once short stamps finish
    page.keyboard.press("p")
    page.wait_for_timeout(650)
    f_pause0 = page.evaluate("() => DSort.G.frameCount")
    page.wait_for_timeout(300)
    f_pause1 = page.evaluate("() => DSort.G.frameCount")
    assert f_pause1 == f_pause0, f"rAF kept spinning while paused: {f_pause0} -> {f_pause1}"
    ctx.close()


# ---------------------------------------------------------------------
#  7. Iteration 2 Regression Suite: Storage Security, Long-Press,
#     Duo Input Isolation, Compact HUD/Etiket Fit & Boss/Sprite Polish
# ---------------------------------------------------------------------
def test_storage_xss_null_entries_and_extreme_settings_sanitization(tracked_page, server_url):
    tracked_page.goto(f"{server_url}/", wait_until="networkidle")

    # A. Stored XSS payloads & [null] entries in dsort-highscores must never execute XSS or throw TypeError
    sec = tracked_page.evaluate(
        """() => {
            const xss = '<img src=x onerror="window.__xss=1">';
            localStorage.setItem('dsort-highscores', JSON.stringify({
                classic: [
                    null,
                    'invalid',
                    { name: 'NoScore' },
                    { name: xss, score: xss, level: xss, acc: xss, date: xss },
                    { name: xss, score: '140', level: xss, acc: xss, date: '1-12-2026', win: 1 }
                ],
                race: Array(10).fill(null)
            }));
            DSort.UI.showHighscores('classic');
            const classicImgs = document.querySelectorAll('#modal img').length;
            const classicKind = document.getElementById('modal').dataset.modalKind;

            // Also verify 10 nulls on game end (qualifies + showEnd) and addScore with string/XSS fields
            DSort.startGame('race');
            DSort.G.lanes[0].score = 50;
            DSort.G.lanes[0].correct = 5;
            DSort.endGame('time');
            const endKind = document.getElementById('modal').dataset.modalKind;
            DSort.addScore('race', { name: xss, score: '95', level: xss, acc: xss, date: xss });
            DSort.UI.showHighscores('race');
            const raceImgs = document.querySelectorAll('#modal img').length;

            return {
                classicKind,
                endKind,
                classicImgs,
                raceImgs,
                loadedClassic: DSort.loadScores().classic,
                loadedRace: DSort.loadScores().race,
                xssFlag: window.__xss
            };
        }"""
    )
    tracked_page.wait_for_timeout(80)
    assert tracked_page.evaluate("() => window.__xss") is None
    assert sec["classicKind"] == "scores"
    assert sec["endKind"] == "end"
    assert sec["classicImgs"] == 0 and sec["raceImgs"] == 0
    assert len(sec["loadedClassic"]) == 1
    assert sec["loadedClassic"][0]["score"] == 140
    assert sec["loadedClassic"][0]["level"] == 1
    assert sec["loadedClassic"][0]["acc"] == 0
    assert len(sec["loadedRace"]) == 1 and sec["loadedRace"][0]["score"] == 95

    # B. Extreme numeric values (1e309 / 0.0001 / fractional lives) & duplicate categories in dsort-settings
    cfg = tracked_page.evaluate(
        """() => {
            localStorage.setItem('dsort-settings', JSON.stringify({
                cats: ['verkoop', 'verkoop'],
                startLevel: 99,
                speed: 1e309,
                lives: 3.7,
                raceTime: 1e309,
                duoTime: 0.0001
            }));
            DSort.startGame('race');
            const s1 = { ...DSort.settings };
            const timerText = document.getElementById('timer').textContent;
            const activeCount = DSort.activeCats().length;

            // Fast-forward test settings (raceTime: 3, duoTime: 3) must remain supported
            localStorage.setItem('dsort-settings', JSON.stringify({ raceTime: 3, duoTime: 3 }));
            const sFast = DSort.loadSettings();
            DSort.UI.showMenu();
            return { s1, timerText, activeCount, sFast };
        }"""
    )
    assert cfg["activeCount"] == 7
    assert cfg["s1"]["startLevel"] == 9
    assert cfg["s1"]["speed"] == 1
    assert cfg["s1"]["lives"] == 4
    assert cfg["s1"]["raceTime"] == 90
    assert cfg["s1"]["duoTime"] == 1
    assert "Infinity" not in cfg["timerText"] and "NaN" not in cfg["timerText"]
    assert cfg["sFast"]["raceTime"] == 3 and cfg["sFast"]["duoTime"] == 3


def test_long_press_folder_sorts_single_doc_and_duo_input_isolation(tracked_page, server_url):
    tracked_page.goto(f"{server_url}/", wait_until="networkidle")

    # 1. Single >=320ms (380ms) press-and-hold on a folder with 2 active docs must sort strictly 1 doc!
    tracked_page.evaluate(
        """() => {
            localStorage.setItem('dsort-settings', JSON.stringify({ explain: 'off', lives: 3 }));
            DSort.startGame('classic');
            const lane = DSort.G.lanes[0];
            lane.docs = [];
            const tplV = DSort.DOCS.find(d => d.cat === 'verkoop');
            const tplI = DSort.DOCS.find(d => d.cat === 'inkoop');
            const d1 = DSort.spawnDoc(lane); d1.tpl = tplV; d1.cat = 'verkoop'; d1.y = 240; d1.speed = 0;
            const d2 = DSort.spawnDoc(lane); d2.tpl = tplI; d2.cat = 'inkoop'; d2.y = 140; d2.speed = 0;
            DSort.Renderer.syncDomOverlay(DSort.G);
        }"""
    )
    v_btn = tracked_page.locator('#a11y-layer button[data-lane="0"][data-folder="verkoop"]')
    vbox = v_btn.bounding_box()
    tracked_page.mouse.move(vbox["x"] + vbox["width"] / 2, vbox["y"] + vbox["height"] / 2)
    tracked_page.mouse.down()
    tracked_page.wait_for_timeout(380)
    tracked_page.mouse.up()

    after_hold = tracked_page.evaluate(
        """() => ({
            correct: DSort.G.lanes[0].correct,
            wrong: DSort.G.lanes[0].wrong,
            remaining: DSort.G.lanes[0].docs.length,
            lives: DSort.G.lanes[0].lives
        })"""
    )
    assert after_hold == {"correct": 1, "wrong": 0, "remaining": 1, "lives": 3}

    # Keyboard/programmatic activation (detail === 0) on .a11y-folder must still sort cleanly
    tracked_page.evaluate("() => document.querySelector('#a11y-layer button[data-lane=\"0\"][data-folder=\"inkoop\"]').click()")
    after_kbd = tracked_page.evaluate("() => ({ correct: DSort.G.lanes[0].correct, remaining: DSort.G.lanes[0].docs.length })")
    assert after_kbd == {"correct": 2, "remaining": 0}

    # 2. Duo-battle: ArrowLeft/ArrowRight/ArrowDown blocked + per-pointerId pointercancel isolation
    before_duo = tracked_page.evaluate(
        """() => {
            DSort.startGame('duo');
            DSort.G.lanes.forEach(l => {
                l.docs = [];
                const d = DSort.spawnDoc(l);
                d.y = 180;
                d.speed = 0;
            });
            DSort.Renderer.syncDomOverlay(DSort.G);
            return {
                x0: DSort.G.lanes[0].docs[0].x,
                y0: DSort.G.lanes[0].docs[0].y,
                x1: DSort.G.lanes[1].docs[0].x,
                y1: DSort.G.lanes[1].docs[0].y
            };
        }"""
    )
    tracked_page.keyboard.press("ArrowRight")
    tracked_page.keyboard.press("ArrowLeft")
    tracked_page.keyboard.press("ArrowDown")

    after_arrows = tracked_page.evaluate(
        """() => ({
            x0: DSort.G.lanes[0].docs[0].x,
            y0: DSort.G.lanes[0].docs[0].y,
            x1: DSort.G.lanes[1].docs[0].x,
            y1: DSort.G.lanes[1].docs[0].y
        })"""
    )
    assert after_arrows == before_duo

    cancel_iso = tracked_page.evaluate(
        """() => {
            const container = document.getElementById('game-container');
            const r = document.getElementById('gameCanvas').getBoundingClientRect();
            const d0 = DSort.G.lanes[0].docs[0];
            const d1 = DSort.G.lanes[1].docs[0];
            container.dispatchEvent(new PointerEvent('pointerdown', {
                bubbles: true, pointerId: 11, button: 0,
                clientX: r.left + d0.x + d0.w / 2, clientY: r.top + d0.y + d0.h / 2
            }));
            container.dispatchEvent(new PointerEvent('pointerdown', {
                bubbles: true, pointerId: 22, button: 0,
                clientX: r.left + d1.x + d1.w / 2, clientY: r.top + d1.y + d1.h / 2
            }));
            const bothActive = d0.dragging === true && d1.dragging === true;
            container.dispatchEvent(new PointerEvent('pointercancel', {
                bubbles: true, pointerId: 11
            }));
            const stateAfterCancel11 = {
                bothActive,
                d0Dragging: d0.dragging,
                d1Dragging: d1.dragging
            };
            container.dispatchEvent(new PointerEvent('pointercancel', {
                bubbles: true, pointerId: 22
            }));
            return stateAfterCancel11;
        }"""
    )
    assert cancel_iso == {"bothActive": True, "d0Dragging": False, "d1Dragging": True}


@pytest.mark.parametrize(
    "vw,vh",
    [
        (1366, 768),
        (1024, 650),
        (1024, 768),
        (800, 600),
        (768, 1024),
    ],
)
def test_hud_zero_horizontal_overlap_and_etiket_plate_fit_across_compact_viewports(browser, server_url, vw, vh):
    ctx = browser.new_context(viewport={"width": vw, "height": vh})
    page = ctx.new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))
    page.goto(f"{server_url}/", wait_until="networkidle")

    metrics = page.evaluate(
        """(vw) => {
            function measureTopbarOverlap() {
                const vis = el => el && getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().width > 0;
                const items = [
                    ...Array.from(document.querySelectorAll('#hud-single > *')).filter(vis),
                    ...Array.from(document.querySelectorAll('#hud-center > *')).filter(vis),
                    ...Array.from(document.querySelectorAll('#hud-right-game > *')).filter(vis)
                ].map(el => ({ id: el.id || el.className, r: el.getBoundingClientRect() }));

                let maxOverlap = 0;
                let outOfBounds = false;
                for (let i = 0; i < items.length; i++) {
                    if (items[i].r.left < -0.5 || items[i].r.right > vw + 0.5) outOfBounds = true;
                    for (let j = i + 1; j < items.length; j++) {
                        const a = items[i].r, b = items[j].r;
                        const xOverlap = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
                        const yOverlap = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
                        if (yOverlap > 2 && xOverlap > maxOverlap) {
                            maxOverlap = xOverlap;
                        }
                    }
                }
                return { maxOverlap: Number(maxOverlap.toFixed(2)), outOfBounds };
            }

            function measureMaxEtiketRatio() {
                const c = document.getElementById('gameCanvas').getContext('2d');
                const sans = "'Figtree', 'Segoe UI', system-ui, sans-serif";
                let maxRatio = 0;
                for (const lane of DSort.G.lanes) {
                    const fs = lane.folderFontSize;
                    const compact = !!lane.compactFolders;
                    c.font = `900 ${fs.toFixed(1)}px ${sans}`;
                    for (const f of lane.folders) {
                        const padX = Math.max(3, f.w * 0.045);
                        const bw = f.w - padX * 2;
                        const { plateW } = DSort.Renderer.getLabelPlateGeom(f.cat.id, f.x + padX, bw, compact);
                        const lbl = (compact ? f.cat.shortLabel : f.cat.label).toUpperCase();
                        const ratio = c.measureText(lbl).width / plateW;
                        if (ratio > maxRatio) maxRatio = ratio;
                    }
                }
                return Number(maxRatio.toFixed(4));
            }

            // 1. 5-life Classic Mode
            localStorage.setItem('dsort-settings', JSON.stringify({ lives: 5, startLevel: 5 }));
            DSort.startGame('classic');
            DSort.G.lanes[0].score = 9850;
            DSort.G.lanes[0].combo = 12;
            DSort.UI.updateHud();
            const classic5 = measureTopbarOverlap();
            const soloEtiketRatio = measureMaxEtiketRatio();

            // 2. 5-life Level 10 Boss Mode
            DSort.G.boss = { active: true, toSpawn: 12, total: 20 };
            DSort.UI.setupHud();
            DSort.UI.updateHud();
            const boss5 = measureTopbarOverlap();
            const levelPillHiddenInBoss = getComputedStyle(document.querySelector('#hud-single .level-pill')).display === 'none';

            // 3. 3-life Level 10 Boss Mode
            localStorage.setItem('dsort-settings', JSON.stringify({ lives: 3, startLevel: 9 }));
            DSort.startGame('classic');
            DSort.G.boss = { active: true, toSpawn: 15, total: 20 };
            DSort.UI.setupHud();
            DSort.UI.updateHud();
            const boss3 = measureTopbarOverlap();

            // 4. Duo 14-folder etiket ratio
            DSort.startGame('duo');
            const duoEtiketRatio = measureMaxEtiketRatio();

            return { classic5, boss5, boss3, levelPillHiddenInBoss, soloEtiketRatio, duoEtiketRatio };
        }""",
        vw,
    )
    assert metrics["classic5"] == {"maxOverlap": 0.0, "outOfBounds": False}, f"5-life Classic overlap on {vw}x{vh}: {metrics}"
    assert metrics["boss5"] == {"maxOverlap": 0.0, "outOfBounds": False}, f"5-life Boss overlap on {vw}x{vh}: {metrics}"
    assert metrics["boss3"] == {"maxOverlap": 0.0, "outOfBounds": False}, f"3-life Boss overlap on {vw}x{vh}: {metrics}"
    assert metrics["levelPillHiddenInBoss"] is True
    assert metrics["soloEtiketRatio"] <= 0.90, f"Solo etiket overflow on {vw}x{vh}: {metrics['soloEtiketRatio']}"
    assert metrics["duoEtiketRatio"] <= 0.90, f"Duo etiket overflow on {vw}x{vh}: {metrics['duoEtiketRatio']}"
    assert errs == []
    ctx.close()


def test_boss_leftover_doc_clear_hyphen_preview_and_transient_banner_cleanup(tracked_page, server_url):
    tracked_page.goto(f"{server_url}/", wait_until="networkidle")

    checks = tracked_page.evaluate(
        """() => {
            // 1. docPreviewSvg hyphen-aware splitting on Credit-verkoopfactuur & Credit-inkoopfactuur
            const d02 = DSort.DOCS.find(d => d.id === 'doc-02');
            const d07 = DSort.DOCS.find(d => d.id === 'doc-07');
            const svg02 = DSort.Graphics.docPreviewSvg(d02);
            const svg07 = DSort.Graphics.docPreviewSvg(d07);

            // 2. Boss Verkoop vs Inkoop outer-shell pixel parity (zero color leak even with CONTROLE band!)
            const vBoss = DSort.Graphics.getDocSprite(DSort.DOCS.find(d => d.id === 'doc-01'), 140, 175, 1, true).getContext('2d');
            const iBoss = DSort.Graphics.getDocSprite(DSort.DOCS.find(d => d.id === 'doc-06'), 140, 175, 1, true).getContext('2d');
            const vData = vBoss.getImageData(0, 0, 140, 175).data;
            const iData = iBoss.getImageData(0, 0, 140, 175).data;
            let bossTopOrFooterDiff = 0;
            for (let y = 0; y < 175; y++) {
                if (y >= 44 && y <= 134) continue; // Skip central Clue Window
                for (let x = 0; x < 140; x++) {
                    const k = (y * 140 + x) * 4;
                    if (vData[k] !== iData[k] || vData[k+1] !== iData[k+1] || vData[k+2] !== iData[k+2] || vData[k+3] !== iData[k+3]) {
                        bossTopOrFooterDiff++;
                    }
                }
            }

            // 3. Compact 47x58 Duo sprites: verify all 36 docs fit text cleanly and clip inside card edges
            let compactOuterEdgeLeak = 0;
            for (const doc of DSort.DOCS) {
                const sp = DSort.Graphics.getDocSprite(doc, 47, 58, 2, false);
                const data = sp.getContext('2d').getImageData(0, 0, sp.width, sp.height).data;
                for (let y = 0; y < sp.height; y++) {
                    if (data[(y * sp.width + 0) * 4 + 3] > 0) compactOuterEdgeLeak++;
                }
            }

            // 4. Leftover Level 9 docs cleared when startBoss() triggers + dynamic sorter count toast
            localStorage.setItem('dsort-settings', JSON.stringify({ startLevel: 9, lives: 5 }));
            DSort.startGame('classic');
            const lane = DSort.G.lanes[0];
            DSort.spawnDoc(lane);
            DSort.spawnDoc(lane); // 2 leftover Level 9 docs
            for (let i = 0; i < 10; i++) {
                const d = DSort.spawnDoc(lane);
                DSort.resolve(lane, d, d.cat, false);
            }
            const docsAtBossIntro = lane.docs.length;
            DSort.resume();
            const bossCountStart = document.getElementById('boss-count').textContent;
            const b1 = DSort.spawnDoc(lane);
            DSort.G.boss.toSpawn--;
            DSort.G.inventory = [{ ...DSort.POWERUPS.find(p => p.id === 'sorter') }];
            DSort.useInventoryItem(0);
            const sorterToast = document.getElementById('toast').textContent;
            const bossCountAfter1 = document.getElementById('boss-count').textContent;

            // 5. Stale #discovery-banner & #toast cleared on startGame('duo') and showMenu()
            DSort.UI.showPowerUpBanner(DSort.POWERUPS[0]);
            DSort.UI.toast('Test melding', 'power');
            const activeBefore = document.getElementById('discovery-banner').classList.contains('active')
                && document.getElementById('toast').classList.contains('visible');
            DSort.startGame('duo');
            const activeAfterDuoStart = document.getElementById('discovery-banner').classList.contains('active')
                || document.getElementById('toast').classList.contains('visible');
            DSort.UI.showPowerUpBanner(DSort.POWERUPS[1]);
            DSort.UI.showMenu();
            const activeAfterMenu = document.getElementById('discovery-banner').classList.contains('active');

            return {
                svg02,
                svg07,
                bossTopOrFooterDiff,
                compactOuterEdgeLeak,
                docsAtBossIntro,
                bossCountStart,
                sorterToast,
                bossCountAfter1,
                activeBefore,
                activeAfterDuoStart,
                activeAfterMenu
            };
        }"""
    )
    assert ">Credit-</tspan><tspan" in checks["svg02"] and ">verkoopfactuur</tspan>" in checks["svg02"]
    assert ">Credit-</tspan><tspan" in checks["svg07"] and ">inkoopfactuur</tspan>" in checks["svg07"]
    assert checks["bossTopOrFooterDiff"] == 0
    assert checks["compactOuterEdgeLeak"] == 0
    assert checks["docsAtBossIntro"] == 0
    assert checks["bossCountStart"] == "0/20"
    assert checks["sorterToast"] == "Sorteermachine: 1 geboekt!"
    assert checks["bossCountAfter1"] == "1/20"
    assert checks["activeBefore"] is True
    assert checks["activeAfterDuoStart"] is False
    assert checks["activeAfterMenu"] is False

