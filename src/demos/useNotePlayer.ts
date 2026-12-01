/**
 * Plays one note or chord at a time for a demo, in the reader's shared tone, and keeps
 * track of what's sounding so the demo can highlight it and announce it.
 *
 * A demo can also play separate parts at once, e.g. a tune's melody and its
 * bass: each part plays one note or chord at a time, alongside the others.
 */

import { useEffect, useId, useRef, useState } from 'react';

import { audioEngine, AudioUnavailableError, type PlayOptions, type Sound } from '../audio/engine';
import { isSoundOn, toneVoice } from '../audio/toneSettings';
import { useToneSettings } from './useToneSettings';

export type Playing = {
  /** Which note is sounding, so the view can highlight it. */
  id: string;

  /** For a chord or dyad, every note sounding, if the view should highlight them all. */
  ids?: string[];

  /** What the status line says while it sounds. */
  text: string;
};

/** The part a note plays in, unless it says otherwise. */
const MAIN = 'main';

export function useNotePlayer() {
  // What's sounding in each part.
  const [parts, setParts] = useState<Record<string, Playing | null>>({});
  const [error, setError] = useState<string | null>(null);

  const owner = useId();
  const sounds = useRef(new Map<string, Sound>());
  const tone = useToneSettings();

  const setPart = (part: string, playing: Playing | null) => setParts((current) => ({ ...current, [part]: playing }));

  // Stop when the demo goes away.
  useEffect(() => () => sounds.current.forEach((sound) => sound.stop()), []);

  /**
   * Play a note or chord, struck like a string, replacing whatever this demo
   * was playing in the same part (by default, its only one). A part can also
   * sound for a given time, steady rather than struck, or quieter, e.g. a
   * drone under a melody.
   */
  async function play(
    frequencies: number | number[],
    now: Playing,
    {
      part = MAIN,
      duration,
      articulation = 'struck',
      level,
    }: { part?: string } & Pick<PlayOptions, 'duration' | 'articulation' | 'level'> = {},
  ) {
    sounds.current.get(part)?.stop();
    setError(null);

    // Muted from the controls: nothing plays, or lights up as if it did.
    if (!isSoundOn()) {
      return;
    }

    try {
      const started = await audioEngine().play([frequencies].flat(), {
        owner,
        voice: toneVoice(tone),
        articulation,
        ...(duration !== undefined ? { duration } : {}),
        ...(level !== undefined ? { level } : {}),
      });
      sounds.current.set(part, started);
      setPart(part, now);

      await started.finished;
      if (sounds.current.get(part) === started) {
        sounds.current.delete(part);
        setPart(part, null);
      }
    } catch (caught) {
      sounds.current.delete(part);
      setPart(part, null);
      setError(caught instanceof AudioUnavailableError ? caught.message : 'Audio could not start.');
    }
  }

  /** Stop everything this demo is playing, in every part. */
  function stop() {
    sounds.current.forEach((sound) => sound.stop());
    sounds.current.clear();
    setParts({});
  }

  return { tone, playing: parts[MAIN] ?? null, parts, error, play, stop };
}
