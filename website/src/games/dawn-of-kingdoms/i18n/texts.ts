/**
 * Every German text of Dawn of Kingdoms: names of units, buildings,
 * technologies, civilisations and ages, the reasons for refusals, the
 * campaign, the tutorial and the screen.
 *
 * @module
 */
import type {
  BuildingKind,
  CivId,
  Difficulty,
  MapSize,
  MapType,
  Personality,
  Refusal,
  ResourceKind,
  ResourceLevel,
  Stance,
  FormationKind,
  UnitKind,
} from "@/games/dawn-of-kingdoms/engine/types";

/** Names of the resources. */
export const RESOURCE_NAMES: Readonly<Record<ResourceKind, string>> = {
  food: "Nahrung",
  wood: "Holz",
  gold: "Gold",
  stone: "Stein",
};

/** Names of the ages. */
export const AGE_NAMES: readonly string[] = [
  "Frühzeit",
  "Feudalzeit",
  "Burgzeit",
  "Kaiserzeit",
];

/** Names of the units. */
export const UNIT_NAMES: Readonly<Record<UnitKind, string>> = {
  villager: "Dorfbewohner",
  militia: "Miliz",
  swordsman: "Schwertkämpfer",
  heavyInfantry: "Schwere Infanterie",
  spearman: "Speerträger",
  pikeman: "Pikenier",
  archer: "Bogenschütze",
  crossbowman: "Armbrustschütze",
  eliteArcher: "Elitebogenschütze",
  scout: "Späher",
  lightCavalry: "Leichte Reiterei",
  eliteCavalry: "Elitereiterei",
  knight: "Ritter",
  heavyCavalry: "Schwere Reiterei",
  ram: "Rammbock",
  catapult: "Katapult",
  trebuchet: "Tribok",
  siegeTower: "Belagerungsturm",
  ballista: "Rollballiste",
  monk: "Mönch",
  fishingBoat: "Fischerboot",
  tradeShip: "Handelsschiff",
  transportShip: "Transportschiff",
  warGalley: "Kriegsgaleere",
  heavyWarship: "Schweres Kriegsschiff",
  stormAxe: "Sturmhauer",
  steppeRider: "Steppenreiter",
  duneRider: "Dünenreiter",
  bannerKnight: "Bannerritter",
  deer: "Hirsch",
  wolf: "Wolf",
};

/** One line on what each unit is good for. */
export const UNIT_ROLES: Readonly<Record<UnitKind, string>> = {
  villager: "Sammelt, baut, repariert und bestellt Felder.",
  militia: "Billiger Fußkämpfer für den Anfang.",
  swordsman: "Solider Fußkämpfer, gut gegen Infanterie und Gebäude.",
  heavyInfantry: "Schwer gepanzerter Fußkämpfer.",
  spearman: "Billig, mit großem Bonus gegen Reiterei.",
  pikeman: "Verbesserter Speerträger, stark gegen Reiterei.",
  archer: "Fernkämpfer mit Bonus gegen leichte Einheiten.",
  crossbowman: "Größere Reichweite, mehr Schaden.",
  eliteArcher: "Der beste Fernkämpfer zu Fuß.",
  scout: "Schneller Kundschafter mit großer Sicht.",
  lightCavalry: "Schnelle Reiterei, jagt Bogenschützen und Belagerung.",
  eliteCavalry: "Verbesserte leichte Reiterei.",
  knight: "Schwere Reiterei, stark gegen Bogenschützen.",
  heavyCavalry: "Verbesserter Ritter.",
  ram: "Zertrümmert Gebäude und Tore, wehrlos gegen Einheiten.",
  catapult: "Flächenschaden auf Reichweite, langsam.",
  trebuchet: "Sehr große Reichweite, enormer Schaden an Gebäuden.",
  siegeTower: "Trägt bis zu 6 Fußkämpfer über Mauern.",
  ballista: "Mobile Belagerungswaffe mit Bolzen gegen Truppen und Schiffe.",
  monk: "Heilt Verbündete und trägt Reliquien ins Kloster.",
  fishingBoat: "Fängt Fische und liefert am Hafen ab.",
  tradeShip: "Fährt zwischen Häfen und bringt Gold.",
  transportShip: "Bringt bis zu 8 Einheiten an fremde Küsten.",
  warGalley: "Kriegsschiff mit Bogenschützen.",
  heavyWarship: "Feuerwerfer mit Flächenschaden gegen Schiffe und Küsten.",
  stormAxe:
    "Einzigartig (Nordische Königreiche): schneller Axtkämpfer, der sich selbst heilt.",
  steppeRider: "Einzigartig (Östliche Kaiserreiche): berittener Bogenschütze.",
  duneRider:
    "Einzigartig (Wüstenreiche): Kamelreiter mit Bonus gegen Reiterei.",
  bannerKnight:
    "Einzigartig (Westliche Fürstentümer): schwerer Ritter mit Ansturm.",
  deer: "Jagdwild - liefert Nahrung.",
  wolf: "Gefährliches Raubtier.",
};

/** Names of the buildings. */
export const BUILDING_NAMES: Readonly<Record<BuildingKind, string>> = {
  townCenter: "Stadtzentrum",
  house: "Haus",
  lumberCamp: "Holzfällerlager",
  storehouse: "Lagerhaus",
  mill: "Mühle",
  farm: "Feld",
  market: "Markt",
  harbour: "Hafen",
  blacksmith: "Schmiede",
  barracks: "Kaserne",
  archeryRange: "Schießplatz",
  stable: "Stall",
  siegeWorkshop: "Belagerungswerkstatt",
  castle: "Burg",
  tower: "Wachturm",
  outpost: "Außenposten",
  wall: "Mauer",
  gate: "Tor",
  monastery: "Kloster",
  shrine: "Schrein",
  monument: "Monument",
  university: "Gelehrtenhaus",
};

/** One line on each building. */
export const BUILDING_ROLES: Readonly<Record<BuildingKind, string>> = {
  townCenter:
    "Herz der Stadt: bildet Dorfbewohner aus, nimmt alle Rohstoffe an, schießt Pfeile, erforscht die Zeitalter.",
  house: "Bietet Wohnraum für 5 Einheiten.",
  lumberCamp: "Abgabestelle für Holz; Holztechniken.",
  storehouse: "Abgabestelle für Gold und Stein; Bergbautechniken.",
  mill: "Abgabestelle für Nahrung; nötig für Felder; Ackerbautechniken.",
  farm: "Ein Dorfbewohner erntet hier Nahrung. Leer gearbeitet wird neu besät.",
  market: "Tauscht Rohstoffe gegen Gold; Handelstechniken.",
  harbour: "Baut Schiffe, nimmt Fisch und Waren an. Muss am Wasser stehen.",
  blacksmith: "Verbessert Angriff und Rüstung.",
  barracks: "Bildet Fußkämpfer aus.",
  archeryRange: "Bildet Bogen- und Armbrustschützen aus.",
  stable: "Bildet Reiterei aus.",
  siegeWorkshop: "Baut Belagerungswaffen.",
  castle:
    "Starke Festung mit vielen Pfeilen, Wohnraum, Tribok und einzigartige Technik.",
  tower: "Schießt selbstständig auf Feinde in Reichweite.",
  outpost: "Billiger Ausguck mit großer Sicht.",
  wall: "Sperrt den Weg. Mit gedrückter Maus als Linie ziehen.",
  gate: "Lässt eigene und verbündete Einheiten durch, Feinde nicht. Kann verriegelt werden.",
  monastery: "Bildet Mönche aus und verwahrt Reliquien, die Gold bringen.",
  shrine: "Heilt eigene Einheiten in der Nähe.",
  monument:
    "Gewaltiges Bauwerk - mit Monument-Sieg gewinnt, wer es lange genug hält.",
  university: "Erforscht Ballistik, Mauerwerk, Wehrgänge und Belagerungsbau.",
};

/** Names and effects of the technologies. */
export const TECH_TEXTS: Readonly<
  Record<string, { readonly name: string; readonly effect: string }>
> = {
  loom: { name: "Webstuhl", effect: "Dorfbewohner +15 LP, +1/+2 Rüstung." },
  basket: {
    name: "Tragekörbe",
    effect: "Dorfbewohner tragen 3 mehr und gehen 10 % schneller.",
  },
  handcart: {
    name: "Handkarren",
    effect: "Dorfbewohner tragen 5 mehr und gehen 10 % schneller.",
  },
  watch: { name: "Stadtwache", effect: "Alle Gebäude sehen 3 Felder weiter." },
  manorRight: { name: "Hofrecht", effect: "Bevölkerungslimit +15." },
  doubleAxe: { name: "Doppelaxt", effect: "Holz fällen +20 %." },
  bowSaw: { name: "Bügelsäge", effect: "Holz fällen +20 %." },
  twoManSaw: { name: "Zweimannsäge", effect: "Holz fällen +15 %." },
  goldPanning: { name: "Goldwäsche", effect: "Gold abbauen +15 %." },
  stoneCutting: { name: "Steinmetzkunst", effect: "Stein abbauen +15 %." },
  goldShaft: { name: "Goldschacht", effect: "Gold abbauen +15 %." },
  quarry: { name: "Steinbruch", effect: "Stein abbauen +15 %." },
  horseCollar: { name: "Kummet", effect: "Felder +75 Nahrung." },
  heavyPlow: {
    name: "Schwerer Pflug",
    effect: "Felder +125 Nahrung, Nahrung sammeln +10 %.",
  },
  cropRotation: { name: "Fruchtwechsel", effect: "Felder +175 Nahrung." },
  forging1: { name: "Geschmiedete Klingen", effect: "Nahkämpfer +1 Angriff." },
  forging2: { name: "Gehärteter Stahl", effect: "Nahkämpfer +1 Angriff." },
  forging3: { name: "Damastklingen", effect: "Nahkämpfer +2 Angriff." },
  arrowheads1: {
    name: "Eiserne Spitzen",
    effect: "Bogenschützen und Türme +1 Angriff.",
  },
  arrowheads2: {
    name: "Bodkinspitzen",
    effect: "Bogenschützen +1 Angriff, +1 Reichweite; Türme +1 Reichweite.",
  },
  mail1: { name: "Kettenhemd", effect: "Infanterie +1/+1 Rüstung." },
  mail2: { name: "Plattenrüstung", effect: "Infanterie +1/+1 Rüstung." },
  barding1: { name: "Schuppenharnisch", effect: "Reiterei +1/+1 Rüstung." },
  barding2: { name: "Rossharnisch", effect: "Reiterei +1/+1 Rüstung." },
  upSwordsman: {
    name: "Schwertkämpfer",
    effect: "Miliz wird zu Schwertkämpfern.",
  },
  upHeavyInfantry: {
    name: "Schwere Infanterie",
    effect: "Schwertkämpfer werden zu Schwerer Infanterie.",
  },
  upPikeman: { name: "Pikeniere", effect: "Speerträger werden zu Pikenieren." },
  forcedMarch: { name: "Gewaltmarsch", effect: "Infanterie 12 % schneller." },
  upCrossbow: {
    name: "Armbrust",
    effect: "Bogenschützen werden zu Armbrustschützen.",
  },
  upEliteArcher: {
    name: "Langbogen",
    effect: "Armbrustschützen werden zu Elitebogenschützen.",
  },
  thumbRing: {
    name: "Daumenring",
    effect: "Bogenschützen schießen 15 % schneller.",
  },
  upLightCavalry: {
    name: "Leichte Reiterei",
    effect: "Späher werden zu Leichter Reiterei.",
  },
  upEliteCavalry: {
    name: "Elitereiterei",
    effect: "Leichte Reiterei wird zu Elitereiterei.",
  },
  upHeavyCavalry: {
    name: "Schwere Reiterei",
    effect: "Ritter werden zu Schwerer Reiterei.",
  },
  horseshoes: { name: "Hufeisen", effect: "Reiterei 10 % schneller." },
  breeding: { name: "Pferdezucht", effect: "Reiterei +20 LP." },
  ballistics: {
    name: "Ballistik",
    effect: "Geschosse folgen ihrem Ziel und treffen immer.",
  },
  masonry: { name: "Mauerwerk", effect: "Gebäude +10 % LP, +1/+1 Rüstung." },
  battlements: {
    name: "Wehrgänge",
    effect: "Türme, Burgen und Stadtzentren +1 Reichweite, +1 Angriff.",
  },
  keep: {
    name: "Bergfried",
    effect: "Wachtürme +50 % LP, +2 Angriff, ein Pfeil mehr.",
  },
  siegeCraft: {
    name: "Belagerungsbau",
    effect: "Belagerung +20 % Angriff, +1 Reichweite.",
  },
  masterBuilder: {
    name: "Baumeister",
    effect: "Alles wird 25 % schneller gebaut.",
  },
  herbalism: { name: "Kräuterkunde", effect: "Mönche heilen 50 % schneller." },
  pilgrims: {
    name: "Pilgerfahrt",
    effect: "Reliquien bringen 60 % mehr Gold.",
  },
  devotion: { name: "Hingabe", effect: "Mönche +15 LP und 15 % schneller." },
  nets: {
    name: "Schleppnetze",
    effect: "Fischerboote 15 % schneller, Nahrung +5 %.",
  },
  keelBuilding: {
    name: "Kielbau",
    effect: "Schiffe +20 % LP, 10 % schneller.",
  },
  guilds: { name: "Gilden", effect: "Marktgebühr sinkt auf 15 %." },
  caravanserai: {
    name: "Karawanserei",
    effect: "Handelsschiffe bringen 30 % mehr Gold.",
  },
  ironHide: {
    name: "Eisenhaut",
    effect: "Sturmhauer heilen doppelt so schnell, +15 LP.",
  },
  compositeBow: {
    name: "Kompositbogen",
    effect: "Steppenreiter +1 Reichweite, +1 Angriff.",
  },
  oasisWells: {
    name: "Oasenbrunnen",
    effect: "Felder +100 Nahrung, Dorfbewohner heilen sich.",
  },
  masonGuild: {
    name: "Steinmetzzunft",
    effect: "Mauern, Türme und Burgen +25 % LP, 30 % schneller gebaut.",
  },
};

/** The civilisations: name, short description, bonuses and weaknesses. */
export const CIV_TEXTS: Readonly<
  Record<
    CivId,
    {
      readonly name: string;
      readonly style: string;
      readonly bonus: readonly string[];
    }
  >
> = {
  north: {
    name: "Nordische Königreiche",
    style: "Holz, Axt und Langschiff: stark zu Fuß und auf dem Wasser.",
    bonus: [
      "Holz fällen +15 %",
      "Infanterie +10 % LP",
      "Schiffe 15 % schneller",
      "Schwäche: Bogenschützen 15 % teurer, Gold -8 %",
      "Einzigartig: Sturmhauer (Kaserne), Technik Eisenhaut (Burg)",
    ],
  },
  east: {
    name: "Östliche Kaiserreiche",
    style: "Gelehrte und Reitervölker: schnelle Forschung, bewegliche Truppen.",
    bonus: [
      "Forschung und Zeitalter 25 % schneller",
      "Stadtzentren sehen 3 Felder weiter",
      "Reiterei 5 % schneller",
      "Schwäche: Infanterie -10 % LP, Befestigungen 15 % teurer",
      "Einzigartig: Steppenreiter (Stall), Technik Kompositbogen (Burg)",
    ],
  },
  desert: {
    name: "Wüstenreiche",
    style: "Händler und Kamelreiter: Gold, Markt und Handel.",
    bonus: [
      "Gold abbauen +15 %",
      "Marktgebühr nur 20 %, Handel +20 %",
      "Häuser und Lager 15 % billiger",
      "Schwäche: Befestigungen -15 % LP",
      "Einzigartig: Dünenreiter (Stall), Technik Oasenbrunnen (Burg)",
    ],
  },
  west: {
    name: "Westliche Fürstentümer",
    style: "Burgen und schwere Reiter: zäh in der Verteidigung.",
    bonus: [
      "Gebäude +15 % LP",
      "Burgen und Türme 15 % billiger",
      "Reiterei +10 % LP",
      "Schwäche: Dorfbewohner brauchen länger, Nahrung -5 %",
      "Einzigartig: Bannerritter (Stall), Technik Steinmetzzunft (Burg)",
    ],
  },
};

/** Names of the personalities. */
export const PERSONALITY_NAMES: Readonly<Record<Personality, string>> = {
  economic: "Wirtschaftlich",
  aggressive: "Aggressiv",
  defensive: "Defensiv",
  balanced: "Ausgewogen",
};

/** Names of the difficulties. */
export const DIFFICULTY_NAMES: Readonly<Record<Difficulty, string>> = {
  easy: "Leicht",
  normal: "Normal",
  hard: "Schwer",
};

/** Names of the map types. */
export const MAP_TYPE_NAMES: Readonly<Record<MapType, string>> = {
  continent: "Festland",
  coast: "Küstenland",
  highland: "Hochland",
  desert: "Wüstenrand",
  north: "Nordland",
};

/** Names of the map sizes. */
export const MAP_SIZE_NAMES: Readonly<Record<MapSize, string>> = {
  small: "Klein",
  medium: "Mittel",
  large: "Groß",
};

/** Names of the resource levels. */
export const RESOURCE_LEVEL_NAMES: Readonly<Record<ResourceLevel, string>> = {
  low: "Knapp",
  normal: "Normal",
  high: "Reich",
};

/** Names of the stances. */
export const STANCE_NAMES: Readonly<Record<Stance, string>> = {
  aggressive: "Angriffslustig",
  defensive: "Verteidigen",
  hold: "Stellung halten",
  passive: "Nicht angreifen",
};

/** Names of the formations. */
export const FORMATION_NAMES: Readonly<Record<FormationKind, string>> = {
  line: "Linie",
  block: "Block",
  wedge: "Keil",
  loose: "Locker",
  defensive: "Igel",
};

/** Why something could not be done. */
export const REFUSAL_TEXTS: Readonly<Record<Refusal, string>> = {
  food: "Nicht genug Nahrung",
  wood: "Nicht genug Holz",
  gold: "Nicht genug Gold",
  stone: "Nicht genug Stein",
  pop: "Bevölkerungslimit erreicht - baue Häuser",
  popMax: "Höchste Bevölkerung erreicht",
  building: "Gebäude benötigt",
  age: "Falsches Zeitalter",
  blocked: "Position blockiert",
  terrain: "Gelände nicht betretbar",
  water: "Muss am Wasser stehen",
  queueFull: "Warteschlange voll",
  researched: "Bereits erforscht",
  busy: "Gebäude noch im Bau",
  notOwner: "Nicht deine Einheit",
  noTarget: "Kein gültiges Ziel",
  unique: "Nur für eine andere Zivilisation",
  ageBusy: "Ein Zeitalter wird schon erforscht",
  noUnits: "Keine passende Einheit ausgewählt",
  noHarbour: "Kein passender Hafen",
  notAllowed: "Nicht möglich",
  full: "Kein Platz mehr",
};

/** Mission texts: title, story, goals and script lines. */
export const MISSION_TEXTS: Readonly<
  Record<
    string,
    {
      readonly title: string;
      readonly story: string;
      readonly challenge: string;
      readonly goals: Readonly<Record<string, string>>;
    }
  >
> = {
  talmark: {
    title: "1 - Das Erbe von Talmark",
    story:
      "Der alte Vogt von Talmark ist tot, und sein Dorf liegt in deinen Händen. Das Tal ist fruchtbar, doch in den Wäldern hausen Räuber, die jeden Winter kommen. Baue das Dorf auf, bevor sie es tun.",
    challenge: "Nach etwa sieben Minuten greift eine Räuberbande an.",
    goals: {
      wood: "Sammle 300 Holz",
      houses: "Baue 2 Häuser",
      feudal: "Erreiche die Feudalzeit",
      raid: "Schlage den Räuberüberfall zurück",
      farms: "Optional: Lege 4 Felder an",
      keepTown: "Verliere dein Stadtzentrum nicht",
    },
  },
  frontier: {
    title: "2 - Die Grenzfeste",
    story:
      "Am Pass von Hohenwacht endet das Reich. Eine kaiserliche Vorhut sammelt sich jenseits der Berge. Halte die Grenzfeste, bis das Heer des Königs eintrifft.",
    challenge: "Drei Angriffswellen zusätzlich zu den Truppen des Gegners.",
    goals: {
      survive: "Halte 15 Minuten durch",
      towers: "Optional: Baue 2 Wachtürme",
      razeCamp: "Optional: Zerstöre 3 feindliche Gebäude",
      keepTown: "Verliere dein Stadtzentrum nicht",
    },
  },
  relics: {
    title: "3 - Reliquien der Wüste",
    story:
      "Im Sand der alten Karawanenstraße liegen Reliquien verschollener Klöster. Wer sie hütet, dem folgen die Pilger - und ihr Gold. Zwei Rivalen suchen sie ebenfalls.",
    challenge:
      "Beginne in der Burgzeit. Halte alle Reliquien drei Minuten lang.",
    goals: {
      monastery: "Baue ein Kloster",
      holdRelics: "Halte alle Reliquien 3 Minuten in deinen Klöstern",
      university: "Optional: Baue ein Gelehrtenhaus",
      keepTown: "Verliere dein Stadtzentrum nicht",
    },
  },
  crown: {
    title: "4 - Die Krone der Fürsten",
    story:
      "Der Thron ist leer. König Haldor und Emir Zafir haben sich verbündet, um die Krone an sich zu reißen. Mit Fürstin Adalind an deiner Seite entscheidet sich auf dem großen Feld, wer herrscht.",
    challenge: "Zwei starke Gegner auf Schwer gegen dich und eine Verbündete.",
    goals: {
      conquer: "Besiege König Haldor und Emir Zafir",
      monument: "Optional: Errichte ein Monument",
      keepAlly: "Optional: Fürstin Adalind darf nicht fallen",
      keepTown: "Behalte ein Stadtzentrum oder baue ein neues",
    },
  },
};

/** Lines the mission scripts say. */
export const MISSION_LINES: Readonly<Record<string, string>> = {
  talmarkHint:
    "Schicke Dorfbewohner zum Holz und baue Häuser - Wohnraum ist knapp.",
  talmarkWarning: "Späher melden Rauch in den Wäldern. Die Räuber kommen bald!",
  talmarkRaid: "Die Räuber greifen an!",
  frontierHint:
    "Befestige den Pass mit Türmen und Mauern. Der Feind kommt bald.",
  relicsHint: "Baue ein Kloster und schicke Mönche zu den Reliquien.",
  crownHint:
    "Fürstin Adalind kämpft an deiner Seite. Zerstöre die Stadtzentren der Gegner.",
};

/** Tutorial texts: title and what to do. */
export const TUTORIAL_TEXTS: Readonly<
  Record<string, { readonly title: string; readonly text: string }>
> = {
  camera: {
    title: "Kamera",
    text: "Bewege die Kamera mit W A S D, den Pfeiltasten, am Bildschirmrand oder per Wischen. Mausrad zoomt, Q und E drehen.",
  },
  select: {
    title: "Auswählen",
    text: "Klicke mit links auf einen Dorfbewohner. Ziehe einen Rahmen, um mehrere zu wählen.",
  },
  move: {
    title: "Bewegen",
    text: "Klicke mit rechts auf eine freie Stelle, um die Auswahl dorthin zu schicken.",
  },
  gather: {
    title: "Holz sammeln",
    text: "Wähle einen Dorfbewohner und klicke mit rechts auf einen Baum.",
  },
  resources: {
    title: "Rohstoffe",
    text: "Dorfbewohner tragen Holz selbstständig zum Lager. Sammle 50 Holz (oben links zu sehen).",
  },
  house: {
    title: "Haus bauen",
    text: "Wähle einen Dorfbewohner, öffne Bauen und setze ein Haus. Häuser geben Wohnraum.",
  },
  villager: {
    title: "Dorfbewohner ausbilden",
    text: "Klicke auf das Stadtzentrum und bilde einen Dorfbewohner aus.",
  },
  barracks: {
    title: "Kaserne",
    text: "Baue eine Kaserne - dort entstehen Soldaten.",
  },
  militia: {
    title: "Truppen ausbilden",
    text: "Wähle die Kaserne und bilde eine Miliz aus.",
  },
  fight: {
    title: "Kampf",
    text: "Östlich deines Dorfs streift ein Wolf. Wähle die Miliz und klicke mit rechts auf den Wolf.",
  },
  age: {
    title: "Neues Zeitalter",
    text: "Baue noch ein Holzfällerlager oder eine Mühle und erforsche im Stadtzentrum die Feudalzeit.",
  },
  done: {
    title: "Geschafft!",
    text: "Du kennst jetzt die Grundlagen. Spiele weiter oder starte ein Gefecht im Hauptmenü.",
  },
};

/** Labels of the screen. */
export const TEXTS = {
  title: "Dawn of Kingdoms",
  tagline: "Vom Dorf zum Königreich - sammeln, bauen, forschen, erobern.",
  newSkirmish: "Neues Gefecht",
  campaign: "Kampagne",
  tutorial: "Tutorial",
  load: "Spiel laden",
  continue: "Fortsetzen",
  settings: "Einstellungen",
  start: "Spiel starten",
  back: "Zurück",
  mapType: "Kartentyp",
  mapSize: "Kartengröße",
  resources: "Rohstoffe",
  players: "Spieler",
  civ: "Zivilisation",
  team: "Team",
  personality: "Charakter",
  difficulty: "Schwierigkeit",
  you: "Du",
  ai: "KI",
  addAi: "KI-Gegner hinzufügen",
  remove: "Entfernen",
  victory: "Siegbedingungen",
  conquest: "Eroberung",
  conquestTowns: "Alle Stadtzentren zerstören",
  conquestAll: "Alles vernichten",
  conquestOff: "Aus",
  domination: "Herrschaft (strategische Punkte halten)",
  relicsVictory: "Reliquien halten",
  monumentVictory: "Monument halten",
  holdTime: "Haltezeit",
  revealed: "Karte aufgedeckt",
  seed: "Kartennummer",
  random: "Zufall",
  pause: "Pause",
  resume: "Weiter",
  save: "Speichern",
  saved: "Gespeichert",
  quit: "Zum Hauptmenü",
  surrender: "Aufgeben",
  slot: "Platz",
  empty: "leer",
  autosave: "Automatisch",
  population: "Bevölkerung",
  age: "Zeitalter",
  time: "Zeit",
  build: "Bauen",
  economy: "Wirtschaft",
  military: "Militär",
  culture: "Kultur",
  train: "Ausbilden",
  research: "Forschen",
  queue: "Warteschlange",
  cancel: "Abbrechen",
  stop: "Halt",
  patrol: "Patrouille",
  retreat: "Rückzug",
  delete: "Abreißen",
  deleteUnit: "Entlassen",
  stance: "Haltung",
  formation: "Formation",
  attackMove: "Angriffsmarsch",
  rally: "Sammelpunkt",
  ageUp: "Nächstes Zeitalter",
  reseed: "Neu besäen",
  autoReseed: "Automatisch neu besäen",
  gateLock: "Tor verriegeln",
  gateOpen: "Tor öffnen",
  unload: "Ausladen",
  diplomacy: "Diplomatie",
  market: "Markt",
  techTree: "Technologien",
  objectives: "Ziele",
  buy: "Kaufen",
  sell: "Verkaufen",
  war: "Krieg erklären",
  peace: "Frieden anbieten",
  ally: "Bündnis anbieten",
  trade: "Handelsabkommen",
  accept: "Annehmen",
  decline: "Ablehnen",
  tribute: "100 schenken",
  relationWar: "Krieg",
  relationPeace: "Nichtangriffspakt",
  relationAlly: "Verbündet",
  victoryTitle: "Sieg!",
  defeatTitle: "Niederlage",
  overTitle: "Spielende",
  stats: "Statistik",
  gathered: "Gesammelt",
  trained: "Ausgebildet",
  killed: "Besiegt",
  lost: "Verloren",
  built: "Gebaut",
  razed: "Zerstört",
  techs: "Technologien",
  idle: "Untätige Dorfbewohner",
  hp: "LP",
  attack: "Angriff",
  armor: "Rüstung",
  range: "Reichweite",
  speed: "Tempo",
  task: "Aufgabe",
  carrying: "Trägt",
  food: "Nahrung übrig",
  progress: "Fortschritt",
  waiting: "Wartet",
  sightRadius: "Sicht",
  quality: "Grafik",
  low: "Niedrig",
  medium: "Mittel",
  high: "Hoch",
  volume: "Effekte",
  music: "Musik",
  edgeScroll: "Kamera am Bildschirmrand bewegen",
  speedLabel: "Tempo",
  fps: "FPS",
  selectAll: "Rahmen",
  help: "Steuerung",
  loading: "Karte wird erzeugt ...",
  noWebgl: "Dieser Browser kann kein WebGL - das Spiel braucht 3D-Grafik.",
  mission: "Mission",
  missionStart: "Mission starten",
  goalsDone: "erledigt",
  goalsFailed: "gescheitert",
  offerFrom: "bietet an:",
  tutorialNext: "Nächster Schritt",
  tutorialSkip: "Tutorial beenden",
  hold: "Halten",
  points: "Punkte",
  relicsHeld: "Reliquien",
  monumentHeld: "Monument",
  heal: "Heilen",
  pickRelic: "Reliquie holen",
  board: "Einsteigen",
  tradeRoute: "Handelsroute",
  statsTitle: "Dawn of Kingdoms",
  statWins: "Siege",
  statGames: "Partien",
} as const;

/** Names of the unit tasks shown in the selection panel. */
export const TASK_NAMES: Readonly<Record<string, string>> = {
  idle: "Untätig",
  move: "Marschiert",
  attack: "Greift an",
  gather: "Sammelt",
  farm: "Bestellt das Feld",
  build: "Baut",
  repair: "Repariert",
  patrol: "Patrouilliert",
  board: "Steigt ein",
  unload: "Lädt aus",
  heal: "Heilt",
  relic: "Holt eine Reliquie",
  trade: "Treibt Handel",
};
