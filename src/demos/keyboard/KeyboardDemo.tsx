/**
 * The keyboard demo: one octave of a piano keyboard that plays a scale,
 * lighting each key as it sounds: the diatonic scale on the white keys, or
 * (`scale=chromatic`) the chromatic scale on every key. Any key also plays
 * on its own when pressed.
 *
 * Rebuilt from the original uploaded HTML demo, with a keyboard shaped more
 * like a piano's, and the play button beside it to save height.
 * Explanations stay in the story (see the embed contract).
 */

import { useEffect, useRef, useState } from 'react';

import { DemoError } from '../DemoError';
import { DemoHeader } from '../DemoHeader';
import { useNotePlayer } from '../useNotePlayer';
import { BLACK_KEYS, blackKeyCenter, frequencyOf, scaleFromParams, SCALES, WHITE_KEYS, type Key } from './model';

import '../demo.css';
import './keyboard.css';

export function KeyboardDemo({ params, title }: { params: URLSearchParams; title: string }) {
  const scale = SCALES[scaleFromParams(params)];
  const { playing, error, play, stop } = useNotePlayer();
  const [isPlayingScale, setIsPlayingScale] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  function clearTimers() {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }

  // Stop the scale's notes to come when the demo goes away.
  useEffect(() => clearTimers, []);

  function playKey(key: Key) {
    void play(frequencyOf(key), { id: key.id, text: `Playing ${key.name}` });
  }

  function playScale() {
    clearTimers();
    setIsPlayingScale(true);

    scale.keys.forEach((key, index) => {
      // The first note right away, from the click, so browsers allow the sound.
      if (index === 0) {
        playKey(key);
      } else {
        timers.current.push(setTimeout(() => playKey(key), index * scale.noteMs));
      }
    });
    timers.current.push(setTimeout(() => setIsPlayingScale(false), scale.keys.length * scale.noteMs));
  }

  function stopScale() {
    clearTimers();
    stop();
    setIsPlayingScale(false);
  }

  const keyProps = (key: Key) => ({
    type: 'button' as const,
    'aria-label': key.name,
    'aria-pressed': playing?.id === key.id,
    onClick: () => playKey(key),
  });

  return (
    <div className="demo keyboard-demo">
      <DemoHeader title={title} />

      <div className="keyboard-layout">
        <div className="keyboard-side">
          <button
            type="button"
            className={`demo-primary${isPlayingScale ? ' is-sounding' : ''}`}
            onClick={isPlayingScale ? stopScale : playScale}
          >
            {isPlayingScale ? '■ Stop' : '▶ Play'}
          </button>
          <p className="demo-status keyboard-status" role="status">
            {playing?.text ?? scale.label}
          </p>
        </div>

        <div className="keyboard" role="group" aria-label="Piano keyboard, one octave from C to C">
          {WHITE_KEYS.map((key, index) => (
            <button
              key={key.id}
              className={`keyboard-key is-white${index === WHITE_KEYS.length - 1 ? ' is-last' : ''}`}
              {...keyProps(key)}
            >
              <span aria-hidden="true">{key.name}</span>
            </button>
          ))}
          {BLACK_KEYS.map((key) => (
            <button
              key={key.id}
              className="keyboard-key is-black"
              style={{ left: `${(blackKeyCenter(key) / WHITE_KEYS.length) * 100}%` }}
              {...keyProps(key)}
            />
          ))}
        </div>
      </div>

      <DemoError error={error} />
    </div>
  );
}
