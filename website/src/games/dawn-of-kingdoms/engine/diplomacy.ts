/**
 * Diplomacy between players: war, peace (a non-aggression pact),
 * alliances with shared sight and trade agreements, by offer and answer.
 *
 * @module
 * @remarks
 * Relations are always the same both ways. War can be declared alone and
 * at once - it also breaks an alliance and any trade agreement. Peace,
 * an alliance or a trade agreement needs the other side's consent: a
 * computer player answers at once by its personality and the balance of
 * strength, the human gets an offer to accept or decline.
 */
import { UNITS } from "./config/units";
import { emit } from "./entities";
import type { DiplomacyOffer, Game, Refusal, Relation } from "./types";

/** Seconds an offer stays open. */
export const OFFER_SECONDS = 60;

/**
 * Declares war at once, or offers peace, an alliance or trade.
 *
 * @param game - the game
 * @param from - who acts
 * @param to - towards whom
 * @param action - war, peace, ally or trade
 * @returns why it failed, or null
 */
export function proposeOrSet(
  game: Game,
  from: number,
  to: number,
  action: "war" | "peace" | "ally" | "trade",
): Refusal | null {
  const a = game.players[from];
  const b = game.players[to];
  let refusal: Refusal | null = null;
  if (b === undefined || from === to || b.defeated) {
    refusal = "noTarget";
  } else if (action === "war") {
    setRelation(game, from, to, "war");
  } else if (action !== "trade" && a.relations[to] === action) {
    refusal = "researched";
  } else if (
    action === "trade" &&
    (a.agreements.includes(to) || a.relations[to] === "war")
  ) {
    refusal = a.relations[to] === "war" ? "notAllowed" : "researched";
  } else if (b.ai !== null) {
    if (aiAccepts(game, to, from, action)) {
      settle(game, from, to, action);
    } else {
      refusal = "notAllowed";
    }
  } else {
    const offer: DiplomacyOffer = {
      id: game.nextId,
      from,
      to,
      kind: action,
      until: game.time + OFFER_SECONDS,
    };
    game.nextId += 1;
    game.offers.push(offer);
  }
  return refusal;
}

/**
 * Answers an offer.
 *
 * @param game - the game
 * @param player - who answers
 * @param id - the offer
 * @param accept - yes or no
 * @returns why it failed, or null
 */
export function answerOffer(
  game: Game,
  player: number,
  id: number,
  accept: boolean,
): Refusal | null {
  const offer = game.offers.find(
    (item) => item.id === id && item.to === player,
  );
  let refusal: Refusal | null = null;
  if (offer === undefined) {
    refusal = "noTarget";
  } else {
    game.offers = game.offers.filter((item) => item !== offer);
    if (accept) {
      settle(game, offer.from, offer.to, offer.kind);
    }
  }
  return refusal;
}

/**
 * Drops offers that ran out.
 *
 * @param game - the game
 */
export function stepDiplomacy(game: Game): void {
  if (game.offers.some((offer) => offer.until <= game.time)) {
    game.offers = game.offers.filter((offer) => offer.until > game.time);
  }
}

/**
 * Puts an agreed relation in place.
 *
 * @param game - the game
 * @param a - one player
 * @param b - the other
 * @param kind - what was agreed
 */
function settle(
  game: Game,
  a: number,
  b: number,
  kind: "peace" | "ally" | "trade",
): void {
  if (kind === "trade") {
    game.players[a].agreements.push(b);
    game.players[b].agreements.push(a);
    emit(game, { type: "diplomacy", from: a, to: b, relation: "trade" });
  } else {
    setRelation(game, a, b, kind);
  }
}

/**
 * Sets a relation both ways.
 *
 * @param game - the game
 * @param a - one player
 * @param b - the other
 * @param relation - the new relation
 */
export function setRelation(
  game: Game,
  a: number,
  b: number,
  relation: Relation,
): void {
  game.players[a].relations[b] = relation;
  game.players[b].relations[a] = relation;
  if (relation === "war") {
    game.players[a].agreements = game.players[a].agreements.filter(
      (id) => id !== b,
    );
    game.players[b].agreements = game.players[b].agreements.filter(
      (id) => id !== a,
    );
  }
  emit(game, { type: "diplomacy", from: a, to: b, relation });
  game.navVersion += 1;
}

/**
 * Whether a computer player agrees to an offer.
 *
 * @param game - the game
 * @param ai - the computer player
 * @param from - who offers
 * @param kind - what is offered
 * @returns true when it agrees
 */
export function aiAccepts(
  game: Game,
  ai: number,
  from: number,
  kind: "peace" | "ally" | "trade",
): boolean {
  const me = game.players[ai];
  const personality = me.ai?.personality ?? "balanced";
  const mine = strength(game, ai);
  const theirs = strength(game, from);
  let accept: boolean;
  switch (kind) {
    case "trade":
      accept = personality !== "aggressive" || mine < theirs;
      break;
    case "peace":
      accept =
        personality === "aggressive"
          ? mine < theirs / 2
          : mine < theirs * (personality === "defensive" ? 2 : 1);
      break;
    case "ally":
      accept =
        me.relations[from] === "peace" &&
        personality !== "aggressive" &&
        mine < theirs * 2;
      break;
  }
  return accept;
}

/**
 * A rough measure of a player's military strength.
 *
 * @param game - the game
 * @param player - the player
 * @returns the summed hit points and attack of its army
 */
export function strength(game: Game, player: number): number {
  let sum = 1;
  for (const unit of game.units) {
    if (unit.owner === player) {
      const info = UNITS[unit.kind];
      if (info.tags.includes("military")) {
        sum += unit.hp + info.attack * info.pop;
      }
    }
  }
  return sum;
}
