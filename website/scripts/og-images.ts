/**
 * Draws the link preview picture of every game and of the start page.
 *
 * @module
 * @remarks
 * A link shared in a messenger or on social media shows a picture, a title
 * and a line of text. Next.js takes the picture from an `opengraph-image.jpg`
 * in a route folder and uses it for that route and every route below it - so
 * one picture per game covers its online, statistics and settings pages too.
 *
 * The pictures are drawn here once and committed, rather than drawn on every
 * build: the text is set in whatever fonts the machine has, and the CI runner
 * has other fonts than the machine that drew the start page's picture. Run it
 * again after adding a game or changing a name, logo or tagline:
 * `npm run og-images`.
 *
 * Every game is drawn, switched off ones included, so switching one back on
 * needs nothing else; the deploy drops the folder of a switched off game, and
 * its picture with it.
 */
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { ALL_GAMES, type GameDefinition } from "../src/games/registry";

/** Where the route folders live. */
const APP = join("src", "app");

/** The picture the repository shows on GitHub, reused for the start page. */
const SITE_PICTURE = join("..", ".github", "social-preview.png");

/* eslint-disable @typescript-eslint/no-magic-numbers -- the layout of the picture, in pixels, down to the end of drawGame */
/** The size the big previews (Facebook, Discord, LinkedIn, X) expect. */
const WIDTH = 1200;
const HEIGHT = 630;
/** The logo, as a rounded tile on the left. */
const LOGO = 360;
const LOGO_LEFT = 96;
const LOGO_RADIUS = 52;
/** Where the text starts, and how wide it may get. */
const TEXT_LEFT = 516;
const TEXT_WIDTH = 610;
/** The game's name: as big as fits, but never bigger than this. */
const NAME_MAX = 76;
/** Rough width of one letter, as a share of the font size (bold sans). */
const LETTER = 0.56;
/** The tagline: size, line height and the letters that fit one line. */
const TAG_SIZE = 32;
const TAG_LINE = 44;
const TAG_LETTERS = 34;
const TAG_LINES = 3;
/** How far the blurred background is blurred, and how much it is darkened. */
const BLUR = 36;
const SHADE = 0.55;
/** JPEG quality: sharp enough for text, a tenth of the size of a PNG. */
const QUALITY = 86;

/** The fonts the text is set in, the first one the machine has. */
const FONT = "Segoe UI, Arial, sans-serif";

/**
 * Makes text safe to put into SVG markup.
 *
 * @param text - the text as written
 * @returns the text with the five XML special characters escaped
 */
function escaped(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

/**
 * Breaks a line of text into lines that fit the text column.
 *
 * @param text - the tagline
 * @returns at most {@link TAG_LINES} lines; a longer text ends in an ellipsis
 */
function wrapped(text: string): readonly string[] {
  const lines: string[] = [];
  let line = "";
  // A dash stays at the end of its line rather than starting the next one.
  for (const word of text.replaceAll(" - ", "\u00a0- ").split(" ")) {
    const longer = line === "" ? word : `${line} ${word}`;
    if (longer.length > TAG_LETTERS && line !== "") {
      lines.push(line);
      line = word;
    } else {
      line = longer;
    }
  }
  lines.push(line);
  const kept = lines.slice(0, TAG_LINES);
  if (lines.length > TAG_LINES) {
    kept[TAG_LINES - 1] = `${kept[TAG_LINES - 1] ?? ""} …`;
  }
  return kept;
}

/**
 * The text half of a game's picture, as SVG.
 *
 * @param game - the game
 * @returns SVG markup the size of the whole picture
 */
function textLayer(game: GameDefinition): string {
  const nameSize = Math.min(
    NAME_MAX,
    Math.floor(TEXT_WIDTH / (game.name.length * LETTER)),
  );
  const lines = wrapped(game.tagline);
  // The name sits a little above the middle, the tagline below it.
  const nameY = HEIGHT / 2 - 20;
  const tags = lines
    .map(
      (line, index) =>
        `<text x="${TEXT_LEFT}" y="${nameY + TAG_LINE * (index + 1) + 12}" font-family="${FONT}" font-size="${TAG_SIZE}" fill="#e4e4e7">${escaped(line)}</text>`,
    )
    .join("");
  return `<svg width="${WIDTH}" height="${HEIGHT}" xmlns="http://www.w3.org/2000/svg">
  <defs><filter id="s"><feGaussianBlur stdDeviation="14"/></filter></defs>
  <rect x="${LOGO_LEFT + 6}" y="${(HEIGHT - LOGO) / 2 + 14}" width="${LOGO}" height="${LOGO}" rx="${LOGO_RADIUS}" fill="#000" opacity="0.5" filter="url(#s)"/>
  <text x="${TEXT_LEFT}" y="${nameY - nameSize - 10}" font-family="${FONT}" font-size="24" font-weight="600" fill="#f9a8d4" letter-spacing="4">SPIELESAMMLUNG</text>
  <text x="${TEXT_LEFT - 3}" y="${nameY}" font-family="${FONT}" font-size="${nameSize}" font-weight="800" fill="#ffffff">${escaped(game.name)}</text>
  ${tags}
</svg>`;
}

/**
 * Draws one game's picture into its route folder.
 *
 * @param game - the game
 * @returns where the picture went, or null when the game has no logo or route
 */
async function drawGame(game: GameDefinition): Promise<string | null> {
  const logo = join("src", "games", game.id, "assets", "logo.webp");
  const folder = join(APP, ...game.href.split("/").filter(Boolean));
  const out = join(folder, "opengraph-image.jpg");
  let written: string | null = null;
  if (existsSync(logo) && existsSync(folder)) {
    const backdrop = await sharp(logo)
      .resize(WIDTH, WIDTH)
      .extract({
        left: 0,
        top: (WIDTH - HEIGHT) / 2,
        width: WIDTH,
        height: HEIGHT,
      })
      .blur(BLUR)
      .toBuffer();
    const corner = Buffer.from(
      `<svg width="${LOGO}" height="${LOGO}"><rect width="${LOGO}" height="${LOGO}" rx="${LOGO_RADIUS}" fill="#fff"/></svg>`,
    );
    const tile = await sharp(logo)
      .resize(LOGO, LOGO)
      .composite([{ input: corner, blend: "dest-in" }])
      .png()
      .toBuffer();
    const shade = Buffer.from(
      `<svg width="${WIDTH}" height="${HEIGHT}"><rect width="${WIDTH}" height="${HEIGHT}" fill="#09090b" opacity="${SHADE}"/></svg>`,
    );
    await sharp(backdrop)
      .composite([
        { input: shade },
        { input: Buffer.from(textLayer(game)) },
        { input: tile, left: LOGO_LEFT, top: (HEIGHT - LOGO) / 2 },
      ])
      .jpeg({ quality: QUALITY, mozjpeg: true })
      .toFile(out);
    writeFileSync(
      join(folder, "opengraph-image.alt.txt"),
      `${game.name} - ${game.tagline}`,
    );
    written = out;
  }
  return written;
}
/* eslint-enable @typescript-eslint/no-magic-numbers */

/**
 * Draws the start page's picture from the repository's social preview.
 *
 * @returns where the picture went
 */
async function drawSite(): Promise<string> {
  const out = join(APP, "opengraph-image.jpg");
  await sharp(SITE_PICTURE)
    .resize(WIDTH, HEIGHT, { fit: "cover" })
    .jpeg({ quality: QUALITY, mozjpeg: true })
    .toFile(out);
  writeFileSync(
    join(APP, "opengraph-image.alt.txt"),
    "Spielesammlung - Browser-Spiele, allein gegen den Computer oder online",
  );
  return out;
}

/** Draws them all and says what it drew. */
async function main(): Promise<void> {
  console.log(await drawSite());
  for (const game of ALL_GAMES) {
    const out = await drawGame(game);
    console.log(out ?? `${game.id}: kein Logo oder keine Seite - übersprungen`);
  }
}

void main();
