/**
 * Murdoku's place in the address bar: which collection the list shows, and
 * which case is open - so a link can lead straight to either.
 *
 * @module
 * @remarks
 * **A query, not a path.** `/murdoku/?reihe=weltreise` and
 * `/murdoku/?fall=the-spa-resort` rather than `/murdoku/weltreise/`: the site
 * is static files on GitHub Pages, where a path nobody built is a 404 page.
 * A query always lands on the one Murdoku page, which can then look at it
 * and, for a collection or a case that does not exist, simply show the list
 * as it would without one.
 *
 * The collections get German words of their own, since a link is read by
 * people; a case keeps its id, which is what it is known by everywhere else
 * and never changes when a title is reworded.
 */
import { LEVELS } from "@/games/murdoku/engine/levels";
import type { Level, Series } from "@/games/murdoku/engine/types";

/** One book, or the cases from no book - what the series chips choose. */
export type SeriesChoice = Series | "none";

/** The query keys, for a collection and for a case. */
const SERIES_PARAM = "reihe";
const CASE_PARAM = "fall";

/** The word each collection goes by in an address. */
const SERIES_WORDS: Readonly<Record<SeriesChoice, string>> = {
  original: "original",
  timeTravel: "zeitreise",
  worldTravel: "weltreise",
  beyondGrave: "beyond-the-grave",
  family: "familie",
  online: "online-raetsel",
  contest: "wettbewerb",
  waudoku: "waudoku",
  christmas: "weihnachten",
  none: "weitere",
};

/**
 * The query of the address as it is now.
 *
 * @returns its parameters
 */
function query(): URLSearchParams {
  return new URLSearchParams(window.location.search);
}

/**
 * The collection the address asks for.
 *
 * @returns it, or null when there is none or no such one
 */
export function seriesFromAddress(): SeriesChoice | null {
  const word = query().get(SERIES_PARAM);
  const found = (Object.keys(SERIES_WORDS) as SeriesChoice[]).find(
    (choice) => SERIES_WORDS[choice] === word,
  );
  return found ?? null;
}

/**
 * The case the address asks for.
 *
 * @returns it, or null when there is none or no such one
 */
export function caseFromAddress(): Level | null {
  const id = query().get(CASE_PARAM);
  return LEVELS.find((level) => level.id === id) ?? null;
}

/**
 * The collection a case belongs to.
 *
 * @param level - the case
 * @returns its book, or none
 */
export function seriesOf(level: Level): SeriesChoice {
  return level.series?.book ?? "none";
}

/**
 * The address of the list showing one collection.
 *
 * @param series - the collection
 * @returns the page's own path with the collection as its query
 */
export function listAddress(series: SeriesChoice): string {
  return `${window.location.pathname}?${SERIES_PARAM}=${SERIES_WORDS[series]}`;
}

/**
 * The address of one case.
 *
 * @param id - the case's id
 * @returns the page's own path with the case as its query
 */
export function caseAddress(id: string): string {
  return `${window.location.pathname}?${CASE_PARAM}=${encodeURIComponent(id)}`;
}
