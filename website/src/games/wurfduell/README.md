# Wurfduell

Zwei Figuren stehen auf zwei Festungen und bewerfen sich streng abwechselnd.
Jeder Treffer schwächt das Ziel und stößt es zurück - wer über die hintere
Kante seiner Plattform fällt, verliert die Runde. Eine Partie geht über 1, 3
oder 5 Runden (Einstellung, Standard: Best of 3).

Echte 3D-Grafik mit three.js, alles prozedural: Figuren, Gegenstände,
Festungen und Landschaft werden aus Kästen, Kugeln und Zylindern im Code
gebaut, Geräusche mit WebAudio erzeugt. Keine Bild- oder Tondateien außer dem
Cover-Logo.

## Spielarten

- **Gegen den Computer** (leicht/mittel/schwer) - direkt auf `/wurfduell`.
- **Zu zweit an einem Gerät** - Umschalter über den Figurenkarten. Beide
  wählen nacheinander; vor jedem Zug erscheint „Spieler 2 ist dran“, erst nach
  dem Tippen sind die Steuerelemente offen.
- **Online** - Knopf „Online spielen“ im Kopf (`/wurfduell/online`).

## Bedienung

- **Maus/Finger (Schleuder):** irgendwo aufs Feld drücken, vom Gegner weg nach
  hinten ziehen, loslassen. Zugrichtung = Winkel, Zuglänge = Kraft. Pfeil,
  Kraftbalken, Winkel- und Kraftanzeige und Punkte für den Anfang der Bahn
  (ohne Wind) erscheinen schon beim Ziehen. Ein Tippen ohne Ziehen wirft nicht.
- **Tastatur:** Pfeil hoch/runter = Winkel, links/rechts = Kraft, Enter =
  werfen, Leertaste halten = Kraft pendelt, loslassen = werfen, S = Spezial.
- **Spezial-Knopf** unter dem Feld (an/aus für diesen Wurf).

## Regeln (Engine)

- Ein Zug = optional das Spezial einschalten, dann genau ein Wurf. Danach ist
  immer der andere dran - nichts überspringt einen Zug oder gibt einen zweiten.
- **Physik** (`engine/physics.ts`, 120 Schritte/s, je 4 Teilschritte für die
  Kollision): Schwerkraft, Abwurfgeschwindigkeit aus Kraft × Wurfkraft der Figur,
  Luftwiderstand ∝ v² / Masse, Wind verschiebt die Luft. Treffer gegen Kopf
  (Kugel) und Körper (Kapsel) - dieselben Maße, nach denen die 3D-Figuren
  gebaut sind.
- **Rückstoß** = 21 × Masse_Gegenstand × Aufprallgeschwindigkeit / Masse_Ziel ×
  (1 + 1,6 × Schwächung) × Kopf (1,25) × Spezial. Das Ziel rutscht mit Reibung
  zurück (auf Glatteis viel weniger), purzelt bei harten Treffern durch die
  Luft und fällt, sobald seine Mitte hinter der Kante ist.
- **Schwächung** 0-100 %: pro Treffer etwa 7-20 Punkte (je nach Gegenstand und
  Tempo, Kopf × 1,5). Kein anderes K.o. - nur der Absturz beendet eine Runde.
- **Spezial-Balken:** +1 pro eigenem Wurf und pro eingestecktem Treffer; voll
  nach 2 (Abwehr) bzw. 3 (Angriff) Ladungen. Pro Runde neu.
- Wind: -5 bis +5 Stufen, neu vor jedem Wurf, aus dem Seed; abschaltbar.

## Figuren

| Figur             | Wirft         | kg  | Spezial        | Wirkung                                                      |
| ----------------- | ------------- | --- | -------------- | ------------------------------------------------------------ |
| Koch Kuno         | Tomate        | 84  | Stärkung       | -35 % Schwächung, dann Wurf                                  |
| Gärtnerin Gerda   | Blumentopf    | 80  | Wurzeln        | Abwehr: nächster gegnerischer Treffer schiebt nur 45 %       |
| Pirat Pit         | Kokosnuss     | 82  | Kanonenkugel   | schwere Kugel, kein Wind, fast kein Luftwiderstand           |
| Ritter Rolf       | Apfel         | 92  | Kraftwurf      | Ritter-Archetyp: 25 % schneller, +25 % Rückstoß/Schwächung   |
| Bäckerin Berta    | Sahnetorte    | 88  | Hochzeitstorte | riesig (kaum zu verfehlen), aber windanfällig                |
| Schneemann Frosti | Schneeball    | 90  | Glatteis       | Gegner rutscht bei diesem und dem nächsten Treffer weit      |
| Robo RX-8         | Schraube      | 92  | Federbombe     | Erfinder-Archetyp: platzt, schiebt auch bei Fehlwurf ≤ 1,7 m |
| Dino Dora         | Knochen       | 90  | Brüllen        | nächster Wurf des Gegners wackelt (±7°, ±12 % Kraft)         |
| Ninja Nori        | Wurfstern     | 80  | Schattensprung | Abwehr: springt beim nächsten Abwurf 1,2 m nach vorn         |
| Magier Malwin     | Zauberkugel   | 76  | Zauberschub    | 35 % Schwerkraft, kein Wind, +25 % Wucht                     |
| Berserker Bruno   | Fässchen      | 94  | Raserei        | +50 % Rückstoß, kostet ihn selbst 8 % Schwächung             |
| Akrobatin Alma    | Jonglierkeule | 80  | Salto          | Abwehr: springt hoch, sobald der nächste Wurf nah kommt      |

Zahlen in [engine/characters.ts](engine/characters.ts). Abwehr-Spezials stehen
sichtbar als Ring und Chip beim Verteidiger; der Schattensprung zeigt beim
Zielen eine Landemarke.

## 3D-Ansicht

`render3d/` wird nur dynamisch geladen (three.js erreicht nur die
Wurfduell-Seiten):

```text
render3d/
  kit.ts        ShapeBuilder (geteilte Low-Poly-Geometrie mit Eckfarben), Bin zum Freigeben
  quality.ts    zwei Stufen (Handy automatisch niedrig), Einstellung Auto/Niedrig/Hoch
  fighters.ts   12 Figuren als Gelenkpuppen + Posen (zielen, werfen, Treffer, rutschen,
                purzeln, Sprung, Salto, Sturz, Matsch, Jubel, Niederlage, Spezial)
  items.ts      15 Gegenstände in Engine-Größe
  world.ts      Himmel, Licht (3 Stimmungen), Steinturm links, Sandsteinfels rechts,
                Gefahrenstreifen an den Hinterkanten, Matsch, Kulisse weit hinten, Windfahnen
  effects.ts    Partikel (instanziert), Druckringe, Wörter als Sprites
  view.ts       Renderer, Kamera (Kasten-Framing), Marker, Zielpfeil, Bahnpunkte, Spur
  portraits.ts  Standbilder aller Figuren/Gegenstände für Karten und HUD (ein Wegwerf-Renderer)
```

Zwischen den Festungen steht nichts; Bäume, Felsen, Berge, Wolken, Fahnen,
Zelt und Turm stehen hinter der Wurfebene.

## Ablauf eines Wurfs

Übers Netz geht nur `{ kind: "throw", angle, power, special }`. `applyMove`
wendet Stärkung/Wackeln an, verfolgt den Wurf mit `traceThrow` und schreibt
`lastThrow` (Eingabe nach Wackeln, Wind, Stand beider Figuren davor, Treffer,
Schwächung, Rückstoß, Absturz, Ausweichen). Jeder Bildschirm ruft mit
`traceOf` dieselbe Spur noch einmal auf und spielt sie in Echtzeit ab
(`hooks/use-arena.ts`, bildrateunabhängig). Erst wenn alles ruht, gilt der
Wurf als erledigt - darauf warten Computer und Übergabe-Hinweis.

Endet eine Runde, beginnt die nächste in der Engine sofort; der Bildschirm
zeigt erst den Sturz, dann „Runde N“.

## Online

Wie zuvor über `useOnlineRoom` (Host entscheidet). Runden und Wind kommen aus
den Einstellungen des Hosts (`DuelOptions`). Zeitlimit 25 s pro Zug, danach
schwacher Wurf ohne Spezial; Verbindungsabbruch: Computer wirft schwach;
Revanche als Zug im Spiel (beide wählen dann neu). Räume nur unter `rooms/`.

## Debug (nur Entwicklung)

`window.wurfArena` (fps, stats, canAim, aim) und `window.wurfLocal` (game,
suggest, fillMeters, place) für Browser-Skripte.

## Statistik

Gegen den Computer: Siege/Partien, Würfe, Treffer-Quote, Kopftreffer, Siege
ohne Rundenverlust, Lieblingsfigur, Spezials. Zu zweit an einem Gerät zählt
nur die Spielzeit.
