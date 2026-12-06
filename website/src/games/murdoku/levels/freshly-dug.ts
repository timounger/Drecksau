/**
 * Frisch gebuddelt: a hole under Walter's rose bush.
 *
 * @module
 * @remarks
 * After the case of Waudoku by Nathalie Schäfer
 * (`game_instructions/Murdoku/Waudoku/03. Frisch gebuddelt.jpeg`, no solution sheet -
 * the solver proves the solution is the only one). The Indiz lies on the last
 * free field; whoever was alone with it in its room did it - Egon.
 */
import { all, beside, inArea, on } from "../engine/clues";
import type { Level } from "../engine/types";
import {
  indiz,
  resident,
  room,
  WAUDOKU_CULPRIT,
  WAUDOKU_KEYS,
  WAUDOKU_THINGS,
} from "../engine/waudoku";

/** The case. */
export const FRESHLY_DUG: Level = {
  id: "waudoku-freshly-dug",
  name: "Frisch gebuddelt",
  series: { book: "waudoku", number: 3 },
  story:
    "Der Rosenstrauch war Walters ganzer Stolz. Er hatte ihn drei Sommer lang gegossen, gedüngt und vor jedem Hagel gerettet. Am Morgen klaffte direkt darunter ein Loch, die Erde lag großzügig auf dem Rasen verteilt und die Rosen hingen bedenklich schief. Wer hatte hier nach Schätzen gesucht?",
  culprit: WAUDOKU_CULPRIT,
  evidence: { piece: "I", deed: "hat unter dem Rosenstrauch gebuddelt" },
  areas: [
    room("K", "cuddleRoom", { row: 1, col: 0 }),
    room("F", "kitchen", { row: 1, col: 3 }),
    room("G", "garden", { row: 3, col: 2 }),
    room("S", "playroom", { row: 5, col: 1 }),
  ],
  areaMap: ["KKKFFF", "KKKFFF", "GGGGGG", "GGGGGG", "SSSSSS", "SSSSSS"],
  thingMap: ["bk.fr.", ".d...z", "wpgs..", "......", ".f..sb", "...y.."],
  things: WAUDOKU_KEYS,
  extraThings: WAUDOKU_THINGS,
  windows: [
    { at: { row: 4, col: 0 }, side: "left" },
    { at: { row: 5, col: 4 }, side: "bottom" },
  ],
  suspects: [
    resident("C", {
      text: "Sie war neben dem Bücherregal. Sie war im Kuschelzimmer.",
      ...all(beside("bookshelf"), inArea("K")),
    }),
    resident("S", { text: "Er war neben dem Sofa.", ...beside("sofa") }),
    resident("H", {
      text: "Er war auf dem Bodenkissen.",
      ...on("floorCushion"),
    }),
    resident("F", { text: "Sie war auf dem Sitzsack.", ...on("beanbag") }),
    resident("E", {
      text: "Er war neben der Gartenbank. Er war auf dem Sitzsack.",
      ...all(beside("gardenBench"), on("beanbag")),
    }),
    indiz("Das Loch unter dem Rosenstrauch", "er", "\u{1F339}"),
  ],
  rules: [
    {
      text: "Auf hellen Möbeln kann man sich aufhalten, also zum Beispiel auf dem Sofa, dem Ohrensessel oder dem Bodenkissen. Das habe ich selbst ausgiebig getestet.",
      note: true,
    },
  ],
  hints: [
    {
      text: "Egon war auf einem Sitzsack neben der Gartenbank - das ist nur R3 C4 im Garten. Hektor war auf dem einzigen Bodenkissen: R1 C2.",
      place: { E: { row: 2, col: 3 }, H: { row: 0, col: 1 } },
    },
    {
      text: "Chica war im Kuschelzimmer neben dem Bücherregal: R2 C1, denn R1 C2 gehört schon Hektor.",
      place: { C: { row: 1, col: 0 } },
    },
    {
      text: "Frieda war auf einem Sitzsack. Der im Garten ist Egons, also bleibt der im Spielzimmer: R5 C5.",
      place: { F: { row: 4, col: 4 } },
    },
    {
      text: "Sonny war neben dem Sofa. Frei ist nur noch Zeile 6, und dort neben dem Sofa liegt R6 C3 - R6 C5 ist Friedas Spalte.",
      place: { S: { row: 5, col: 2 } },
    },
    {
      text: "Das letzte freie Feld ist R4 C6 im Garten - dort ist das Loch unter dem Rosenstrauch. Im Garten war nur Egon: Egon hat unter dem Rosenstrauch gebuddelt!",
      place: { I: { row: 3, col: 5 } },
    },
  ],
  solution: {
    C: { row: 1, col: 0 },
    S: { row: 5, col: 2 },
    H: { row: 0, col: 1 },
    F: { row: 4, col: 4 },
    E: { row: 2, col: 3 },
    I: { row: 3, col: 5 },
  },
};
