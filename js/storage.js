// =====================================================================
//  BOEKHOUD SORTEERDER PRO — Persistence & Sanitization (js/storage.js)
// =====================================================================
(function () {
    'use strict';
    const DSort = window.DSort = window.DSort || {};

    function loadSettings() {
        let s;
        try {
            const parsed = JSON.parse(localStorage.getItem('dsort-settings') || '{}');
            s = { ...DSort.DEFAULT_SETTINGS, ...(parsed && typeof parsed === 'object' ? parsed : {}) };
        } catch (e) {
            s = { ...DSort.DEFAULT_SETTINGS };
        }
        s.cats = Array.isArray(s.cats)
            ? [...new Set(s.cats.filter(id => DSort.catById(id)))]
            : [];
        if (s.cats.length < 2) s.cats = DSort.DEFAULT_SETTINGS.cats.slice();

        const startLvl = Number(s.startLevel);
        s.startLevel = (Number.isFinite(startLvl) && startLvl > 0)
            ? Math.max(1, Math.min(9, Math.round(startLvl)))
            : 1;

        const spd = Number(s.speed);
        s.speed = (Number.isFinite(spd) && spd > 0)
            ? Math.max(0.5, Math.min(2, spd))
            : 1;

        const lvs = Number(s.lives);
        s.lives = (Number.isFinite(lvs) && lvs > 0)
            ? Math.max(1, Math.min(5, Math.round(lvs)))
            : 3;

        if (!['pause', 'short', 'off'].includes(s.explain)) s.explain = 'pause';

        const rt = Number(s.raceTime);
        s.raceTime = (Number.isFinite(rt) && rt > 0)
            ? Math.max(1, Math.min(600, Math.round(rt)))
            : 90;

        const dt = Number(s.duoTime);
        s.duoTime = (Number.isFinite(dt) && dt > 0)
            ? Math.max(1, Math.min(600, Math.round(dt)))
            : 120;

        s.sound = s.sound !== false;
        s.powerups = s.powerups !== false;
        s.team1 = String(s.team1 || 'Team Blauw').trim().slice(0, 16) || 'Team Blauw';
        s.team2 = String(s.team2 || 'Team Oranje').trim().slice(0, 16) || 'Team Oranje';
        return s;
    }

    function saveSettings(s) {
        const target = s || DSort.settings || DSort.DEFAULT_SETTINGS;
        if (s) DSort.settings = s;
        try {
            localStorage.setItem('dsort-settings', JSON.stringify(target));
        } catch (e) {}
    }

    function activeCats(s) {
        const cur = s || DSort.settings || DSort.DEFAULT_SETTINGS;
        return DSort.CATEGORIES.filter(c => cur.cats.includes(c.id));
    }

    function normalizeScoreEntry(e) {
        if (!e || typeof e !== 'object') return null;
        const scNum = Number(e.score);
        if (!Number.isFinite(scNum)) return null;
        const lvlNum = Number(e.level);
        const accNum = Number(e.acc);
        return {
            name: String(e.name || 'Anoniem').slice(0, 16),
            score: Math.max(0, Math.floor(scNum || 0)),
            level: Math.max(1, Math.min(10, Math.floor(Number.isFinite(lvlNum) && lvlNum > 0 ? lvlNum : 1))),
            acc: Math.max(0, Math.min(100, Math.round(Number.isFinite(accNum) ? accNum : 0))),
            date: String(e.date || '').slice(0, 24),
            win: !!e.win
        };
    }

    function sanitizeScoreList(arr) {
        if (!Array.isArray(arr)) return [];
        return arr
            .filter(e => e && typeof e === 'object' && Number.isFinite(Number(e.score)))
            .map(normalizeScoreEntry)
            .filter(Boolean);
    }

    function loadScores() {
        try {
            const s = JSON.parse(localStorage.getItem('dsort-highscores') || '{}');
            if (!s || typeof s !== 'object') return { classic: [], race: [] };
            return {
                classic: sanitizeScoreList(s.classic),
                race: sanitizeScoreList(s.race)
            };
        } catch (e) {
            return { classic: [], race: [] };
        }
    }

    function saveScores(sc) {
        try {
            localStorage.setItem('dsort-highscores', JSON.stringify(sc));
        } catch (e) {}
    }

    function qualifies(mode, score) {
        const numScore = Number(score);
        if (!Number.isFinite(numScore) || numScore <= 0 || (mode !== 'classic' && mode !== 'race')) return false;
        const list = loadScores()[mode];
        return list.length < 10 || numScore > list[list.length - 1].score;
    }

    function addScore(mode, entry) {
        if (mode !== 'classic' && mode !== 'race') return -1;
        const raw = entry && typeof entry === 'object' ? entry : {};
        const scNum = Number(raw.score);
        const clean = normalizeScoreEntry({
            ...raw,
            score: Number.isFinite(scNum) ? scNum : 0
        });
        if (!clean) return -1;
        const sc = loadScores();
        if (!sc[mode]) sc[mode] = [];
        sc[mode].push(clean);
        sc[mode].sort((a, b) => b.score - a.score);
        sc[mode] = sc[mode].slice(0, 10);
        saveScores(sc);
        return sc[mode].indexOf(clean);
    }

    function loadLastName() {
        try {
            return localStorage.getItem('dsort-lastname') || '';
        } catch (e) {
            return '';
        }
    }

    function saveLastName(name) {
        try {
            localStorage.setItem('dsort-lastname', String(name || '').slice(0, 16));
        } catch (e) {}
    }

    const esc = str => String(str).replace(/[&<>"']/g, c => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[c]));

    DSort.loadSettings = loadSettings;
    DSort.saveSettings = saveSettings;
    DSort.activeCats = activeCats;
    DSort.loadScores = loadScores;
    DSort.saveScores = saveScores;
    DSort.qualifies = qualifies;
    DSort.addScore = addScore;
    DSort.loadLastName = loadLastName;
    DSort.saveLastName = saveLastName;
    DSort.esc = esc;
})();
