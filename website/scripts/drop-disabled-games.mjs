/**
 * Removes the pages of switched off games before the deploy build.
 *
 * @module
 * @remarks
 * Next.js builds every folder under `src/app`, and it has no setting to leave
 * a route out. So the CI deletes the route folder of every game listed in
 * `src/games/disabled-games.json` from its own checkout, together with its
 * folder under `public` if it has one, right before `next build`: the game is
 * then not built, not deployed and not reachable.
 * Its code under `src/games` stays, so type check and tests still cover it.
 *
 * Deleting folders is only safe in a throwaway checkout, so the script refuses
 * to run unless the `CI` environment variable is set - a local run would
 * delete pages from the working tree.
 *
 * Run with `node scripts/drop-disabled-games.mjs` from `website/`.
 */
import { existsSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";

/** Where the list of switched off games lives. */
const LIST = join("src", "games", "disabled-games.json");

/** Where the route folders live. */
const APP = join("src", "app");

/** Where a game's static files live, served as they are. */
const PUBLIC = "public";

/**
 * Deletes the route folder of every switched off game.
 *
 * @returns the process exit code - 0 on success, 1 outside the CI
 */
function main() {
  let code = 0;
  if (process.env.CI === undefined) {
    console.error(
      "drop-disabled-games: nur im CI - lokal wuerden Seiten geloescht.",
    );
    code = 1;
  } else {
    const ids = JSON.parse(readFileSync(LIST, "utf8"));
    for (const id of ids) {
      for (const folder of [join(APP, id), join(PUBLIC, id)]) {
        if (existsSync(folder)) {
          rmSync(folder, { recursive: true, force: true });
          console.log(`drop-disabled-games: ${folder} entfernt`);
        }
      }
    }
  }
  return code;
}

process.exitCode = main();
