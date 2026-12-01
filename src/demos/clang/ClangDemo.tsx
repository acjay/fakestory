/**
 * The clang demo: a struck, inharmonic sound, to hear how unlike a tone it
 * is. Play it, and see its partials and its waveform's first 50 ms.
 *
 * Rebuilt from the original uploaded HTML demo on the shared audio engine.
 * Explanations stay in the story (see the embed contract).
 */

import { useEffect, useId, useMemo, useRef, useState } from 'react';

import { audioEngine, AudioUnavailableError, type Sound } from '../../audio/engine';
import { isSoundOn } from '../../audio/toneSettings';
import { DemoError } from '../DemoError';
import { DemoHeader } from '../DemoHeader';
import { WaveformPlot } from '../views/WaveformPlot';
import { CLANG, clangValue, DURATION, GRAPH_WINDOW, LOWEST, PARTIAL_FREQUENCIES } from './model';

import '../demo.css';
import './clang.css';

export function ClangDemo({ title }: { params: URLSearchParams; title: string }) {
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Each instance is its own "demo" to the engine, so starting another demo stops this one.
  const id = useId();
  const sound = useRef<Sound | null>(null);

  // Stop when the demo goes away.
  useEffect(() => () => sound.current?.stop(), []);

  async function play() {
    sound.current?.stop();
    setError(null);
    if (!isSoundOn()) {
      return;
    }

    try {
      const started = await audioEngine().play([LOWEST], { owner: id, voice: CLANG, duration: DURATION });
      sound.current = started;
      setPlaying(true);

      await started.finished;
      if (sound.current === started) {
        sound.current = null;
        setPlaying(false);
      }
    } catch (caught) {
      sound.current = null;
      setPlaying(false);
      setError(caught instanceof AudioUnavailableError ? caught.message : 'Audio could not start.');
    }
  }

  function stop() {
    sound.current?.stop();
  }

  // The scale that fits the waveform's tallest peak, with a little room.
  const range = useMemo(() => {
    let peak = 0;
    for (let i = 0; i <= 2000; i++) {
      peak = Math.max(peak, Math.abs(clangValue((GRAPH_WINDOW * i) / 2000)));
    }
    return peak * 1.1;
  }, []);

  return (
    <div className="demo clang">
      <DemoHeader title={title} />

      <div className="demo-playback">
        <button type="button" className={`demo-primary${playing ? ' is-sounding' : ''}`} onClick={play}>
          ▶ Play clang
        </button>
        {playing && (
          <button type="button" onClick={stop}>
            ■ Stop
          </button>
        )}
        <span className="demo-status clang-length">1 second</span>
      </div>

      <DemoError error={error} />

      <p className="clang-partials">
        <span className="clang-partials-label">{PARTIAL_FREQUENCIES.length} inharmonic partials</span>
        {PARTIAL_FREQUENCIES.map((frequency) => (
          <span key={frequency}>{frequency} Hz</span>
        ))}
      </p>

      <section className="demo-panel" aria-label="Combined waveform">
        <div className="demo-panel-head">
          <strong>Combined waveform</strong>
          <span>First 50 ms</span>
        </div>
        <WaveformPlot
          value={clangValue}
          window={GRAPH_WINDOW}
          range={range}
          highestFrequency={Math.max(...PARTIAL_FREQUENCIES)}
          height={140}
          label={
            `Combined waveform of the four inharmonic partials at ${PARTIAL_FREQUENCIES.join(', ')} hertz, ` +
            'with their strike and decay, over the first 50 milliseconds.'
          }
        />
        <div className="clang-axis" aria-hidden="true">
          <span>0</span>
          <span>25</span>
          <span>50 ms</span>
        </div>
      </section>
    </div>
  );
}
