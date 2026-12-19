<template>
  <div class="settings-controls">
    <!-- on/off switches (the home page's welcome popup and Options > Config) -->
    <div v-for="option in SWITCHES" :key="option.key" class="setting">
      <span :id="`${id}-${option.key}`" class="setting-label">{{ option.label }}</span>
      <button
        type="button"
        role="switch"
        class="switch"
        :aria-checked="settings[option.key]"
        :aria-labelledby="`${id}-${option.key}`"
        @click="toggle(option.key)"
      >
        <span class="switch-knob"></span>
        <span class="switch-text" aria-hidden="true">{{ settings[option.key] ? 'ON' : 'OFF' }}</span>
      </button>
    </div>

    <!-- Config only: 90s stereo style volume ramps, one bar per step. The
         effects one blips on release to preview it; the music one changes
         the playing song live (pages with one). -->
    <template v-if="volume">
      <div v-for="slider in SLIDERS" :key="slider.key" class="setting">
        <!-- short on screen; screen readers still hear "Music volume", apart from the switch -->
        <label :for="`${id}-${slider.key}`" class="setting-label"
          >{{ slider.label }}<span class="visually-hidden"> volume</span></label
        >
        <div class="volume" :class="{ off: !settings[slider.switch] }">
          <div class="volume-slider" :style="{ '--fill': `${settings[slider.key]}%` }">
            <div class="volume-ramp" aria-hidden="true"></div>
            <input
              :id="`${id}-${slider.key}`"
              v-model.number="settings[slider.key]"
              type="range"
              min="0"
              max="100"
              step="10"
              :disabled="!settings[slider.switch]"
              @change="slider.key === 'sfxVolume' && playSfx('option')"
            />
          </div>
          <span class="volume-value" aria-hidden="true">{{ settings[slider.key] }}</span>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
  import { useId } from 'vue';
  import { settings } from '../../state/settings';
  import { playSfx } from '../../state/sfx';

  defineProps<{ /** show the volume slider */ volume?: boolean }>();

  const id = useId();

  type Switch = 'sound' | 'music' | 'animations' | 'saveTrophies';
  const SWITCHES: { key: Switch; label: string }[] = [
    { key: 'music', label: 'Music' },
    { key: 'sound', label: 'Sound effects' },
    { key: 'animations', label: 'Animations' },
    { key: 'saveTrophies', label: 'Save trophies' }
  ];

  const SLIDERS: { key: 'musicVolume' | 'sfxVolume'; switch: 'music' | 'sound'; label: string }[] = [
    { key: 'musicVolume', switch: 'music', label: 'Music' },
    { key: 'sfxVolume', switch: 'sound', label: 'Effects' }
  ];

  const toggle = (key: Switch) => {
    settings.value[key] = !settings.value[key];
    playSfx('option'); // silent when sound has just been turned off
  };
</script>

<style scoped>
  .settings-controls {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .setting {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem 1rem;
  }

  .setting-label {
    font: 12px/1.4 'Press Start 2P', monospace;
    text-transform: uppercase;
    color: #fff;
  }

  /* a chrome slot with a sliding gold (on) or dark (off) block */
  .switch {
    position: relative;
    flex: none;
    width: 5.5rem;
    height: 2rem;
    padding: 3px;
    border: 0;
    background: linear-gradient(90deg, #81849d, #9ca1be 30%, #3b404b 60%, #8b90ad);
    cursor: pointer;
  }

  .switch::before {
    content: '';
    position: absolute;
    inset: 3px;
    background: #000119;
  }

  .switch-knob {
    position: absolute;
    top: 6px;
    bottom: 6px;
    left: 6px;
    width: calc(50% - 6px);
    background: #3b404b;
    transition:
      translate 0.15s ease-out,
      background 0.15s;
  }

  .switch[aria-checked='true'] .switch-knob {
    translate: 100% 0;
    background: linear-gradient(#fef187, #f1d22f 45%, #e39d03 55%, #b88600);
  }

  .switch-text {
    position: absolute;
    top: 50%;
    right: 50%;
    translate: 50% -50%;
    width: 50%;
    font: 10px/1 'Press Start 2P', monospace;
    text-align: center;
    color: #7f93b8;
  }

  .switch[aria-checked='true'] .switch-text {
    right: 100%;
    translate: 100% -50%;
    color: #fef187;
  }

  .switch:focus-visible {
    outline: 2px solid #ffcc00;
    outline-offset: 3px;
  }

  .volume {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }

  .volume-value {
    min-width: 3ch;
    font: 10px/1 'Press Start 2P', monospace;
    text-align: right;
    color: #fef187;
  }

  /* The ramp: a wedge rising left to right, gold up to the value and dark
     after it, cut into ten bars. The real range input sits on top with an
     invisible track, so only its red grip shows. */
  .volume-slider {
    position: relative;
    width: 11rem;
    height: 24px;
  }

  .volume-ramp {
    position: absolute;
    inset: 0 0 4px;
    background:
      repeating-linear-gradient(90deg, transparent 0 calc(10% - 3px), #000119 calc(10% - 3px) 10%),
      linear-gradient(90deg, #f1d22f var(--fill), #2a3150 var(--fill));
    clip-path: polygon(0 100%, 100% 0, 100% 100%);
  }

  input[type='range'] {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    background: none;
    appearance: none;
    cursor: pointer;
  }

  input[type='range']::-webkit-slider-runnable-track {
    height: 100%;
    background: none;
  }

  input[type='range']::-moz-range-track {
    background: none;
  }

  input[type='range']::-webkit-slider-thumb {
    width: 10px;
    height: 24px;
    background: linear-gradient(90deg, #ff6b6b, #e3141f 40%, #940001 75%, #5c0001);
    box-shadow: 0 0 0 1px #000119;
    appearance: none;
  }

  input[type='range']::-moz-range-thumb {
    width: 10px;
    height: 24px;
    border: 0;
    border-radius: 0;
    background: linear-gradient(90deg, #ff6b6b, #e3141f 40%, #940001 75%, #5c0001);
    box-shadow: 0 0 0 1px #000119;
  }

  .volume.off {
    opacity: 0.4;
  }

  input[type='range']:disabled {
    cursor: not-allowed;
  }

  input[type='range']:focus-visible {
    outline: 2px solid #ffcc00;
    outline-offset: 3px;
  }

  @media (max-width: 767px) {
    .setting-label {
      font-size: 10px;
    }

    .volume-slider {
      width: 8rem;
    }
  }
</style>
