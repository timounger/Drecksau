/**
 * The Wurfduell rules, as shown in the game.
 *
 * @module
 */
import type { GameRules } from "@/components/game-rules";
import { PLATFORM_DEPTH, START_BACK } from "@/games/wurfduell/engine/arena";
import {
  CHARACTERS,
  ITEMS,
  specialOf,
} from "@/games/wurfduell/engine/characters";

/** Metres the fighters start from their back edge, for the text. */
const ROOM_BEHIND = PLATFORM_DEPTH - START_BACK;

/** What the rules button opens. */
export const WURFDUELL_RULES: GameRules = {
  title: "Wurfduell",
  players:
    "2 Spieler - gegen den Computer, zu zweit an einem Gerät oder online",
  intro:
    "Zwei Figuren stehen auf zwei Festungen und bewerfen sich abwechselnd. Jeder Treffer schwächt und stößt zurück - wer über die hintere Kante seiner Plattform fällt, verliert die Runde. Wer die Mehrheit der Runden gewinnt, gewinnt die Partie.",
  sections: [
    {
      title: "Ein Zug",
      body: [
        "Es wird streng abwechselnd geworfen, genau ein Wurf pro Zug. Wer dran ist, steht oben groß in der Farbe seiner Seite (links blau, rechts orange); sein Feld leuchtet.",
        "Zielen wie mit einer Schleuder: irgendwo aufs Feld drücken, vom Gegner weg nach hinten ziehen und loslassen. Die Zugrichtung ist der Winkel, die Zuglänge die Kraft. Pfeil, Kraftbalken, Winkelanzeige und Punkte für den Anfang der Flugbahn (ohne Wind) zeigen den Wurf schon vor dem Loslassen. Kurz tippen wirft nichts.",
        "Tastatur: Pfeil hoch/runter stellt den Winkel, links/rechts die Kraft, Enter wirft. Leertaste halten lässt die Kraft pendeln, Loslassen wirft. S schaltet das Spezial ein oder aus.",
      ],
    },
    {
      title: "Physik und Treffer",
      body: [
        "Jeder Wurf fliegt echt: Schwerkraft, Abwurfgeschwindigkeit, Winkel, Luftwiderstand und Masse des Gegenstands. Leichte, große Dinge werden stärker gebremst und vom Wind abgetrieben, schwere kaum. Zwischen den Festungen steht nichts - die Flugbahn ist immer frei.",
        "Ein Treffer stößt den Gegner zurück. Wie weit, hängt von Masse und Tempo des Gegenstands, der Schwächung und dem Gewicht des Getroffenen ab. Ein Kopftreffer stößt ein Viertel weiter und schwächt anderthalbmal so stark.",
        `Jeder Treffer erhöht die Schwächung (0 bis 100 %), und je schwächer, desto weiter fliegt man beim nächsten Treffer - bei 100 % mehr als doppelt so weit. Zu Beginn jeder Runde stehen beide ${START_BACK.toLocaleString("de-DE")} m hinter ihrer Vorderkante, also ${ROOM_BEHIND.toLocaleString("de-DE")} m vor dem Abgrund. Ein harter Treffer lässt rutschen oder sogar durch die Luft purzeln. Wessen Körpermitte über die hintere Kante gerät, der fällt und verliert die Runde.`,
        "Der Wind wechselt vor jedem Wurf (in den Einstellungen abschaltbar). Fahnen an beiden Festungen und die Anzeige oben zeigen ihn.",
      ],
    },
    {
      title: "Spezial",
      body: [
        "Jede Figur hat genau ein Spezial. Der Spezial-Balken lädt mit jedem eigenen Wurf und jedem eingesteckten Treffer; ist er voll, kann das Spezial im eigenen Zug eingeschaltet werden - dann wird geworfen, und der Gegner ist dran. Die Reihenfolge ändert sich nie.",
        "Angriffs-Spezials wirken auf genau diesen Wurf. Abwehr-Spezials (Schattensprung, Salto, Wurzeln) werden im eigenen Zug scharf gemacht, stehen dann sichtbar beim Gegner im Feld und wirken auf dessen nächsten Wurf. Brüllen lässt den nächsten Wurf des Gegners wackeln.",
      ],
    },
    {
      title: "Die Figuren",
      table: [
        ["Figur", "Wirft", "Gewicht", "Spezial", "Wirkung"],
        ...CHARACTERS.map((character) => [
          character.name,
          ITEMS[character.item].name,
          `${character.mass} kg`,
          `${specialOf(character).name} (${specialOf(character).charge} Ladungen)`,
          specialOf(character).description,
        ]),
      ],
    },
    {
      title: "Spielarten",
      body: [
        "Gegen den Computer: leicht, mittel oder schwer. Der Computer rechnet Winkel und Kraft aus, zielt auf dich und setzt sein Spezial ein - aber er streut, auf leicht deutlich.",
        "Zu zweit an einem Gerät: Beide wählen nacheinander ihre Figur. Vor jedem Zug erscheint „Spieler 2 ist dran“ - erst nach dem Tippen kann geworfen werden.",
        "Online wird ebenso abwechselnd geworfen; beide sehen jeden Wurf gleich fliegen. Wer 25 Sekunden lang nicht wirft, bekommt einen automatischen, schwachen Wurf. Wer die Verbindung verliert, wird vom Computer mit eben diesen schwachen Würfen vertreten. Nach der Partie können beide eine Revanche verlangen.",
      ],
    },
  ],
};
