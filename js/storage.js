// =====================================================================
//  BOEKHOUD SORTEERDER PRO — Persistence & Sanitization (js/storage.js)
// =====================================================================
(function () {
    'use strict';
    const DSort = window.DSort = window.DSort || {};

    function loadSettings() {
        let s;
        try {
            s = { ...DSort.DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem('dsort-settings') || '{}') };
        } catch (e) {
            s = { ...DSort.DEFAULT_SETTINGS };
        }
        s.cats = Array.isArray(s.cats) ? s.cats.filter(id => DSort.catById(id)) : [];
        if (s.cats.length < 2) s.cats = DSort.DEFAULT_SETTINGS.cats.slice();
        s.startLevel = Math.max(1, Math.min(9, Number(s.startLevel) || 1));
        s.speed = Number(s.speed) > 0 ? Number(s.speed) : 1;
        s.lives = Math.max(1, Math.min(5, Number(s.lives) || 3));
        if (!['pause', 'short', 'off'].includes(s.explain)) s.explain = 'pause';
        s.raceTime = Number(s.raceTime) > 0 ? Number(s.raceTime) : 90;
        s.duoTime = Number(s.duoTime) > 0 ? Number(s.duoTime) : 120;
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

    function loadScores() {
        try {
            const s = JSON.parse(localStorage.getItem('dsort-highscores') || '{}');
            return {
                classic: Array.isArray(s.classic) ? s.classic : [],
                race: Array.isArray(s.race) ? s.race : []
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
        if (score <= 0 || (mode !== 'classic' && mode !== 'race')) return false;
        const list = loadScores()[mode];
        return list.length < 10 || score > list[list.length - 1].score;
    }

    function addScore(mode, entry) {
        const sc = loadScores();
        if (!sc[mode]) sc[mode] = [];
        sc[mode].push(entry);
        sc[mode].sort((a, b) => b.score - a.score);
        sc[mode] = sc[mode].slice(0, 10);
        saveScores(sc);
        return sc[mode].indexOf(entry);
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
