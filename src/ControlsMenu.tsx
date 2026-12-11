/**
 * The controls menu in the site header: sound on or off, the tone every
 * demo and note in the story plays with (base tone and timbre), light or
 * dark (see theme.ts), and whether the opening page's splash stays on behind
 * the other pages (see background.ts), and whether pitch distances read in
 * octaves or cents (see pitchUnits.ts). In the story
 * these replace the ♪ button each demo has on its own page. Changes apply
 * everywhere at once, and are remembered in the browser (see
 * audio/toneSettings.ts).
 */

import { useState } from 'react';

import { audioEngine } from './audio/engine';
import { formatBase, toneStore } from './audio/toneSettings';
import { PROFILE_LABELS } from './audio/voices';
import { ToneSettingsFields } from './demos/ToneSettingsControl';
import { useToneSettings } from './demos/useToneSettings';
import { HeaderMenu } from './HeaderMenu';
import { setBackground, useBackground } from './background';
import { setPitchUnits, usePitchUnits } from './pitchUnits';
import { setTheme, THEMES, useTheme } from './theme';

import './demos/demo.css';
import './ControlsMenu.css';

export function ControlsMenu() {
  return (
    <HeaderMenu label="Controls" icon={<FadersIcon />} wide>
      {() => <ControlsPanel />}
    </HeaderMenu>
  );
}

/**
 * The menu's panel. It opens on the overview: the sound switch, and a row
 * summarizing the tone. Choosing that row opens the tone settings in their
 * own view, a little wider so they aren't cramped, with a way back.
 */
export function ControlsPanel({ initialView = 'overview' }: { initialView?: 'overview' | 'tone' }) {
  const tone = useToneSettings();
  const theme = useTheme();
  const hasBackground = useBackground();
  const pitchUnits = usePitchUnits();
  const [view, setView] = useState(initialView);

  function setSound(on: boolean) {
    toneStore().set({ sound: on });
    // Turning it off silences anything still sounding, too.
    if (!on) {
      audioEngine().stopAll();
    }
  }

  if (view === 'tone') {
    return (
      // The demos' look, so the tone settings appear as they do in a demo.
      <div className="demo controls-panel is-tone">
        <button type="button" className="header-menu-item controls-back" onClick={() => setView('overview')}>
          <span aria-hidden="true">‹</span> Controls
        </button>
        <p className="controls-heading">Tone, for every demo and note</p>
        <div className="tone-settings-panel controls-tone">
          <ToneSettingsFields />
        </div>
      </div>
    );
  }

  return (
    <div className="demo controls-panel">
      <div className="controls-row">
        <span className="controls-label" id="controls-sound-label">
          Sound
        </span>
        <div className="demo-segmented demo-segmented-compact" role="group" aria-labelledby="controls-sound-label">
          {[true, false].map((on) => (
            <button key={String(on)} type="button" aria-pressed={tone.sound === on} onClick={() => setSound(on)}>
              {on ? 'On' : 'Off'}
            </button>
          ))}
        </div>
      </div>

      <div className="controls-row">
        <span className="controls-label" id="controls-theme-label">
          Appearance
        </span>
        <div className="demo-segmented demo-segmented-compact" role="group" aria-labelledby="controls-theme-label">
          {THEMES.map(({ value, label }) => (
            <button key={value} type="button" aria-pressed={theme === value} onClick={() => setTheme(value)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="controls-row">
        <span className="controls-label" id="controls-background-label">
          Background
        </span>
        <div className="demo-segmented demo-segmented-compact" role="group" aria-labelledby="controls-background-label">
          {[true, false].map((on) => (
            <button
              key={String(on)}
              type="button"
              aria-pressed={hasBackground === on}
              onClick={() => setBackground(on)}
            >
              {on ? 'On' : 'Off'}
            </button>
          ))}
        </div>
      </div>

      {/* How pitch distances read, in the story and the demos: octaves, or cents for those who know them. */}
      <div className="controls-row">
        <span className="controls-label" id="controls-pitch-units-label">
          Pitch distance
        </span>
        <div
          className="demo-segmented demo-segmented-compact"
          role="group"
          aria-labelledby="controls-pitch-units-label"
        >
          {(['octaves', 'cents'] as const).map((units) => (
            <button key={units} type="button" aria-pressed={pitchUnits === units} onClick={() => setPitchUnits(units)}>
              {units === 'octaves' ? 'Octaves' : 'Cents'}
            </button>
          ))}
        </div>
      </div>

      {/* The tone, summarized; its settings are a step further in. */}
      <button
        type="button"
        className="header-menu-item controls-row controls-open-tone"
        aria-label={`Tone: ${formatBase(tone.baseFrequency)} Hz, ${PROFILE_LABELS[tone.profile]}, ${tone.partials} harmonics`}
        onClick={() => setView('tone')}
      >
        <span className="controls-label">Tone</span>
        <span className="controls-summary" aria-hidden="true">
          {formatBase(tone.baseFrequency)} Hz ›
        </span>
      </button>
    </div>
  );
}

/** Three faders on their tracks, from Lucide's "sliders-horizontal" (ISC). */
function FadersIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <line x1="21" x2="14" y1="4" y2="4" />
      <line x1="10" x2="3" y1="4" y2="4" />
      <line x1="21" x2="12" y1="12" y2="12" />
      <line x1="8" x2="3" y1="12" y2="12" />
      <line x1="21" x2="16" y1="20" y2="20" />
      <line x1="12" x2="3" y1="20" y2="20" />
      <line x1="14" x2="14" y1="2" y2="6" />
      <line x1="8" x2="8" y1="10" y2="14" />
      <line x1="16" x2="16" y1="18" y2="22" />
    </svg>
  );
}
