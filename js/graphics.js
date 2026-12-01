// =====================================================================
//  BOEKHOUD SORTEERDER PRO — Vector Art & 8 Document Archetypes (js/graphics.js)
// =====================================================================
(function () {
    'use strict';
    const DSort = window.DSort = window.DSort || {};

    if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
        CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
            r = Math.min(typeof r === 'number' ? r : 0, w / 2, h / 2);
            this.moveTo(x + r, y);
            this.arcTo(x + w, y, x + w, y + h, r);
            this.arcTo(x + w, y + h, x, y + h, r);
            this.arcTo(x, y + h, x, y, r);
            this.arcTo(x, y, x + w, y, r);
            this.closePath();
        };
    }

    const spriteCache = new Map();
    function clearSpriteCache() {
        spriteCache.clear();
    }

    // -----------------------------------------------------------------
    //  1. Bespoke Category SVG & Canvas Vector Emblems (Zero OS Emojis)
    // -----------------------------------------------------------------
    function catSvg(catId, size = 22) {
        const c = DSort.catById(catId);
        const stroke = c ? c.color : '#1B2432';
        const paths = {
            verkoop: `<rect x="4" y="3" width="13" height="18" rx="2" fill="none" stroke="${stroke}" stroke-width="2"/><path d="M7 8h5M7 12h7M7 16h4" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round"/><path d="M14 9l6-6M15 3h5v5" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
            inkoop: `<path d="M4 8l8-4 8 4v9l-8 4-8-4V8z" fill="none" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/><path d="M4 8l8 4 8-4M12 12v9" stroke="${stroke}" stroke-width="1.8"/><path d="M19 3l-4 4M15 3v4h4" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
            kas: `<ellipse cx="10" cy="8" rx="6" ry="3" fill="none" stroke="${stroke}" stroke-width="2"/><path d="M4 8v4c0 1.7 2.7 3 6 3s6-1.3 6-3V8" fill="none" stroke="${stroke}" stroke-width="2"/><path d="M8 15v3c0 1.7 2.7 3 6 3s6-1.3 6-3v-5c0-1.4-2-2.6-4.6-2.9" fill="none" stroke="${stroke}" stroke-width="2"/>`,
            bank: `<path d="M3 9l9-5 9 5H3z" fill="none" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/><path d="M6 9v8M10 9v8M14 9v8M18 9v8M3 19h18" stroke="${stroke}" stroke-width="2" stroke-linecap="round"/>`,
            memoriaal: `<path d="M12 4v16M5 8h14" stroke="${stroke}" stroke-width="2" stroke-linecap="round"/><path d="M6 8l-2 6h4l-2-6zM18 8l-2 6h4l-2-6z" fill="none" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/><path d="M8 20h8" stroke="${stroke}" stroke-width="2" stroke-linecap="round"/>`,
            overige: `<rect x="5" y="5" width="14" height="16" rx="2" fill="none" stroke="${stroke}" stroke-width="2"/><path d="M9 3h6v4H9z" fill="none" stroke="${stroke}" stroke-width="1.8"/><path d="M8 11h8M8 15h6" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round"/>`,
            prullenbak: `<path d="M5 7h14M9 7V4h6v3M6 7l1.2 13h9.6L18 7" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 11v6M14 11v6" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round"/>`
        };
        return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${paths[catId] || paths.overige}</svg>`;
    }

    function drawCatVector(ctx, catId, cx, cy, r, color) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.strokeStyle = color || '#1B2432';
        ctx.fillStyle = color || '#1B2432';
        ctx.lineWidth = Math.max(1.5, r * 0.19);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        if (catId === 'verkoop') {
            ctx.beginPath();
            ctx.roundRect(-r * 0.72, -r * 0.78, r * 1.05, r * 1.56, r * 0.16);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(-r * 0.45, -r * 0.25); ctx.lineTo(r * 0.05, -r * 0.25);
            ctx.moveTo(-r * 0.45, r * 0.15); ctx.lineTo(r * 0.05, r * 0.15);
            ctx.moveTo(r * 0.12, -r * 0.12); ctx.lineTo(r * 0.78, -r * 0.78);
            ctx.moveTo(r * 0.35, -r * 0.78); ctx.lineTo(r * 0.78, -r * 0.78); ctx.lineTo(r * 0.78, -r * 0.35);
            ctx.stroke();
        } else if (catId === 'inkoop') {
            ctx.beginPath();
            ctx.moveTo(0, -r * 0.78);
            ctx.lineTo(r * 0.74, -r * 0.38);
            ctx.lineTo(r * 0.74, r * 0.42);
            ctx.lineTo(0, r * 0.82);
            ctx.lineTo(-r * 0.74, r * 0.42);
            ctx.lineTo(-r * 0.74, -r * 0.38);
            ctx.closePath();
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(-r * 0.74, -r * 0.38); ctx.lineTo(0, 0); ctx.lineTo(r * 0.74, -r * 0.38);
            ctx.moveTo(0, 0); ctx.lineTo(0, r * 0.82);
            ctx.stroke();
        } else if (catId === 'kas') {
            ctx.beginPath();
            ctx.ellipse(0, -r * 0.35, r * 0.66, r * 0.3, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(-r * 0.66, -r * 0.35);
            ctx.lineTo(-r * 0.66, r * 0.35);
            ctx.quadraticCurveTo(0, r * 0.78, r * 0.66, r * 0.35);
            ctx.lineTo(r * 0.66, -r * 0.35);
            ctx.moveTo(-r * 0.66, 0);
            ctx.quadraticCurveTo(0, r * 0.42, r * 0.66, 0);
            ctx.stroke();
        } else if (catId === 'bank') {
            ctx.beginPath();
            ctx.moveTo(-r * 0.82, -r * 0.22);
            ctx.lineTo(0, -r * 0.78);
            ctx.lineTo(r * 0.82, -r * 0.22);
            ctx.closePath();
            ctx.stroke();
            ctx.beginPath();
            [-0.52, -0.17, 0.17, 0.52].forEach(px => {
                ctx.moveTo(r * px, -r * 0.2);
                ctx.lineTo(r * px, r * 0.52);
            });
            ctx.moveTo(-r * 0.82, r * 0.58);
            ctx.lineTo(r * 0.82, r * 0.58);
            ctx.stroke();
        } else if (catId === 'memoriaal') {
            ctx.beginPath();
            ctx.moveTo(0, -r * 0.78); ctx.lineTo(0, r * 0.72);
            ctx.moveTo(-r * 0.45, r * 0.72); ctx.lineTo(r * 0.45, r * 0.72);
            ctx.moveTo(-r * 0.72, -r * 0.42); ctx.lineTo(r * 0.72, -r * 0.42);
            ctx.moveTo(-r * 0.58, -r * 0.42); ctx.lineTo(-r * 0.8, r * 0.16); ctx.lineTo(-r * 0.36, r * 0.16); ctx.closePath();
            ctx.moveTo(r * 0.58, -r * 0.42); ctx.lineTo(r * 0.36, r * 0.16); ctx.lineTo(r * 0.8, r * 0.16); ctx.closePath();
            ctx.stroke();
        } else if (catId === 'overige') {
            ctx.beginPath();
            ctx.roundRect(-r * 0.65, -r * 0.65, r * 1.3, r * 1.45, r * 0.16);
            ctx.stroke();
            ctx.beginPath();
            ctx.roundRect(-r * 0.32, -r * 0.84, r * 0.64, r * 0.34, r * 0.08);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(-r * 0.36, -r * 0.05); ctx.lineTo(r * 0.36, -r * 0.05);
            ctx.moveTo(-r * 0.36, r * 0.32); ctx.lineTo(r * 0.22, r * 0.32);
            ctx.stroke();
        } else {
            ctx.beginPath();
            ctx.moveTo(-r * 0.72, -r * 0.45); ctx.lineTo(r * 0.72, -r * 0.45);
            ctx.moveTo(-r * 0.28, -r * 0.45); ctx.lineTo(-r * 0.28, -r * 0.72); ctx.lineTo(r * 0.28, -r * 0.72); ctx.lineTo(r * 0.28, -r * 0.45);
            ctx.moveTo(-r * 0.56, -r * 0.45); ctx.lineTo(-r * 0.42, r * 0.74); ctx.lineTo(r * 0.42, r * 0.74); ctx.lineTo(r * 0.56, -r * 0.45);
            ctx.moveTo(-r * 0.16, -r * 0.12); ctx.lineTo(-r * 0.12, r * 0.44);
            ctx.moveTo(r * 0.16, -r * 0.12); ctx.lineTo(r * 0.12, r * 0.44);
            ctx.stroke();
        }
        ctx.restore();
    }

    // -----------------------------------------------------------------
    //  2. UI Control & Enamel Power-Up SVGs
    // -----------------------------------------------------------------
    function powerupSvg(id, size = 26) {
        const icons = {
            star: `<circle cx="16" cy="16" r="14" fill="#FEF3C7" stroke="#D97706" stroke-width="2"/><path d="M16 5.5l3.1 6.3 6.9 1-5 4.9 1.2 6.8L16 21.2 9.8 24.5 11 17.7 6 12.8l6.9-1L16 5.5z" fill="#F59E0B" stroke="#B45309" stroke-width="1.4" stroke-linejoin="round"/>`,
            glasses: `<circle cx="16" cy="16" r="14" fill="#E0F2FE" stroke="#0284C7" stroke-width="2"/><circle cx="10.5" cy="16.5" r="4.2" fill="#FFFFFF" stroke="#0369A1" stroke-width="2"/><circle cx="21.5" cy="16.5" r="4.2" fill="#FFFFFF" stroke="#0369A1" stroke-width="2"/><path d="M14.7 16h2.6M6.3 16l-1.5-2M25.7 16l1.5-2" stroke="#0369A1" stroke-width="2" stroke-linecap="round"/>`,
            freezer: `<circle cx="16" cy="16" r="14" fill="#ECFEFF" stroke="#0891B2" stroke-width="2"/><path d="M16 6v20M7.3 11l17.4 10M24.7 11L7.3 21" stroke="#0E7490" stroke-width="2" stroke-linecap="round"/><circle cx="16" cy="16" r="2.5" fill="#06B6D4"/>`,
            magnet: `<circle cx="16" cy="16" r="14" fill="#FEE2E2" stroke="#DC2626" stroke-width="2"/><path d="M10 9v6a6 6 0 0012 0V9" fill="none" stroke="#DC2626" stroke-width="4" stroke-linecap="butt"/><path d="M8 9h4v3H8zM20 9h4v3h-4z" fill="#CBD5E1" stroke="#475569" stroke-width="1"/>`,
            life: `<circle cx="16" cy="16" r="14" fill="#FFE4E6" stroke="#E11D48" stroke-width="2"/><path d="M16 23.8s-7.5-4.6-7.5-9.8a4.3 4.3 0 017.5-2.8 4.3 4.3 0 017.5 2.8c0 5.2-7.5 9.8-7.5 9.8z" fill="#E11D48"/>`,
            hint: `<circle cx="16" cy="16" r="14" fill="#FEF9C3" stroke="#CA8A04" stroke-width="2"/><path d="M16 7a6 6 0 00-3.6 10.8c.6.5 1.1 1.3 1.1 2.2h5c0-.9.5-1.7 1.1-2.2A6 6 0 0016 7z" fill="#FACC15" stroke="#A16207" stroke-width="1.6"/><path d="M13.8 22.5h4.4M14.5 24.8h3" stroke="#854D0E" stroke-width="1.8" stroke-linecap="round"/>`,
            sorter: `<circle cx="16" cy="16" r="14" fill="#EEF2FF" stroke="#3340AC" stroke-width="2"/><circle cx="16" cy="16" r="4" fill="#FFFFFF" stroke="#3340AC" stroke-width="2.2"/><path d="M16 7v3M16 22v3M7 16h3M22 16h3M9.6 9.6l2.1 2.1M20.3 20.3l2.1 2.1M22.4 9.6l-2.1 2.1M11.7 20.3l-2.1 2.1" stroke="#3340AC" stroke-width="2.2" stroke-linecap="round"/>`,
            time: `<circle cx="16" cy="16" r="14" fill="#FFEDD5" stroke="#EA580C" stroke-width="2"/><circle cx="16" cy="17" r="7" fill="#FFFFFF" stroke="#C2410C" stroke-width="2"/><path d="M16 13.5V17l2.5 1.8M14 7.5h4" stroke="#C2410C" stroke-width="2" stroke-linecap="round"/>`
        };
        return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true">${icons[id] || icons.star}</svg>`;
    }

    function uiIconSvg(name, size = 20) {
        const s = {
            heart: `<path d="M12 20.5s-7.5-4.7-7.5-9.7a4.4 4.4 0 017.5-3 4.4 4.4 0 017.5 3c0 5-7.5 9.7-7.5 9.7z" fill="#E11D48"/>`,
            'heart-empty': `<path d="M12 20.5s-7.5-4.7-7.5-9.7a4.4 4.4 0 017.5-3 4.4 4.4 0 017.5 3c0 5-7.5 9.7-7.5 9.7z" fill="none" stroke="#CBD5E1" stroke-width="2"/>`,
            bulb: `<path d="M12 3.5a6 6 0 00-3.8 10.6c.7.6 1.3 1.5 1.3 2.4h5c0-.9.6-1.8 1.3-2.4A6 6 0 0012 3.5z" fill="#FFFBEB" stroke="#1B2432" stroke-width="1.9"/><path d="M9.5 19h5M10.5 21.5h3" stroke="#1B2432" stroke-width="1.9" stroke-linecap="round"/>`,
            pause: `<rect x="6" y="5" width="4.2" height="14" rx="1.4" fill="currentColor"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.4" fill="currentColor"/>`,
            play: `<path d="M7 5.2l11.5 6.8L7 18.8V5.2z" fill="currentColor"/>`,
            'sound-on': `<path d="M4 9.5h4l5-4v13l-5-4H4v-5z" fill="currentColor"/><path d="M16 9a4.5 4.5 0 010 6M18.8 6.5a8 8 0 010 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,
            'sound-off': `<path d="M4 9.5h4l5-4v13l-5-4H4v-5z" fill="currentColor"/><path d="M16 9.5l5 5M21 9.5l-5 5" stroke="#D31733" stroke-width="2.2" stroke-linecap="round"/>`,
            fullscreen: `<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
            'exit-fullscreen': `<path d="M9 4v5H4M15 4v5h5M20 15h-5v5M4 15h5v5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
            classic: `<path d="M2 9l10-5 10 5-10 5L2 9z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M6 11.5v5c0 1.8 2.7 3.2 6 3.2s6-1.4 6-3.2v-5M22 9v6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,
            race: `<circle cx="12" cy="13" r="7.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 9.5V13l2.6 1.8M9.5 3.5h5M18 6l1.8-1.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,
            duo: `<path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="none" stroke="currentColor" stroke-width="2" rx="1"/><path d="M3 12h18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,
            help: `<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9.5 9.2a2.6 2.6 0 015 .8c0 1.8-2.5 2.2-2.5 3.8M12 17.2h.01" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>`,
            cheat: `<rect x="5" y="3.5" width="14" height="17" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,
            trophy: `<path d="M7 4h10v5a5 5 0 01-10 0V4z" fill="#F59E0B" stroke="#B45309" stroke-width="1.8"/><path d="M7 6H4.5a2.5 2.5 0 002.5 3M17 6h2.5A2.5 2.5 0 0117 9M12 14v4M8.5 20h7" fill="none" stroke="#B45309" stroke-width="2" stroke-linecap="round"/>`,
            settings: `<circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4L18 18M18 6l-1.6 1.6M7.6 16.4L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,
            crown: `<path d="M3.5 17.5l1.8-9 4.5 3.8L12 7l2.2 5.3 4.5-3.8 1.8 9h-17z" fill="#FACC15" stroke="#B45309" stroke-width="1.5" stroke-linejoin="round"/>`,
            'medal-1': `<circle cx="12" cy="13" r="7" fill="#FACC15" stroke="#B45309" stroke-width="1.8"/><path d="M9 3l3 4 3-4" fill="none" stroke="#DC2626" stroke-width="2.2" stroke-linecap="round"/><text x="12" y="16" text-anchor="middle" font-size="9" font-weight="900" fill="#78350F">1</text>`,
            'medal-2': `<circle cx="12" cy="13" r="7" fill="#E2E8F0" stroke="#475569" stroke-width="1.8"/><path d="M9 3l3 4 3-4" fill="none" stroke="#2563EB" stroke-width="2.2" stroke-linecap="round"/><text x="12" y="16" text-anchor="middle" font-size="9" font-weight="900" fill="#1E293B">2</text>`,
            'medal-3': `<circle cx="12" cy="13" r="7" fill="#FED7AA" stroke="#9A3412" stroke-width="1.8"/><path d="M9 3l3 4 3-4" fill="none" stroke="#EA580C" stroke-width="2.2" stroke-linecap="round"/><text x="12" y="16" text-anchor="middle" font-size="9" font-weight="900" fill="#7C2D12">3</text>`,
            check: `<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`,
            cross: `<path d="M6.5 6.5l11 11M17.5 6.5l-11 11" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>`,
            refresh: `<path d="M4.5 12a7.5 7.5 0 0112.8-5.3L19.5 9M19.5 4.5V9H15M19.5 12a7.5 7.5 0 01-12.8 5.3L4.5 15M4.5 19.5V15H9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
            trash: `<path d="M5 7h14M9 7V4.5h6V7M7 7l1 12.5h8L17 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
            save: `<path d="M5 4h11l3 3v13H5V4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8 4v5h7V4M8 20v-6h8v6" fill="none" stroke="currentColor" stroke-width="1.8"/>`
        };
        return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" style="flex-shrink:0">${s[name] || s.check}</svg>`;
    }

    // -----------------------------------------------------------------
    //  3. De Strenge Registeraccountant Character SVG (Level 10 Eindbaas)
    // -----------------------------------------------------------------
    function bossSvg(mood = 'inspecting', size = 68) {
        const browLeft = mood === 'error' ? 'M21 27l8 3' : mood === 'victory' ? 'M21 26q4-3 8 0' : 'M21 26l8 1.5';
        const browRight = mood === 'error' ? 'M43 27l-8 3' : mood === 'victory' ? 'M35 26q4-3 8 0' : 'M35 27.5l8-1.5';
        const mouth = mood === 'victory'
            ? `<path d="M27 42q5 4.5 10 0" fill="none" stroke="#1B2432" stroke-width="2.2" stroke-linecap="round"/>`
            : mood === 'error'
                ? `<path d="M27 44q5-4 10 0" fill="none" stroke="#B91C1C" stroke-width="2.4" stroke-linecap="round"/>`
                : mood === 'sweating'
                    ? `<ellipse cx="32" cy="43" rx="3.4" ry="2" fill="#1B2432"/>`
                    : `<path d="M28 42.5h8" stroke="#1B2432" stroke-width="2.2" stroke-linecap="round"/>`;
        const sweat = mood === 'sweating'
            ? `<path d="M48 21c0 2.5-2 4.2-2 4.2s-2-1.7-2-4.2a2 2 0 014 0z" fill="#38BDF8"/>`
            : '';
        const badge = mood === 'victory'
            ? `<rect x="34" y="50" width="26" height="10" rx="3" fill="#12965E"/><text x="47" y="57.2" text-anchor="middle" font-size="5.5" font-weight="900" fill="#FFFFFF" font-family="Figtree,sans-serif">OK</text>`
            : mood === 'error'
                ? `<path d="M51 16l7 24" stroke="#ED1A3B" stroke-width="3.2" stroke-linecap="round"/><path d="M50 13l2 4" stroke="#991B1B" stroke-width="2"/>`
                : `<path d="M52 24l5 20" stroke="#ED1A3B" stroke-width="2.8" stroke-linecap="round"/>`;

        return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
            <rect x="2" y="2" width="60" height="60" rx="14" fill="#F4EFE6" stroke="#D6CFC2" stroke-width="1.5"/>
            <!-- Charcoal Blazer & Crisp White Collar -->
            <path d="M10 60c2-11 10-15 22-15s20 4 22 15H10z" fill="#1E293B"/>
            <path d="M25 45l7 10 7-10-4-2h-6l-4 2z" fill="#FFFFFF"/>
            <!-- Westpoort Crimson Tie -->
            <path d="M30.5 47h3l1.2 11-2.7 2-2.7-2 1.2-11z" fill="#ED1A3B"/>
            <!-- Head & Neat Silver-Pepper Hair -->
            <rect x="20" y="15" width="24" height="31" rx="11" fill="#F6D5B8"/>
            <path d="M19 25c0-8 5-13 13-13s13 5 13 13c-2-3-5-4.5-13-4.5S21 22 19 25z" fill="#475569"/>
            <!-- Silver Spectacles -->
            <rect x="20.5" y="29" width="10" height="7.2" rx="2.2" fill="#FFFFFF" fill-opacity="0.72" stroke="#334155" stroke-width="2"/>
            <rect x="33.5" y="29" width="10" height="7.2" rx="2.2" fill="#FFFFFF" fill-opacity="0.72" stroke="#334155" stroke-width="2"/>
            <path d="M30.5 32h3" stroke="#334155" stroke-width="2"/>
            <circle cx="25.5" cy="32.6" r="1.5" fill="#0F172A"/>
            <circle cx="38.5" cy="32.6" r="1.5" fill="#0F172A"/>
            <path d="${browLeft}" stroke="#334155" stroke-width="2" stroke-linecap="round"/>
            <path d="${browRight}" stroke="#334155" stroke-width="2" stroke-linecap="round"/>
            ${mouth}
            ${sweat}
            ${badge}
        </svg>`;
    }

    // -----------------------------------------------------------------
    //  4. Start Hero Illustrated Desk Still-Life SVG
    // -----------------------------------------------------------------
    function heroStillLifeSvg() {
        return `<svg viewBox="0 0 360 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Administratiekantoor bureau met ordners, factuur en kassabon">
            <defs>
                <linearGradient id="hsWall" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#FAF6EE"/>
                    <stop offset="100%" stop-color="#EAE2D3"/>
                </linearGradient>
                <linearGradient id="hsOak" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#DFCEB9"/>
                    <stop offset="100%" stop-color="#C4A684"/>
                </linearGradient>
            </defs>
            <rect width="360" height="200" rx="18" fill="url(#hsWall)"/>
            <!-- Sunlight diagonal studio beam -->
            <polygon points="0,0 165,0 245,155 40,155" fill="#FFFFFF" opacity="0.42"/>
            <!-- Oak Sorting Desk -->
            <rect x="0" y="152" width="360" height="36" fill="url(#hsOak)"/>
            <rect x="0" y="184" width="360" height="16" fill="#9E7C58"/>

            <!-- 4 Dutch Ring-Binder Ordners on Left -->
            <g transform="translate(18, 34)">
                <rect x="0" y="4" width="36" height="122" rx="4" fill="#1A62D6"/>
                <rect x="3" y="16" width="30" height="44" rx="2.5" fill="#FCFBF7"/>
                <circle cx="18" cy="104" r="5.5" fill="#E2E8F0"/><circle cx="18" cy="104" r="3.2" fill="#12459B"/>
                <text x="18" y="42" text-anchor="middle" font-size="5.6" font-weight="900" fill="#1B2432" font-family="Figtree,sans-serif">VERKOOP</text>

                <rect x="39" y="0" width="36" height="126" rx="4" fill="#CC700F"/>
                <rect x="42" y="14" width="30" height="44" rx="2.5" fill="#FCFBF7"/>
                <circle cx="57" cy="108" r="5.5" fill="#E2E8F0"/><circle cx="57" cy="108" r="3.2" fill="#965008"/>
                <text x="57" y="40" text-anchor="middle" font-size="5.8" font-weight="900" fill="#1B2432" font-family="Figtree,sans-serif">INKOOP</text>

                <rect x="78" y="6" width="36" height="120" rx="4" fill="#12965E"/>
                <rect x="81" y="18" width="30" height="44" rx="2.5" fill="#FCFBF7"/>
                <circle cx="96" cy="104" r="5.5" fill="#E2E8F0"/><circle cx="96" cy="104" r="3.2" fill="#0B6941"/>
                <text x="96" y="44" text-anchor="middle" font-size="6.8" font-weight="900" fill="#1B2432" font-family="Figtree,sans-serif">KAS</text>

                <rect x="117" y="2" width="36" height="124" rx="4" fill="#D81835"/>
                <rect x="120" y="16" width="30" height="44" rx="2.5" fill="#FCFBF7"/>
                <circle cx="135" cy="106" r="5.5" fill="#E2E8F0"/><circle cx="135" cy="106" r="3.2" fill="#9B0E24"/>
                <text x="135" y="42" text-anchor="middle" font-size="6.6" font-weight="900" fill="#1B2432" font-family="Figtree,sans-serif">BANK</text>
            </g>

            <!-- Fanned A4 Invoice Sheet -->
            <g transform="translate(178, 22) rotate(-6)">
                <rect x="0" y="0" width="92" height="118" rx="5" fill="#FDFCF8" stroke="#D5CFC4" stroke-width="1.2"/>
                <rect x="0" y="0" width="92" height="20" rx="4" fill="#263244"/>
                <text x="9" y="13" font-size="8" font-weight="800" fill="#FFFFFF" font-family="JetBrains Mono,monospace">FACTUUR</text>
                <rect x="10" y="30" width="48" height="6" rx="2" fill="#1B2432"/>
                <rect x="10" y="41" width="66" height="4.5" rx="2" fill="#64748B"/>
                <line x1="10" y1="62" x2="82" y2="62" stroke="#E2E8F0" stroke-width="2"/>
                <line x1="10" y1="72" x2="82" y2="72" stroke="#E2E8F0" stroke-width="2"/>
                <rect x="12" y="84" width="48" height="18" rx="3" fill="#F1F5F9" stroke="#CBD5E1" stroke-width="0.8"/>
                <text x="36" y="96" text-anchor="middle" font-size="7.5" font-weight="800" fill="#1B2432" font-family="JetBrains Mono,monospace">BTW 21%</text>
            </g>

            <!-- Serrated Thermal Kassabon -->
            <g transform="translate(274, 42) rotate(8)">
                <polygon points="0,4 8,0 16,4 24,0 32,4 40,0 48,4 56,0 64,4 64,104 56,108 48,104 40,108 32,104 24,108 16,104 8,108 0,104" fill="#F7F5EC" stroke="#D5CFC0" stroke-width="1"/>
                <text x="32" y="19" text-anchor="middle" font-size="7" font-weight="800" fill="#1B2432" font-family="JetBrains Mono,monospace">KASSABON</text>
                <line x1="8" y1="26" x2="56" y2="26" stroke="#94A3B8" stroke-dasharray="3,2"/>
                <rect x="10" y="36" width="44" height="5" rx="2" fill="#334155"/>
                <rect x="14" y="46" width="36" height="4" rx="2" fill="#64748B"/>
                <!-- Barcode -->
                <g fill="#1E293B" transform="translate(11, 78)">
                    <rect x="0" width="2" height="16"/><rect x="4" width="1" height="16"/><rect x="7" width="3" height="16"/>
                    <rect x="12" width="1.5" height="16"/><rect x="16" width="2.5" height="16"/><rect x="21" width="1" height="16"/>
                    <rect x="24" width="3" height="16"/><rect x="29" width="1.5" height="16"/><rect x="33" width="2" height="16"/>
                    <rect x="37" width="3" height="16"/><rect x="41" width="1" height="16"/>
                </g>
            </g>

            <!-- Angled Rubber Stamp Impression -->
            <g transform="translate(196, 134) rotate(-11)">
                <rect x="0" y="0" width="76" height="24" rx="4" fill="#FCFBF7" fill-opacity="0.92" stroke="#12965E" stroke-width="2.4"/>
                <text x="38" y="15.5" text-anchor="middle" font-size="9.5" font-weight="900" fill="#12965E" font-family="JetBrains Mono,monospace">GEBOEKT</text>
            </g>
        </svg>`;
    }

    // -----------------------------------------------------------------
    //  5. Bespoke Document Subject Vector Glyphs (Replaces DOCS[i].i Emoji)
    // -----------------------------------------------------------------
    function drawDocGlyph(ctx, glyph, cx, cy, r, color) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.strokeStyle = color || '#263244';
        ctx.fillStyle = color || '#263244';
        ctx.lineWidth = Math.max(1.5, r * 0.16);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        switch (glyph) {
            case 'return-left':
            case 'return-right': {
                const dir = glyph === 'return-left' ? -1 : 1;
                ctx.scale(dir, 1);
                ctx.beginPath();
                ctx.moveTo(-r * 0.65, r * 0.25);
                ctx.quadraticCurveTo(-r * 0.65, -r * 0.45, 0, -r * 0.45);
                ctx.lineTo(r * 0.65, -r * 0.45);
                ctx.moveTo(r * 0.25, -r * 0.8);
                ctx.lineTo(r * 0.68, -r * 0.45);
                ctx.lineTo(r * 0.25, -r * 0.1);
                ctx.stroke();
                break;
            }
            case 'bakery':
                ctx.beginPath();
                ctx.ellipse(0, r * 0.08, r * 0.78, r * 0.44, -0.2, 0, Math.PI * 2);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(-r * 0.3, -r * 0.2); ctx.lineTo(-r * 0.15, r * 0.2);
                ctx.moveTo(0, -r * 0.25); ctx.lineTo(r * 0.15, r * 0.15);
                ctx.moveTo(r * 0.3, -r * 0.18); ctx.lineTo(r * 0.42, r * 0.18);
                ctx.stroke();
                break;
            case 'tag':
                ctx.beginPath();
                ctx.moveTo(-r * 0.7, -r * 0.7);
                ctx.lineTo(r * 0.1, -r * 0.7);
                ctx.lineTo(r * 0.75, -r * 0.05);
                ctx.lineTo(-r * 0.05, r * 0.75);
                ctx.lineTo(-r * 0.7, r * 0.1);
                ctx.closePath();
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(-r * 0.32, -r * 0.32, r * 0.13, 0, Math.PI * 2);
                ctx.fill();
                break;
            case 'cart':
                ctx.beginPath();
                ctx.moveTo(-r * 0.8, -r * 0.6);
                ctx.lineTo(-r * 0.5, -r * 0.6);
                ctx.lineTo(-r * 0.25, r * 0.28);
                ctx.lineTo(r * 0.58, r * 0.28);
                ctx.lineTo(r * 0.75, -r * 0.32);
                ctx.lineTo(-r * 0.42, -r * 0.32);
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(-r * 0.2, r * 0.58, r * 0.15, 0, Math.PI * 2);
                ctx.arc(r * 0.45, r * 0.58, r * 0.15, 0, Math.PI * 2);
                ctx.fill();
                break;
            case 'parcel':
                drawCatVector(ctx, 'inkoop', 0, 0, r, color);
                break;
            case 'store':
                ctx.beginPath();
                ctx.rect(-r * 0.7, -r * 0.2, r * 1.4, r * 0.9);
                ctx.moveTo(-r * 0.82, -r * 0.2);
                ctx.lineTo(-r * 0.55, -r * 0.7);
                ctx.lineTo(r * 0.55, -r * 0.7);
                ctx.lineTo(r * 0.82, -r * 0.2);
                ctx.closePath();
                ctx.moveTo(-r * 0.2, r * 0.7);
                ctx.lineTo(-r * 0.2, r * 0.18);
                ctx.lineTo(r * 0.2, r * 0.18);
                ctx.lineTo(r * 0.2, r * 0.7);
                ctx.stroke();
                break;
            case 'bolt':
                ctx.beginPath();
                ctx.moveTo(r * 0.12, -r * 0.8);
                ctx.lineTo(-r * 0.55, r * 0.08);
                ctx.lineTo(r * 0.02, r * 0.08);
                ctx.lineTo(-r * 0.14, r * 0.8);
                ctx.lineTo(r * 0.55, -r * 0.08);
                ctx.lineTo(-r * 0.02, -r * 0.08);
                ctx.closePath();
                ctx.stroke();
                break;
            case 'shirt':
                ctx.beginPath();
                ctx.moveTo(-r * 0.35, -r * 0.68);
                ctx.lineTo(-r * 0.8, -r * 0.28);
                ctx.lineTo(-r * 0.55, r * 0.08);
                ctx.lineTo(-r * 0.42, -r * 0.05);
                ctx.lineTo(-r * 0.42, r * 0.72);
                ctx.lineTo(r * 0.42, r * 0.72);
                ctx.lineTo(r * 0.42, -r * 0.05);
                ctx.lineTo(r * 0.55, r * 0.08);
                ctx.lineTo(r * 0.8, -r * 0.28);
                ctx.lineTo(r * 0.35, -r * 0.68);
                ctx.quadraticCurveTo(0, -r * 0.38, -r * 0.35, -r * 0.68);
                ctx.stroke();
                break;
            case 'cash':
                ctx.beginPath();
                ctx.roundRect(-r * 0.78, -r * 0.48, r * 1.56, r * 0.96, r * 0.14);
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(0, 0, r * 0.26, 0, Math.PI * 2);
                ctx.stroke();
                break;
            case 'staff':
            case 'people':
                ctx.beginPath();
                ctx.arc(0, -r * 0.28, r * 0.3, 0, Math.PI * 2);
                ctx.moveTo(-r * 0.65, r * 0.68);
                ctx.quadraticCurveTo(0, r * 0.08, r * 0.65, r * 0.68);
                ctx.stroke();
                break;
            case 'mail':
            case 'postcard':
                ctx.beginPath();
                ctx.roundRect(-r * 0.76, -r * 0.52, r * 1.52, r * 1.04, r * 0.12);
                ctx.moveTo(-r * 0.72, -r * 0.45);
                ctx.lineTo(0, r * 0.12);
                ctx.lineTo(r * 0.72, -r * 0.45);
                ctx.stroke();
                break;
            case 'fuel':
                ctx.beginPath();
                ctx.roundRect(-r * 0.58, -r * 0.68, r * 0.88, r * 1.38, r * 0.1);
                ctx.rect(-r * 0.38, -r * 0.46, r * 0.48, r * 0.36);
                ctx.moveTo(r * 0.3, -r * 0.25);
                ctx.lineTo(r * 0.62, -r * 0.05);
                ctx.lineTo(r * 0.62, r * 0.48);
                ctx.stroke();
                break;
            case 'handshake':
                ctx.beginPath();
                ctx.roundRect(-r * 0.72, -r * 0.32, r * 1.44, r * 0.64, r * 0.25);
                ctx.moveTo(-r * 0.22, -r * 0.32); ctx.lineTo(r * 0.18, r * 0.32);
                ctx.stroke();
                break;
            case 'card':
            case 'pin':
                ctx.beginPath();
                ctx.roundRect(-r * 0.78, -r * 0.52, r * 1.56, r * 1.04, r * 0.14);
                ctx.moveTo(-r * 0.78, -r * 0.16); ctx.lineTo(r * 0.78, -r * 0.16);
                ctx.moveTo(-r * 0.48, r * 0.22); ctx.lineTo(-r * 0.1, r * 0.22);
                ctx.stroke();
                break;
            case 'inbox':
                ctx.beginPath();
                ctx.moveTo(0, -r * 0.72); ctx.lineTo(0, r * 0.18);
                ctx.moveTo(-r * 0.32, -r * 0.1); ctx.lineTo(0, r * 0.22); ctx.lineTo(r * 0.32, -r * 0.1);
                ctx.moveTo(-r * 0.72, r * 0.15); ctx.lineTo(-r * 0.72, r * 0.65); ctx.lineTo(r * 0.72, r * 0.65); ctx.lineTo(r * 0.72, r * 0.15);
                ctx.stroke();
                break;
            case 'trend-up':
            case 'trend-down': {
                const up = glyph === 'trend-up';
                ctx.beginPath();
                ctx.moveTo(-r * 0.72, up ? r * 0.45 : -r * 0.45);
                ctx.lineTo(-r * 0.18, up ? -r * 0.05 : r * 0.05);
                ctx.lineTo(r * 0.16, up ? r * 0.18 : -r * 0.18);
                ctx.lineTo(r * 0.7, up ? -r * 0.48 : r * 0.48);
                ctx.stroke();
                break;
            }
            case 'building':
                ctx.beginPath();
                ctx.moveTo(-r * 0.75, -r * 0.05); ctx.lineTo(0, -r * 0.72); ctx.lineTo(r * 0.75, -r * 0.05);
                ctx.moveTo(-r * 0.55, -r * 0.12); ctx.lineTo(-r * 0.55, r * 0.68); ctx.lineTo(r * 0.55, r * 0.68); ctx.lineTo(r * 0.55, -r * 0.12);
                ctx.stroke();
                break;
            case 'columns':
                drawCatVector(ctx, 'bank', 0, 0, r, color);
                break;
            case 'bars':
                ctx.beginPath();
                ctx.moveTo(-r * 0.7, r * 0.65); ctx.lineTo(r * 0.7, r * 0.65);
                ctx.rect(-r * 0.55, r * 0.05, r * 0.26, r * 0.6);
                ctx.rect(-r * 0.13, -r * 0.45, r * 0.26, r * 1.1);
                ctx.rect(r * 0.29, -r * 0.2, r * 0.26, r * 0.85);
                ctx.stroke();
                break;
            case 'pencil':
                ctx.beginPath();
                ctx.moveTo(-r * 0.65, r * 0.65);
                ctx.lineTo(-r * 0.35, r * 0.6);
                ctx.lineTo(r * 0.62, -r * 0.37);
                ctx.lineTo(r * 0.37, -r * 0.62);
                ctx.lineTo(-r * 0.6, r * 0.35);
                ctx.closePath();
                ctx.stroke();
                break;
            case 'calendar':
                ctx.beginPath();
                ctx.roundRect(-r * 0.68, -r * 0.55, r * 1.36, r * 1.25, r * 0.14);
                ctx.moveTo(-r * 0.68, -r * 0.15); ctx.lineTo(r * 0.68, -r * 0.15);
                ctx.moveTo(-r * 0.35, -r * 0.75); ctx.lineTo(-r * 0.35, -r * 0.38);
                ctx.moveTo(r * 0.35, -r * 0.75); ctx.lineTo(r * 0.35, -r * 0.38);
                ctx.stroke();
                break;
            case 'promo':
                ctx.beginPath();
                ctx.moveTo(-r * 0.68, -r * 0.2);
                ctx.lineTo(r * 0.45, -r * 0.62);
                ctx.lineTo(r * 0.45, r * 0.52);
                ctx.lineTo(-r * 0.68, r * 0.12);
                ctx.closePath();
                ctx.moveTo(-r * 0.38, r * 0.2); ctx.lineTo(-r * 0.25, r * 0.68);
                ctx.stroke();
                break;
            case 'pizza':
                ctx.beginPath();
                ctx.moveTo(0, r * 0.75);
                ctx.lineTo(-r * 0.68, -r * 0.55);
                ctx.quadraticCurveTo(0, -r * 0.85, r * 0.68, -r * 0.55);
                ctx.closePath();
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(-r * 0.12, -r * 0.18, r * 0.11, 0, Math.PI * 2);
                ctx.arc(r * 0.18, -r * 0.05, r * 0.1, 0, Math.PI * 2);
                ctx.fill();
                break;
            default:
                ctx.beginPath();
                ctx.roundRect(-r * 0.58, -r * 0.72, r * 1.16, r * 1.44, r * 0.14);
                ctx.moveTo(-r * 0.32, -r * 0.24); ctx.lineTo(r * 0.32, -r * 0.24);
                ctx.moveTo(-r * 0.32, r * 0.08); ctx.lineTo(r * 0.32, r * 0.08);
                ctx.moveTo(-r * 0.32, r * 0.38); ctx.lineTo(r * 0.12, r * 0.38);
                ctx.stroke();
                break;
        }
        ctx.restore();
    }

    // -----------------------------------------------------------------
    //  6. Text Wrapping & Fitting Utilities (Pre-computed per sprite)
    // -----------------------------------------------------------------
    const COMPOUND_STEMS = [
        'leverancier', 'factuur', 'collectie', 'declaratie', 'afschrift',
        'betalingen', 'bijschrijving', 'schrijving', 'geschreven', 'dienst',
        'verschil', 'boeking', 'journaalpost', 'post', 'voorstel',
        'bevestiging', 'contract', 'folder', 'blaadje', 'schappen',
        'lijstje', 'kaart', 'actie', 'order', 'markt', 'pand', 'nota'
    ];

    function splitOversizedToken(ctx, tokStr, maxW, depth = 0) {
        if (!tokStr || ctx.measureText(tokStr).width <= maxW || tokStr.length < 7 || depth >= 3) {
            return [tokStr];
        }
        const trailingHyphen = tokStr.endsWith('-');
        const core = trailingHyphen ? tokStr.slice(0, -1) : tokStr;
        const lower = core.toLowerCase();

        // 1. Prefer natural Dutch compound-word stem boundaries
        let splitIdx = -1;
        for (const stem of COMPOUND_STEMS) {
            const pos = lower.lastIndexOf(stem);
            if (pos >= 3 && pos <= core.length - 3) {
                splitIdx = pos;
                break;
            }
        }
        // 2. Fallback mid-word hyphenation for extra-long single stems on tiny cards
        if (splitIdx < 3 && core.length >= 8) {
            splitIdx = Math.max(3, Math.min(core.length - 3, Math.ceil(core.length * 0.52)));
        }
        if (splitIdx < 3) return [tokStr];

        const left = core.slice(0, splitIdx) + '-';
        const right = core.slice(splitIdx) + (trailingHyphen ? '-' : '');
        return [
            ...splitOversizedToken(ctx, left, maxW, depth + 1),
            ...splitOversizedToken(ctx, right, maxW, depth + 1)
        ];
    }

    function wrapText(ctx, text, maxW) {
        const tokens = [];
        String(text || '').split(' ').forEach(word => {
            if (!word) return;
            const parts = word.split('-');
            parts.forEach((p, idx) => {
                const raw = idx < parts.length - 1 ? p + '-' : p;
                const pieces = splitOversizedToken(ctx, raw, maxW, 0);
                pieces.forEach((piece, pIdx) => {
                    tokens.push({ s: piece, space: idx === 0 && pIdx === 0 });
                });
            });
        });
        const lines = [];
        let cur = '';
        tokens.forEach(tok => {
            const candidate = cur ? cur + (tok.space ? ' ' : '') + tok.s : tok.s;
            if (cur && ctx.measureText(candidate).width > maxW) {
                lines.push(cur);
                cur = tok.s;
            } else {
                cur = candidate;
            }
        });
        if (cur) lines.push(cur);
        return lines;
    }

    function fitTextBlock(ctx, text, maxW, baseSize, minSize, weight, family, maxLines) {
        let size = baseSize;
        let lines = [];
        for (let step = 0; step < 12; step++) {
            ctx.font = `${weight} ${size.toFixed(2)}px ${family}`;
            lines = wrapText(ctx, text, maxW);
            const widest = lines.reduce((m, l) => Math.max(m, ctx.measureText(l).width), 0);
            if (widest <= maxW + 0.5 && lines.length <= maxLines) break;
            if (size <= minSize + 0.05) break;
            size = Math.max(minSize, size * 0.88);
        }
        return { lines, size };
    }

    function drawFittedLabel(c, label, x, y, maxW, baseFs, minFs, weight, family, align) {
        let fs = baseFs;
        c.font = `${weight} ${fs.toFixed(2)}px ${family}`;
        const measured = c.measureText(label).width;
        if (measured > maxW && measured > 0) {
            fs = Math.max(minFs, fs * (maxW / measured));
            c.font = `${weight} ${fs.toFixed(2)}px ${family}`;
        }
        c.textAlign = align || 'center';
        c.textBaseline = 'middle';
        c.fillText(label, x, y);
    }

    // -----------------------------------------------------------------
    //  7. 8 Physical Document Archetype Offscreen Sprite Renderer
    //     CRITICAL: Neutral ink/chrome on Verkoop & Inkoop (zero leak!)
    // -----------------------------------------------------------------
    function getDocSprite(tpl, w = 140, h = 175, dpr = 1, isBoss = false) {
        const rw = Math.max(36, Math.round(w));
        const rh = Math.max(46, Math.round(h));
        const rdpr = Math.max(1, Math.min(2.5, dpr || 1));
        const arch = tpl.archetype || 'invoice';
        const isCompact = rw < 86;
        const key = `${tpl.id || tpl.t}|${arch}|${rw}|${rh}|${rdpr}|${isBoss ? 1 : 0}`;
        if (spriteCache.has(key)) return spriteCache.get(key);

        const off = document.createElement('canvas');
        off.width = Math.round(rw * rdpr);
        off.height = Math.round(rh * rdpr);
        const c = off.getContext('2d');
        c.setTransform(rdpr, 0, 0, rdpr, 0, 0);

        const pad = Math.max(2, rw * 0.03);
        const px = pad, py = pad, pw = rw - pad * 2, ph = rh - pad * 2;
        const sans = `'Figtree', 'Segoe UI', system-ui, sans-serif`;
        const mono = `'JetBrains Mono', ui-monospace, monospace`;

        // Soft neutral elevation shadow baked into offscreen sprite
        c.save();
        c.fillStyle = 'rgba(20, 28, 40, 0.14)';
        if (arch === 'thermal-slip') {
            const sw = pw * 0.84, sx = px + (pw - sw) / 2;
            c.fillRect(sx + 2, py + 3, sw, ph - 1);
        } else {
            c.beginPath();
            c.roundRect(px + 2, py + 3.5, pw, ph, Math.max(4, rw * 0.05));
            c.fill();
        }
        c.restore();

        // Draw distinct physical paper silhouette & micro-graphics per archetype
        let clueLeft = px + pw * (isCompact ? 0.055 : 0.08);
        let clueRight = px + pw * (isCompact ? 0.945 : 0.92);
        let clueTop = py + ph * 0.24;
        let clueBottom = py + ph * 0.77;
        let glyphTone = '#263244';

        // Sub-header audit band coordinates for Level 10 Boss (collision-free!)
        let bossBandX0 = px + 6;
        let bossBandX1 = px + pw - 6;
        let bossBandY = py + ph * 0.18;
        let bossAlign = 'center';

        c.save(); // Clipped paper interior context

        if (arch === 'invoice') {
            // Crisp A4 portrait with bottom-right folded ear & neutral dark-slate header (identical for Verkoop & Inkoop!)
            const fold = Math.max(isCompact ? 5 : 8, pw * (isCompact ? 0.12 : 0.15));
            const r = Math.max(3, rw * 0.045);
            c.fillStyle = isBoss ? '#FCF7EE' : '#FDFCF8';
            c.strokeStyle = '#D7D1C5';
            c.lineWidth = 1;
            c.beginPath();
            c.moveTo(px + r, py);
            c.lineTo(px + pw - r, py);
            c.quadraticCurveTo(px + pw, py, px + pw, py + r);
            c.lineTo(px + pw, py + ph - fold);
            c.lineTo(px + pw - fold, py + ph);
            c.lineTo(px + r, py + ph);
            c.quadraticCurveTo(px, py + ph, px, py + ph - r);
            c.lineTo(px, py + r);
            c.quadraticCurveTo(px, py, px + r, py);
            c.closePath();
            c.fill();
            c.stroke();
            c.clip();

            // Page curl triangle
            c.fillStyle = '#E5DFD3';
            c.beginPath();
            c.moveTo(px + pw - fold, py + ph);
            c.lineTo(px + pw - fold, py + ph - fold);
            c.lineTo(px + pw, py + ph - fold);
            c.closePath();
            c.fill();

            // Neutral dark-slate header band
            const hh = isCompact ? Math.max(9.5, ph * 0.145) : Math.max(13, ph * 0.155);
            c.fillStyle = '#263244';
            c.beginPath();
            c.roundRect(px, py, pw, hh, r);
            c.fill();
            c.fillRect(px, py + hh * 0.5, pw, hh * 0.5);

            c.fillStyle = '#FFFFFF';
            drawFittedLabel(c, 'FACTUUR', px + pw * 0.07, py + hh * 0.52, pw * 0.84, Math.max(5.2, rw * 0.072), 4.5, 700, mono, 'left');
            if (rw >= 90) {
                c.fillStyle = '#CBD5E1';
                drawFittedLabel(c, '#2026-41', px + pw * 0.93, py + hh * 0.52, pw * 0.40, Math.max(6, rw * 0.056), 5, 600, mono, 'right');
            }

            if (isCompact) {
                // Minimal bottom accent bar (<= 6% height) so clueBottom expands to 0.90
                c.fillStyle = '#CBD5E1';
                c.fillRect(px + pw * 0.08, py + ph * 0.925, pw * 0.68, Math.max(1.8, ph * 0.032));
                clueTop = py + hh + 2;
                clueBottom = py + ph * 0.90;
            } else {
                // Bottom itemized rows & BTW 21% | TOTAAL € box
                const fy = py + ph * 0.79;
                c.strokeStyle = '#E2E8F0';
                c.lineWidth = 1.2;
                c.beginPath();
                c.moveTo(px + pw * 0.08, fy);
                c.lineTo(px + pw * 0.90, fy);
                c.moveTo(px + pw * 0.08, fy + ph * 0.045);
                c.lineTo(px + pw * 0.52, fy + ph * 0.045);
                c.stroke();

                const bw = pw * 0.54, bh = ph * 0.115;
                c.fillStyle = '#F1F5F9';
                c.strokeStyle = '#CBD5E1';
                c.lineWidth = 1;
                c.beginPath();
                c.roundRect(px + pw - fold - bw + fold * 0.25, py + ph - bh - ph * 0.04, bw, bh, 3);
                c.fill();
                c.stroke();
                c.fillStyle = '#1E293B';
                drawFittedLabel(c, 'BTW 21% | €', px + pw - fold - bw / 2 + fold * 0.25, py + ph - bh / 2 - ph * 0.04, bw - 4, Math.max(5.5, rw * 0.055), 4.8, 700, mono, 'center');

                clueTop = py + hh + ph * 0.04;
                clueBottom = fy - ph * 0.02;
            }
            bossBandY = py + hh + (isCompact ? 1.8 : 3);
        } else if (arch === 'credit-note') {
            // Warm ivory A4 with chamfered top-right notch & neutral CREDITNOTA + RETOUR stamp
            const notch = Math.max(isCompact ? 5.5 : 8, pw * 0.13);
            const r = Math.max(3, rw * 0.045);
            c.fillStyle = '#FAF6EE';
            c.strokeStyle = '#D5CCBD';
            c.lineWidth = 1;
            c.beginPath();
            c.moveTo(px + r, py);
            c.lineTo(px + pw - notch, py);
            c.lineTo(px + pw, py + notch);
            c.lineTo(px + pw, py + ph - r);
            c.quadraticCurveTo(px + pw, py + ph, px + pw - r, py + ph);
            c.lineTo(px + r, py + ph);
            c.quadraticCurveTo(px, py + ph, px, py + ph - r);
            c.lineTo(px, py + r);
            c.quadraticCurveTo(px, py, px + r, py);
            c.closePath();
            c.fill();
            c.stroke();
            c.clip();

            const hh = isCompact ? Math.max(9.5, ph * 0.145) : Math.max(13, ph * 0.15);
            c.fillStyle = '#334155';
            c.fillRect(px, py, pw - notch + 1, hh);
            c.fillStyle = '#FFFFFF';
            drawFittedLabel(
                c,
                isCompact ? 'CREDIT' : 'CREDITNOTA',
                px + pw * 0.07,
                py + hh * 0.52,
                Math.max(18, pw - notch - pw * 0.12),
                Math.max(5, rw * 0.066),
                4.5,
                700,
                mono,
                'left'
            );

            if (!isCompact) {
                // Neutral angled RETOUR / -€ stamp on right
                c.save();
                c.translate(px + pw * 0.77, py + hh + ph * 0.068);
                c.rotate(-0.10);
                c.strokeStyle = '#7F1D1D';
                c.lineWidth = 1.3;
                c.fillStyle = 'rgba(254, 242, 242, 0.92)';
                const sw = pw * 0.35, sh = ph * 0.082;
                c.beginPath();
                c.roundRect(-sw / 2, -sh / 2, sw, sh, 2);
                c.fill();
                c.stroke();
                c.fillStyle = '#7F1D1D';
                drawFittedLabel(c, 'RETOUR -€', 0, 0.5, sw - 4, Math.max(5.2, rw * 0.048), 4.6, 700, mono, 'center');
                c.restore();

                // Minus credit footer
                const bh = ph * 0.11;
                c.fillStyle = '#F3EFE6';
                c.strokeStyle = '#C8BFA8';
                c.beginPath();
                c.roundRect(px + pw * 0.36, py + ph * 0.84, pw * 0.56, bh, 3);
                c.fill();
                c.stroke();
                c.fillStyle = '#334155';
                drawFittedLabel(c, 'CREDIT: - €', px + pw * 0.64, py + ph * 0.84 + bh / 2, pw * 0.52, Math.max(5.5, rw * 0.055), 4.8, 700, mono, 'center');

                clueTop = py + hh + ph * 0.115;
                clueBottom = py + ph * 0.81;
                bossBandX0 = px + pw * 0.07;
                bossBandX1 = px + pw * 0.53;
                bossBandY = py + hh + ph * 0.03;
                bossAlign = 'left';
            } else {
                c.fillStyle = '#C8BFA8';
                c.fillRect(px + pw * 0.12, py + ph * 0.925, pw * 0.76, Math.max(1.8, ph * 0.032));
                clueTop = py + hh + 2;
                clueBottom = py + ph * 0.90;
                bossBandY = py + hh + 1.8;
            }
        } else if (arch === 'thermal-slip') {
            // Narrower roll slip (0.84 * pw) with 7-tooth serrated top & bottom edges + 1D barcode
            const sw = pw * 0.84;
            const sx = px + (pw - sw) / 2;
            const teeth = 7;
            const toothW = sw / teeth;
            const toothH = Math.max(isCompact ? 2.5 : 3.5, ph * 0.03);

            c.fillStyle = '#F7F5EC';
            c.strokeStyle = '#CFCAB8';
            c.lineWidth = 1;
            c.beginPath();
            c.moveTo(sx, py + toothH);
            for (let i = 0; i < teeth; i++) {
                c.lineTo(sx + (i + 0.5) * toothW, py);
                c.lineTo(sx + (i + 1) * toothW, py + toothH);
            }
            c.lineTo(sx + sw, py + ph - toothH);
            for (let i = teeth - 1; i >= 0; i--) {
                c.lineTo(sx + (i + 0.5) * toothW, py + ph);
                c.lineTo(sx + i * toothW, py + ph - toothH);
            }
            c.closePath();
            c.fill();
            c.stroke();
            c.clip();

            c.fillStyle = '#1E293B';
            drawFittedLabel(
                c,
                isCompact ? 'BON' : 'KASSABON',
                sx + sw / 2,
                py + ph * (isCompact ? 0.10 : 0.11),
                sw * 0.84,
                Math.max(5, rw * 0.062),
                4.5,
                700,
                mono,
                'center'
            );

            const topRuleY = py + ph * (isCompact ? 0.155 : 0.17);
            const botRuleY = py + ph * (isCompact ? 0.885 : 0.78);
            c.strokeStyle = '#94A3B8';
            c.lineWidth = 1;
            c.setLineDash([3, 2.5]);
            c.beginPath();
            c.moveTo(sx + sw * 0.1, topRuleY);
            c.lineTo(sx + sw * 0.9, topRuleY);
            c.moveTo(sx + sw * 0.1, botRuleY);
            c.lineTo(sx + sw * 0.9, botRuleY);
            c.stroke();
            c.setLineDash([]);

            // 18-bar 1D vertical barcode (compact bar on narrow cards)
            const bcX = sx + sw * 0.14;
            const bcW = sw * 0.72;
            const bcY = isCompact ? py + ph * 0.905 : py + ph * 0.82;
            const bcH = isCompact ? Math.max(2.6, ph * 0.048) : Math.max(7, ph * 0.105);
            const widths = [2, 1, 3, 1, 2, 1, 2.5, 1, 3, 1.5, 1, 2, 3, 1, 2, 1, 2.5, 1.5];
            const totalUnits = widths.reduce((a, b) => a + b + 1.1, 0);
            let curX = bcX;
            c.fillStyle = '#1E293B';
            widths.forEach(u => {
                const bw = (u / totalUnits) * bcW;
                c.fillRect(curX, bcY, Math.max(0.6, bw), bcH);
                curX += ((u + 1.1) / totalUnits) * bcW;
            });

            clueLeft = sx + sw * (isCompact ? 0.06 : 0.08);
            clueRight = sx + sw * (isCompact ? 0.94 : 0.92);
            clueTop = topRuleY + (isCompact ? 2 : ph * 0.03);
            clueBottom = botRuleY - (isCompact ? 1.5 : ph * 0.02);
            bossBandX0 = sx + 4;
            bossBandX1 = sx + sw - 4;
            bossBandY = topRuleY + 2;
        } else if (arch === 'cash-voucher') {
            // Perforated cream cash voucher with left stub holes, double frame & cursive signature
            const r = Math.max(3, rw * 0.04);
            c.fillStyle = '#FAF5E8';
            c.strokeStyle = '#CFC3AA';
            c.lineWidth = 1;
            c.beginPath();
            c.roundRect(px, py, pw, ph, r);
            c.fill();
            c.stroke();
            c.clip();

            // Left stub perforation line + punch dots
            const stubX = px + pw * (isCompact ? 0.11 : 0.14);
            c.strokeStyle = '#B8A98E';
            c.setLineDash([3, 3]);
            c.beginPath();
            c.moveTo(stubX, py + 4);
            c.lineTo(stubX, py + ph - 4);
            c.stroke();
            c.setLineDash([]);

            c.fillStyle = '#D9CEB8';
            for (let k = 1; k <= 5; k++) {
                c.beginPath();
                c.arc(px + (stubX - px) * 0.5, py + (ph * k) / 6, Math.max(1.2, rw * 0.022), 0, Math.PI * 2);
                c.fill();
            }

            if (!isCompact) {
                // Double hairline voucher frame
                c.strokeStyle = '#D5C7AD';
                c.lineWidth = 1;
                c.strokeRect(stubX + 4, py + 5, pw - (stubX - px) - 9, ph - 10);
            }

            c.fillStyle = '#3F3424';
            drawFittedLabel(
                c,
                isCompact ? 'KAS' : 'KASBEWIJS',
                stubX + (px + pw - stubX) / 2,
                py + ph * (isCompact ? 0.11 : 0.12),
                px + pw - stubX - (isCompact ? 6 : 14),
                Math.max(5, rw * 0.062),
                4.5,
                700,
                mono,
                'center'
            );

            // Cursive vector signature squiggle at bottom-right
            const sy = py + ph * (isCompact ? 0.935 : 0.87);
            c.strokeStyle = '#94A3B8';
            c.lineWidth = 1;
            c.beginPath();
            c.moveTo(stubX + (isCompact ? 4 : 8), sy + (isCompact ? 1.5 : 3));
            c.lineTo(px + pw - (isCompact ? 5 : 10), sy + (isCompact ? 1.5 : 3));
            c.stroke();

            c.strokeStyle = '#1D4ED8';
            c.lineWidth = isCompact ? 1.1 : 1.5;
            c.beginPath();
            const sx0 = px + pw * 0.52;
            const amp = isCompact ? 0.45 : 1;
            c.moveTo(sx0, sy + 0.5);
            c.bezierCurveTo(sx0 + pw * 0.08, sy - 8 * amp, sx0 + pw * 0.14, sy + 4 * amp, sx0 + pw * 0.2, sy - 3.5 * amp);
            c.bezierCurveTo(sx0 + pw * 0.26, sy - 7 * amp, sx0 + pw * 0.3, sy + 2 * amp, sx0 + pw * 0.36, sy - 1 * amp);
            c.stroke();

            clueLeft = stubX + (isCompact ? 2.5 : pw * 0.06);
            clueRight = px + pw - (isCompact ? 2.5 : pw * 0.07);
            clueTop = py + ph * (isCompact ? 0.175 : 0.20);
            clueBottom = py + ph * (isCompact ? 0.90 : 0.79);
            bossBandX0 = stubX + (isCompact ? 3 : 6);
            bossBandX1 = px + pw - (isCompact ? 3 : 7);
            bossBandY = py + ph * 0.165;
        } else if (arch === 'bank-slip') {
            // Crisp banking statement card with slate-navy IBAN header band & AF/BIJ MUTATIE pill
            const r = Math.max(3.5, rw * 0.055);
            c.fillStyle = '#F7FAFC';
            c.strokeStyle = '#CBD5E1';
            c.lineWidth = 1.1;
            c.beginPath();
            c.roundRect(px, py, pw, ph, r);
            c.fill();
            c.stroke();
            c.clip();

            const hh = isCompact ? Math.max(9.5, ph * 0.15) : Math.max(14, ph * 0.17);
            c.fillStyle = '#1B2B44';
            c.beginPath();
            c.roundRect(px, py, pw, hh, r);
            c.fill();
            c.fillRect(px, py + hh * 0.5, pw, hh * 0.5);

            // Mini EMV chip square + IBAN
            const chipW = Math.max(isCompact ? 5 : 7, pw * 0.11);
            c.fillStyle = '#FACC15';
            c.beginPath();
            c.roundRect(px + pw * 0.07, py + hh * 0.26, chipW, hh * 0.48, 1.5);
            c.fill();

            c.fillStyle = '#FFFFFF';
            drawFittedLabel(
                c,
                isCompact ? 'BANK' : 'NL44 BANK 0192',
                px + pw * 0.22,
                py + hh * 0.52,
                pw * 0.72,
                Math.max(5, rw * 0.058),
                4.5,
                700,
                mono,
                'left'
            );

            if (isCompact) {
                c.fillStyle = '#CBD5E1';
                c.beginPath();
                c.roundRect(px + pw * 0.16, py + ph * 0.925, pw * 0.68, Math.max(2, ph * 0.034), 2);
                c.fill();
                clueTop = py + hh + 2;
                clueBottom = py + ph * 0.90;
            } else {
                const bh = ph * 0.11;
                c.fillStyle = '#E2E8F0';
                c.beginPath();
                c.roundRect(px + pw * 0.12, py + ph * 0.83, pw * 0.76, bh, bh / 2);
                c.fill();
                c.fillStyle = '#1E293B';
                drawFittedLabel(c, 'AF/BIJ MUTATIE', px + pw / 2, py + ph * 0.83 + bh / 2, pw * 0.70, Math.max(5.4, rw * 0.054), 4.8, 700, mono, 'center');

                clueTop = py + hh + ph * 0.04;
                clueBottom = py + ph * 0.80;
            }
            bossBandY = py + hh + (isCompact ? 1.8 : 2.5);
            glyphTone = '#1B2B44';
        } else if (arch === 'journal-memo') {
            // 2-hole punched archival ruled sheet with red margin & Debet | Credit T-bar
            const r = Math.max(3, rw * 0.04);
            c.fillStyle = '#F5F8FC';
            c.strokeStyle = '#C7D2E4';
            c.lineWidth = 1;
            c.beginPath();
            c.roundRect(px, py, pw, ph, r);
            c.fill();
            c.stroke();
            c.clip();

            // Faint horizontal accounting rules
            c.strokeStyle = 'rgba(148, 163, 184, 0.22)';
            c.lineWidth = 0.8;
            for (let ly = py + ph * 0.22; ly < py + ph - 6; ly += Math.max(7, ph * 0.085)) {
                c.beginPath();
                c.moveTo(px + 2, ly);
                c.lineTo(px + pw - 2, ly);
                c.stroke();
            }

            // Vertical red/pink margin line
            const mx = px + pw * (isCompact ? 0.13 : 0.16);
            c.strokeStyle = 'rgba(225, 29, 72, 0.38)';
            c.lineWidth = 1;
            c.beginPath();
            c.moveTo(mx, py + 2);
            c.lineTo(mx, py + ph - 2);
            c.stroke();

            // Header & Debet | Credit T-bar
            c.fillStyle = '#212A78';
            drawFittedLabel(
                c,
                isCompact ? 'MEMO' : 'MEMORIAAL',
                mx + (px + pw - mx) / 2,
                py + ph * (isCompact ? 0.105 : 0.11),
                px + pw - mx - 6,
                Math.max(5, rw * 0.06),
                4.5,
                700,
                mono,
                'center'
            );

            if (isCompact) {
                c.strokeStyle = '#94A3B8';
                c.lineWidth = 1;
                c.beginPath();
                c.moveTo(mx + 3, py + ph * 0.925);
                c.lineTo(px + pw - 4, py + ph * 0.925);
                c.stroke();
                clueTop = py + ph * 0.17;
                clueBottom = py + ph * 0.90;
            } else {
                const ty = py + ph * 0.83;
                c.strokeStyle = '#475569';
                c.lineWidth = 1.2;
                c.beginPath();
                c.moveTo(mx + 6, ty);
                c.lineTo(px + pw - 8, ty);
                c.moveTo(mx + (px + pw - mx) / 2, ty);
                c.lineTo(mx + (px + pw - mx) / 2, py + ph - 6);
                c.stroke();
                c.fillStyle = '#475569';
                drawFittedLabel(c, 'DEBET | CREDIT', mx + (px + pw - mx) / 2, ty + ph * 0.065, px + pw - mx - 10, Math.max(5, rw * 0.048), 4.6, 700, mono, 'center');
                clueTop = py + ph * 0.185;
                clueBottom = ty - ph * 0.02;
            }

            clueLeft = mx + (isCompact ? 2 : pw * 0.04);
            clueRight = px + pw - (isCompact ? 2.5 : pw * 0.06);
            bossBandX0 = mx + (isCompact ? 2.5 : 5);
            bossBandX1 = px + pw - (isCompact ? 2.5 : 5);
            bossBandY = py + ph * 0.16;
            glyphTone = '#212A78';
        } else if (arch === 'dossier-doc') {
            const sub = tpl.subStyle || 'kraft';
            const r = Math.max(3, rw * 0.045);
            if (sub === 'kraft') {
                // Manila kraft dossier with clipboard clasp & checkboxes
                c.fillStyle = '#F2E5CE';
                c.strokeStyle = '#C9B18B';
                c.lineWidth = 1.1;
                c.beginPath();
                c.roundRect(px, py + ph * 0.03, pw, ph * 0.97, r);
                c.fill();
                c.stroke();

                // Top metallic clipboard clip (drawn before clip so top protrusion shows cleanly)
                c.fillStyle = '#64748B';
                c.beginPath();
                c.roundRect(px + pw * 0.28, py, pw * 0.44, ph * (isCompact ? 0.075 : 0.085), 2.5);
                c.fill();

                c.beginPath();
                c.roundRect(px, py + ph * 0.03, pw, ph * 0.97, r);
                c.clip();

                // High-luminance reading patch in center
                const patchTop = isBoss
                    ? py + ph * (isCompact ? 0.22 : 0.195)
                    : py + ph * (isCompact ? 0.15 : 0.19);
                const patchBot = isCompact ? py + ph * 0.91 : py + ph * 0.79;
                c.fillStyle = '#FCF9F2';
                c.beginPath();
                c.roundRect(px + pw * (isCompact ? 0.05 : 0.06), patchTop, pw * (isCompact ? 0.90 : 0.88), Math.max(18, patchBot - patchTop), 3.5);
                c.fill();

                if (isCompact) {
                    c.fillStyle = '#A88E68';
                    c.fillRect(px + pw * 0.12, py + ph * 0.935, pw * 0.76, Math.max(1.8, ph * 0.028));
                    clueTop = patchTop + 2;
                    clueBottom = py + ph * 0.90;
                } else {
                    const cy = py + ph * 0.855;
                    const bs = Math.max(5, rw * 0.055);
                    c.strokeStyle = '#574631';
                    c.lineWidth = 1.1;
                    [0.10, 0.20, 0.30].forEach((ox, idx) => {
                        c.strokeRect(px + pw * ox, cy, bs, bs);
                        if (idx < 2) {
                            c.beginPath();
                            c.moveTo(px + pw * ox + 1, cy + bs * 0.5);
                            c.lineTo(px + pw * ox + bs * 0.45, cy + bs - 1);
                            c.lineTo(px + pw * ox + bs - 0.5, cy + 1);
                            c.stroke();
                        }
                    });
                    c.fillStyle = '#6B5335';
                    drawFittedLabel(c, 'DOSSIER', px + pw * 0.90, cy + bs / 2, pw * 0.46, Math.max(5, rw * 0.048), 4.6, 700, mono, 'right');

                    clueTop = patchTop + ph * 0.02;
                    clueBottom = py + ph * 0.78;
                }
                bossBandY = py + ph * 0.102;
            } else {
                // Heavy ivory contract/offerte with wax ribbon seal
                c.fillStyle = '#FCF9F1';
                c.strokeStyle = '#CEC5B2';
                c.lineWidth = 1.1;
                c.beginPath();
                c.roundRect(px, py, pw, ph, r);
                c.fill();
                c.stroke();
                c.clip();

                if (!isCompact) {
                    c.strokeStyle = '#E4DDD0';
                    c.strokeRect(px + 4, py + 4, pw - 8, ph - 8);
                }

                c.fillStyle = '#334155';
                drawFittedLabel(
                    c,
                    isCompact ? 'DOSSIER' : 'OVEREENKOMST',
                    px + pw / 2,
                    py + ph * (isCompact ? 0.105 : 0.115),
                    pw * 0.84,
                    Math.max(5, rw * 0.058),
                    4.5,
                    700,
                    mono,
                    'center'
                );

                if (isCompact) {
                    c.fillStyle = '#B91C1C';
                    c.beginPath();
                    c.arc(px + pw * 0.82, py + ph * 0.93, Math.max(2.3, rw * 0.048), 0, Math.PI * 2);
                    c.fill();
                    clueTop = py + ph * 0.17;
                    clueBottom = py + ph * 0.89;
                } else {
                    const sy = py + ph * 0.88;
                    c.strokeStyle = '#94A3B8';
                    c.setLineDash([2, 2]);
                    c.beginPath();
                    c.moveTo(px + pw * 0.12, sy);
                    c.lineTo(px + pw * 0.64, sy);
                    c.stroke();
                    c.setLineDash([]);

                    const sx = px + pw * 0.80, sr = Math.max(5.5, rw * 0.068);
                    c.fillStyle = '#1D4ED8';
                    c.beginPath();
                    c.moveTo(sx - sr * 0.5, sy);
                    c.lineTo(sx - sr * 0.9, sy + sr * 1.3);
                    c.lineTo(sx - sr * 0.1, sy + sr * 0.9);
                    c.moveTo(sx + sr * 0.5, sy);
                    c.lineTo(sx + sr * 0.9, sy + sr * 1.3);
                    c.lineTo(sx + sr * 0.1, sy + sr * 0.9);
                    c.fill();
                    c.fillStyle = '#B91C1C';
                    c.beginPath();
                    c.arc(sx, sy - 2, sr, 0, Math.PI * 2);
                    c.fill();

                    clueTop = py + ph * 0.19;
                    clueBottom = py + ph * 0.80;
                }
                bossBandX0 = px + (isCompact ? 4 : 7);
                bossBandX1 = px + pw - (isCompact ? 4 : 7);
                bossBandY = py + ph * 0.162;
            }
        } else {
            // junk-mail: flyer | spiral | post | news
            const sub = tpl.subStyle || 'flyer';
            const r = Math.max(3, rw * 0.045);
            if (sub === 'spiral') {
                // Yellowed spiral notepad kladblaadje
                c.fillStyle = '#FEF3C7';
                c.strokeStyle = '#EAB308';
                c.lineWidth = 1;
                c.beginPath();
                c.roundRect(px, py + ph * 0.04, pw, ph * 0.96, r);
                c.fill();
                c.stroke();

                // Spiral wire loops along top edge
                c.strokeStyle = '#475569';
                c.lineWidth = isCompact ? 1.1 : 1.5;
                for (let k = 0; k < 7; k++) {
                    const lx = px + pw * (0.12 + k * 0.125);
                    c.beginPath();
                    c.arc(lx, py + ph * 0.045, Math.max(1.5, rw * 0.025), 0, Math.PI * 2);
                    c.stroke();
                }

                c.beginPath();
                c.roundRect(px, py + ph * 0.04, pw, ph * 0.96, r);
                c.clip();

                clueTop = py + ph * (isCompact ? 0.14 : 0.16);
                clueBottom = py + ph * (isCompact ? 0.91 : 0.88);
                bossBandY = py + ph * 0.098;
            } else if (sub === 'post') {
                // Stamped personal postcard
                c.fillStyle = '#FFFDF7';
                c.strokeStyle = '#DFC7B8';
                c.lineWidth = 1.2;
                c.beginPath();
                c.roundRect(px, py, pw, ph, r);
                c.fill();
                c.stroke();
                c.clip();

                // Postage stamp + wavy postmark lines in top-right
                const stW = Math.max(isCompact ? 6.5 : 10, pw * (isCompact ? 0.15 : 0.18));
                const stH = stW * 1.15;
                const stX = px + pw - stW - (isCompact ? 3.5 : 6);
                const stY = py + (isCompact ? 3.5 : 6);
                c.fillStyle = '#F43F5E';
                c.fillRect(stX, stY, stW, stH);
                if (!isCompact) {
                    c.strokeStyle = '#94A3B8';
                    c.lineWidth = 1;
                    for (let wv = 0; wv < 3; wv++) {
                        c.beginPath();
                        c.moveTo(stX - pw * 0.28, stY + 4 + wv * 4);
                        c.quadraticCurveTo(stX - pw * 0.18, stY + 1 + wv * 4, stX - pw * 0.08, stY + 4 + wv * 4);
                        c.stroke();
                    }
                }
                clueTop = stY + stH + (isCompact ? 2 : 4);
                clueBottom = py + ph * (isCompact ? 0.91 : 0.88);
                bossBandY = stY + stH + 2.5;
            } else if (sub === 'news') {
                // 2-column aged newsprint
                c.fillStyle = '#EAE6DC';
                c.strokeStyle = '#BEB8AA';
                c.lineWidth = 1;
                c.beginPath();
                c.roundRect(px, py, pw, ph, 3);
                c.fill();
                c.stroke();
                c.clip();

                c.fillStyle = '#1E293B';
                drawFittedLabel(
                    c,
                    isCompact ? 'KRANT' : 'WEEKBLAD',
                    px + pw / 2,
                    py + ph * 0.105,
                    pw * 0.86,
                    Math.max(5, rw * 0.068),
                    4.5,
                    800,
                    mono,
                    'center'
                );
                c.strokeStyle = '#475569';
                c.lineWidth = 1;
                c.beginPath();
                c.moveTo(px + (isCompact ? 3 : 6), py + ph * 0.16);
                c.lineTo(px + pw - (isCompact ? 3 : 6), py + ph * 0.16);
                c.stroke();

                if (isCompact) {
                    c.strokeStyle = '#94A3B8';
                    c.beginPath();
                    c.moveTo(px + pw * 0.10, py + ph * 0.93);
                    c.lineTo(px + pw * 0.90, py + ph * 0.93);
                    c.stroke();
                    clueTop = py + ph * 0.18;
                    clueBottom = py + ph * 0.90;
                } else {
                    c.strokeStyle = '#94A3B8';
                    c.lineWidth = 1.4;
                    for (let row = 0; row < 3; row++) {
                        const ly = py + ph * (0.81 + row * 0.048);
                        c.beginPath();
                        c.moveTo(px + pw * 0.09, ly); c.lineTo(px + pw * 0.46, ly);
                        c.moveTo(px + pw * 0.54, ly); c.lineTo(px + pw * 0.91, ly);
                        c.stroke();
                    }
                    clueTop = py + ph * 0.19;
                    clueBottom = py + ph * 0.77;
                }
                bossBandY = py + ph * 0.175;
            } else {
                // Retail promo flyer with banner & ACTIE! starburst
                c.fillStyle = '#FFFDF5';
                c.strokeStyle = '#FDBA74';
                c.lineWidth = 1.2;
                c.beginPath();
                c.roundRect(px, py, pw, ph, r);
                c.fill();
                c.stroke();
                c.clip();

                const hh = isCompact ? Math.max(9.5, ph * 0.15) : Math.max(14, ph * 0.17);
                c.fillStyle = '#EA580C';
                c.beginPath();
                c.roundRect(px, py, pw, hh, r);
                c.fill();
                c.fillRect(px, py + hh * 0.5, pw, hh * 0.5);
                c.fillStyle = '#FFFFFF';
                drawFittedLabel(
                    c,
                    isCompact ? 'ACTIE' : 'FOLDER',
                    px + pw * 0.08,
                    py + hh * 0.52,
                    pw * (isCompact ? 0.84 : 0.56),
                    Math.max(5, rw * 0.066),
                    4.5,
                    800,
                    mono,
                    'left'
                );

                if (!isCompact) {
                    const bx = px + pw * 0.80, by = py + hh * 0.95, br = Math.max(7, rw * 0.095);
                    c.fillStyle = '#FACC15';
                    c.beginPath();
                    for (let p = 0; p < 16; p++) {
                        const ang = (p * Math.PI) / 8;
                        const rad = p % 2 === 0 ? br : br * 0.65;
                        const sxp = bx + Math.cos(ang) * rad;
                        const syp = by + Math.sin(ang) * rad;
                        if (p === 0) c.moveTo(sxp, syp); else c.lineTo(sxp, syp);
                    }
                    c.closePath();
                    c.fill();
                }

                const footRuleY = py + ph * (isCompact ? 0.93 : 0.86);
                c.strokeStyle = '#FB923C';
                c.setLineDash([3, 2]);
                c.beginPath();
                c.moveTo(px + (isCompact ? 3 : 6), footRuleY);
                c.lineTo(px + pw - (isCompact ? 3 : 6), footRuleY);
                c.stroke();
                c.setLineDash([]);

                clueTop = py + hh + (isCompact ? 2 : ph * 0.06);
                clueBottom = py + ph * (isCompact ? 0.90 : 0.83);
                if (!isCompact) {
                    bossBandX0 = px + pw * 0.07;
                    bossBandX1 = px + pw * 0.58;
                    bossBandY = py + hh + 3;
                    bossAlign = 'left';
                } else {
                    bossBandY = py + hh + 1.8;
                }
                glyphTone = '#C2410C';
            }
        }

        // Boss Level 10 crimson CONTROLE sub-header audit band (100% collision-free & neutral across Verkoop/Inkoop!)
        if (isBoss) {
            const availBossW = Math.max(20, bossBandX1 - bossBandX0);
            const cw = Math.min(availBossW, Math.max(isCompact ? 24 : 44, rw * (isCompact ? 0.64 : 0.44)));
            const ch = isCompact ? Math.max(7.5, ph * 0.095) : Math.max(10.5, ph * 0.072);
            const cx0 = bossAlign === 'left'
                ? bossBandX0
                : bossBandX0 + (availBossW - cw) / 2;

            c.fillStyle = '#D81835';
            c.beginPath();
            c.roundRect(cx0, bossBandY, cw, ch, 2.5);
            c.fill();
            c.fillStyle = '#FFFFFF';
            drawFittedLabel(
                c,
                'CONTROLE',
                cx0 + cw / 2,
                bossBandY + ch * 0.52,
                cw - 4,
                Math.max(4.6, rw * 0.046),
                4.2,
                700,
                mono,
                'center'
            );
            clueTop = Math.max(clueTop, bossBandY + ch + (isCompact ? 2 : 3.5));
        }

        // -------------------------------------------------------------
        //  High-Contrast Central "Clue Window" (Glyph + Title + Clue)
        // -------------------------------------------------------------
        const zoneW = Math.max(20, clueRight - clueLeft);
        const zoneH = Math.max(16, clueBottom - clueTop);
        const midX = (clueLeft + clueRight) / 2;

        const maxTitleLines = isCompact ? 3 : 2;
        const maxSubLines = isCompact ? 3 : 2;
        const minTitleFs = isCompact ? 4.5 : 8.0;
        const minSubFs = isCompact ? 4.4 : 7.4;

        let showGlyph = !isCompact && zoneH >= 52 && rw >= 86;
        let glyphR = showGlyph ? Math.min(zoneH * 0.16, rw * 0.102, 14.5) : 0;
        let cursorY = clueTop + (showGlyph ? glyphR * 2.2 + 3.5 : (isCompact ? 1.5 : 3));

        let baseTitleFs = Math.max(isCompact ? 5.6 : 8.2, Math.min(16.5, rw * (isCompact ? 0.122 : 0.108)));
        let titleFit = fitTextBlock(c, tpl.t, zoneW, baseTitleFs, minTitleFs, 800, sans, maxTitleLines);
        let baseSubFs = Math.max(isCompact ? 5.0 : 7.2, titleFit.size * 0.85);
        let subFit = fitTextBlock(c, tpl.s, zoneW, baseSubFs, minSubFs, 700, sans, maxSubLines);

        const gapBetween = isCompact ? 1.5 : 2.5;
        const computeBlockH = (tf, sf) => tf.lines.length * tf.size * 1.13 + gapBetween + sf.lines.length * sf.size * 1.13;
        let textBlockH = computeBlockH(titleFit, subFit);

        // If glyph + text feels tight (e.g. Boss sub-header + 4 wrapped lines), shrink or drop glyph first
        if (showGlyph && textBlockH > (clueBottom - cursorY)) {
            glyphR *= 0.72;
            cursorY = clueTop + glyphR * 2.1 + 2.5;
            if (textBlockH > (clueBottom - cursorY)) {
                showGlyph = false;
                glyphR = 0;
                cursorY = clueTop + 2.5;
            }
        }

        // Guarantee total wrapped text height fits cleanly inside [cursorY, clueBottom]
        let availTextH = Math.max(12, clueBottom - cursorY);
        for (let shrinkPass = 0; shrinkPass < 5 && textBlockH > availTextH; shrinkPass++) {
            const ratio = Math.max(0.76, (availTextH / textBlockH) * 0.95);
            const nextTitleFs = Math.max(4.4, titleFit.size * ratio);
            const nextSubFs = Math.max(4.3, subFit.size * ratio);
            titleFit = fitTextBlock(c, tpl.t, zoneW, nextTitleFs, 4.4, 800, sans, maxTitleLines);
            subFit = fitTextBlock(c, tpl.s, zoneW, nextSubFs, 4.3, 700, sans, maxSubLines);
            textBlockH = computeBlockH(titleFit, subFit);
        }

        if (showGlyph) {
            const gy = clueTop + glyphR + 1.5;
            c.fillStyle = 'rgba(226, 232, 240, 0.55)';
            c.beginPath();
            c.arc(midX, gy, glyphR * 1.12, 0, Math.PI * 2);
            c.fill();
            drawDocGlyph(c, tpl.glyph, midX, gy, glyphR * 0.82, glyphTone);
        }

        const titleLineH = titleFit.size * 1.13;
        const subLineH = subFit.size * 1.13;
        let startTextY = cursorY + Math.max(0, (availTextH - textBlockH) * 0.40) + titleFit.size * 0.5;

        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillStyle = '#1B2432';
        c.font = `800 ${titleFit.size.toFixed(2)}px ${sans}`;
        titleFit.lines.forEach(line => {
            c.fillText(line, midX, startTextY);
            startTextY += titleLineH;
        });

        startTextY += gapBetween - (titleLineH - subLineH) * 0.35;
        c.fillStyle = '#384557';
        c.font = `700 ${subFit.size.toFixed(2)}px ${sans}`;
        subFit.lines.forEach(line => {
            c.fillText(line, midX, startTextY);
            startTextY += subLineH;
        });

        c.restore(); // End clipped paper interior

        // Punch out true transparent binder holes on journal-memo after interior drawing
        if (arch === 'journal-memo') {
            const holeR = Math.max(isCompact ? 1.7 : 2.6, rw * (isCompact ? 0.026 : 0.032));
            const holeX = px + pw * (isCompact ? 0.068 : 0.08);
            [py + ph * 0.32, py + ph * 0.68].forEach(hy => {
                c.save();
                c.globalCompositeOperation = 'destination-out';
                c.beginPath();
                c.arc(holeX, hy, holeR, 0, Math.PI * 2);
                c.fill();
                c.restore();
                c.strokeStyle = '#94A3B8';
                c.lineWidth = isCompact ? 0.8 : 1;
                c.beginPath();
                c.arc(holeX, hy, holeR, 0, Math.PI * 2);
                c.stroke();
            });
        }

        spriteCache.set(key, off);
        return off;
    }

    // -----------------------------------------------------------------
    //  8. Miniature Document Preview SVG (for Mistake Explain & Level-Up)
    // -----------------------------------------------------------------
    function docPreviewSvg(tpl) {
        if (!tpl) return '';
        const arch = tpl.archetype || 'invoice';
        const esc = DSort.esc || (s => String(s));
        let bg = '#FDFCF8', band = '#263244', bandText = 'FACTUUR', extra = '';

        if (arch === 'credit-note') {
            bg = '#FAF6EE'; band = '#334155'; bandText = 'CREDITNOTA';
            extra = `<rect x="74" y="29" width="46" height="14" rx="2" fill="#FEF2F2" stroke="#7F1D1D" stroke-width="1.2" transform="rotate(-6 97 36)"/><text x="97" y="39" text-anchor="middle" font-size="6.5" font-weight="800" fill="#7F1D1D" font-family="JetBrains Mono,monospace">RETOUR -€</text>`;
        } else if (arch === 'thermal-slip') {
            bg = '#F7F5EC'; band = '#1E293B'; bandText = 'KASSABON';
            extra = `<g fill="#1E293B" transform="translate(26,136)"><rect x="0" width="3" height="14"/><rect x="6" width="1.5" height="14"/><rect x="11" width="4" height="14"/><rect x="19" width="2" height="14"/><rect x="25" width="3.5" height="14"/><rect x="33" width="1.5" height="14"/><rect x="38" width="4" height="14"/><rect x="46" width="2" height="14"/><rect x="52" width="3" height="14"/><rect x="59" width="4" height="14"/><rect x="67" width="2" height="14"/><rect x="73" width="3" height="14"/></g>`;
        } else if (arch === 'cash-voucher') {
            bg = '#FAF5E8'; band = '#574631'; bandText = 'KASBEWIJS';
            extra = `<line x1="18" y1="26" x2="18" y2="158" stroke="#B8A98E" stroke-dasharray="3,3"/><path d="M70 146c8-8 14 4 22-4s12 2 18-1" fill="none" stroke="#1D4ED8" stroke-width="1.8"/>`;
        } else if (arch === 'bank-slip') {
            bg = '#F7FAFC'; band = '#1B2B44'; bandText = 'NL44 BANK 0192';
            extra = `<rect x="20" y="136" width="92" height="15" rx="7.5" fill="#E2E8F0"/><text x="66" y="146" text-anchor="middle" font-size="7" font-weight="800" fill="#1E293B" font-family="JetBrains Mono,monospace">AF/BIJ MUTATIE</text>`;
        } else if (arch === 'journal-memo') {
            bg = '#F5F8FC'; band = '#212A78'; bandText = 'MEMORIAAL';
            extra = `<circle cx="11" cy="60" r="4" fill="#E2E8F0" stroke="#94A3B8"/><circle cx="11" cy="112" r="4" fill="#E2E8F0" stroke="#94A3B8"/><line x1="22" y1="24" x2="22" y2="160" stroke="#FDA4AF"/><text x="72" y="148" text-anchor="middle" font-size="7" font-weight="800" fill="#475569" font-family="JetBrains Mono,monospace">DEBET | CREDIT</text>`;
        } else if (arch === 'dossier-doc') {
            bg = tpl.subStyle === 'kraft' ? '#F2E5CE' : '#FCF9F1';
            band = '#475569';
            bandText = tpl.subStyle === 'kraft' ? 'DOSSIER / BON' : 'OVEREENKOMST';
            extra = `<circle cx="104" cy="144" r="8" fill="#B91C1C"/>`;
        } else if (arch === 'junk-mail') {
            bg = tpl.subStyle === 'spiral' ? '#FEF3C7' : '#FFFDF5';
            band = '#EA580C';
            bandText = tpl.subStyle === 'spiral' ? 'KLADNOTITIE' : tpl.subStyle === 'news' ? 'WEEKBLAD' : 'RECLAME';
        } else {
            extra = `<rect x="52" y="136" width="66" height="16" rx="3" fill="#F1F5F9" stroke="#CBD5E1"/><text x="85" y="146.5" text-anchor="middle" font-size="6.8" font-weight="800" fill="#1E293B" font-family="JetBrains Mono,monospace">BTW 21% | €</text>`;
        }

        // Split title and subtitle cleanly into SVG tspans (space first, then hyphen!)
        const splitTwo = (str, lim) => {
            const s = String(str || '');
            if (s.length <= lim) return [s];
            const idx = s.lastIndexOf(' ', lim);
            if (idx > 3) return [s.slice(0, idx), s.slice(idx + 1)];
            const hIdx = s.lastIndexOf('-', lim);
            if (hIdx > 2) return [s.slice(0, hIdx + 1), s.slice(hIdx + 1)];
            return [s.slice(0, lim), s.slice(lim)];
        };
        const tLines = splitTwo(tpl.t, 18);
        const sLines = splitTwo(tpl.s, 22);

        return `<svg viewBox="0 0 132 166" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(tpl.t)}">
            <rect x="2" y="2" width="128" height="162" rx="8" fill="${bg}" stroke="#CFC8BA" stroke-width="1.5"/>
            <rect x="2" y="2" width="128" height="24" rx="7" fill="${band}"/>
            <rect x="2" y="14" width="128" height="12" fill="${band}"/>
            <text x="66" y="17" text-anchor="middle" font-size="8.5" font-weight="800" fill="#FFFFFF" font-family="JetBrains Mono,monospace">${esc(bandText)}</text>
            ${extra}
            <text x="66" y="${tLines.length > 1 ? 74 : 80}" text-anchor="middle" font-size="11.5" font-weight="900" fill="#1B2432" font-family="Figtree,sans-serif">
                ${tLines.map((ln, idx) => `<tspan x="66" dy="${idx === 0 ? 0 : 13}">${esc(ln)}</tspan>`).join('')}
            </text>
            <text x="66" y="${tLines.length > 1 ? 104 : 100}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#384557" font-family="Figtree,sans-serif">
                ${sLines.map((ln, idx) => `<tspan x="66" dy="${idx === 0 ? 0 : 11.5}">${esc(ln)}</tspan>`).join('')}
            </text>
        </svg>`;
    }

    DSort.Graphics = {
        catSvg,
        powerupSvg,
        uiIconSvg,
        bossSvg,
        heroStillLifeSvg,
        docPreviewSvg,
        getDocSprite,
        clearSpriteCache,
        drawCatVector,
        drawDocGlyph,
        wrapText,
        fitTextBlock
    };
})();
