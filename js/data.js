// =====================================================================
//  BOEKHOUD SORTEERDER PRO — Static Data & Archetype Mapping (js/data.js)
// =====================================================================
(function () {
    'use strict';
    const DSort = window.DSort = window.DSort || {};

    const CATEGORIES = [
        {
            id: 'verkoop',
            label: 'Verkoop',
            shortLabel: 'Verkoop',
            color: '#1A62D6',
            hi: '#2E77EA',
            dark: '#12459B',
            tint: '#EBF2FD',
            stamp: 'GEBOEKT',
            info: 'Facturen die jij naar klanten stuurt (verkoop op rekening) en creditnota’s aan klanten.'
        },
        {
            id: 'inkoop',
            label: 'Inkoop',
            shortLabel: 'Inkoop',
            color: '#CC700F',
            hi: '#E28620',
            dark: '#965008',
            tint: '#FDF3E7',
            stamp: 'GEBOEKT',
            info: 'Facturen die je van leveranciers krijgt en later betaalt, en creditnota’s van leveranciers.'
        },
        {
            id: 'kas',
            label: 'Kas',
            shortLabel: 'Kas',
            color: '#12965E',
            hi: '#1CB273',
            dark: '#0B6941',
            tint: '#E8F8F0',
            stamp: 'GEBOEKT',
            info: 'Alles wat contant (munten en briefjes) binnenkomt of uitgaat via de kassa.'
        },
        {
            id: 'bank',
            label: 'Bank',
            shortLabel: 'Bank',
            color: '#D81835',
            hi: '#EE2F4C',
            dark: '#9B0E24',
            tint: '#FDECEF',
            stamp: 'GEBOEKT',
            info: 'Alles wat via de bankrekening binnenkomt of uitgaat: bankafschriften, pin, rente, automatische incasso.'
        },
        {
            id: 'memoriaal',
            label: 'Memoriaal',
            shortLabel: 'Memo.',
            color: '#3340AC',
            hi: '#4957C6',
            dark: '#212A78',
            tint: '#ECEEFB',
            stamp: 'GEBOEKT',
            info: 'Boekingen zonder geldstroom of factuur: afschrijvingen, correcties, voorraadverschillen, loonjournaal.'
        },
        {
            id: 'overige',
            label: 'Overige',
            shortLabel: 'Overige',
            color: '#128596',
            hi: '#1BA0B3',
            dark: '#0B5D69',
            tint: '#E7F6F8',
            stamp: 'BEWAARD',
            info: 'Belangrijke documenten die je bewaart maar (nog) niet boekt: offertes, pakbonnen, orderbevestigingen, contracten.'
        },
        {
            id: 'prullenbak',
            label: 'Prullenbak',
            shortLabel: 'Prul.',
            color: '#4A5B6E',
            hi: '#62758A',
            dark: '#33404F',
            tint: '#EEF1F5',
            stamp: 'WEG ERMEE',
            info: 'Alles wat niets met de administratie te maken heeft: reclame, kladjes, oude kranten.'
        }
    ];

    const catById = id => CATEGORIES.find(c => c.id === id);

    const ARCHETYPES = [
        'invoice',
        'credit-note',
        'thermal-slip',
        'cash-voucher',
        'bank-slip',
        'journal-memo',
        'dossier-doc',
        'junk-mail'
    ];

    // d = moeilijkheid (1 = basis, 2 = gevorderd, 3 = realistisch/lastig)
    // Exact 36 documents with preserved Dutch copy (cat, d, i, t, s, why) + physical archetype metadata
    const DOCS = [
        // VERKOOP
        { id: 'doc-01', cat: 'verkoop', d: 1, i: '🧾', t: 'Verkoopfactuur', s: 'Aan klant, op rekening', archetype: 'invoice', glyph: 'invoice', code: 'FAC-2041', why: 'Je verkoopt op rekening: de klant betaalt later. Verkoopfacturen boek je in het verkoopboek.' },
        { id: 'doc-02', cat: 'verkoop', d: 2, i: '↩️', t: 'Credit-verkoopfactuur', s: 'Retour van klant', archetype: 'credit-note', glyph: 'return-left', code: 'CRD-108', why: 'Een creditnota die jij aan een klant stuurt, verlaagt een eerdere verkoop. Die hoort ook in het verkoopboek.' },
        { id: 'doc-03', cat: 'verkoop', d: 3, i: '🥖', t: 'Factuur aan Bakkerij Jansen', s: 'Betalen binnen 30 dagen', archetype: 'invoice', glyph: 'bakery', code: 'FAC-2089', why: 'Jij stuurt de factuur en de klant betaalt binnen 30 dagen: verkoop op rekening → verkoopboek.' },
        { id: 'doc-04', cat: 'verkoop', d: 3, i: '🏷️', t: 'Creditnota aan klant', s: 'Korting achteraf', archetype: 'credit-note', glyph: 'tag', code: 'CRD-142', why: 'Een korting achteraf aan een klant verlaagt je verkoop → verkoopboek.' },
        { id: 'doc-05', cat: 'verkoop', d: 3, i: '🛒', t: 'Factuur webshoporder', s: 'Klant betaalt achteraf', archetype: 'invoice', glyph: 'cart', code: 'WEB-9921', why: 'De klant betaalt later, dus het is een verkoop op rekening → verkoopboek.' },
        // INKOOP
        { id: 'doc-06', cat: 'inkoop', d: 1, i: '📦', t: 'Inkoopfactuur', s: 'Van leverancier', archetype: 'invoice', glyph: 'parcel', code: 'FAC-7712', why: 'Je koopt op rekening bij een leverancier en betaalt later → inkoopboek.' },
        { id: 'doc-07', cat: 'inkoop', d: 2, i: '↪️', t: 'Credit-inkoopfactuur', s: 'Retour naar leverancier', archetype: 'credit-note', glyph: 'return-right', code: 'CRD-419', why: 'Een creditnota van je leverancier verlaagt een eerdere inkoop → inkoopboek.' },
        { id: 'doc-08', cat: 'inkoop', d: 3, i: '🏬', t: 'Factuur groothandel Makro', s: 'Betalen binnen 14 dagen', archetype: 'invoice', glyph: 'store', code: 'MAK-5510', why: 'Een factuur van een leverancier die je later betaalt → inkoopboek.' },
        { id: 'doc-09', cat: 'inkoop', d: 3, i: '⚡', t: 'Factuur energieleverancier', s: 'Betalen binnen 30 dagen', archetype: 'invoice', glyph: 'bolt', code: 'ENE-3012', why: 'Ook een factuur voor kosten (zoals energie) die je later betaalt, is een inkoopfactuur → inkoopboek.' },
        { id: 'doc-10', cat: 'inkoop', d: 3, i: '👕', t: 'Factuur kledingleverancier', s: 'Nieuwe wintercollectie', archetype: 'invoice', glyph: 'shirt', code: 'MOD-8840', why: 'Je ontvangt een factuur voor handelsgoederen en betaalt later → inkoopboek.' },
        // KAS
        { id: 'doc-11', cat: 'kas', d: 1, i: '💶', t: 'Kassabon', s: 'Contante verkoop', archetype: 'thermal-slip', glyph: 'cash', code: 'BON #0418', why: 'De klant betaalt direct contant: het geld komt in de kassa → kasboek.' },
        { id: 'doc-12', cat: 'kas', d: 2, i: '🧑‍💼', t: 'Kasdeclaratie', s: 'Medewerker krijgt contant terug', archetype: 'cash-voucher', glyph: 'staff', code: 'KAS-019', why: 'De medewerker krijgt voorgeschoten geld contant uit de kas terug → kasboek.' },
        { id: 'doc-13', cat: 'kas', d: 2, i: '✉️', t: 'Bonnetje postzegels', s: 'Contant betaald', archetype: 'thermal-slip', glyph: 'mail', code: 'BON #0912', why: 'Contant betaald uit de kas → kasboek.' },
        { id: 'doc-14', cat: 'kas', d: 3, i: '⛽', t: 'Tankbon', s: 'Contant afgerekend', archetype: 'thermal-slip', glyph: 'fuel', code: 'BON #2204', why: 'Een contante uitgave uit de kas → kasboek.' },
        { id: 'doc-15', cat: 'kas', d: 3, i: '🤝', t: 'Kwitantie', s: 'Contant ontvangen van klant', archetype: 'cash-voucher', glyph: 'handshake', code: 'KWI-084', why: 'Een kwitantie bewijst dat je contant geld hebt ontvangen → kasboek.' },
        // BANK
        { id: 'doc-16', cat: 'bank', d: 1, i: '📥', t: 'Bankafschrift', s: 'Ontvangst van klant', archetype: 'bank-slip', glyph: 'inbox', code: 'NL44 BANK 0192', why: 'Het geld komt binnen op je bankrekening → bankboek.' },
        { id: 'doc-17', cat: 'bank', d: 1, i: '💳', t: 'Bankafschrift', s: 'Betaling aan leverancier', archetype: 'bank-slip', glyph: 'card', code: 'NL44 BANK 0192', why: 'Het geld gaat van je bankrekening af → bankboek.' },
        { id: 'doc-18', cat: 'bank', d: 2, i: '📲', t: 'Pin-bijschrijving', s: 'Pinbetalingen van de dag', archetype: 'bank-slip', glyph: 'pin', code: 'PIN-DAGBATCH', why: 'Pinbetalingen komen op de bankrekening binnen, niet in de kassa → bankboek.' },
        { id: 'doc-19', cat: 'bank', d: 2, i: '📈', t: 'Bankafschrift', s: 'Rente bijgeschreven', archetype: 'bank-slip', glyph: 'trend-up', code: 'NL44 BANK 0192', why: 'Rente wordt via de bankrekening verrekend → bankboek.' },
        { id: 'doc-20', cat: 'bank', d: 3, i: '🏠', t: 'Bankafschrift', s: 'Huur juni afgeschreven', archetype: 'bank-slip', glyph: 'building', code: 'INCASSO-06', why: 'De huur is van de bankrekening afgeschreven → bankboek.' },
        { id: 'doc-21', cat: 'bank', d: 3, i: '🏛️', t: 'Bankafschrift', s: 'Btw betaald aan Belastingdienst', archetype: 'bank-slip', glyph: 'columns', code: 'BTW-AANGIFTE', why: 'De btw is via de bank betaald → bankboek.' },
        // MEMORIAAL
        { id: 'doc-22', cat: 'memoriaal', d: 1, i: '📉', t: 'Afschrijving', s: 'Inventaris, dit jaar', archetype: 'journal-memo', glyph: 'trend-down', code: 'MEM-001', why: 'Afschrijving is een boeking zonder geldstroom of factuur → memoriaal.' },
        { id: 'doc-23', cat: 'memoriaal', d: 2, i: '📊', t: 'Voorraadverschil', s: 'Na telling magazijn', archetype: 'journal-memo', glyph: 'bars', code: 'MEM-014', why: 'Een verschil na telling corrigeer je met een memoriaalboeking: er gaat geen geld in of uit.' },
        { id: 'doc-24', cat: 'memoriaal', d: 2, i: '✏️', t: 'Correctieboeking', s: 'Verkeerde rekening geboekt', archetype: 'journal-memo', glyph: 'pencil', code: 'MEM-027', why: 'Een fout in de boekhouding herstel je via het memoriaal.' },
        { id: 'doc-25', cat: 'memoriaal', d: 3, i: '👥', t: 'Loonjournaalpost', s: 'Salarissen juni', archetype: 'journal-memo', glyph: 'people', code: 'LJP-06', why: 'De loonjournaalpost legt de loonkosten vast; er beweegt op dat moment geen geld → memoriaal.' },
        { id: 'doc-26', cat: 'memoriaal', d: 3, i: '📅', t: 'Nog te betalen kosten', s: 'Einde boekjaar', archetype: 'journal-memo', glyph: 'calendar', code: 'MEM-DEC', why: 'Overlopende posten aan het einde van het jaar zijn memoriaalboekingen.' },
        // OVERIGE
        { id: 'doc-27', cat: 'overige', d: 1, i: '📝', t: 'Offerte', s: 'Prijsvoorstel aan klant', archetype: 'dossier-doc', subStyle: 'seal', glyph: 'offer', code: 'OFF-310', why: 'Een offerte is nog geen verkoop: er is geen transactie, dus niet boeken → overige.' },
        { id: 'doc-28', cat: 'overige', d: 2, i: '📋', t: 'Pakbon', s: 'Bij levering goederen', archetype: 'dossier-doc', subStyle: 'kraft', glyph: 'clipboard', code: 'PAK-802', why: 'Een pakbon laat zien wát er geleverd is, maar je boekt pas als de factuur komt → overige.' },
        { id: 'doc-29', cat: 'overige', d: 2, i: '✅', t: 'Orderbevestiging', s: 'Van leverancier', archetype: 'dossier-doc', subStyle: 'kraft', glyph: 'check-doc', code: 'ORD-514', why: 'Een bevestiging van een bestelling is nog geen factuur → overige.' },
        { id: 'doc-30', cat: 'overige', d: 3, i: '🗒️', t: 'Inkooporder', s: 'Bestelling bij leverancier', archetype: 'dossier-doc', subStyle: 'kraft', glyph: 'order-pad', code: 'INK-229', why: 'Een bestelling is nog geen inkoop: je boekt pas als de factuur komt → overige.' },
        { id: 'doc-31', cat: 'overige', d: 3, i: '📑', t: 'Huurcontract', s: 'Nieuw winkelpand', archetype: 'dossier-doc', subStyle: 'seal', glyph: 'contract', code: 'CTR-2026', why: 'Een contract bewaar je, maar je boekt het niet. De huurbetalingen boek je later → overige.' },
        // PRULLENBAK
        { id: 'doc-32', cat: 'prullenbak', d: 1, i: '📰', t: 'Reclamefolder', s: 'Aanbieding supermarkt', archetype: 'junk-mail', subStyle: 'flyer', glyph: 'promo', code: 'ACTIE!', why: 'Reclame heeft niets met je administratie te maken → prullenbak.' },
        { id: 'doc-33', cat: 'prullenbak', d: 1, i: '🗯️', t: 'Kladblaadje', s: 'Boodschappenlijstje', archetype: 'junk-mail', subStyle: 'spiral', glyph: 'note', code: 'KLAD', why: 'Een kladje is geen bewijsstuk → prullenbak.' },
        { id: 'doc-34', cat: 'prullenbak', d: 2, i: '💌', t: 'Privé post', s: 'Verjaardagskaart', archetype: 'junk-mail', subStyle: 'post', glyph: 'postcard', code: 'POST', why: 'Privé post hoort niet in de zakelijke administratie → niet in een dagboek.' },
        { id: 'doc-35', cat: 'prullenbak', d: 2, i: '🗞️', t: 'Verlopen krant', s: 'Van vorige week', archetype: 'junk-mail', subStyle: 'news', glyph: 'newspaper', code: 'EDITIE 24', why: 'Een oude krant is geen bewijsstuk → prullenbak.' },
        { id: 'doc-36', cat: 'prullenbak', d: 3, i: '🍕', t: 'Flyer pizzeria', s: 'Bezorgactie', archetype: 'junk-mail', subStyle: 'flyer', glyph: 'pizza', code: '2+1 GRATIS', why: 'Reclame, geen bewijsstuk → prullenbak.' }
    ];

    const POWERUPS = [
        { id: 'star',    label: 'Mario-ster',  icon: '⭐', duration: 600, tip: 'Alles is nu goed! Tik op een willekeurige map.' },
        { id: 'glasses', label: 'Scan-bril',   icon: '👓', duration: 420, tip: 'De dagboeknamen staan nu tijdelijk op de documenten.' },
        { id: 'freezer', label: 'Tijdvriezer', icon: '❄️', duration: 480, tip: 'Alles gaat 50% langzamer. Gebruik dit als het druk wordt!' },
        { id: 'magnet',  label: 'Magneet',     icon: '🧲', duration: 480, tip: 'Documenten worden vanzelf naar de juiste map gezogen.' },
        { id: 'life',    label: 'Extra leven', icon: '❤️', duration: 0,   tip: 'Je hebt een extra hartje terugverdiend.' },
        { id: 'hint',    label: 'Hint',        icon: '💡', duration: 0,   tip: 'Je hebt een extra hint gekregen.' },
        { id: 'sorter',  label: 'Sorteerder',  icon: '⚙️', duration: 0,   tip: 'Ruimt direct de onderste 3 documenten correct op.' }
    ];

    const DEFAULT_SETTINGS = {
        cats: CATEGORIES.map(c => c.id),
        startLevel: 1,
        speed: 1,
        lives: 3,
        explain: 'pause',
        raceTime: 90,
        duoTime: 120,
        sound: true,
        powerups: true,
        team1: 'Team Blauw',
        team2: 'Team Oranje'
    };

    DSort.CATEGORIES = CATEGORIES;
    DSort.catById = catById;
    DSort.ARCHETYPES = ARCHETYPES;
    DSort.DOCS = DOCS;
    DSort.POWERUPS = POWERUPS;
    DSort.DEFAULT_SETTINGS = DEFAULT_SETTINGS;
})();
