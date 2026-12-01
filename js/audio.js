// =====================================================================
//  BOEKHOUD SORTEERDER PRO — Procedural Web Audio Synthesizer (js/audio.js)
// =====================================================================
(function () {
    'use strict';
    const DSort = window.DSort = window.DSort || {};

    const Sound = {
        ctx: null,
        init() {
            if (!this.ctx) {
                try {
                    const Ctx = window.AudioContext || window.webkitAudioContext;
                    if (Ctx) this.ctx = new Ctx();
                } catch (e) {}
            }
            if (this.ctx && this.ctx.state === 'suspended') {
                try { this.ctx.resume(); } catch (e) {}
            }
        },
        tone(freq, dur = 0.12, type = 'sine', vol = 0.15, delay = 0, slideTo = null) {
            const cfg = DSort.settings || DSort.DEFAULT_SETTINGS;
            if (!cfg || !cfg.sound || !this.ctx) return;
            try {
                const t = this.ctx.currentTime + delay;
                const o = this.ctx.createOscillator();
                const g = this.ctx.createGain();
                o.type = type;
                o.frequency.setValueAtTime(freq, t);
                if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
                g.gain.setValueAtTime(0.0001, t);
                g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
                g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
                o.connect(g);
                g.connect(this.ctx.destination);
                o.start(t);
                o.stop(t + dur + 0.05);
            } catch (e) {}
        },
        correct(combo) {
            const b = 520 + Math.min(combo || 0, 12) * 25;
            this.tone(b, 0.09, 'triangle', 0.15);
            this.tone(b * 1.5, 0.12, 'triangle', 0.13, 0.07);
        },
        wrong() {
            this.tone(220, 0.25, 'sawtooth', 0.1, 0, 110);
            this.tone(160, 0.3, 'square', 0.05, 0.05, 90);
        },
        click() {
            this.tone(800, 0.05, 'square', 0.05);
        },
        levelUp() {
            [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.15, 'triangle', 0.14, i * 0.09));
        },
        powerUp() {
            [880, 1175, 1568].forEach((f, i) => this.tone(f, 0.1, 'sine', 0.12, i * 0.06));
        },
        boss() {
            [196, 185, 175, 165].forEach((f, i) => this.tone(f, 0.3, 'sawtooth', 0.08, i * 0.22));
        },
        victory() {
            [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone(f, 0.2, 'triangle', 0.15, i * 0.12));
        },
        tick() {
            this.tone(1000, 0.04, 'square', 0.04);
        },
        gameOver() {
            [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.13, i * 0.18));
        }
    };

    DSort.Sound = Sound;
})();
