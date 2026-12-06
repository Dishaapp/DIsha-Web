"use client";

import { Fragment, type ReactNode } from "react";

import {
  appData,
  langCodes,
  mealOptions,
  regionCodes,
  restrictionIds,
  type RegionCode,
  type RestrictionId,
} from "@/content/randomizer";

import type { Edition } from "./editions";
import {
  challengeBudget,
  challengeBudgetBounds,
  formatBudget,
  mealLabel,
  personsLabel,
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
  edition: Edition;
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
  decreaseLabel,
  increaseLabel,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  decreaseLabel: string;
  increaseLabel: string;
}) {
  return (
    <div className="rzp-stepper">
      <span>{label}</span>
      <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label={decreaseLabel}>
        −
      </button>
      <output>{value}</output>
      <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label={increaseLabel}>
        +
      </button>
    </div>
  );
}

const toggle = <T,>(list: T[], value: T) =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

export function SettingsPanel({
  edition,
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
  const t = edition.text;
  /** Sprache für Ketten, Mahlzeiten und Ernährung im Panel — die der Bedienung, nicht die des Videos. */
  const ui = t.lang;
  const regionName = (code: RegionCode) => appData.texts[ui].regionNames[code];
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
    const amount = formatBudget(challengeBudget(region, meal, bounds, settings.difficulty, () => 0.5).amount, region, ui);
    return [
      `${personsLabel(persons, ui, region)} · ${meal.count}× ${mealLabel(meal, ui)} · ${restrictionLabel(restriction, ui)} ≈ ${amount}`,
    ];
  });

  const copy = async (text: string) => {
    notify((await copyText(text)) ? t.copied : t.copyFailed);
  };

  const shareLink = edition.fixed
    ? `${window.location.origin}${edition.path}`
    : `${window.location.origin}${edition.path}?land=${region}&sprache=${lang}`;
  const lockCount = Object.values(locks).filter((v) => v !== undefined).length;

  return (
    <div className="rzp-overlay" onClick={onClose}>
      <aside
        className="rzp-panel"
        role="dialog"
        aria-modal="true"
        aria-label={t.settings}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="rzp-top">
          <h2>{t.settings}</h2>
          <button type="button" className="rzp-close" onClick={onClose} aria-label={t.close}>
            <CloseIcon />
          </button>
        </header>

        <div className="rzp-scroll">
          {edition.fixed ? (
            // Feste Ausgabe (z. B. /randomizer/sverige): Land und Sprache sind
            // nicht umstellbar, damit vor der Kamera nichts verrutscht.
            <Section
              title={`${regionName(region)} · ${appData.texts[lang].languageName}`}
              hint={t.fixedHint(regionName(region))}
            >
              <div className="rzp-row">
                <button type="button" className="rzp-button" onClick={() => void copy(shareLink)}>
                  {t.copyLink}
                </button>
                <button type="button" className="rzp-button rzp-button--primary" onClick={onCreator}>
                  {t.startCreator}
                </button>
              </div>
            </Section>
          ) : (
            <Section title={t.placeTitle} hint={t.placeHint}>
              <div className="rzp-grid2">
                <label className="rzp-field">
                  <span>{t.region}</span>
                  <select value={region} onChange={(e) => onChange({ region: e.target.value as RegionCode })}>
                    {[...regionCodes]
                      .sort((a, b) => regionName(a).localeCompare(regionName(b), ui))
                      .map((code) => (
                        <option key={code} value={code}>
                          {regionName(code)} ({appData.regions[code].currency})
                        </option>
                      ))}
                  </select>
                </label>
                <label className="rzp-field">
                  <span>{t.videoLanguage}</span>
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
                  {t.copyRegionLink}
                </button>
                <button type="button" className="rzp-button rzp-button--primary" onClick={onCreator}>
                  {t.startCreator}
                </button>
              </div>
            </Section>
          )}

          <Section title={t.flowTitle}>
            <div className="rzp-field">
              <span>{t.reveal}</span>
              <Segmented
                value={settings.reveal}
                onChange={(reveal) => onChange({ reveal })}
                options={[
                  { value: "auto", label: t.revealAuto },
                  { value: "step", label: t.revealStep },
                ]}
              />
            </div>
            <div className="rzp-field">
              <span>{t.speed}</span>
              <Segmented
                value={settings.speed}
                onChange={(speed) => onChange({ speed })}
                options={[
                  { value: "fast", label: t.speedFast },
                  { value: "normal", label: t.speedNormal },
                  { value: "dramatic", label: t.speedDramatic },
                ]}
              />
            </div>
            <div className="rzp-field">
              <span>{t.sound}</span>
              <div className="rzp-row">
                <Chip active={settings.sound} onClick={() => onChange({ sound: !settings.sound })}>
                  {settings.sound ? t.on : t.off}
                </Chip>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.volume}
                  onChange={(e) => onChange({ volume: Number(e.target.value) })}
                  aria-label={t.volume}
                  className="rzp-range"
                />
              </div>
            </div>
          </Section>

          <Section title={t.chainsTitle(activeChains.length, allChains.length)} hint={t.chainsHint}>
            <div className="rzp-field">
              <span>{t.chainDisplay}</span>
              <Segmented
                value={settings.chainDisplay}
                onChange={(chainDisplay) => onChange({ chainDisplay })}
                options={[
                  { value: "logo", label: t.chainLogo },
                  { value: "name", label: t.chainName },
                ]}
              />
            </div>
            <div className="rzp-row">
              <button type="button" className="rzp-button" onClick={() => setChains(undefined)}>
                {t.allChains}
              </button>
              <button
                type="button"
                className="rzp-button"
                onClick={() => setChains(allChains.filter((key) => appData.supermarkets[key]?.logo))}
              >
                {t.logoChains}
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

          <Section title={t.meals}>
            <div className="rzp-chips">
              {mealOptions.map((meal) => (
                <Chip
                  key={meal.id}
                  active={settings.meals.includes(meal.id)}
                  onClick={() => onChange({ meals: toggle(settings.meals, meal.id) })}
                >
                  {meal.count}× {mealLabel(meal, ui)}
                </Chip>
              ))}
            </div>
          </Section>

          <Section title={t.persons}>
            <div className="rzp-row">
              <Stepper
                label={t.from}
                value={settings.personsMin}
                min={personsFloor}
                max={settings.personsMax}
                onChange={(personsMin) => onChange({ personsMin })}
                decreaseLabel={t.decrease(t.from)}
                increaseLabel={t.increase(t.from)}
              />
              <Stepper
                label={t.to}
                value={settings.personsMax}
                min={settings.personsMin}
                max={personsCeil}
                onChange={(personsMax) => onChange({ personsMax })}
                decreaseLabel={t.decrease(t.to)}
                increaseLabel={t.increase(t.to)}
              />
            </div>
          </Section>

          <Section title={t.diet} hint={t.dietHint}>
            <div className="rzp-chips">
              {restrictionIds.map((id) => (
                <Chip
                  key={id}
                  active={settings.restrictions.includes(id)}
                  onClick={() => onChange({ restrictions: toggle(settings.restrictions, id) })}
                >
                  {restrictionLabel(id, ui)}
                </Chip>
              ))}
            </div>
          </Section>

          <Section title={t.budgetTitle(currency)} hint={t.budgetHint}>
            <div className="rzp-field">
              <span>{t.leeway}</span>
              <Segmented
                value={settings.difficulty}
                onChange={(difficulty) => onChange({ difficulty })}
                options={[
                  { value: "easy", label: t.leewayEasy },
                  { value: "medium", label: t.leewayMedium },
                  { value: "hard", label: t.leewayHard },
                ]}
              />
            </div>
            {examples.length > 0 && (
              <p className="rzp-hint">
                {t.examples(supermarketName(exampleChain, ui))}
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

          <Section title={t.locksTitle(lockCount)} hint={t.locksHint}>
            <div className="rzp-grid2">
              <label className="rzp-field">
                <span>{t.supermarket}</span>
                <select
                  value={locks.supermarket ?? ""}
                  onChange={(e) => onLocksChange({ ...locks, supermarket: e.target.value || undefined })}
                >
                  <option value="">{t.random}</option>
                  {allChains.map((key) => (
                    <option key={key} value={key}>
                      {supermarketName(key, ui)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="rzp-field">
                <span>{t.meals}</span>
                <select
                  value={locks.meals ?? ""}
                  onChange={(e) => onLocksChange({ ...locks, meals: e.target.value || undefined })}
                >
                  <option value="">{t.random}</option>
                  {mealOptions.map((meal) => (
                    <option key={meal.id} value={meal.id}>
                      {meal.count}× {mealLabel(meal, ui)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="rzp-field">
                <span>{t.persons}</span>
                <select
                  value={locks.persons ?? ""}
                  onChange={(e) =>
                    onLocksChange({ ...locks, persons: e.target.value ? Number(e.target.value) : undefined })
                  }
                >
                  <option value="">{t.random}</option>
                  {personsPool({ ...settings, personsMin: personsFloor, personsMax: personsCeil }).map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
              <label className="rzp-field">
                <span>{t.diet}</span>
                <select
                  value={locks.restriction ?? ""}
                  onChange={(e) =>
                    onLocksChange({ ...locks, restriction: (e.target.value || undefined) as RestrictionId | undefined })
                  }
                >
                  <option value="">{t.random}</option>
                  {restrictionIds.map((id) => (
                    <option key={id} value={id}>
                      {restrictionLabel(id, ui)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="rzp-field">
                <span>{t.budgetTitle(currency)}</span>
                <input
                  type="number"
                  min={1}
                  placeholder={t.random}
                  value={locks.budget ?? ""}
                  onChange={(e) =>
                    onLocksChange({ ...locks, budget: e.target.value ? Number(e.target.value) : undefined })
                  }
                />
              </label>
              <div className="rzp-field rzp-field--end">
                <button type="button" className="rzp-button" onClick={() => onLocksChange({})} disabled={!lockCount}>
                  {t.allRandom}
                </button>
              </div>
            </div>
          </Section>

          <Section title={t.headingTitle} hint={t.headingHint}>
            <label className="rzp-field">
              <span>{t.headingLabel}</span>
              <input
                type="text"
                maxLength={80}
                placeholder={t.headingNone}
                value={settings.titleOverride}
                onChange={(e) => onChange({ titleOverride: e.target.value })}
              />
            </label>
          </Section>

          <Section title={t.historyTitle} hint={t.historyHint}>
            {current && (
              <>
                <div className="rzp-row">
                  <button
                    type="button"
                    className="rzp-button rzp-button--primary"
                    onClick={() => void copy(resultSummary(current, region, lang))}
                  >
                    {t.copyCurrent}
                  </button>
                </div>
                <p className="rzp-hint">
                  {t.appBudgetLead} <strong>{t.perWeek(formatBudget(current.appBudget, region, ui))}</strong>
                  {current.appBudget !== current.budget &&
                    t.appBudgetShare(current.meals.count, formatBudget(current.budget, region, ui))}
                </p>
              </>
            )}
            {history.length === 0 ? (
              <p className="rzp-hint">{t.noHistory}</p>
            ) : (
              <>
                <ol className="rzp-history">
                  {history.slice(0, 20).map((entry) => {
                    const text = resultSummary(entry.result, entry.region, entry.lang);
                    return (
                      <li key={entry.at}>
                        <span className="rzp-history-meta">
                          {new Date(entry.at).toLocaleString(t.dateLocale, {
                            day: "2-digit",
                            month: "2-digit",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}{" "}
                          · {entry.region}
                          {entry.result.appBudget !== entry.result.budget &&
                            ` · App: ${t.perWeek(formatBudget(entry.result.appBudget, entry.region, ui))}`}
                        </span>
                        <span className="rzp-history-text">{text}</span>
                        <button type="button" className="rzp-link" onClick={() => void copy(text)}>
                          {t.copy}
                        </button>
                      </li>
                    );
                  })}
                </ol>
                <button type="button" className="rzp-link rzp-link--danger" onClick={onClearHistory}>
                  {t.clearHistory}
                </button>
              </>
            )}
          </Section>

          <Section title={t.keysTitle}>
            <dl className="rzp-keys">
              {t.keys.map(([key, action]) => (
                <Fragment key={key}>
                  <dt>{key}</dt>
                  <dd>{action}</dd>
                </Fragment>
              ))}
            </dl>
          </Section>
        </div>
        <footer className="rzp-footer">
          <button type="button" className="rzp-button rzp-button--primary rzp-done" onClick={onClose}>
            {t.done}
          </button>
        </footer>
      </aside>
    </div>
  );
}
