"use client";

import { useMemo, useState } from "react";

import {
  destinationByCode,
  destinations,
  ranges,
  searchDestinations,
  type DestinationGroup,
} from "@/content/flug/destinations";
import {
  FLUG_LANGS,
  LANGUAGE_NAMES,
  allNames,
  countryName,
  defaultOrigin,
  destName,
  formatDate,
  videoText,
  type FlugLang,
} from "@/content/flug/i18n";

import { MARKET_CODES, MARKETS, type MarketCode } from "@/content/flug/markets";

import type { ControlsLang, ControlsText } from "./controls";
import { flightSearchUrl, poolByRange, type Settings, type Trip } from "./engine";
import { CloseIcon } from "./parts";

/**
 * Einstellungen der Flug-Challenge — normales UI, kein Teil des Videos.
 * Nutzt die Panel-Stile des Randomizers (`.rzp-*` in randomizer.css), damit
 * sich beide Werkzeuge gleich bedienen. Texte in der Bedienungssprache (`t`),
 * Ziele und Länder in der Video-Sprache.
 */
export function SettingsPanel({
  t,
  controlsLang,
  market,
  settings,
  onChange,
  history,
  onClearHistory,
  current,
  onClose,
  onCreator,
}: {
  t: ControlsText;
  controlsLang: ControlsLang;
  /** Länder-Link, z. B. "at" — null auf /flug */
  market: MarketCode | null;
  settings: Settings;
  onChange: (patch: Partial<Settings>) => void;
  history: Trip[];
  onClearHistory: () => void;
  /** Laufende Reise — für den Google-Flights-Link */
  current: Trip | null;
  onClose: () => void;
  onCreator: () => void;
}) {
  const [query, setQuery] = useState("");
  const [linkCode, setLinkCode] = useState<MarketCode>(market ?? "de");
  const [copied, setCopied] = useState(false);
  const regionNames = useMemo(() => {
    try {
      return new Intl.DisplayNames([controlsLang], { type: "region" });
    } catch {
      return null;
    }
  }, [controlsLang]);
  const regionName = (code: MarketCode) => regionNames?.of(MARKETS[code].region) ?? code.toUpperCase();
  const linkFor = (code: MarketCode) => `${window.location.origin}/flug/${code}`;
  const copy = (url: string) => {
    void navigator.clipboard?.writeText(url).then(
      () => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      },
      () => {},
    );
  };
  const lang = settings.lang;
  const video = videoText[lang];
  const origin = destinationByCode[settings.origin];
  const pools = useMemo(() => poolByRange(origin), [origin]);
  const results = useMemo(
    () =>
      searchDestinations(query, Object.values(pools).flat(), allNames, (d) => countryName(d, lang)).slice(0, 8),
    [query, pools, lang],
  );
  const next = settings.nextDest ? destinationByCode[settings.nextDest] : null;

  const groups = useMemo(() => {
    const out = new Map<DestinationGroup, typeof destinations>();
    for (const d of destinations) {
      if (!out.has(d.group)) out.set(d.group, []);
      out.get(d.group)!.push(d);
    }
    return [...out.entries()];
  }, []);

  const toggleRange = (id: (typeof ranges)[number]["id"]) => {
    const on = settings.distances.includes(id);
    if (on && settings.distances.length === 1) return;
    onChange({ distances: on ? settings.distances.filter((r) => r !== id) : [...settings.distances, id] });
  };

  // Neue Sprache → Heimatflughafen der Sprache vorschlagen (bleibt änderbar).
  // Im Länder-Link bleibt es beim Flughafen des Landes (Schweiz auf Französisch: Zürich).
  const changeLang = (value: FlugLang) =>
    onChange(market ? { lang: value } : { lang: value, origin: defaultOrigin[value] });

  const tripFrom = current ? destinationByCode[current.origin] : null;
  const tripTo = current ? destinationByCode[current.dest] : null;

  return (
    <div className="rzp-overlay fl-panel" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="rzp-panel" role="dialog" aria-modal="true" aria-label={t.settings}>
        <div className="rzp-top">
          <h2>{t.title}</h2>
          <button type="button" className="rzp-close" onClick={onClose} aria-label={t.close}>
            <CloseIcon />
          </button>
        </div>

        <div className="rzp-scroll">
          <section className="rzp-section">
            <h3 className="rzp-heading">{t.videoLanguage}</h3>
            <label className="rzp-field">
              <span>{t.videoLanguage}</span>
              <select value={lang} onChange={(e) => changeLang(e.target.value as FlugLang)}>
                {FLUG_LANGS.map((code) => (
                  <option key={code} value={code}>
                    {LANGUAGE_NAMES[code]}
                  </option>
                ))}
              </select>
            </label>
            <p className="rzp-hint">{t.videoLanguageHint}</p>
            {market && (
              <p className="rzp-hint fl-panel-market">{t.market(regionName(market), MARKETS[market].currency)}</p>
            )}
          </section>

          <section className="rzp-section">
            <h3 className="rzp-heading">{t.departure}</h3>
            <label className="rzp-field">
              <span>{t.homeAirport}</span>
              <select value={settings.origin} onChange={(e) => onChange({ origin: e.target.value })}>
                {groups.map(([group, list]) => (
                  <optgroup key={group} label={t.groups[group]}>
                    {list.map((d) => (
                      <option key={d.code} value={d.code}>
                        {destName(d, lang)} · {d.airport} ({d.code})
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
            <p className="rzp-hint">{t.homeAirportHint}</p>
          </section>

          <section className="rzp-section">
            <h3 className="rzp-heading">{t.destinations}</h3>
            <div className="rzp-chips">
              {ranges.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  className="rzp-chip"
                  aria-pressed={settings.distances.includes(r.id)}
                  onClick={() => toggleRange(r.id)}
                >
                  {t.rangeLabels[r.id]} · {pools[r.id].length}
                </button>
              ))}
            </div>
            <p className="rzp-hint">{t.rangesHint}</p>
          </section>

          <section className="rzp-section">
            <h3 className="rzp-heading">{t.nextDest}</h3>
            {next ? (
              <div className="rzp-row">
                <span className="fl-panel-next">
                  {destName(next, lang)} · {next.code} {next.airport}
                </span>
                <button type="button" className="rzp-link rzp-link--danger" onClick={() => onChange({ nextDest: null })}>
                  {t.remove}
                </button>
              </div>
            ) : (
              <>
                <label className="rzp-field">
                  <span>{t.nextDestField}</span>
                  <input
                    type="text"
                    value={query}
                    placeholder={t.nextDestPlaceholder}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </label>
                {query.trim() && (
                  <div className="fl-panel-results">
                    {results.length ? (
                      results.map((d) => (
                        <button
                          key={d.code}
                          type="button"
                          className="rzp-button"
                          onClick={() => {
                            onChange({ nextDest: d.code });
                            setQuery("");
                          }}
                        >
                          {destName(d, lang)}
                          <small>
                            {d.code} · {d.airport} · {countryName(d, lang)}
                          </small>
                        </button>
                      ))
                    ) : (
                      <p className="rzp-hint">{t.noResults}</p>
                    )}
                  </div>
                )}
              </>
            )}
            <p className="rzp-hint">{t.nextDestHint}</p>
          </section>

          <section className="rzp-section">
            <h3 className="rzp-heading">{t.video}</h3>
            <label className="rzp-field">
              <span>{t.headline}</span>
              <input
                type="text"
                value={settings.headline}
                placeholder={video.headline}
                maxLength={140}
                onChange={(e) => onChange({ headline: e.target.value })}
              />
            </label>
            <p className="rzp-hint">{t.headlineHint}</p>
            <label className="rzp-field">
              <span>{t.passenger}</span>
              <input
                type="text"
                value={settings.passenger}
                placeholder={video.defaultPassenger}
                maxLength={24}
                onChange={(e) => onChange({ passenger: e.target.value })}
              />
            </label>
            <div className="rzp-field">
              <span>{t.speed}</span>
              <div className="rzp-segmented" role="radiogroup" aria-label={t.speed}>
                {(["fast", "normal", "dramatic"] as const).map((id) => (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    className="rzp-segment"
                    aria-checked={settings.speed === id}
                    onClick={() => onChange({ speed: id })}
                  >
                    {t.speeds[id]}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="rzp-section">
            <h3 className="rzp-heading">{t.sound}</h3>
            <div className="rzp-row">
              <button
                type="button"
                className="rzp-chip"
                aria-pressed={settings.sound}
                onClick={() => onChange({ sound: !settings.sound })}
              >
                {settings.sound ? t.soundOn : t.soundOff}
              </button>
              <input
                className="rzp-range"
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.volume}
                disabled={!settings.sound}
                onChange={(e) => onChange({ volume: Number(e.target.value) })}
                aria-label={t.volume}
              />
            </div>
          </section>

          {current && tripFrom && tripTo && (
            <section className="rzp-section">
              <h3 className="rzp-heading">{t.current}</h3>
              <p className="rzp-hint">
                {current.origin} → {current.dest} · {destName(tripTo, lang)} ({tripTo.airport})
              </p>
              <a
                className="rzp-button rzp-button--primary fl-panel-link"
                href={flightSearchUrl(tripFrom, tripTo, lang, market ? MARKETS[market] : undefined)}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t.searchFlight}
              </a>
            </section>
          )}

          <section className="rzp-section">
            <h3 className="rzp-heading">{t.creatorLinks}</h3>
            {!market && (
              <label className="rzp-field">
                <span>{t.market(regionName(linkCode), MARKETS[linkCode].currency)}</span>
                <select value={linkCode} onChange={(e) => setLinkCode(e.target.value as MarketCode)}>
                  {MARKET_CODES.map((code) => (
                    <option key={code} value={code}>
                      /flug/{code} · {regionName(code)}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <code className="fl-panel-url">{linkFor(linkCode)}</code>
            <div className="rzp-grid2">
              <button type="button" className="rzp-button" onClick={() => copy(linkFor(linkCode))}>
                {copied ? t.copied : t.copyLink}
              </button>
              <a className="rzp-button fl-panel-link" href={`/flug/${linkCode}`}>
                {t.open}
              </a>
            </div>
            <p className="rzp-hint">{t.creatorLinksHint}</p>
          </section>

          <section className="rzp-section">
            <h3 className="rzp-heading">{t.history}</h3>
            {history.length ? (
              <>
                <ul className="rzp-history">
                  {history.map((trip) => {
                    const d = destinationByCode[trip.dest];
                    return (
                      <li key={trip.id}>
                        <span className="rzp-history-meta">
                          {formatDate(trip.id, lang)} · {trip.origin} → {trip.dest}
                        </span>
                        <span className="rzp-history-text">
                          {d ? `${destName(d, lang)} · ${d.airport}` : trip.dest}
                          {trip.flown ? ` · ${t.flown}` : ""}
                        </span>
                      </li>
                    );
                  })}
                </ul>
                <button type="button" className="rzp-link rzp-link--danger" onClick={onClearHistory}>
                  {t.clearHistory}
                </button>
              </>
            ) : (
              <p className="rzp-hint">{t.noHistory}</p>
            )}
          </section>

          <section className="rzp-section">
            <h3 className="rzp-heading">{t.keyboard}</h3>
            <dl className="rzp-keys">
              {t.keys.map(([key, what]) => (
                <div key={key} className="fl-panel-key">
                  <dt>{key}</dt>
                  <dd>{what}</dd>
                </div>
              ))}
            </dl>
            <p className="rzp-hint">{t.touchHint}</p>
          </section>
        </div>

        <div className="rzp-footer">
          <div className="rzp-grid2">
            <button type="button" className="rzp-button" onClick={onCreator}>
              {t.creator}
            </button>
            <button type="button" className="rzp-button rzp-button--primary" onClick={onClose}>
              {t.done}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
