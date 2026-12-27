/**
 * The ToonShooter rules, as shown in the game.
 *
 * @module
 */
import type { GameRules } from "@/components/game-rules";
import { ENEMIES } from "@/games/toon-shooter/engine/enemies";
import { WEAPONS, WEAPON_IDS } from "@/games/toon-shooter/engine/weapons";
import type { EnemyKind } from "@/games/toon-shooter/engine/types";

/** The enemy kinds, in the order they are introduced. */
const KINDS: readonly EnemyKind[] = [
  "scout",
  "gunner",
  "rifleman",
  "hazmat",
  "heavy",
];

/** What the rules button opens. */
export const TOON_SHOOTER_RULES: GameRules = {
  title: "ToonShooter",
  players: "1 Spieler",
  intro:
    "Ein Actionspiel aus der Schulterperspektive: Du läufst als Soldat durch drei Einsätze, schaltest die Gegner aus, nimmst dem Anführer den Schlüssel ab und entkommst durch das Tor am Ende der Karte.",
  sections: [
    {
      title: "Ziel eines Einsatzes",
      list: [
        "Ein Gegner trägt den Schlüssel - ein goldener Schlüssel schwebt über seinem Kopf. Fällt er, liegt der Schlüssel unter einem gelben Lichtstrahl am Boden.",
        "Mit dem Schlüssel öffnet sich das Tor, sobald du davorstehst. Lauf hindurch, und der Einsatz ist geschafft.",
        "Nicht jeder Gegner muss fallen - aber wer stehen bleibt, schießt dir hinterher.",
        "Sinkt deine Gesundheit auf null, ist der Einsatz verloren.",
      ],
    },
    {
      title: "Steuerung am Computer",
      list: [
        "Klick ins Bild fängt die Maus. Esc gibt sie wieder frei und hält das Spiel an.",
        "WASD oder Pfeiltasten laufen, Shift sprintet (nur vorwärts, ohne zu schießen), Leertaste springt.",
        "Maus umsehen und zielen, linke Taste schießt, rechte Taste visiert an (mit dem Scharfschützengewehr durchs Zielfernrohr).",
        "R lädt nach, 1 bis 6 oder das Mausrad wechseln die Waffe, Q nimmt die zuletzt gehaltene.",
        "Ohne Maus: Pfeiltasten links und rechts drehen die Sicht, F schießt.",
      ],
    },
    {
      title: "Steuerung am Handy",
      list: [
        "Linke Bildhälfte: ein Stick erscheint unter dem Daumen und lässt dich laufen.",
        "Rechte Bildhälfte: wischen dreht die Sicht.",
        "Knöpfe rechts: Feuer (gedrückt halten), Laden, Waffe, Sprung und Zielen.",
      ],
    },
    {
      title: "Waffen",
      body: [
        "Am Anfang hast du die Pistole, in späteren Einsätzen schon ein paar Waffen mehr. Weitere liegen unterwegs herum - einfach darüberlaufen. Eine Waffe, die du schon hast, gibt Munition.",
      ],
      table: [
        ["Taste", "Waffe", "Schaden", "Magazin"],
        ...WEAPON_IDS.map((id, index) => {
          const spec = WEAPONS[id];
          const damage =
            spec.pellets > 1
              ? `${spec.pellets} × ${spec.damage}`
              : `${spec.damage}`;
          return [`${index + 1}`, spec.name, damage, `${spec.magazine}`];
        }),
      ],
    },
    {
      title: "Gegner",
      body: [
        "Gegner gehen ihre Runde, bis sie dich sehen oder hören. Dann rufen sie ihre Kameraden, halten ihren Lieblingsabstand, weichen seitlich aus und suchen Deckung, wenn es eng wird. Wer dich aus den Augen verliert, sucht dort, wo du zuletzt warst.",
      ],
      table: [
        ["Gegner", "Waffe", "Gesundheit"],
        ...KINDS.map((kind) => {
          const spec = ENEMIES[kind];
          return [spec.name, WEAPONS[spec.weapon].name, `${spec.hp}`];
        }),
      ],
    },
    {
      title: "Hilfreiches",
      list: [
        "Rote Fässer explodieren nach einem Treffer und reißen alle in der Nähe mit - auch dich. Benachbarte Fässer gehen gleich mit hoch.",
        "Verbandskästen geben 40 Gesundheit, Kisten geben Munition für alle Waffen. Gefallene Gegner lassen manchmal Munition liegen.",
        "Wer ein paar Sekunden nicht getroffen wird, kommt wieder zu Atem: auf Leicht bis zur vollen, auf Normal bis zur halben Gesundheit, auf Schwer gar nicht.",
        "Kisten, Sandsäcke, Container und Bäume halten Kugeln auf - nutze sie als Deckung.",
      ],
    },
  ],
  note: "Figuren, Waffen und Requisiten stammen aus dem „Toon Shooter Game Kit“ von Quaternius. Einsätze, Gegnerverhalten und Regeln sind für diese Sammlung entworfen.",
};
