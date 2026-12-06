import { RandomizerApp } from "@/components/randomizer/RandomizerApp";

/**
 * /randomizer/sverige — derselbe Randomizer, fest auf Schweden: schwedische
 * Ketten, Kronen, Video und Bedienung auf Schwedisch. Land und Sprache lassen
 * sich hier nicht umstellen, Einstellungen und Verlauf liegen getrennt vom
 * Haupt-Randomizer.
 */
export default function RandomizerSverigePage() {
  return <RandomizerApp edition="sverige" />;
}
