/**
 * The rules of Dawn of Kingdoms as shown in the game, and the list of
 * controls and hotkeys.
 *
 * @module
 */
import type { GameRules } from "@/components/game-rules";
import { CIV_IDS } from "@/games/dawn-of-kingdoms/engine/config/civs";
import {
  AGES,
  CARRY,
  FARM_FOOD,
  MARKET_FEE,
  POP_MAX,
  START_RES,
  START_VILLAGERS,
} from "@/games/dawn-of-kingdoms/engine/config/world";
import {
  AGE_NAMES,
  BUILDING_NAMES,
  CIV_TEXTS,
  PERSONALITY_NAMES,
} from "./texts";

/* eslint-disable @typescript-eslint/no-magic-numbers -- percentages in the rules text */

/** Controls and hotkeys, one line each. */
export const HOTKEYS: readonly string[] = [
  "Kamera: W A S D oder Pfeiltasten, Bildschirmrand, Mausrad zoomt, + und - zoomen. Drehen: Q und E halten, mittlere Maustaste oder Alt ziehen; in den Einstellungen auf 90-Grad-Schritte umstellbar.",
  "Linksklick wählt aus, Umschalt fügt hinzu, Rahmen ziehen wählt mehrere (Soldaten vor Dorfbewohnern), Doppelklick wählt alle sichtbaren gleichen Einheiten.",
  "Rechtsklick: bewegen, angreifen, sammeln, bauen, reparieren, Feld bestellen, einsteigen, ausladen, heilen, Reliquie holen, Handel - je nachdem, worauf geklickt wird. Bei Gebäuden setzt er den Sammelpunkt.",
  "Leertaste: Kamera zur Auswahl. H oder Pos1: zum Stadtzentrum. Rücktaste: zur letzten Warnung. Punkt: nächster untätiger Dorfbewohner.",
  "X: Halt. V: Angriffsmarsch. P: Patrouille. R: Rückzug. Entf: Entlassen oder Abreißen. Esc: abbrechen, Auswahl aufheben, Menü.",
  "Strg + Ziffer speichert eine Gruppe, die Ziffer wählt sie, Umschalt + Ziffer springt hin.",
  "Die Knöpfe unten haben Tasten (Z U I O K L N M Y C T B G F J), sie stehen in der Ecke jedes Knopfs.",
  "Pause oder F3 hält das Spiel an, F10 öffnet das Menü. Befehle lassen sich auch in der Pause geben.",
  "Touch: Tippen wählt aus oder gibt der Auswahl einen Befehl, Wischen bewegt die Kamera, zwei Finger zoomen. Der Knopf Rahmen schaltet Rahmenauswahl ein.",
];

/** The rules page. */
export const DOK_RULES: GameRules = {
  title: "Dawn of Kingdoms",
  players: "1 Spieler gegen 1 bis 7 KI-Gegner, mit Teams",
  intro:
    "Ein Echtzeit-Strategiespiel im Mittelalter. Du beginnst mit einem Stadtzentrum, ein paar Dorfbewohnern und einem Späher, sammelst Nahrung, Holz, Gold und Stein, baust deine Stadt aus, forschst, steigst durch vier Zeitalter auf und führst Heere gegen rivalisierende Königreiche. Gewonnen hat, wer die eingestellte Siegbedingung erfüllt.",
  sections: [
    {
      title: "Der Anfang",
      body: [
        `Jeder beginnt mit ${START_RES.food} Nahrung, ${START_RES.wood} Holz, ${START_RES.gold} Gold, ${START_RES.stone} Stein, einem Stadtzentrum, ${START_VILLAGERS} Dorfbewohnern und einem Späher. Alle Startplätze haben dieselben Rohstoffe in derselben Lage: Beeren, Gold, Stein, Wald und Wild.`,
        "Schicke Dorfbewohner per Rechtsklick an Bäume, Beeren, Gold oder Stein. Sie sammeln, tragen die Last zum nächsten passenden Lager und kehren zurück - bis der Vorrat erschöpft ist; dann nehmen sie den nächsten gleichen Vorrat in der Nähe.",
      ],
    },
    {
      title: "Wirtschaft",
      body: [
        `Ein Dorfbewohner trägt ${CARRY} Einheiten. Holz nimmt das Holzfällerlager, Gold und Stein das Lagerhaus, Nahrung die Mühle, alles das Stadtzentrum. Kurze Wege sind die halbe Wirtschaft.`,
        `Felder kosten Holz, halten ${FARM_FOOD} Nahrung (mit Techniken mehr, auf fruchtbarem Boden 30 % mehr) und brauchen eine Mühle. Ein leeres Feld wird automatisch für 60 Holz neu besät, wenn das Holz reicht.`,
        "Hirsche werden gejagt: Dorfbewohner greifen sie an und sammeln danach das Fleisch. Fischerboote fischen und liefern am Hafen ab.",
        `Am Markt tauschst du 100 Einheiten gegen Gold (Gebühr ${Math.round(MARKET_FEE * 100)} %). Jeder Kauf treibt den Preis, jeder Verkauf drückt ihn. Handelsschiffe fahren zwischen Häfen und bringen Gold - je weiter, desto mehr.`,
        "Rohstoffe werden nie negativ: was nicht bezahlt werden kann, wird abgelehnt - mit dem Grund im Bild.",
      ],
    },
    {
      title: "Bevölkerung",
      body: [
        `Häuser und Stadtzentren geben je 5 Wohnraum, eine Burg 10, die Technik Hofrecht 15; höchstens ${POP_MAX}. Jede Einheit braucht Wohnraum (Belagerung 2 bis 3). Ist er voll, nimmt kein Gebäude mehr Einheiten in Auftrag - die Leiste oben wird rot.`,
      ],
    },
    {
      title: "Bauen",
      body: [
        "Wähle Dorfbewohner, öffne Bauen und setze das Gebäude: grün darf es stehen, rot nicht. Die Kosten werden beim Setzen bezahlt; Abreißen einer Baustelle erstattet den Rest.",
        "Mehrere Dorfbewohner bauen schneller, jeder weitere hilft aber weniger als der vorige. Beschädigte Gebäude reparieren Dorfbewohner per Rechtsklick gegen einen Teil der Baukosten.",
        "Mauern zieht man mit gedrückter Maustaste als Linie. Tore lassen eigene und verbündete Einheiten durch und können verriegelt werden. Türme, Burgen und Stadtzentren schießen selbst.",
        "Warteschlangen zeigen Fortschritt; ein Klick auf einen Eintrag bricht ihn ab und erstattet alles.",
      ],
    },
    {
      title: "Zeitalter",
      body: AGES.slice(1).map(
        (age) =>
          `${AGE_NAMES[age.index]}: ${Object.entries(age.cost)
            .map(
              ([res, amount]) =>
                `${amount} ${res === "food" ? "Nahrung" : "Gold"}`,
            )
            .join(
              ", ",
            )}, ${age.time} s im Stadtzentrum, dazu ${age.needs} verschiedene dieser Gebäude: ${age.counts.map((k) => BUILDING_NAMES[k]).join(", ")}.`,
      ),
    },
    {
      title: "Militär und Konter",
      body: [
        "Schaden ist Angriff plus Bonus gegen das Ziel minus dessen Rüstung (Nahkampf oder Geschoss), mindestens 1. Speere schlagen Reiterei, Reiterei schlägt Bogenschützen und Belagerung, Bogenschützen schlagen leichte Einheiten, Belagerung schlägt Gebäude. Von Hügeln schießen Fernkämpfer 25 % stärker.",
        "Pfeile, Bolzen und Steine fliegen sichtbar und treffen erst bei der Landung - wer rechtzeitig ausweicht, wird verfehlt. Ballistik lässt Geschosse ihr Ziel verfolgen.",
        "Haltungen: Angriffslustig verfolgt Feinde, Verteidigen kehrt nach kurzer Verfolgung zurück, Stellung halten bewegt sich nicht, Nicht angreifen kämpft nie.",
        "Belagerungstürme tragen Fußkämpfer und setzen sie per Rechtsklick hinter einer Mauer ab. Transportschiffe bringen Truppen an fremde Küsten.",
      ],
    },
    {
      title: "Formationen",
      body: [
        "Mehrere Soldaten marschieren in der gewählten Formation - Block, Linie, Keil, Locker oder Igel - und im Tempo des langsamsten. Nahkämpfer stehen vorn, Fernkämpfer dahinter, Belagerung hinten; beim Igel stehen die Nahkämpfer im Ring um alle anderen. Fällt ein Platz auf Wasser oder Fels, rückt er auf das nächste freie Feld.",
      ],
    },
    {
      title: "Zivilisationen",
      list: CIV_IDS.map(
        (id) =>
          `${CIV_TEXTS[id].name}: ${CIV_TEXTS[id].style} ${CIV_TEXTS[id].bonus.join("; ")}.`,
      ),
    },
    {
      title: "Computergegner",
      body: [
        `Die KI spielt nach denselben Regeln wie du und bekommt nichts geschenkt: sie sammelt, baut, forscht, steigt auf, kundschaftet und greift an - und sieht nur, was ihre Einheiten sehen. Charaktere: ${Object.values(PERSONALITY_NAMES).join(", ")}. Die Schwierigkeit ändert, wie schnell sie reagiert, wie viele Dorfbewohner sie beschäftigt, wie früh und stark sie angreift und ob sie auf deine Truppen mit Kontern antwortet.`,
      ],
    },
    {
      title: "Modi und Siege",
      body: [
        "Gefecht: Zufallskarte gegen KI mit Kartentyp, Größe, Rohstoffen, Teams und Siegbedingungen nach Wahl. Kampagne: vier Missionen mit Geschichte, Zielen und optionalen Zielen. Tutorial: führt Schritt für Schritt durch die Steuerung.",
        "Eroberung: Wer keine Stadtzentren und keine Dorfbewohner mehr hat (oder bei Alles vernichten: nichts mehr), scheidet aus. Herrschaft: alle strategischen Punkte so lange halten wie eingestellt. Reliquien: alle Reliquien in eigenen Klöstern halten. Monument: ein fertiges Monument halten.",
      ],
    },
    {
      title: "Nebel des Krieges",
      body: [
        "Unerkundetes Land ist schwarz, Erkundetes dunkel mit den Gebäuden, wie man sie zuletzt sah, nur im Blickfeld der eigenen Einheiten ist alles sichtbar. Türme, Außenposten und Stadtzentren sehen weit, Späher weiter als alle anderen. Verbündete teilen die Sicht.",
      ],
    },
    {
      title: "Mehrspieler",
      body: [
        "Im Hauptmenü unter Mehrspieler erstellst du einen Raum und gibst den Code oder Link weiter. Jeder wählt Zivilisation, Team und Farbe, der Gastgeber fügt KI-Gegner hinzu, stellt Karte und Sieg ein und startet, wenn alle bereit sind. Alle Rechner spielen dieselbe Partie im Gleichschritt; nur Befehle werden übertragen.",
        "Geht ein Spieler verloren, übernimmt nach einigen Sekunden die KI seinen Platz; kommt er zurück (neu laden oder Code eingeben), bekommt er den aktuellen Stand und spielt weiter. Jeder darf für alle anhalten und fortsetzen, es gibt einen Chat. Geht der Gastgeber, übernimmt ein anderer Spieler. Nach dem Spiel geht es zurück in die Lobby zur Revanche. Laufen die Spielstände auseinander, stellt Neu synchronisieren den Stand des Gastgebers bei allen her.",
      ],
    },
    {
      title: "Moral und Zeitlimit",
      body: [
        "Mit Moral (beim Start einschaltbar) verlieren Soldaten in Unterzahl oder schwer verwundet den Mut und fliehen zum Stadtzentrum, bis sie sich gesammelt haben; Anführer und Burgen, Türme und Stadtzentren in der Nähe stärken sie. Wenig Moral senkt auch den Schaden.",
        "Mit Zeitlimit gewinnt nach Ablauf das Team mit der höchsten Punktzahl aus Sammeln, Siegen, Zerstörung, Forschung, Zeitalter und Bevölkerung.",
      ],
    },
    {
      title: "Diplomatie",
      body: [
        "Im Fenster Diplomatie erklärst du Krieg (sofort), bietest Frieden, ein Bündnis oder ein Handelsabkommen an oder schenkst Rohstoffe. Die KI nimmt an, wenn es ihr nützt.",
      ],
    },
    {
      title: "Speichern",
      body: [
        "Im Menü speicherst du jederzeit in drei Plätze; dazu sichert das Spiel alle zwei Minuten automatisch. Geladen wird alles genau so, wie es war - Einheiten mit ihren Befehlen, Warteschlangen, Forschung, KI und Siegstand.",
      ],
    },
    { title: "Steuerung", list: HOTKEYS },
  ],
  note: "Alle Namen, Karten, Missionen, Modelle und Klänge sind eigens für diese Sammlung entstanden.",
};

/* eslint-enable @typescript-eslint/no-magic-numbers */
