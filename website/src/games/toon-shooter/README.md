# ToonShooter

Actionspiel in 3D aus der Schulterperspektive. Ein Soldat kämpft sich durch
drei Einsätze, schaltet die Gegner aus, nimmt dem Anführer den Schlüssel ab
und entkommt durch das Tor am Nordende der Karte.

Echte 3D-Grafik mit three.js und den Modellen aus dem **„Toon Shooter Game
Kit“ von Quaternius** (Figuren, Waffen, Requisiten; CC0). Einsätze,
Gegnerverhalten, Regeln und Texte sind eigens für diese Sammlung entworfen.
Geräusche werden mit WebAudio erzeugt - keine Tondateien.

## Einsätze

| Nr. | Einsatz          | Gegner | Startwaffen               | Zu finden                                        |
| --- | ---------------- | ------ | ------------------------- | ------------------------------------------------ |
| 1   | Der Waldpfad     | 7      | Pistole                   | Maschinenpistole                                 |
| 2   | Der Schrottplatz | 10     | Pistole, Maschinenpistole | Schrotflinte, Sturmgewehr                        |
| 3   | Das Chemiewerk   | 13     | Pistole, MP, Schrotflinte | Sturmgewehr, Scharfschützengewehr, Raketenwerfer |

Jeder Einsatz ist ein langer Streifen von Süden nach Norden mit hügeligem
Gelände, einem Trampelpfad, Deckung aus Kisten, Sandsäcken, Containern und
Wracks, gestreuten Bäumen (aus dem Seed des Einsatzes) und einer Container-
Mauer mit dem Tor. Ein Gegner trägt den Schlüssel (schwebender Schlüssel über
dem Kopf); fällt er, liegt der Schlüssel unter einem gelben Lichtstrahl. Mit
Schlüssel öffnet sich das Tor (Strahl wird grün), hindurch = gewonnen. Ein
geschaffter Einsatz schaltet den nächsten frei (`progress` im localStorage).

## Bedienung

- **Maus und Tastatur:** Klick ins Bild fängt die Maus (Pointer Lock), Esc
  gibt sie frei und pausiert. WASD laufen, Shift sprinten, Leertaste springen,
  Maus zielen, links schießen, rechts anvisieren (Sniper: Zielfernrohr), R
  nachladen, 1-6 / Mausrad Waffe, Q letzte Waffe, P Pause. Pfeiltasten links/
  rechts drehen, F schießt (ohne Maus).
- **Touch:** linker Bildteil Stick (erscheint unter dem Daumen), rechter
  Bildteil wischen zum Umsehen, Knöpfe Feuer/Laden/Waffe/Sprung/Zielen, Pause.
  Auf Touch-Geräten startet der Einsatz sofort, mit Maus erst nach dem Klick.

## Engine (`engine/`)

Rein, ohne three.js, deterministisch (Seed + Eingaben). Gespielt wird auf der
Bodenebene (x/z); Höhen kommen nur aus dem Gelände und sind reine Optik.

- `game.ts` - `createGame`, `stepGame` (ändert den Zustand an Ort und Stelle,
  lange Frames in Teilschritte ≤ 1/30 s), Spieler, Waffenwechsel, Nachladen,
  Aufsammeln, Tor, Sieg/Niederlage. `aimFrom`/`aimReach`: Die Kamera schaut
  über die rechte Schulter; geschossen wird auf den Punkt, den die
  Kameralinie trifft - das Fadenkreuz wird genau dort gezeichnet.
- `combat.ts` - Kugeln als Strahlen (nächster Treffer aus Wand, Figur, Fass),
  Raketen, Explosionen mit Abfall zum Rand und Deckungsprüfung, Fässer mit
  kurzer Zündverzögerung (Kettenreaktion), Schlüssel- und Munitionsabwurf.
- `ai.ts` - Zustandsautomat je Gegner: Runde laufen, sehen (Sichtkegel,
  Reichweite je Schwierigkeit, freie Linie), Kameraden rufen, Schüsse hören,
  Kampf mit Lieblingsabstand und Seitschritten, Feuerstöße mit Reaktionszeit,
  Deckung suchen (Punkt hinter einem Hindernis, vom Spieler aus verdeckt),
  Suchen am letzten bekannten Ort. Ausweichen ohne Wegfindung: Gleiten an
  Hindernissen, bei Stillstand kurz seitlich abbiegen.
- `collision.ts` - Kreis gegen gedrehte Box/Kreis, Strahl gegen beide.
- `levels.ts`, `props.ts` (gemessene Grundflächen der Kit-Modelle),
  `terrain.ts`, `weapons.ts`, `enemies.ts`, `random.ts`.

Keine Allokationen im Schritt: Ereignisse (Schüsse, Treffer, Explosionen,
Aufsammeln …) kommen aus einem festen Pool, Raketen und Abwürfe ebenso.

## Darstellung (`render/`)

- `assets.ts` - lädt `public/toon-shooter/*.glb` (GLTFLoader), einmal pro
  Seitenbesuch, freigegeben beim Verlassen.
- `world.ts` - Gelände als Mesh mit Vertexfarben (Gras, Pfad, Hänge), Licht,
  Nebel; alle festen Requisiten **instanziert** (ein Draw-Call je Modellteil).
- `actors.ts` - Figuren per `SkeletonUtils.clone`, AnimationMixer, Überblenden
  zwischen Posen, Waffe in der Hand per Sichtbarkeit.
- `effects.ts` - Leuchtspuren, Mündungsfeuer, Funken, Rauch, Feuerbälle:
  feste Pools (ein Linienpuffer, ein InstancedMesh für alle Partikel).
- `view.ts` - Schulterkamera mit Wandkollision, Zoom/Zielfernrohr, Marker
  (Tor-Strahl, Schlüssel), alles aus dem Zustand gelesen.

## Modelle

Aus dem Kit (Ordner `game_instructions/ToonShooter/…`) nach
`website/public/toon-shooter/` gepackt (Ordnername = Spiel-ID, damit das
Deploy-Skript ihn bei abgeschalteten Spielen mitnimmt):

| Datei         | Inhalt                                                               | Größe   |
| ------------- | -------------------------------------------------------------------- | ------- |
| `soldier.glb` | Character_Soldier, 6 Waffen, 15 Animationen                          | ~960 KB |
| `enemy.glb`   | Character_Enemy, Pistole/MP/AK, 11 Animationen                       | ~630 KB |
| `hazmat.glb`  | Character_Hazmat, Schrotflinte/Raketenwerfer, 11 Animationen         | ~630 KB |
| `props.glb`   | 28 Requisiten nebeneinander, je ein Wurzelknoten mit dem Modellnamen | ~1,1 MB |

Umgewandelt von glTF (Base64-Puffer) nach GLB, nicht genutzte Waffen und
Animationen entfernt - zusammen ~3,3 MB statt ~9 MB.

## Statistik

Gemeinsame Statistik (Einsätze, Siege, Spielzeit) plus eigene Karte
„Gefechtsbilanz“ (`stats/shooter-stats.ts`): besiegte Gegner, Schüsse,
Trefferquote, geschaffte Einsätze, Tode, Bestzeit je Einsatz.

## Credits

Figuren, Waffen und Requisiten: **Toon Shooter Game Kit** von
[Quaternius](https://quaternius.com) (CC0).
