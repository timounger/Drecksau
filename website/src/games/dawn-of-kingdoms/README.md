# Dawn of Kingdoms

Mittelalterliche Echtzeit-Strategie in 3D: vom Stadtzentrum mit ein paar
Dorfbewohnern zum Königreich. Vier Rohstoffe, vier Zeitalter, vier
Zivilisationen, Gebäude, Technologien, Heere, Belagerung, Schiffe, Handel,
Diplomatie und KI-Gegner mit vier Charakteren. Route: `/dawn-of-kingdoms`
(dazu `/statistik` und `/einstellungen`).

Alle Namen, Karten, Missionen, Modelle und Klänge sind eigens entstanden:
Modelle werden im Code aus einfachen Formen gebaut, Klänge mit WebAudio
erzeugt. Das einzige Bild ist das Cover `assets/logo.webp`.

## Aufbau

```
engine/      deterministische Simulation, ohne DOM und ohne three.js
  config/    zentrale Zahlen: world (Gelände, Rohstoffe, Zeitalter, Markt),
             units, buildings, techs (mit Effekten), civs, ai
  types.ts   der ganze Spielzustand als reine Daten
  game.ts    Spiel anlegen, fester Schritt (stepGame), runFor
  map-gen.ts Zufallskarten, faire Startplätze
  cache.ts   abgeleitete Nachschlagetabellen (nicht gespeichert)
  entities.ts, stats.ts       Einheiten/Gebäude anlegen, Werte mit Boni
  pathfinding.ts, movement.ts A*, Pfad-Cache, Budget, Ausweichen
  formations.ts               Linie, Block, Keil, Locker, Igel
  economy.ts, construction.ts Sammeln, Felder, Lager, Markt, Handel, Bauen
  production.ts               Warteschlangen, Ausbildung, Forschung, Zeitalter
  combat.ts                   Angriff, Geschosse, Türme, Tod
  orders.ts                   Befehle je Einheit, Mönche, Transport, Tiere
  fog.ts, victory.ts          Nebel des Krieges, Siegbedingungen
  diplomacy.ts                Krieg, Frieden, Bündnis, Handel, Tribut
  ai.ts                       KI-Spieler
  missions.ts, tutorial.ts    Kampagne und Tutorial
  commands.ts                 die einzige Schnittstelle für Spieler
  save.ts, lockstep.ts        Speichern/Laden, Mehrspieler-Grundlage
render/      three.js (nur auf dieser Seite dynamisch geladen)
  view.ts         Szene, Licht, Kamera, Picking
  landscape.ts    Höhenfeld aus dem Gelände, Wasser
  models.ts       prozedurale Low-Poly-Modelle mit Farbe je Ecke und Teamanteil
  units-layer.ts  instanzierte Einheiten mit Animation, Ringe, LP-Balken
  buildings-layer.ts Gebäude je Zivilisation, Baustellen, Mauern, Bäume, Minen
  effects.ts      Geschosse, Rauch, Feuer, Staub, Sammelpunkt
  materials.ts    Teamfarbe und Nebel im Shader
hooks/       use-dok.ts (Spielschleife, Eingabe, Tastatur, Meldungen),
             input.ts (Maus/Touch), orders.ts (Rechtsklick-Logik)
components/  Menüs, HUD, Fenster, Einstellungen, dok.css
audio/       WebAudio-Synthese: Effekte, Stimmen, Umgebung, Musik
i18n/        alle deutschen Texte und die Regeln
```

## Simulation

- Fester Schritt von 0,1 s (`TICK`), unabhängig von der Bildrate. Der Hook
  rechnet so viele Schritte, wie die Zeit verlangt, und zeichnet dazwischen
  mit Interpolation (`px/py` jeder Einheit).
- Deterministisch: aller Zufall kommt aus `game.rng` (mulberry32), die
  Reihenfolge ist die der Arrays. Gleicher Seed plus gleiche Befehle zu
  gleichen Schritten ergeben dasselbe Spiel (geprüft per `checksum`).
  Einschränkung für echtes Netzspiel über Browsergrenzen: die
  Kartenerzeugung nutzt `Math.cos/sin`; gleiche Engine-Version und
  gleicher Browser-Typ sind sicher.
- Spieler handeln nur über `applyCommand` (Befehle als Daten mit
  Spieler-ID). Die KI benutzt dieselben Befehle und dieselben Regeln und
  sieht nur, was ihr Nebel zeigt.
- Leistung: räumliches Hash (Zellen à 4 Felder) für Nachbarn, Ziele und
  Ausweichen; Pfadsuche mit wiederverwendeten Typed Arrays, binärem Heap,
  Cache (gültig bis sich Hindernisse ändern) und einem Budget je Schritt;
  Sicht wird reihum alle 4 Schritte je Spieler neu berechnet; die KI denkt
  je nach Schwierigkeit alle 1 bis 4 Sekunden, Spieler versetzt.

## Zentrale Konfiguration

Alle Spielwerte stehen in `engine/config/`: Kosten, Bauzeiten, LP, Angriff,
Rüstung, Tempo, Sicht, Bevölkerung (`units.ts`, `buildings.ts`),
Technologien mit ihren Effekten (`techs.ts`), Zivilisationsboni (`civs.ts`),
Zeitalter, Sammelraten, Markt, Siegzeiten (`world.ts`) und die KI
(`ai.ts`). `stats.ts` wendet Zivilisation und Technologien als
`Effect`-Liste an; das Ergebnis (`modsOf`) wird je Spieler gecacht und mit
`player.modVersion` ungültig.

## Erweitern

- **Neue Einheit:** Eintrag in `UnitKind` (types), Zeile in `UNITS`,
  Gebäude in `trains`, Modell-Look in `render/models.ts`, Name und Rolle in
  `i18n/texts.ts`.
- **Neues Gebäude:** `BuildingKind`, `BUILDINGS`, Modell in `buildingModel`,
  Texte. Abgabestellen über `drop`, Wohnraum über `pop`, Pfeile über
  `arrows`.
- **Neue Technologie:** Zeile in `techs.ts` mit `effects`; neue
  Effektarten in `Effect` und `computeMods` ergänzen. Texte in `TECH_TEXTS`.
- **Neue Zivilisation:** `CivId`, `CIVS` (Boni als Effekte, Look),
  einzigartige Einheit/Technik mit `civ`, Texte in `CIV_TEXTS`.
- **Neue Mission:** Eintrag in `MISSIONS` (Einstellungen, `setup`, Ziele,
  Skript), Texte in `MISSION_TEXTS`/`MISSION_LINES`.
- **KI-Charakter:** Eintrag in `PERSONALITIES` (Dorfbewohner je Zeitalter,
  Verteilung, Bauplan, Heer, Angriffszeit und -größe, Forschung, Türme).

## Speichern

`save.ts` schreibt das ganze Spiel als JSON; Typed Arrays (Gelände,
Baumstümpfe, erkundet/sichtbar je Spieler) als Base64. Version
`SAVE_VERSION`; andere Versionen werden abgelehnt. Nach dem Laden werden
nur Nachschlagetabellen neu gebaut, der Zustand ist bitgleich (geprüft:
gleiche Prüfsumme und gleicher Weiterlauf). Drei Plätze plus Autosave alle
zwei Spielminuten im localStorage (`storage/save-store.ts`).

## Mehrspieler (online)

Hauptmenü > „Mehrspieler (online)“: Raum erstellen oder mit dem vierstelligen
Code (oder Einladungslink `?raum=CODE`) beitreten.

- **Lobby** (`components/online-lobby.tsx`, `online/net.ts`): Der Gastgeber
  verwaltet die Plätze (Mitspieler kommen und gehen automatisch, KI-Plätze
  fügt er hinzu), Kartentyp, Größe, Eroberung, Herrschaft, Moral und
  Zeitlimit. Jeder wählt für sich Zivilisation, Team, Farbe (nur freie) und
  „bereit“. Starten geht, wenn alle bereit sind und es mindestens zwei Teams
  gibt.
- **Firebase-Pfade:** alles unter `rooms/dawn-of-kingdoms-{CODE}` (die Regeln
  erlauben nur `rooms/`): `members`, `picks`, `lobby`, `start`,
  `turns/{turn}/{player}`, `control/{turn}`, `pause`, `resync`, `snapshot`,
  `chat`. Alle Werte als JSON-Text.
- **Lockstep** (`engine/lockstep.ts`, `hooks/online-game.ts`): Runden zu
  2 Schritten (0,2 s); Befehle laufen 2 Runden später auf allen Rechnern.
  Eine Runde läuft erst, wenn alle Menschen ihre Runde geschickt haben.
  Alle 25 Runden geht eine Prüfsumme mit.
- **Abweichung:** Weichen Prüfsummen ab, erscheint ein Hinweis mit „Neu
  synchronisieren“; der entscheidende Rechner (erster noch anwesender
  Mensch, normalerweise der Gastgeber) schreibt dann seinen Spielstand als
  Snapshot, alle anderen laden ihn und spielen weiter.
- **Verbindungsabbruch:** Fehlt ein Spieler länger als 5 s in der
  Anwesenheitsliste, während auf ihn gewartet wird, schreibt der
  entscheidende Rechner eine Control-Nachricht: ab dieser Runde übernimmt
  die KI den Platz (deterministisch auf allen Rechnern). Der Bildschirm
  zeigt vorher „Warte auf …“.
- **Pause** gilt für alle; jeder darf anhalten und fortsetzen, der Knopf
  zeigt überall „Weiter“, eine Meldung nennt, wer angehalten oder
  fortgesetzt hat. **Chat** liegt unten links.
- **Sauberer Ausstieg:** Turn-Plätze werden nur einmal geschrieben
  (Transaktion „nur wenn leer“). Fällt ein Spieler weg, füllt der
  entscheidende Rechner dessen leere Plätze ab der Wartenrunde bis zur
  Grenzrunde R = Wartenrunde + 2 x Eingabeverzögerung + 2 und meldet R. Was
  der Spieler noch schickt, landet entweder vorher (dann gilt es überall)
  oder trifft auf einen gefüllten Platz (dann gilt es nirgends); ab R
  wartet niemand mehr auf ihn, spätere Befehle werden überall verworfen.
- **Wiedereinstieg:** Wer neu lädt (die anonyme Anmeldung behält die uid,
  sessionStorage merkt sich den Raum: Hauptmenü „Laufende Online-Partie …
  wieder betreten“) oder per Code/Link in einen laufenden Raum kommt, in
  dem er einen Platz hat, schreibt `rejoin/{uid}`. Der entscheidende
  Rechner lässt den Platz notfalls erst sauber an die KI fallen, schreibt
  dann einen Snapshot nur für diesen Spieler und nennt ihn in seiner
  eigenen nächsten Runde (`back`); ab dieser Runde spielt er wieder - jeder
  Rechner liest das aus einer Runde, die er ohnehin ausführen muss.
- **Gastgeberwechsel:** Ist der Lobby-Gastgeber weg, übernimmt im Spiel der
  entscheidende Rechner, in der Lobby das am längsten anwesende Mitglied
  die Gastgeberrolle (Einstellungen, KI-Plätze, Start). Nach dem Spiel
  führt „Zurück in die Lobby (Revanche)“ in denselben Raum; jede Partie hat
  eigene Daten unter `game-{startId}`.
- Determinismus-Feinheit: Pfad-Cache und Suchbudget gehören zum einzelnen
  Spiel, und ein Cache-Treffer verbraucht das Budget, das die Suche gekostet
  hat - ein Rechner mit warmem Cache rechnet so exakt wie einer ohne.

## Moral und Zeitlimit

- **Moral** (im Gefecht und in der Lobby schaltbar, Standard aus,
  `engine/morale.ts`): einmal pro Sekunde. Nähe zu Anführern (Ritter,
  Schwere Reiterei, Bannerritter) und zu Burg, Stadtzentrum oder Turm hebt
  sie, Unterzahl (Feinde > 1,5 x Freunde) und weniger als 35 % LP senken
  sie. Unter 25 % flieht die Einheit zum nächsten Stadtzentrum, ab 60 %
  sammelt sie sich wieder. Schaden skaliert mit 70 bis 100 % der Moral.
- **Zeitlimit** (30 bis 90 Minuten): danach gewinnt das Team mit der
  höchsten Punktzahl (Sammeln, Siege, zerstörte Gebäude, Technologien,
  Zeitalter, Bevölkerung) - `scoreOf` in `engine/victory.ts`.

## Leistung

Lange Hänger kamen von Speicherbereinigung: pro Schritt wurden in
`lineClear` Arrays angelegt, Pfade kopiert und die Puffer des räumlichen
Hashs neu erzeugt. Jetzt ohne diese Allokationen: große Karte, vier KIs,
30 Minuten - Mittel 1,8 ms pro Schritt, schlimmster 19 ms (vorher 240 ms,
246 Schritte über 40 ms). Der Autosave (10 bis 20 ms auf großen Karten)
läuft in `requestIdleCallback`.

## Prüfen

Kopfloses Prüfen mit `tsx` gegen die Engine (Sammelschleife, mehrere
Bauleute, Abbruch mit Erstattung, Bevölkerungsgrenze, Zeitalter,
Technikeffekte, Konter, Pfade um Mauern und durch eigene Tore, Nebel,
Speichern/Laden, Determinismus, Schiffe, Reliquien, Herrschaft, Monument,
Markt, Diplomatie, KI gegen KI). Im Browser hängt `window.dokDebug` mit
`game()`, `view()`, `issue()`, `step()`, `stats()`, `screenOf()`,
`lookAt()` und `spawn()` (nur für Prüfungen).
