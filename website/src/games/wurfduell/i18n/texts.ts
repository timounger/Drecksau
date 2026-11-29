/**
 * The German texts of Wurfduell.
 *
 * @module
 */
import type { Difficulty } from "@/games/wurfduell/engine/ai";
import type { QualityChoice } from "@/games/wurfduell/render3d/quality";
import type { LocalMode } from "@/games/wurfduell/settings/preferences";

/** A whole, for percentages. */
const PERCENT = 100;

/** Every label the screens use. */
export const WURFDUELL_TEXTS = {
  title: "Wurfduell",
  tagline:
    "Zielen, ziehen, loslassen - wer zuerst von seiner Festung fällt, verliert die Runde.",
  online: "Online spielen",
  statistics: "Statistik",
  fullscreen: "Vollbild",
  fullscreenExit: "Vollbild beenden",
  soundOn: "Ton an",
  soundOff: "Ton aus",
  newMatch: "Neue Partie",
  noGl: "Die 3D-Grafik lässt sich auf diesem Gerät nicht starten (WebGL fehlt oder ist abgeschaltet).",

  modeTitle: "Spielart",
  modes: {
    computer: "Gegen den Computer",
    hotseat: "Zu zweit an einem Gerät",
  } satisfies Record<LocalMode, string>,

  settings: "Einstellungen",
  settingsTitle: "Wurfduell - Einstellungen",
  settingsSubtitle: "Gegner, Runden, Wind, Ton, Kamera, Zielhilfe und Grafik.",
  backToGame: "Zurück zum Spiel",
  settingsNote:
    "Wird in diesem Browser gemerkt. Runden und Wind gelten ab der nächsten Partie, alles andere sofort.",
  difficultyTitle: "Computer-Gegner",
  difficultyHint:
    "Wie genau der Computer zielt und den Wind liest - und wie klug er sein Spezial einsetzt. Leicht macht auch mal grobe Fehler.",
  roundsTitle: "Runden pro Partie",
  roundsHint: "Wer zuerst die Mehrheit der Runden gewinnt, gewinnt die Partie.",
  bestOf: (n: number) => (n === 1 ? "1 Runde" : `Best of ${n}`),
  windTitle: "Wind",
  windHint:
    "Wind schiebt leichte Würfe sichtbar ab - Fahnen und die Anzeige oben zeigen ihn. Ohne Wind fliegt alles nur nach Schwerkraft und Luftwiderstand.",
  soundTitle: "Ton",
  soundHint: "Wurf, Flug, Treffer, Rutschen, Absturz und Jubel.",
  cameraTitle: "Kamera",
  cameraHint:
    "Folgen: Die Kamera fliegt dem Wurf hinterher und zeigt den Treffer aus der Nähe. Übersicht: immer beide Festungen ganz im Bild.",
  cameraModes: { follow: "Folgen", overview: "Übersicht" },
  aimDotsTitle: "Zielhilfe",
  aimDotsHint:
    "Punkte für den Anfang der Flugbahn beim Zielen (immer ohne Wind).",
  qualityTitle: "Grafik",
  qualityHint:
    "Automatisch: Handys bekommen die leichte Stufe, alles andere die volle mit weichen Schatten.",
  qualities: {
    auto: "Automatisch",
    low: "Niedrig",
    high: "Hoch",
  } satisfies Record<QualityChoice, string>,
  on: "An",
  off: "Aus",
  difficulty: "Computer:",
  difficulties: {
    leicht: "Leicht",
    mittel: "Mittel",
    schwer: "Schwer",
  } satisfies Record<Difficulty, string>,

  pickTitle: "Wähle deine Figur",
  pickTitleFor: (name: string) => `${name}: Wähle deine Figur`,
  pickConfirm: "Diese Figur nehmen",
  choosing: "wählt noch …",
  throws: "Wirft",
  special: "Spezial",
  statMass: "Gewicht",
  statStrength: "Wurfkraft",
  statSize: "Größe",
  kilograms: (n: number) => `${n} kg`,

  you: "Du",
  computer: "Computer",
  player: (n: number) => `Spieler ${n}`,
  yourTurn: "Du bist dran - ziehen und loslassen!",
  turnOf: (name: string) => `${name} ist dran`,
  computerAims: "Der Computer zielt …",
  watching: "Der Wurf fliegt …",
  handoverTitle: (name: string) => `${name} ist dran`,
  handoverHint:
    "Gib das Gerät weiter. Erst nach dem Tippen kann geworfen werden.",
  handoverGo: "Los geht's",

  weakness: "Schwächung",
  roundOf: (round: number, bestOf: number) =>
    bestOf === 1 ? `Runde ${round}` : `Runde ${round} · Best of ${bestOf}`,
  turnCount: (n: number) => `Zug ${n}`,
  wind: "Wind",
  windCalm: "windstill",
  windOff: "kein Wind",
  angle: (n: number) => `Winkel ${Math.round(n)}°`,
  power: (n: number) => `Kraft ${Math.round(n * PERCENT)} %`,
  specialReady: "bereit",
  specialButton: (name: string) => `Spezial: ${name}`,
  specialArmed: (name: string) => `${name} ist für diesen Wurf an`,
  specialCharging: (have: number, need: number) => `lädt ${have}/${need}`,
  guards: {
    hop: "Schattensprung bereit",
    leap: "Salto bereit",
    roots: "Wurzeln halten",
  },
  iced: "Glatteis",
  shaky: "Wackelig",
  resign: "Aufgeben",
  resignConfirm: "Wirklich aufgeben? Die Partie zählt als verloren.",
  autoThrow: "Zeit abgelaufen - automatischer schwacher Wurf.",

  headHit: "KOPFTREFFER!",
  faceHit: "MITTEN INS GESICHT!",
  blastHit: "Druckwelle!",
  rootsHeld: "Wurzeln halten!",
  icePopup: "Glatteis!",
  hopPopup: "Schattensprung!",
  leapPopup: "Salto!",
  fellPopup: "Abgestürzt!",
  weakenPopup: (n: number) => `+${n} %`,
  roundBanner: (n: number) => `Runde ${n}`,

  wonTitle: "Gewonnen!",
  lostTitle: "Verloren!",
  resignedTitle: "Aufgegeben",
  winnerIs: (name: string) => `${name} gewinnt!`,
  byFall: "Der Gegner ist von der Festung gefallen.",
  byResign: "durch Aufgabe",
  rounds: (a: number, b: number) => `Runden ${a} : ${b}`,
  scoreLabel: "Partien",
  score: (a: number, b: number) => `${a} : ${b}`,
  playAgain: "Noch einmal spielen",
  changeFighters: "Charaktere wechseln",
  backToCollection: "Zurück zur Spielesammlung",
  rematch: "Revanche",
  rematchWaiting: "Warte auf den Gegner …",
  rematchWanted: (name: string) => `${name} will eine Revanche!`,

  controlsPointer:
    "Maus/Finger: irgendwo aufs Feld drücken, vom Gegner weg nach hinten ziehen (Richtung = Winkel, Länge = Kraft) und loslassen.",
  controlsKeys:
    "Tastatur: Pfeil hoch/runter = Winkel, links/rechts = Kraft, Leertaste halten = Kraft pendelt, loslassen = werfen, Enter = werfen, S = Spezial.",

  duelStats: "Wurfduell-Zahlen",
  statThrows: "Würfe",
  statAccuracy: "Treffer-Quote",
  statHeadHits: "Kopftreffer",
  statMatches: "Siege / Partien",
  statFlawless: "Ohne Rundenverlust gewonnen",
  statFavourite: "Lieblingsfigur",
  statFavouriteAbility: "Liebstes Spezial",
  statAbilities: "Spezials eingesetzt",
} as const;
