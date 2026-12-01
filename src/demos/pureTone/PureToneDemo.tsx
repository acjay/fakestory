/**
 * The pure tone demo: a sine wave you can hear and watch, 100 times slower.
 * Set its frequency and amplitude, then play it for 5 seconds while the
 * graph sweeps through the first 50 milliseconds of its waveform. Changes
 * while it plays shape the rest of the wave, and the sound with it.
 *
 * Rebuilt from the original uploaded HTML demo on the shared audio engine.
 * Explanations stay in the story (see the embed contract).
 */

import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';

import { audioEngine, AudioUnavailableError, type Sound } from '../../audio/engine';
import { isSoundOn } from '../../audio/toneSettings';
import type { Voice } from '../../audio/voices';
import { DemoHeader } from '../DemoHeader';
import {
  changeWave,
  DURATION,
  FREQUENCY_STEP,
  MAX_FREQUENCY,
  MIN_FREQUENCY,
  settingsFromParams,
  startWave,
  waveValue,
  WINDOW,
  type PureToneSettings,
  type Segment,
} from './model';

import '../demo.css';
import './pureTone.css';

/** A pure tone: the fundamental alone. */
const SINE: Voice = { kind: 'partials', amplitudes: [1] };

type Playback = 'idle' | 'playing' | 'finished';

export function PureToneDemo({ params, title }: { params: URLSearchParams; title: string }) {
  const [settings, setSettings] = useState<PureToneSettings>(() => settingsFromParams(params));
  const [wave, setWave] = useState<Segment[]>(() => startWave(settings));
  const [elapsed, setElapsed] = useState(0);
  const [playback, setPlayback] = useState<Playback>('idle');
  const [silent, setSilent] = useState<string | null>(null);

  const id = useId();
  const sound = useRef<Sound | null>(null);
  const startedAt = useRef(0);
  const frame = useRef(0);
  const run = useRef(0);

  /** Seconds into the sweep, now. */
  const sweepTime = () => Math.min(DURATION, (performance.now() - startedAt.current) / 1000);

  function stopSound() {
    cancelAnimationFrame(frame.current);
    sound.current?.stop();
    sound.current = null;
  }

  // Stop when the demo goes away.
  useEffect(() => () => stopSound(), []);

  async function play() {
    const thisRun = ++run.current;
    stopSound();
    setWave(startWave(settings));
    setElapsed(0);
    setSilent(null);

    // The sound, if it's on and the browser allows it; the sweep plays either way.
    if (!isSoundOn()) {
      setSilent('Sound is off, so only the graph plays.');
    } else {
      try {
        const started = await audioEngine().play([settings.frequency], {
          owner: id,
          voice: SINE,
          duration: DURATION,
          level: settings.amplitude,
        });
        if (thisRun !== run.current) {
          started.stop();
          return;
        }
        sound.current = started;
      } catch (caught) {
        setSilent(caught instanceof AudioUnavailableError ? caught.message : 'Sound is unavailable here.');
      }
    }

    startedAt.current = performance.now();
    setPlayback('playing');

    const tick = () => {
      if (thisRun !== run.current) {
        return;
      }
      const time = sweepTime();
      setElapsed(time);
      if (time >= DURATION) {
        sound.current = null;
        setPlayback('finished');
        return;
      }
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }

  function stop() {
    run.current++;
    stopSound();
    setPlayback('idle');
    setElapsed(0);
    setWave(startWave(settings));
  }

  /** A slider moved: while playing, the rest of the wave changes; otherwise it starts over. */
  function change(update: Partial<PureToneSettings>) {
    const next = { ...settings, ...update };
    setSettings(next);

    if (playback === 'playing') {
      setWave((current) => changeWave(current, sweepTime(), next));
      sound.current?.update([next.frequency], SINE, next.amplitude);
    } else {
      setPlayback('idle');
      setElapsed(0);
      setWave(startWave(next));
    }
  }

  const amplitudePercent = Math.round(settings.amplitude * 100);

  return (
    <div className="demo pure-tone">
      <DemoHeader title={title} />

      <div className="demo-controls pure-tone-controls">
        <div className="demo-field">
          <div className="demo-field-label">
            <label htmlFor={`${id}-frequency`}>Frequency</label>
            <output htmlFor={`${id}-frequency`}>{settings.frequency.toLocaleString('en-US')} Hz</output>
          </div>
          <input
            id={`${id}-frequency`}
            type="range"
            min={MIN_FREQUENCY}
            max={MAX_FREQUENCY}
            step={FREQUENCY_STEP}
            value={settings.frequency}
            aria-valuetext={`${settings.frequency} hertz`}
            onChange={(event) => change({ frequency: Number(event.target.value) })}
          />
          <div className="pure-tone-bounds" aria-hidden="true">
            <span>{MIN_FREQUENCY} Hz</span>
            <span>{MAX_FREQUENCY.toLocaleString('en-US')} Hz</span>
          </div>
        </div>

        <div className="demo-field">
          <div className="demo-field-label">
            <label htmlFor={`${id}-amplitude`}>Amplitude</label>
            <output htmlFor={`${id}-amplitude`}>{amplitudePercent}%</output>
          </div>
          <input
            id={`${id}-amplitude`}
            type="range"
            min={0}
            max={100}
            step={1}
            value={amplitudePercent}
            aria-valuetext={`${amplitudePercent} percent`}
            onChange={(event) => change({ amplitude: Number(event.target.value) / 100 })}
          />
          <div className="pure-tone-bounds" aria-hidden="true">
            <span>Silent</span>
            <span>100%</span>
          </div>
        </div>
      </div>

      <SweepPlot wave={wave} elapsed={elapsed} settings={settings} />

      <div className="demo-playback pure-tone-transport">
        <button type="button" className={`demo-primary${playback === 'playing' ? ' is-sounding' : ''}`} onClick={play}>
          {playback === 'playing' ? '↻ Restart' : playback === 'finished' ? '▶ Play again' : '▶ Play · 5 seconds'}
        </button>
        <button type="button" onClick={stop} disabled={playback !== 'playing'}>
          ■ Stop
        </button>
        <output className="pure-tone-clock">
          {elapsed.toFixed(1)} / {DURATION.toFixed(1)} s
        </output>
      </div>

      {silent && playback === 'playing' && <p className="demo-status">{silent}</p>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// The graph
// ---------------------------------------------------------------------------

const HEIGHT = 200;
const MARGIN = { left: 36, right: 14, top: 14, bottom: 28 };

/**
 * The waveform over its 50 ms: the part already played in the line color,
 * the rest muted, and a cursor where the sweep is.
 */
function SweepPlot({ wave, elapsed, settings }: { wave: Segment[]; elapsed: number; settings: PureToneSettings }) {
  // Drawn at the container's own width, so text and the cursor keep their shape.
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  useBrowserLayoutEffect(() => {
    const element = box.current;
    if (!element) {
      return;
    }
    const measure = () => setWidth(Math.max(240, Math.round(element.getBoundingClientRect().width)));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const left = MARGIN.left;
  const right = width - MARGIN.right;
  const top = MARGIN.top;
  const bottom = HEIGHT - MARGIN.bottom;
  const middle = (top + bottom) / 2;
  const scale = (bottom - top) / 2;

  const x = (time: number) => left + ((right - left) * time) / DURATION;
  const y = (value: number) => middle - value * scale;

  // About 24 points per cycle, at the highest frequency the wave reaches.
  const highest = Math.max(...wave.map((segment) => segment.frequency));
  const pointsPerSecond = Math.min(600, Math.max(80, (highest * WINDOW * 24) / DURATION));

  const path = (from: number, to: number) => {
    if (to <= from) {
      return '';
    }
    const count = Math.max(2, Math.ceil((to - from) * pointsPerSecond));
    return Array.from({ length: count + 1 }, (_, i) => {
      const time = from + ((to - from) * i) / count;
      return `${x(time).toFixed(1)},${y(waveValue(wave, time)).toFixed(1)}`;
    }).join(' ');
  };

  const milliseconds = [0, 10, 20, 30, 40, 50];

  return (
    <figure className="pure-tone-plot">
      <figcaption className="pure-tone-plot-label">Relative sound pressure</figcaption>
      <div ref={box}>
        <svg
          className="pure-tone-svg"
          width={width}
          height={HEIGHT}
          viewBox={`0 0 ${width} ${HEIGHT}`}
          role="img"
          aria-label={
            `A sine wave at ${settings.frequency} hertz and ${Math.round(settings.amplitude * 100)} percent amplitude, ` +
            'over 50 milliseconds, which the sweep crosses in 5 seconds.'
          }
        >
          {milliseconds.map((ms) => {
            const at = x((ms / 1000) * (DURATION / WINDOW));
            return (
              <g key={ms}>
                <line className="pure-tone-grid" x1={at} x2={at} y1={top} y2={bottom} />
                <text className="pure-tone-tick" x={at} y={HEIGHT - 8} textAnchor="middle">
                  {ms}
                </text>
              </g>
            );
          })}
          {[-1, -0.5, 0, 0.5, 1].map((value) => (
            <g key={value}>
              <line
                className={value === 0 ? 'pure-tone-zero' : 'pure-tone-grid'}
                x1={left}
                x2={right}
                y1={y(value)}
                y2={y(value)}
              />
              {value % 1 === 0 && (
                <text className="pure-tone-tick" x={left - 8} y={y(value) + 4} textAnchor="end">
                  {value > 0 ? '+1' : value === 0 ? '0' : '−1'}
                </text>
              )}
            </g>
          ))}

          <polyline className="pure-tone-future" points={path(elapsed, DURATION)} />
          <polyline className="pure-tone-played" points={path(0, elapsed)} />

          <line className="pure-tone-cursor" x1={x(elapsed)} x2={x(elapsed)} y1={top} y2={bottom} />
          <circle className="pure-tone-cursor-dot" cx={x(elapsed)} cy={y(waveValue(wave, elapsed))} r={4.5} />
        </svg>
      </div>
      <p className="pure-tone-axis">Waveform time (milliseconds)</p>
    </figure>
  );
}

/** A layout effect in the browser; nothing on the server, where React warns about them. */
const useBrowserLayoutEffect = typeof window === 'undefined' ? () => {} : useLayoutEffect;
