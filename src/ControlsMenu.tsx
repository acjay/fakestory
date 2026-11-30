/**
 * The controls menu in the site header: sound on or off, and the tone every
 * demo and note in the story plays with (base tone and timbre). In the story
 * these replace the ♪ button each demo has on its own page. Changes apply
 * everywhere at once, and are remembered in the browser (see
 * audio/toneSettings.ts).
 */

import { audioEngine } from './audio/engine';
import { toneStore } from './audio/toneSettings';
import { ToneSettingsFields } from './demos/ToneSettingsControl';
import { useToneSettings } from './demos/useToneSettings';
import { HeaderMenu } from './HeaderMenu';

import './demos/demo.css';

export function ControlsMenu() {
  return (
    <HeaderMenu label="Controls" icon={<FadersIcon />} wide>
      {() => <ControlsPanel />}
    </HeaderMenu>
  );
}

/** The menu's panel: the sound switch, then the tone settings. */
export function ControlsPanel() {
  const tone = useToneSettings();

  function setSound(on: boolean) {
    toneStore().set({ sound: on });
    // Turning it off silences anything still sounding, too.
    if (!on) {
      audioEngine().stopAll();
    }
  }

  return (
    // The demos' look, so the tone settings appear as they do in a demo.
    <div className="demo controls-panel">
      <div className="controls-row">
        <span className="controls-label" id="controls-sound-label">
          Sound
        </span>
        <button
          type="button"
          role="switch"
          className="controls-switch"
          aria-checked={tone.sound}
          aria-labelledby="controls-sound-label"
          onClick={() => setSound(!tone.sound)}
        >
          {tone.sound ? 'On' : 'Off'}
        </button>
      </div>

      <p className="controls-heading">Tone, for every demo and note</p>
      <div className="tone-settings-panel controls-tone">
        <ToneSettingsFields />
      </div>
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
