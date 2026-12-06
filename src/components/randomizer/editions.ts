import type { LangCode, RegionCode } from "@/content/randomizer";

import { controlsText, type ControlsText } from "./controls-text";
import { HISTORY_KEY, STORAGE_KEY } from "./engine";

/**
 * Ausgaben des Randomizers. Alle teilen Ziehung, Budget und Darstellung; sie
 * unterscheiden sich nur darin, ob Land und Sprache frei wählbar sind, wo
 * Einstellungen und Verlauf gespeichert werden und in welcher Sprache die
 * Bedienung steht. Neue Ausgabe: hier eintragen, Seite unter
 * `src/app/randomizer/` anlegen (bei anderer Sprache mit eigenem Root-Layout
 * und Manifest, siehe `(sv)`).
 */
export type EditionId = "main" | "sverige";

export interface Edition {
  /** Pfad der Seite — für „Link kopieren“. */
  path: string;
  /**
   * Fest eingestelltes Land samt Sprache im Video. `null` = frei wählbar im
   * Panel oder per `?land=FR&sprache=fr`.
   */
  fixed: { region: RegionCode; lang: LangCode } | null;
  /**
   * Eigene Speicherplätze, damit eine feste Ausgabe die Auswahl des
   * Haupt-Randomizers auf demselben Gerät nicht überschreibt (und umgekehrt).
   */
  storageKey: string;
  historyKey: string;
  /** Sprache der Bedienung — nicht die des Videos. */
  text: ControlsText;
}

export const editions: Record<EditionId, Edition> = {
  main: {
    path: "/randomizer",
    fixed: null,
    storageKey: STORAGE_KEY,
    historyKey: HISTORY_KEY,
    text: controlsText.de,
  },
  sverige: {
    path: "/randomizer/sverige",
    fixed: { region: "SE", lang: "sv" },
    storageKey: "disha-randomizer:sverige:v1",
    historyKey: "disha-randomizer:sverige:history:v1",
    text: controlsText.sv,
  },
};
