# Boekhoud Sorteerder PRO – Documentsoorteerder

**Boekhoud Sorteerder PRO** is een interactieve boekhoudgame voor het smartboard, de laptop en Canvas LMS (ontwikkeld voor **ROC van Amsterdam · MBO College Westpoort — Retail & Ondernemerschap**). Leerlingen sorteren vallende zakelijke documenten in het juiste dagboek: **Verkoop**, **Inkoop**, **Kas**, **Bank**, **Memoriaal**, **Overige** of **Prullenbak**.

- **Speel online:** https://meuwsene-rocva.github.io/Retailgame/
- **Lokaal openen:** open `index.html` direct in een moderne browser (`file://` werkt volledig zonder server of internetverbinding).

## Spelmodi
| Modus | Uitleg |
|---|---|
| **Klassiek** | 10 oplopende levels met steeds sneller vallende en lastigere boekstukken. In **Level 10** wacht de eindbaas: **De Accountantscontrole** (20 controle-dossiers op hoog tempo onder toezicht van de registeraccountant). |
| **Tijdrace** | Sorteer zoveel mogelijk documenten binnen de tijd (standaard 90 sec). Elke fout kost 3 seconden. |
| **Duo-battle** | Twee teams spelen tegelijk naast elkaar op het smartboard (multi-touch split-screen) en krijgen exact dezelfde documentenreeks. Wie behaalt de hoogste score? |

## Visuele & Didactische Kenmerken
- **8 herkenbare fysieke documentvormen**: A4-facturen met btw-blok, creditnota's met retourstempel, gekartelde kassabonnen met streepjescode, geperforeerde kasbewijzen met handtekening, bankafschriften met IBAN-balk, 2-gaats memoriaalbladen met `Debet | Credit`-T-rekening, kraft-pakbonnen/contracten met zegel en reclamefolders/kladbriefjes. Verkoop- en inkoopfacturen gebruiken neutrale inkt zodat leerlingen altijd de inhoudelijke aanwijzing lezen.
- **3D Nederlandse ordners & geanimeerde prullenbak**: ordners openen bij nadering of slepen, vullen zich zichtbaar met papier naarmate je meer boekt, en stempelen elke boeking (`GEBOEKT`, `BEWAARD`, `WEG ERMEE` of `FOUT GEBOEKT`).
- **Directe foutanalyse met documentpreview**: bij een fout zie je een miniatuurweergave van het gemiste document en *waarom* het in een ander dagboek thuishoort.
- **Eindoverzicht & Top-3 Podium**: nauwkeurigheidsbalken per dagboek, gerichte oefentip, foutenoverzicht en lokale Top-10 highscores per modus.
- **Volledig offline-veilig & embed-klaar**: zelfstandige Vanilla CSS en vectorillustraties zonder externe runtime-scripts; voorzien van een **Volledig scherm (`F`)**-knop rechtsboven voor gebruik in Canvas LMS en Google Sites iframes (vanaf `650px` hoogte tot `4K` smartboards).

## Besturing (Smartboard, Muis & Toetsenbord)
- **Sleep een document (Multi-Touch Drag-and-Drop)**: pak een vallend document vast en sleep het rechtstreeks in de juiste ordner of de prullenbak (in Duo-battle kunnen beide teams tegelijk slepen en tikken).
- **Tik op een ordner**: het onderste gemarkeerde document (`NU SORTEREN`) vliegt met een boog direct die map in.
- **Hint** (`H`, alleen Solo): een spotlight en `HIERHEEN ↓`-label wijzen de juiste map aan.
- **Power-ups** (`1–5`, alleen Solo): na elke 4 goede antwoorden op rij verdien je een power-up in de bureaulade onderaan.
- **Toetsenbord**:
  - `1–5` = activeer power-up uit bureaulade (Solo)
  - `Alt+1..7` of `Q W E R T Y U` = sorteer direct in map 1 t/m 7 (Solo)
  - `←` `→` = document naar links/rechts sturen · `↓` = sneller laten zakken
  - `H` = hint (Solo) · `P` / `Esc` = pauzeren of sluiten · `F` = volledig scherm

## Docentinstellingen (knop *Docent* in het hoofdmenu)
- Kies welke dagboeken meedoen (minimaal 2).
- Stel het startlevel (`1–9`), de valsnelheid en het aantal levens in.
- Kies hoe uitleg na een fout verschijnt: pauze + uitgebreide uitleg, kort klembord in beeld, of alleen korte melding.
- Stel de duur van Tijdrace en Duo-battle in en pas de teamnamen aan.
- Schakel geluidseffecten en power-ups in of uit, of wis de lokale highscores.
