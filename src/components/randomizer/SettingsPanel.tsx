"use client";

import type { ReactNode } from "react";

import {
  appData,
  langCodes,
  mealOptions,
  regionCodes,
  restrictionIds,
  type RegionCode,
  type RestrictionId,
} from "@/content/randomizer";

import {
  challengeBudget,
  challengeBudgetBounds,
  formatBudget,
  mealLabel,
  personsPool,
  regionSupermarkets,
  restrictionLabel,
  resultSummary,
  supermarketName,
  type HistoryEntry,
  type Locks,
  type Result,
  type Settings,
} from "./engine";
import { CloseIcon, SupermarketTile } from "./parts";

interface SettingsPanelProps {
  settings: Settings;
  onChange: (patch: Partial<Settings>) => void;
  locks: Locks;
  onLocksChange: (locks: Locks) => void;
  history: HistoryEntry[];
  onClearHistory: () => void;
  current: Result | null;
  onClose: () => void;
  onCreator: () => void;
  notify: (text: string) => void;
}

const regionOptions = [...regionCodes].sort((a, b) =>
  appData.texts.de.regionNames[a].localeCompare(appData.texts.de.regionNames[b], "de"),
);

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}

function Section({ title, hint, children }: { title: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <section className="rzp-section">
      <h3 className="rzp-heading">{title}</h3>
      {hint && <p className="rzp-hint">{hint}</p>}
      {children}
    </section>
  );
}

function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (value: T) => void;
}) {
  return (
    <div className="rzp-segmented" role="radiogroup">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          className="rzp-segment"
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className="rzp-chip" aria-pressed={active} onClick={onClick}>
      {children}
    </button>
  );
}

function Stepper({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="rzp-stepper">
      <span>{label}</span>
      <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label={`${label} verringern`}>
        −
      </button>
      <output>{value}</output>
      <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label={`${label} erhöhen`}>
        +
      </button>
    </div>
  );
}

const toggle = <T,>(list: T[], value: T) =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

export function SettingsPanel({
  settings,
  onChange,
  locks,
  onLocksChange,
  history,
  onClearHistory,
  current,
  onClose,
  onCreator,
  notify,
}: SettingsPanelProps) {
  const { region, lang } = settings;
  const allChains = regionSupermarkets(region);
  const activeChains = settings.supermarkets[region] ?? allChains;
  const { min: personsFloor, max: personsCeil } = appData.householdSizeRange;
  const currency = appData.regions[region].currency;

  const setChains = (list: string[] | undefined) => {
    const next = { ...settings.supermarkets };
    if (list) next[region] = list;
    else delete next[region];
    onChange({ supermarkets: next });
  };

  // Beispiele beim ersten aktiven Laden, Mitte des Spielraums.
  const exampleChain = activeChains[0] ?? allChains[0];
  const examples = (
    [
      [2, "d7", "vegetarian"],
      [4, "d7", "high-protein"],
      [2, "d3", "vegan"],
      [2, "ld7", "gluten-free"],
    ] as const
  ).flatMap(([persons, mealId, restriction]) => {
    const meal = mealOptions.find((m) => m.id === mealId)!;
    const bounds = challengeBudgetBounds(region, exampleChain, meal, persons, restriction);
    if (!bounds) return [];
    const amount = formatBudget(challengeBudget(region, meal, bounds, settings.difficulty, () => 0.5).amount, region, "de");
    return [`${persons} Personen · ${meal.count}× ${mealLabel(meal, "de")} · ${restrictionLabel(restriction, "de")} ≈ ${amount}`];
  });

  const copy = async (text: string) => {
    notify((await copyText(text)) ? "Kopiert" : "Kopieren nicht möglich");
  };

  const shareLink = `${window.location.origin}/randomizer?land=${region}&sprache=${lang}`;
  const lockCount = Object.values(locks).filter((v) => v !== undefined).length;

  return (
    <div className="rzp-overlay" onClick={onClose}>
      <aside
        className="rzp-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Einstellungen"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="rzp-top">
          <h2>Einstellungen</h2>
          <button type="button" className="rzp-close" onClick={onClose} aria-label="Schließen">
            <CloseIcon />
          </button>
        </header>

        <div className="rzp-scroll">
          <Section title="Land & Sprache" hint="Land bestimmt Supermärkte, Währung und Budget-Rahmen — wie in der App.">
            <div className="rzp-grid2">
              <label className="rzp-field">
                <span>Land</span>
                <select value={region} onChange={(e) => onChange({ region: e.target.value as RegionCode })}>
                  {regionOptions.map((code) => (
                    <option key={code} value={code}>
                      {appData.texts.de.regionNames[code]} ({appData.regions[code].currency})
                    </option>
                  ))}
                </select>
              </label>
              <label className="rzp-field">
                <span>Sprache im Video</span>
                <select value={lang} onChange={(e) => onChange({ lang: e.target.value as Settings["lang"] })}>
                  {langCodes.map((code) => (
                    <option key={code} value={code}>
                      {appData.texts[code].languageName}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="rzp-row">
              <button type="button" className="rzp-button" onClick={() => void copy(shareLink)}>
                Link für dieses Land kopieren
              </button>
              <button type="button" className="rzp-button rzp-button--primary" onClick={onCreator}>
                Creator-Modus starten
              </button>
            </div>
          </Section>

          <Section title="Ablauf">
            <div className="rzp-field">
              <span>Aufdecken</span>
              <Segmented
                value={settings.reveal}
                onChange={(reveal) => onChange({ reveal })}
                options={[
                  { value: "auto", label: "Alle nacheinander" },
                  { value: "step", label: "Pro Tipp eine Zeile" },
                ]}
              />
            </div>
            <div className="rzp-field">
              <span>Tempo</span>
              <Segmented
                value={settings.speed}
                onChange={(speed) => onChange({ speed })}
                options={[
                  { value: "fast", label: "Schnell" },
                  { value: "normal", label: "Normal" },
                  { value: "dramatic", label: "Dramatisch" },
                ]}
              />
            </div>
            <div className="rzp-field">
              <span>Sound</span>
              <div className="rzp-row">
                <Chip active={settings.sound} onClick={() => onChange({ sound: !settings.sound })}>
                  {settings.sound ? "An" : "Aus"}
                </Chip>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.volume}
                  onChange={(e) => onChange({ volume: Number(e.target.value) })}
                  aria-label="Lautstärke"
                  className="rzp-range"
                />
              </div>
            </div>
          </Section>

          <Section
            title={`Supermärkte · ${activeChains.length} von ${allChains.length}`}
            hint="Antippen zum (De-)Aktivieren. Ketten ohne Logo-Datei erscheinen als Namenskachel."
          >
            <div className="rzp-field">
              <span>Anzeige im Video</span>
              <Segmented
                value={settings.chainDisplay}
                onChange={(chainDisplay) => onChange({ chainDisplay })}
                options={[
                  { value: "logo", label: "Logo" },
                  { value: "name", label: "Name" },
                ]}
              />
            </div>
            <div className="rzp-row">
              <button type="button" className="rzp-button" onClick={() => setChains(undefined)}>
                Alle
              </button>
              <button
                type="button"
                className="rzp-button"
                onClick={() => setChains(allChains.filter((key) => appData.supermarkets[key]?.logo))}
              >
                Nur mit Logo
              </button>
            </div>
            <div className="rzp-chains">
              {allChains.map((key) => (
                <button
                  key={key}
                  type="button"
                  className="rzp-chain"
                  aria-pressed={activeChains.includes(key)}
                  onClick={() => setChains(toggle(activeChains, key))}
                  title={supermarketName(key, lang)}
                >
                  <SupermarketTile id={key} lang={lang} />
                </button>
              ))}
            </div>
          </Section>

          <Section title="Mahlzeiten">
            <div className="rzp-chips">
              {mealOptions.map((meal) => (
                <Chip
                  key={meal.id}
                  active={settings.meals.includes(meal.id)}
                  onClick={() => onChange({ meals: toggle(settings.meals, meal.id) })}
                >
                  {meal.count}× {mealLabel(meal, "de")}
                </Chip>
              ))}
            </div>
          </Section>

          <Section title="Personen">
            <div className="rzp-row">
              <Stepper
                label="von"
                value={settings.personsMin}
                min={personsFloor}
                max={settings.personsMax}
                onChange={(personsMin) => onChange({ personsMin })}
              />
              <Stepper
                label="bis"
                value={settings.personsMax}
                min={settings.personsMin}
                max={personsCeil}
                onChange={(personsMax) => onChange({ personsMax })}
              />
            </div>
          </Section>

          <Section
            title="Ernährung"
            hint="Nur Ernährungsweisen, die es genau so in der App gibt. Halal ist standardmäßig aus."
          >
            <div className="rzp-chips">
              {restrictionIds.map((id) => (
                <Chip
                  key={id}
                  active={settings.restrictions.includes(id)}
                  onClick={() => onChange({ restrictions: toggle(settings.restrictions, id) })}
                >
                  {restrictionLabel(id, "de")}
                </Chip>
              ))}
            </div>
          </Section>

          <Section
            title={`Budget (${currency})`}
            hint={
              <>
                Der echte Einkauf für Laden, Personen, Mahlzeiten und Ernährung, vorgerechnet mit dem
                Planer der App — mal knapp, mal entspannt, aber jede Ziehung lässt sich dort planen. Bei 3×
                oder 5× steht im Video der Betrag für diese Tage; im Budget-Screen der App stellt man das
                Wochenbudget ein (steht nach der Ziehung unten bei „Verlauf“).
              </>
            }
          >
            <div className="rzp-field">
              <span>Spielraum</span>
              <Segmented
                value={settings.difficulty}
                onChange={(difficulty) => onChange({ difficulty })}
                options={[
                  { value: "easy", label: "Großzügig" },
                  { value: "medium", label: "Realistisch" },
                  { value: "hard", label: "Knapp" },
                ]}
              />
            </div>
            {examples.length > 0 && (
              <p className="rzp-hint">
                Beispiele bei {supermarketName(exampleChain, "de")}:
                <br />
                {examples.map((line) => (
                  <span key={line}>
                    {line}
                    <br />
                  </span>
                ))}
              </p>
            )}
          </Section>

          <Section
            title={`Nächste Ziehung festlegen${lockCount ? ` · ${lockCount} fest` : ""}`}
            hint="Gilt nur für die nächste Ziehung — die Zeilen mischen trotzdem ganz normal durch. Praktisch für geplante Serien."
          >
            <div className="rzp-grid2">
              <label className="rzp-field">
                <span>Supermarkt</span>
                <select
                  value={locks.supermarket ?? ""}
                  onChange={(e) => onLocksChange({ ...locks, supermarket: e.target.value || undefined })}
                >
                  <option value="">Zufall</option>
                  {allChains.map((key) => (
                    <option key={key} value={key}>
                      {supermarketName(key, "de")}
                    </option>
                  ))}
                </select>
              </label>
              <label className="rzp-field">
                <span>Mahlzeiten</span>
                <select
                  value={locks.meals ?? ""}
                  onChange={(e) => onLocksChange({ ...locks, meals: e.target.value || undefined })}
                >
                  <option value="">Zufall</option>
                  {mealOptions.map((meal) => (
                    <option key={meal.id} value={meal.id}>
                      {meal.count}× {mealLabel(meal, "de")}
                    </option>
                  ))}
                </select>
              </label>
              <label className="rzp-field">
                <span>Personen</span>
                <select
                  value={locks.persons ?? ""}
                  onChange={(e) =>
                    onLocksChange({ ...locks, persons: e.target.value ? Number(e.target.value) : undefined })
                  }
                >
                  <option value="">Zufall</option>
                  {personsPool({ ...settings, personsMin: personsFloor, personsMax: personsCeil }).map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
              <label className="rzp-field">
                <span>Ernährung</span>
                <select
                  value={locks.restriction ?? ""}
                  onChange={(e) =>
                    onLocksChange({ ...locks, restriction: (e.target.value || undefined) as RestrictionId | undefined })
                  }
                >
                  <option value="">Zufall</option>
                  {restrictionIds.map((id) => (
                    <option key={id} value={id}>
                      {restrictionLabel(id, "de")}
                    </option>
                  ))}
                </select>
              </label>
              <label className="rzp-field">
                <span>
                  Budget ({currency})
                </span>
                <input
                  type="number"
                  min={1}
                  placeholder="Zufall"
                  value={locks.budget ?? ""}
                  onChange={(e) =>
                    onLocksChange({ ...locks, budget: e.target.value ? Number(e.target.value) : undefined })
                  }
                />
              </label>
              <div className="rzp-field rzp-field--end">
                <button type="button" className="rzp-button" onClick={() => onLocksChange({})} disabled={!lockCount}>
                  Alles auf Zufall
                </button>
              </div>
            </div>
          </Section>

          <Section title="Überschrift (optional)" hint="Kleine Zeile über der Ziehung, z. B. „Wochenplan-Challenge“. Leer lassen = keine.">
            <label className="rzp-field">
              <span>Text</span>
              <input
                type="text"
                maxLength={80}
                placeholder="keine"
                value={settings.titleOverride}
                onChange={(e) => onChange({ titleOverride: e.target.value })}
              />
            </label>
          </Section>

          <Section title="Verlauf" hint="Für Caption und Planung — die letzten 50 Ziehungen bleiben in diesem Browser gespeichert.">
            {current && (
              <>
                <div className="rzp-row">
                  <button
                    type="button"
                    className="rzp-button rzp-button--primary"
                    onClick={() => void copy(resultSummary(current, region, lang))}
                  >
                    Aktuelles Ergebnis kopieren
                  </button>
                </div>
                <p className="rzp-hint">
                  In der App im Budget-Screen einstellen:{" "}
                  <strong>{formatBudget(current.appBudget, region, "de")} pro Woche</strong>
                  {current.appBudget !== current.budget &&
                    ` — die App plant davon ${current.meals.count}/7 für die ${current.meals.count} Tage, also höchstens ${formatBudget(current.budget, region, "de")}.`}
                </p>
              </>
            )}
            {history.length === 0 ? (
              <p className="rzp-hint">Noch keine Ziehungen.</p>
            ) : (
              <>
                <ol className="rzp-history">
                  {history.slice(0, 20).map((entry) => {
                    const text = resultSummary(entry.result, entry.region, entry.lang);
                    return (
                      <li key={entry.at}>
                        <span className="rzp-history-meta">
                          {new Date(entry.at).toLocaleString("de-DE", {
                            day: "2-digit",
                            month: "2-digit",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}{" "}
                          · {entry.region}
                          {entry.result.appBudget !== entry.result.budget &&
                            ` · App: ${formatBudget(entry.result.appBudget, entry.region, "de")} pro Woche`}
                        </span>
                        <span className="rzp-history-text">{text}</span>
                        <button type="button" className="rzp-link" onClick={() => void copy(text)}>
                          Kopieren
                        </button>
                      </li>
                    );
                  })}
                </ol>
                <button type="button" className="rzp-link rzp-link--danger" onClick={onClearHistory}>
                  Verlauf löschen
                </button>
              </>
            )}
          </Section>

          <Section title="Tastenkürzel">
            <dl className="rzp-keys">
              <dt>Leertaste / Enter / →</dt>
              <dd>Drehen (auch Bluetooth-Presenter)</dd>
              <dt>F</dt>
              <dd>Creator-Modus an/aus</dd>
              <dt>M</dt>
              <dd>Ton an/aus</dd>
              <dt>R</dt>
              <dd>Zurücksetzen</dd>
              <dt>S</dt>
              <dd>Einstellungen</dd>
              <dt>Esc</dt>
              <dd>Panel schließen / Creator-Modus beenden</dd>
            </dl>
          </Section>
        </div>
        <footer className="rzp-footer">
          <button type="button" className="rzp-button rzp-button--primary rzp-done" onClick={onClose}>
            Fertig
          </button>
        </footer>
      </aside>
    </div>
  );
}
