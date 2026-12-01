/**
 * The harmonic compatibility demo: two harmonic tones, and where their
 * harmonics line up. Set the root and the second note's multiple of it, hear
 * them, and see their harmonics on one frequency scale, with the shared
 * frequencies marked. Ratios of small whole numbers share the most.
 *
 * Rebuilt from the original uploaded HTML demo on the shared audio engine.
 * Explanations stay in the story (see the embed contract).
 */

import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';

import { audioEngine, AudioUnavailableError, type Sound } from '../../audio/engine';
import { isSoundOn } from '../../audio/toneSettings';
import { PROFILE_LABELS, type HarmonicProfile, type Voice } from '../../audio/voices';
import { DemoError } from '../DemoError';
import { DemoHeader } from '../DemoHeader';
import { NumberField } from '../NumberField';
import {
  activePreset,
  clampRatio,
  clampRoot,
  formatHertz,
  fundamental,
  HARMONICS,
  harmonicsOf,
  MAX_RATIO,
  MAX_ROOT,
  MIN_RATIO,
  MIN_ROOT,
  PRESETS,
  settingsFromParams,
  sharedFrequencies,
  type CompatibilitySettings,
  type Harmonic,
  type Note,
} from './model';

import '../demo.css';
import './harmonicCompatibility.css';

type Playback = 'idle' | 'pair' | 'root' | 'second' | 'continuous';

/** In a pair, the second note starts this long after the root, in milliseconds. */
const PAIR_GAP = 250;

const voiceOf = (profile: HarmonicProfile): Voice => ({ kind: 'harmonic', profile, partials: HARMONICS });

export function HarmonicCompatibilityDemo({ params, title }: { params: URLSearchParams; title: string }) {
  const [settings, setSettings] = useState<CompatibilitySettings>(() => settingsFromParams(params));
  const [playback, setPlayback] = useState<Playback>('idle');
  const [inspected, setInspected] = useState<Harmonic | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Each instance is its own "demo" to the engine, so starting another demo stops this one.
  const id = useId();
  const sounds = useRef<Partial<Record<Note, Sound>>>({});
  const run = useRef(0);
  const pairTimer = useRef(0);

  function stopSounds() {
    run.current++;
    clearTimeout(pairTimer.current);
    Object.values(sounds.current).forEach((sound) => sound?.stop());
    sounds.current = {};
  }

  // Stop when the demo goes away.
  useEffect(() => () => stopSounds(), []);

  // While playing continuously, follow every change.
  useEffect(() => {
    if (playback === 'continuous') {
      for (const note of ['root', 'second'] as const) {
        sounds.current[note]?.update([fundamental(settings, note)], voiceOf(settings.profiles[note]));
      }
    }
  }, [settings, playback]);

  // --- Playback -------------------------------------------------------------

  /** Play some notes: struck, or sustained until stopped; then back to idle once they've all ended. */
  async function play(next: Playback) {
    stopSounds();
    setError(null);
    if (!isSoundOn()) {
      setPlayback('idle');
      return;
    }

    const thisRun = run.current;
    const notes: Note[] = next === 'root' ? ['root'] : next === 'second' ? ['second'] : ['root', 'second'];
    const articulation = next === 'continuous' ? 'sustain' : 'struck';

    const start = async (note: Note) => {
      const sound = await audioEngine().play([fundamental(settings, note)], {
        owner: id,
        voice: voiceOf(settings.profiles[note]),
        articulation,
      });
      if (thisRun !== run.current) {
        sound.stop();
        return;
      }
      sounds.current[note] = sound;
      await sound.finished;
    };

    try {
      setPlayback(next);
      const playing = [start(notes[0])];
      if (notes[1]) {
        // A pair: the second note a moment after the root, so both are heard, then together.
        const delay = next === 'pair' ? PAIR_GAP : 0;
        playing.push(
          new Promise<void>((resolve, reject) => {
            pairTimer.current = window.setTimeout(() => start(notes[1]).then(resolve, reject), delay);
          }),
        );
      }
      await Promise.all(playing);
    } catch (caught) {
      setError(caught instanceof AudioUnavailableError ? caught.message : 'Audio could not start.');
    }

    if (thisRun === run.current) {
      sounds.current = {};
      setPlayback('idle');
    }
  }

  function stop() {
    stopSounds();
    setPlayback('idle');
  }

  // --- Settings -------------------------------------------------------------

  function update(change: Partial<CompatibilitySettings>) {
    setSettings((current) => ({ ...current, ...change }));
    setInspected(null);
  }

  function setProfile(note: Note, profile: HarmonicProfile) {
    update({ profiles: { ...settings.profiles, [note]: profile } });
  }

  // --- View -----------------------------------------------------------------

  const preset = activePreset(settings.ratio);
  const shared = sharedFrequencies(settings);
  const isSounding = (mode: Playback) => (playback === mode ? ' is-sounding' : '');

  return (
    <div className="demo harmonic-compatibility">
      <DemoHeader title={title} />

      <div className="demo-controls compatibility-controls">
        <div className="demo-field">
          <div className="demo-field-label">
            <label htmlFor={`${id}-root`} className="compatibility-label is-root">
              Root frequency
            </label>
            <span className="demo-number">
              <NumberField
                min={MIN_ROOT}
                max={MAX_ROOT}
                value={settings.root}
                aria-label="Root frequency in hertz"
                onChange={(root) => update({ root: clampRoot(root) })}
              />
              Hz
            </span>
          </div>
          <input
            id={`${id}-root`}
            type="range"
            min={MIN_ROOT}
            max={MAX_ROOT}
            step={1}
            value={settings.root}
            aria-valuetext={`${settings.root} hertz`}
            onChange={(event) => update({ root: Number(event.target.value) })}
          />
          <ProfileSelect
            label="Root harmonic profile"
            value={settings.profiles.root}
            onChange={(p) => setProfile('root', p)}
          />
        </div>

        <div className="demo-field">
          <div className="demo-field-label">
            <label htmlFor={`${id}-ratio`} className="compatibility-label is-second">
              2nd note multiplier
            </label>
            <span className="demo-number">
              <NumberField
                min={MIN_RATIO}
                max={MAX_RATIO}
                step="any"
                format={formatRatio}
                value={settings.ratio}
                aria-label="Second note multiplier"
                onChange={(ratio) => update({ ratio: clampRatio(ratio) })}
              />
              ×
            </span>
          </div>
          <input
            id={`${id}-ratio`}
            type="range"
            min={MIN_RATIO}
            max={MAX_RATIO}
            step={0.001}
            value={settings.ratio}
            aria-valuetext={`${formatRatio(settings.ratio)} times the root`}
            onChange={(event) => update({ ratio: Number(event.target.value) })}
          />
          <ProfileSelect
            label="Second note harmonic profile"
            value={settings.profiles.second}
            onChange={(p) => setProfile('second', p)}
          />
        </div>
      </div>

      <div className="demo-segmented compatibility-presets" role="group" aria-label="Frequency ratio presets">
        <span className="demo-segmented-label">2nd ÷ root</span>
        {PRESETS.map(({ label, ratio }) => (
          <button key={label} type="button" aria-pressed={preset === label} onClick={() => update({ ratio })}>
            {label}
          </button>
        ))}
      </div>

      <div className="demo-playback compatibility-playback">
        <button type="button" className={`demo-primary${isSounding('pair')}`} onClick={() => play('pair')}>
          ▶ Play pair
        </button>
        <button type="button" className={isSounding('root').trim() || undefined} onClick={() => play('root')}>
          Root only
        </button>
        <button type="button" className={isSounding('second').trim() || undefined} onClick={() => play('second')}>
          2nd only
        </button>
        <button
          type="button"
          className={isSounding('continuous').trim() || undefined}
          aria-pressed={playback === 'continuous'}
          onClick={() => (playback === 'continuous' ? stop() : play('continuous'))}
        >
          {playback === 'continuous' ? '■ Stop' : '▷ Play continuously'}
        </button>
      </div>

      <DemoError error={error} />

      <section className="demo-panel compatibility-panel" aria-label="Harmonic overlap">
        <div className="demo-panel-head">
          <strong>Harmonic overlap</strong>
          <span>
            {shared.length} shared frequenc{shared.length === 1 ? 'y' : 'ies'}
          </span>
        </div>
        <Spectrum settings={settings} shared={shared.map(({ root }) => root.frequency)} onInspect={setInspected} />
        <p className="demo-status compatibility-detail" aria-live="polite">
          {inspected ? describe(inspected) : 'Select a harmonic to see its frequency.'}
        </p>
      </section>
    </div>
  );
}

function ProfileSelect({
  label,
  value,
  onChange,
}: {
  label: string;
  value: HarmonicProfile;
  onChange: (profile: HarmonicProfile) => void;
}) {
  return (
    <select aria-label={label} value={value} onChange={(event) => onChange(event.target.value as HarmonicProfile)}>
      {Object.entries(PROFILE_LABELS).map(([profile, name]) => (
        <option key={profile} value={profile}>
          {name}
        </option>
      ))}
    </select>
  );
}

function formatRatio(ratio: number): string {
  return String(Number(ratio.toFixed(4)));
}

function describe(harmonic: Harmonic): string {
  const note = harmonic.note === 'root' ? 'Root' : '2nd note';
  const amplitude = Number(Math.abs(harmonic.amplitude).toFixed(3));
  return `${note} · harmonic ${harmonic.n} · ${formatHertz(harmonic.frequency)} Hz · amplitude ${amplitude}`;
}

// ---------------------------------------------------------------------------
// The spectrum
// ---------------------------------------------------------------------------

const HEIGHT = 330;
const ROWS = {
  root: { label: 20, base: 132 },
  second: { label: 168, base: 280 },
};
const STEM = 95;

/**
 * Both notes' harmonics as stems on one linear frequency scale, the root's
 * above the second note's, with each shared frequency shaded and linked.
 * Each stem can be selected to read its frequency.
 */
function Spectrum({
  settings,
  shared,
  onInspect,
}: {
  settings: CompatibilitySettings;
  shared: number[];
  onInspect: (harmonic: Harmonic) => void;
}) {
  // Drawn at the container's own width, so text keeps its shape.
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  useBrowserLayoutEffect(() => {
    const element = box.current;
    if (!element) {
      return;
    }
    const measure = () => setWidth(Math.max(280, Math.round(element.getBoundingClientRect().width)));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const left = 6;
  const right = width - 6;
  const highest = HARMONICS * settings.root * Math.max(1, settings.ratio);
  const x = (frequency: number) => left + ((right - left) * frequency) / highest;
  const ticks = width < 500 ? 4 : 8;

  return (
    <div ref={box}>
      <svg
        className="compatibility-spectrum"
        width={width}
        height={HEIGHT}
        viewBox={`0 0 ${width} ${HEIGHT}`}
        role="group"
        aria-label={
          'The two notes’ harmonics on one frequency scale: the root’s above, the second note’s below, ' +
          `with ${shared.length} shared frequencies marked.`
        }
      >
        {shared.map((frequency) => (
          <g key={frequency}>
            <rect
              className="compatibility-match"
              x={x(frequency) - 3}
              y={ROWS.root.base - STEM - 4}
              width={6}
              height={ROWS.second.base - ROWS.root.base + STEM + 4}
            />
            <line
              className="compatibility-link"
              x1={x(frequency)}
              x2={x(frequency)}
              y1={ROWS.root.base + 4}
              y2={ROWS.second.label + 8}
            />
          </g>
        ))}

        {Array.from({ length: ticks + 1 }, (_, i) => {
          const at = left + ((right - left) * i) / ticks;
          return (
            <g key={i}>
              <line
                className="compatibility-grid"
                x1={at}
                x2={at}
                y1={ROWS.root.base - STEM - 4}
                y2={ROWS.second.base}
              />
              <text
                className="compatibility-tick"
                x={at}
                y={ROWS.second.base + 22}
                textAnchor={i === 0 ? 'start' : i === ticks ? 'end' : 'middle'}
              >
                {formatHertz((highest * i) / ticks)}
              </text>
            </g>
          );
        })}
        <text className="compatibility-tick" x={right} y={HEIGHT - 2} textAnchor="end">
          Frequency (Hz)
        </text>

        {(['root', 'second'] as const).map((note) => {
          const row = ROWS[note];
          return (
            <g key={note} className={`compatibility-note is-${note}`}>
              <text className="compatibility-row-label" x={left} y={row.label}>
                {note === 'root' ? 'Root' : '2nd note'} · {formatHertz(fundamental(settings, note))} Hz
              </text>
              <line className="compatibility-base" x1={left} x2={right} y1={row.base} y2={row.base} />
              {harmonicsOf(settings, note).map((harmonic) => {
                const at = x(harmonic.frequency);
                const top = row.base - Math.abs(harmonic.amplitude) * STEM;
                return (
                  <g
                    key={harmonic.n}
                    className="compatibility-harmonic"
                    role="button"
                    tabIndex={0}
                    aria-label={describe(harmonic)}
                    onClick={() => onInspect(harmonic)}
                    onFocus={() => onInspect(harmonic)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        onInspect(harmonic);
                      }
                    }}
                  >
                    <title>{describe(harmonic)}</title>
                    <line className="compatibility-stem" x1={at} x2={at} y1={row.base} y2={top} />
                    <circle className="compatibility-dot" cx={at} cy={top} r={2.5} />
                    {/* A wider, invisible target, so short stems are easy to select. */}
                    <line
                      className="compatibility-hit"
                      x1={at}
                      x2={at}
                      y1={row.base}
                      y2={Math.min(top, row.base - 24)}
                    />
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/** A layout effect in the browser; nothing on the server, where React warns about them. */
const useBrowserLayoutEffect = typeof window === 'undefined' ? () => {} : useLayoutEffect;
