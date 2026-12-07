# Disha — Marketing-Website

Landingpage und Rechtsseiten zur App **Disha**, dem KI-gestützten
Budget-Essensplaner. Vollständig statisch, ohne Tracking, ohne Cookies, ohne
externe Fonts.

Spezifikation: [Website-Briefing.md](Website-Briefing.md)
**Vor dem Launch lesen:** [OFFENE-PUNKTE.md](OFFENE-PUNKTE.md)

---

## Loslegen

```bash
npm install
npm run dev     # http://localhost:3000 → leitet auf /de
```

```bash
npm run build   # alle Routen werden statisch vorgerendert
npm start
npx eslint .    # muss ohne Befund durchlaufen
```

## Routen

| Pfad | Inhalt |
| --- | --- |
| `/` | Redirect auf `/de` |
| `/de` | Landingpage |
| `/de/datenschutz` | Datenschutzerklärung ⚠️ Rechtsprüfung offen |
| `/de/impressum` | Impressum ⚠️ Pflichtangaben fehlen |
| `/de/agb` | Nutzungsbedingungen ⚠️ Rechtsprüfung offen |
| `/sitemap.xml`, `/robots.txt` | generiert |
| `/de/opengraph-image` | OG-Bild, zur Build-Zeit erzeugt |
| `/Kalia` | Startseite der App Kalia (EN), Platzhalter „im Aufbau“ mit animierter Wortmarke |
| `/Kalia/privacy` | Datenschutzerklärung der App Kalia (EN), aus `legal/privacy-policy.en.md` |
| `/Kalia/terms` | Nutzungsbedingungen der App Kalia (EN), aus `legal/terms-of-use.en.md` |
| `/Lumi` | Hilfe & Kontakt der App Lumi (EN, Support-URL im App Store), aus `legal/lumi-support.en.md` |
| `/Lumi/hilfe` | Hilfe & Kontakt der App Lumi (DE), aus `legal/lumi-hilfe.de.md` |
| `/Lumi/privacy` | Datenschutzerklärung der App Lumi (EN), aus `legal/lumi-privacy-policy.en.md` |
| `/Lumi/datenschutz` | Datenschutzerklärung der App Lumi (DE), aus `legal/lumi-datenschutz.de.md` |
| `/Lumi/terms` | Nutzungsbedingungen der App Lumi (EN), aus `legal/lumi-terms-of-use.en.md` |
| `/Lumi/nutzungsbedingungen` | Nutzungsbedingungen der App Lumi (DE), aus `legal/lumi-nutzungsbedingungen.de.md` |
| `/randomizer` | TikTok-Randomizer (intern, `noindex`) — siehe unten |
| `/randomizer/sverige` | Derselbe Randomizer fest auf Schweden, Bedienung auf Schwedisch |
| `/flug` | TikTok-Flug-Challenge: Globus-Randomizer (intern, `noindex`) — siehe unten |
| `/flug/de`, `/flug/at`, `/flug/ch` … | Länder-Links der Flug-Challenge für die Creatorinnen (31 Länder) |

Die Kalia-Seiten haben ein eigenes Root-Layout (`src/app/Kalia/`) ohne
Disha-Header und -Footer; die Rechtstexte teilen sich zusätzlich
`src/app/Kalia/(legal)/layout.tsx`. Ihr Text kommt unverändert aus den
Markdown-Dateien in `legal/` — Änderungen dort machen, dann neu bauen. Die App
verlinkt genau diese Pfade (großes K). Die Animation der Startseite ist reines
CSS (`src/components/kalia/kalia.css`), ohne JavaScript.

Die Lumi-Seiten haben zwei eigene Root-Layouts, `src/app/Lumi/(en)/` und
`src/app/Lumi/(de)/`, damit `<html lang>` zur Sprache passt (`en-US` bzw.
`de-DE`). Kopf, Fuß und Sprachumschalter kommen aus
`src/components/lumi/LumiShell.tsx`, die Nachtfarben aus
`src/components/lumi/lumi.css` (nur unter `.lumi` aktiv, Disha und Kalia
bleiben unverändert). Pfade und Rechtslinks stehen in `src/config/lumi.ts`.
Die Texte kommen unverändert aus `LumiApp/lumi-web/legal/` — Änderungen
dort machen und die Dateien neu nach `legal/` kopieren. Die App verlinkt
genau diese Pfade (großes L). Für alle `/Lumi`-Seiten gilt Abschnitt 10 der
Lumi-Datenschutzerklärung: keine Cookies, keine Analyse, keine externen
Schriften oder Medien, kein Formular.

Zusätzlich leiten `/disha/datenschutz`, `/datenschutz` und `/privacy` auf
`/de/datenschutz` weiter — siehe Punkt 3 in `OFFENE-PUNKTE.md`.

## TikTok-Randomizer (`/randomizer`)

Schlichter Randomizer für das Videoformat „Wochenplan-Challenge“: einfarbige
Fläche, fünf zentrierte Zeilen (Supermarkt, Mahlzeiten, Personen,
Ernährung, Budget), kleiner Start-Button unten rechts. Jede Zeile mischt
kurz durch und rastet dann ein; danach wird die Lösung in der echten App
gezeigt. Eigenes Root-Layout, nicht indexiert.

- **Budget:** dieselbe Rechnung wie im Randomizer der App — der realistische
  Einkauf für Laden, Personen, Mahlzeiten und Ernährung (Seed-Kosten ×
  Aufschlag der Region × 0,7–1,1; die App nimmt 0,95–1,15, die Website lässt
  auch knappere Beträge zu), nie unter der planbaren Untergrenze und nie über
  dem Budget-Regler der App. Jede Ziehung ist in der App planbar.
  Bei 3× oder 5× steht im Video der Betrag für diese Tage; das Wochenbudget
  für den Budget-Screen der App zeigt das Panel unter „Verlauf“.
- **Ernährung:** nur Ernährungsweisen, die es so in der App gibt (Vegetarisch,
  Vegan, Pescetarisch, Low Carb, High Protein, Glutenfrei, Laktosefrei, Halal).
- **Land/Sprache:** im Panel (⚙) oder per Link `/randomizer?land=FR&sprache=fr`.
- **Schweden-Link für die schwedische Creatorin:** `/randomizer/sverige` — fest
  auf Schweden (schwedische Ketten, Kronen, Video auf Schwedisch), Land und
  Sprache nicht umstellbar, auch nicht per `?land=`. Leiste, Hinweise und
  Einstellungen sind auf Schwedisch, `<html lang="sv">` (eigenes Root-Layout
  in `src/app/randomizer/(sv)/`, eigenes Manifest
  `public/randomizer/manifest-sverige.webmanifest`). Einstellungen und Verlauf
  liegen getrennt vom Haupt-Randomizer. Die Ausgaben stehen in
  `src/components/randomizer/editions.ts`, die Texte der Bedienung in
  `src/components/randomizer/controls-text.ts`.
- **Creator-Modus:** Vollbild ohne Adresszeile und Bedienelemente, Bildschirm
  bleibt an. Beenden mit Esc oder Doppeltipp oben links. Am iPhone gibt es
  kein Seiten-Vollbild — dort „Teilen → Zum Home-Bildschirm“ und von dort
  starten.
- **Sound:** komplett per Web Audio erzeugt (keine Audiodateien).
- **Tastatur:** Leertaste/Enter/→ drehen (auch Bluetooth-Presenter), F Creator,
  M Ton, R Reset, S Einstellungen.

Länder, Währungen, Budget-Rahmen, Supermärkte, Logos, alle App-Texte und die
Budget-Tabelle kommen aus dem App-Repo. Nach Änderungen dort (neues Land, neue
Kette, neues Logo, neue Rezepte oder Preise):

```bash
node scripts/sync-randomizer-data.mjs            # Standard: ../dishaapp/dishaapp
node scripts/sync-randomizer-data.mjs <pfad>     # anderer Ort des App-Repos
```

Das schreibt `src/content/randomizer/app-data.generated.json`,
`src/content/randomizer/budgets.generated.json` und `public/randomizer/logos/`.
Die Budget-Tabelle rechnet der Seed-Planer der App vor (2–3 Minuten, braucht
`npm install` im App-Repo) und prüft sie danach stichprobenartig gegen die
exakten Grenzen der App — weicht etwas ab, bricht der Sync ab. Die Rechnung
selbst steht in `src/components/randomizer/budget.ts`, Mahlzeiten und
Ernährung in `src/content/randomizer/catalog.ts`.

## TikTok-Flug-Challenge (`/flug`)

Videoformat „Wir kaufen diese Woche für so viel ein, wie der Flug nach …
kostet.“ Die Seite liefert die Show: Globus, Ticket, Flug. Preis und
Einkauf macht das Video woanders. Bewusst aufwendig animiert, aber in den
Markenfarben (Deep-Green-Nachthimmel, Creme-Ticket, Bernstein als
Signalfarbe). Eigenes Root-Layout, nicht indexiert.

Ablauf über den Knopf unten rechts (oder Leertaste/Enter/→):

1. **Globus drehen** — er holt aus, dreht mit Bewegungsunschärfe und läuft
   genau auf dem ausgelosten **Flughafen** aus (die Ziele sind
   Flughafen-Koordinaten). Die Fallblatt-Tafel zeigt unterwegs, welcher
   Flughafen gerade unter dem Fadenkreuz vorbeizieht. Beim Einrasten:
   Lichtstrahl, Stecknadel, eine Welle läuft über die Kugel, das Zielland
   leuchtet auf, Flughafen-Gong. Den Globus kann man auch mit dem Finger
   anschubsen.
2. **Ticket abreißen** — das Ticket wird gedruckt; den Abschnitt mit dem
   Finger nach unten ziehen (reißt an der Perforation von links nach rechts
   auf und fällt ab) oder den Knopf drücken.
3. **Der Flug** — Startlauf auf der nächtlichen Bahn des Heimatflughafens,
   Abheben, Reiseflug über den Globus (Verfolgerkamera, das Flugzeug fliegt
   immer nach oben, Wolken, Kondensstreifen), Sinkflug und Landung auf der
   Bahn des ausgelosten Flughafens, Ausrollen, Kabinen-Gong. Ein
   Flug-Display zeigt Höhe, Tempo und Restkilometer. Am Ende die ganze
   Strecke im Überblick.
   Ab dem Abheben steht mittig der Knopf **„Flugpreis checken“** (in der
   Video-Sprache): Er öffnet Google Flights mit der Strecke in einem neuen
   Tab — als angetippter Link wird er von keinem Browser geblockt, und der
   Flug läuft im ursprünglichen Tab weiter. Einbetten in die Seite geht
   nicht, Google verbietet das (`X-Frame-Options`).

Die laufende Reise bleibt im Browser gespeichert (Ticket bzw. gelandet);
**Neue Reise** (Taste R) setzt zurück.

- **Ziele:** rund 210 Flughäfen mit Linienflug ab DACH in
  `src/content/flug/destinations.ts` (IATA-Code, Flughafenname,
  Koordinaten des Flughafens). Ab Werk sind Kurz- und Mittelstrecke an,
  Langstrecke muss man im Panel einschalten. Jede eingeschaltete
  Streckenart (gemessen ab dem Heimatflughafen) kommt gleich oft dran; unter
  350 km und die letzten 25 Ziele werden übersprungen.
- **Länder-Links für die Creatorinnen:** `/flug/<land>` mit den 31
  Disha-Ländern (de, at, ch, gb, us, ca, au, nz, is, ae, es, it, pt, br, fr,
  lu, nl, be, dk, no, se, fi, pl, cz, sk, hu, si, hr, gr, tr, jp). Jeder Link
  bringt die Sprache des Landes, den Heimatflughafen (z. B. Wien, Zürich) und
  Google Flights im Landesmarkt mit (`gl` + Währung, z. B. CHF) — Tabelle in
  `src/content/flug/markets.ts`. Einstellungen und Verlauf liegen je Land
  getrennt, jedes Land hat ein eigenes Manifest (Home-Bildschirm öffnet genau
  diesen Link). Die Sprache lässt sich im Panel trotzdem umstellen (Schweiz,
  Belgien, Kanada …), der Flughafen bleibt dann der des Landes. Unter `/flug`
  zeigt das Panel unter „Links für Creator“ alle Links zum Kopieren.
- **Ziel aus den Kommentaren:** im Panel (⚙) suchen, gilt nur für den nächsten
  Dreh.
- **Google Flights:** Sobald ein Ziel feststeht, steht unter dem ersten
  Bildschirm (runterscrollen) und im Panel ein Link mit vorbelegter Strecke —
  nicht im Videobild.
- **Einstellungen:** Video-Sprache, Heimatflughafen, Überschrift („…“ wird
  zum Ziel, leer = Standardtext der Sprache), Name auf dem Ticket, Tempo des
  Globus (Schnell/Normal/Dramatisch), Ton.
- **Sprachen:** alle 21 Disha-Sprachen im Video — Überschrift, Tafel, Knopf,
  Ticket, Flug-Display und Städtenamen (`src/content/flug/i18n.ts`:
  Englisch als Grundlage, je Sprache nur die Abweichungen, Griechisch und
  Japanisch vollständig in eigener Schrift). Ländernamen, Zahlen, Datum und
  Einheiten kommen aus `Intl`. Sprachen mit Fällen stellen das Ziel in der
  Überschrift hinter einen Doppelpunkt. Wahl im Panel oder per Link
  `/flug?sprache=fr` (setzt auch den Heimatflughafen der Sprache, z. B.
  Paris; `&ab=LYS` überschreibt ihn). Neue Geräte starten in der
  Browsersprache. Die Bedienung (Panel, Leiste) folgt der Browsersprache:
  Deutsch, Schwedisch, sonst Englisch (`src/components/flug/controls.ts`).
- **iPhone und iPad:** Ton startet nach der ersten Berührung (iOS-Regel); ab
  iOS 17 auch bei eingeschaltetem Stummschalter. Vollbild am iPhone über
  „Teilen → Zum Home-Bildschirm“, am iPad auch über den Creator-Modus.
  Layout für iPhone hoch/quer (inkl. SE und Notch), iPad hoch/quer; Pinch-Zoom
  ist gesperrt, damit beim Filmen nichts verrutscht.
- **Creator-Modus, Sound, Tastatur** wie beim Randomizer (F, M, R, S).

Technik: Der Globus ist WebGL (`src/components/flug/globe.ts`) mit 2D-Ebenen
für Sterne und Effekte, ohne Bibliothek. Flugplan, Flugzeug, Landebahn und
Wolken stehen in `src/components/flug/flight.ts`. Eine echte Landebahn wäre
auf dem Punkte-Globus kleiner als ein Pixel — Start und Landung laufen
deshalb in einer Nahaufnahme, die am Flughafen hängt und beim Steigen auf
Globus-Größe zusammenschrumpft. Alle Töne entstehen per Web Audio
(`sound.ts`); das Triebwerk besteht aus fünf Schichten (Grollen, Düse,
Fahrtwind, Fan, Turbine) plus Bahnfugen-Rumpeln, Umkehrschub und Auslaufen.

Das Punktraster der Länder (`public/flug/globe.json`, ~58 KB) wird aus
Natural Earth erzeugt:

```bash
node scripts/flug-globe-data.mjs            # schreibt public/flug/globe.json
node scripts/flug-globe-data.mjs --preview  # zusätzlich Weltkarte im Terminal
```

Nur nötig, wenn sich die Auflösung oder die Ländergrenzen ändern sollen
(`world-atlas` und `topojson-client` sind reine devDependencies).

## Aufbau

```
src/
  config/site.ts        Domain, Store-Links, Preise, Kontakt — einziger Ort
                        für alles, was sich beim Launch ändern kann
  content/
    de.ts               komplette deutsche Copy (Quelle der Wahrheit)
    food.ts             kuratierte Gerichtsfotos, Slug ↔ Bildunterschrift
  i18n/locales.ts       Locale-Liste, lokalisierte Slugs, Pfad-Helfer
  lib/seo.ts            canonical, hreflang, Open Graph, JSON-LD
  components/
    app-ui/             HTML-Nachbau der echten App-Screens im CSS-iPhone
    motion/             Reveal, AnimatedHeadline, FoodMarquee, CursorGlow
    sections/           Hero, HowItWorks, Features, Showcase, Privacy,
                        Pricing, Faq, FinalCta
    legal/              Rahmen und TODO-Bausteine der Rechtsseiten
  app/[locale]/         Routen. Das Root-Layout liegt absichtlich hier und
                        nicht in app/, damit <html lang> den echten
                        Sprachcode der Route trägt.
public/
  brand/  food/  badges/
```

## Design-System

Farben, Radien und das 8pt-Spacing stehen als Tailwind-v4-Tokens in
[src/app/globals.css](src/app/globals.css) und sind 1:1 aus
`DishaApp/src/constants/colors.ts` übernommen.

- **Deep-Green `#1A3A2A` ist der einzige Markenakzent.** Kein zweiter Akzent,
  keine bunten Feature-Icons, keine mehrfarbigen Badges. Alles andere ist
  Schwarz/Weiß/Grau plus die natürlichen Farben der Essensfotografie.
- **Keine Web-Fonts.** Der Display-Stack beginnt mit `ui-rounded`, was auf
  Apple-Geräten SF Pro Rounded liefert und die runde Anmutung der Wortmarke
  trifft — ohne ein einziges geladenes Byte.
- **Bewegung ist Deko, nie Voraussetzung.** Bei `prefers-reduced-motion` und
  ohne JavaScript ist der komplette Inhalt sofort sichtbar (Override im
  `<noscript>` des Root-Layouts).

## Assets

Die Bilder liegen im App-Repo (`DishaApp`) und wurden nach `public/` kopiert;
Dateinamen wurden dabei auf URL-sichere Slugs gebracht (keine Leerzeichen,
keine Umlaute). Die Zuordnung steht in
[src/content/food.ts](src/content/food.ts).

Die Store-Badges in `public/badges/` stammen unverändert von Apple Marketing
Tools und dem Google-Play-Badge-Generator in deutscher Fassung.

## Zwei Fallen, die hier schon zugeschlagen haben

- **`overflow: hidden` killt `position: sticky`.** Der `body` und die
  Showcase-Section nutzen deshalb `overflow-x: clip` — das beschneidet die
  überstehenden Verläufe genauso, erzeugt aber keinen Scroll-Container.
- **`scale(calc(100cqw / 393))` ist ungültig.** Länge geteilt durch Zahl bleibt
  eine Länge, `scale()` braucht eine Zahl — der Browser verwirft die ganze
  Transformation stillschweigend. Der Nachbau skaliert daher mit
  `scale(tan(atan2(100cqw, 393px)))`; das ergibt eine echte Zahl. Siehe
  [PhoneFrame.tsx](src/components/app-ui/PhoneFrame.tsx).

## Deployment

Ausgelegt auf Vercel. Alle Seiten sind statisch (SSG), es gibt keine
Server-only-Features außer `redirects()` und `headers()` in
[next.config.ts](next.config.ts).

Für einen reinen Static Export (`output: "export"`) müssten Redirects und
Header stattdessen beim Hoster konfiguriert werden, und die
Bildoptimierung von `next/image` entfiele.
