/**
 * The shapes of a Wurfduell match: fighters, things to throw, the special
 * abilities, throws and the game state that travels between the two players.
 *
 * @module
 * @remarks
 * Everything here is plain JSON on purpose. The same state is kept by the
 * local hook and sent over the wire as a string by the online layer - so
 * there are no classes, no `undefined` fields that would vanish on the way
 * and no maps.
 *
 * Lengths are metres, speeds metres per second and masses kilograms. The
 * field is seen from the side: x runs from the left fortress to the right one
 * and y is up.
 */

/** The fighters there are to choose from. */
export type CharacterId =
  | "koch"
  | "gaertnerin"
  | "pirat"
  | "ritter"
  | "baeckerin"
  | "schneemann"
  | "roboter"
  | "dino"
  | "ninja"
  | "magier"
  | "berserker"
  | "akrobatin";

/** What a hit looks like where it lands. */
export type ImpactLook =
  /** Something soft and wet: a splash of colour. */
  | "splat"
  /** Something brittle: shards fly. */
  | "shatter"
  /** Snow or flour: a cloud. */
  | "puff"
  /** Metal: sparks and a clang. */
  | "clang"
  /** Something heavy and dull: dust. */
  | "thud"
  /** Magic: sparkles. */
  | "sparkle"
  /** A small bang that pushes everything near it. */
  | "blast";

/** The things that can be thrown. */
export type ItemId =
  | "tomate"
  | "blumentopf"
  | "kokosnuss"
  | "apfel"
  | "torte"
  | "schneeball"
  | "schraube"
  | "knochen"
  | "wurfstern"
  | "zauberkugel"
  | "faesschen"
  | "keule"
  | "kanonenkugel"
  | "hochzeitstorte"
  | "federbombe";

/** One thing to throw and how it flies. */
export type ItemDef = {
  readonly id: ItemId;
  /** Shown on cards - German. */
  readonly name: string;
  /** Kilograms: more mass pushes harder and drifts less. */
  readonly mass: number;
  /** Metres: how big it is drawn and how easily it hits. */
  readonly radius: number;
  /**
   * Air drag per kilogram, in 1/m: the deceleration is this times the square
   * of the speed through the air. Light, bulky things slow down and drift.
   */
  readonly drag: number;
  /** Weakness points a body hit at full speed adds. */
  readonly weaken: number;
  readonly look: ImpactLook;
  /** The main colour of the splash it leaves. */
  readonly color: string;
  /** Whether it sticks to whatever it hits (cream, tomato, snow). */
  readonly sticky: boolean;
  /** How fast it spins in the air, in turns per second. */
  readonly spin: number;
};

/** The special abilities, exactly one per fighter. */
export type SpecialId =
  | "staerkung"
  | "wurzeln"
  | "kanonenkugel"
  | "kraftwurf"
  | "hochzeitstorte"
  | "glatteis"
  | "federbombe"
  | "bruellen"
  | "schattensprung"
  | "zauberschub"
  | "raserei"
  | "salto";

/**
 * A defence armed in one's own turn that acts on the opponent's next throw.
 *
 * - `hop`: a quick jump forward the moment the throw leaves the hand.
 * - `leap`: a high jump when the throw comes close.
 * - `roots`: roots in the ground take most of the next knockback.
 */
export type GuardKind = "hop" | "leap" | "roots";

/** One special ability. */
export type SpecialDef = {
  readonly id: SpecialId;
  /** Shown on the button - German. */
  readonly name: string;
  /** One short line on what it does - German. */
  readonly description: string;
  /** A small picture for the button. */
  readonly icon: string;
  /** Own throws (and hits taken) needed to fill the meter. */
  readonly charge: number;
  /** Throws this instead of the fighter's usual thing. */
  readonly item?: ItemId;
  /** Multiplies the launch speed of this throw. */
  readonly speedFactor?: number;
  /** Multiplies the gravity on this throw. */
  readonly gravityFactor?: number;
  /** Whether the wind leaves this throw alone. */
  readonly noWind?: boolean;
  /** Multiplies the knockback this throw causes. */
  readonly knockFactor?: number;
  /** Multiplies the weakness this throw adds. */
  readonly weakenFactor?: number;
  /** Weakness points the thrower takes on himself for it. */
  readonly selfWeaken?: number;
  /** Weakness points the thrower sheds before throwing. */
  readonly heal?: number;
  /** Ices the opponent's platform for this many hits, this one included. */
  readonly ice?: number;
  /** Makes the opponent's next throw wobble. */
  readonly roar?: boolean;
  /** A defence armed for the opponent's next throw. */
  readonly guard?: GuardKind;
};

/** One fighter on the selection screen. */
export type CharacterDef = {
  readonly id: CharacterId;
  /** Shown everywhere - German. */
  readonly name: string;
  /** One line under the name on the selection screen. */
  readonly motto: string;
  /** What makes them different apart from the special - German. */
  readonly quirk: string;
  /** The thing thrown every turn. */
  readonly item: ItemId;
  /** The one special ability. */
  readonly special: SpecialId;
  /** Kilograms: the heavier, the less a hit pushes them back. */
  readonly mass: number;
  /** Multiplies the strongest throw. */
  readonly strength: number;
  /** Multiplies the height of the body - taller fighters are easier to hit. */
  readonly size: number;
  /** Multiplies the width of the body. */
  readonly bulk: number;
  /** Main colour, for the card and the HUD. */
  readonly color: string;
};

/** One aimed throw, as the player chose it. */
export type ThrowInput = {
  /** Degrees above the horizontal, towards the opponent. */
  readonly angle: number;
  /** 0 is the gentlest throw, 1 the strongest this fighter has. */
  readonly power: number;
  /** Whether the special is used with this throw. */
  readonly special: boolean;
};

/** How a hit landed. */
export type HitKind = "head" | "body" | "blast";

/** Where a throw came down. */
export type ImpactKind =
  "head" | "body" | "platform" | "wall" | "ground" | "out";

/** One fighter in a match. */
export type DuelPlayer = {
  readonly name: string;
  /** Null until they have chosen. */
  readonly character: CharacterId | null;
  /** How far back from the front edge of their platform they stand, metres. */
  readonly back: number;
  /** Weakness, 0 to 100: the more, the further each hit pushes them. */
  readonly weakness: number;
  /** The special meter, 0 up to the special's charge. */
  readonly meter: number;
  /** A defence armed for the opponent's next throw, or null. */
  readonly guard: GuardKind | null;
  /** How many more hits on them slide on ice. */
  readonly iced: number;
  /** Whether their next throw wobbles (they were roared at). */
  readonly shaky: boolean;
  /** Rounds won in this match. */
  readonly roundWins: number;
  /** Throws made this match. */
  readonly throws: number;
  /** Throws that hit the other side. */
  readonly hits: number;
  /** Matches won while the two sat together, for the score line. */
  readonly wins: number;
  /** Whether they asked for a rematch after the end. */
  readonly rematch: boolean;
};

/** How one fighter stood before a throw - what a replay starts from. */
export type FighterSnapshot = {
  readonly back: number;
  readonly weakness: number;
  readonly guard: GuardKind | null;
  readonly iced: number;
};

/** What a throw did, decided by whoever referees it. */
export type ThrowRecord = {
  /** Counts up through the match, so a viewer animates each throw once. */
  readonly id: number;
  /** The seat that threw. */
  readonly by: number;
  /** The round it was thrown in. */
  readonly round: number;
  /** Which throw of its round it was, from 1. */
  readonly turnNumber: number;
  /** The throw as it really left the hand, after any wobble. */
  readonly input: ThrowInput;
  /** The wind that blew, in steps. */
  readonly wind: number;
  /** Both fighters before the throw, left seat first. */
  readonly before: readonly FighterSnapshot[];
  /** How it hit, or null for a miss. */
  readonly hit: HitKind | null;
  /** Weakness points it added to the target. */
  readonly weaken: number;
  /** The speed it knocked the target back with, m/s. */
  readonly knock: number;
  /** Whether the target fell off their fortress. */
  readonly fell: boolean;
  /** The defence that went off against it, if any. */
  readonly dodge: GuardKind | null;
  /** Whether the fall ended the match. */
  readonly matchOver: boolean;
  /** Whether the computer threw for a player who ran out of time. */
  readonly auto: boolean;
};

/** Where a match is. */
export type DuelPhase = "pick" | "throw" | "over";

/** How a finished match ended. */
export type EndReason = "fall" | "resign";

/** The whole match, as both players see it. */
export type DuelGame = {
  /** Where every random thing of this match comes from. */
  readonly seed: number;
  /** Counts the matches played at this table, starting at 0. */
  readonly table: number;
  readonly phase: DuelPhase;
  /** Rounds in the match: best of 1, 3 or 5. */
  readonly bestOf: number;
  /** Whether the wind blows at all. */
  readonly windOn: boolean;
  /** The round being played, from 1. */
  readonly round: number;
  /** Throws made in this round so far. */
  readonly turnNumber: number;
  /** Exactly two, left seat first. */
  readonly players: readonly DuelPlayer[];
  /** The seat throwing next. */
  readonly turn: number;
  /** The wind for the next throw, in steps. */
  readonly wind: number;
  /** Which light the match is played in. */
  readonly scenery: number;
  readonly lastThrow: ThrowRecord | null;
  /** Null while running. */
  readonly winner: number | null;
  readonly endReason: EndReason | null;
};

/** Everything a player can send. */
export type DuelMove =
  | { readonly kind: "pick"; readonly character: CharacterId }
  | {
      readonly kind: "throw";
      readonly angle: number;
      readonly power: number;
      readonly special: boolean;
      /** Marks the feeble throw made for a player who ran out of time. */
      readonly auto?: boolean;
    }
  | { readonly kind: "resign" }
  | { readonly kind: "rematch" };
