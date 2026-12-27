/**
 * ToonShooter's sounds: six weapons, distant enemy fire, reloading, blasts,
 * hits, pickups, the gate and the fanfares - all synthesised, no recorded
 * audio.
 *
 * @module
 * @remarks
 * Oscillators and bursts of filtered noise, the same way the other action
 * games of the collection make their noise. A gunshot is mostly noise: a
 * short crack high up and a thump low down. The browser only lets audio start
 * after a click or a key press, so {@link SoundPlayer.resume} is called from
 * the first one.
 */
import type { WeaponId } from "@/games/toon-shooter/engine/types";

/** Everything that makes a sound. */
export type SoundEvent =
  | WeaponId
  | "enemyShot"
  | "reload"
  | "switch"
  | "empty"
  | "explosion"
  | "hitmarker"
  | "kill"
  | "hurt"
  | "pickup"
  | "key"
  | "gate"
  | "alert"
  | "victory"
  | "defeat";

/** A tiny sound player. */
export type SoundPlayer = {
  /**
   * Plays an event's sound, unless muted.
   *
   * @param event - what happened
   * @param loudness - factor on its volume, for far-away sounds
   */
  play(event: SoundEvent, loudness?: number): void;
  /** Turns the sound off or on. */
  setMuted(muted: boolean): void;
  /** Unlocks audio - must be called from a click or key press. */
  resume(): void;
};

/** One tone: wave, start and end pitch in Hz, length in seconds, delay. */
type Tone = readonly [OscillatorType, number, number, number, number];

/** A burst of noise: length in seconds, filter pitch in Hz, delay. */
type Noise = readonly [number, number, number];

/** What one event sounds like, and how loud against the others. */
type Recipe = {
  readonly tones?: readonly Tone[];
  readonly noise?: readonly Noise[];
  readonly gain?: number;
};

/** Overall loudness. */
const MASTER_GAIN = 0.2;

/** Loudness of a noise burst relative to a tone. */
const NOISE_GAIN = 0.9;

/** Fade-out floor - an exponential ramp cannot reach zero. */
const SILENCE = 0.0001;

/** Below this loudness a sound is not worth playing. */
const INAUDIBLE = 0.03;

/* eslint-disable @typescript-eslint/no-magic-numbers -- the recipes: pitches
   in Hz and times in seconds, all made up for this game */
const RECIPES: Readonly<Record<SoundEvent, Recipe>> = {
  pistol: {
    noise: [
      [0.12, 2600, 0],
      [0.18, 500, 0],
    ],
    tones: [["square", 420, 90, 0.08, 0]],
    gain: 0.9,
  },
  smg: {
    noise: [
      [0.07, 3200, 0],
      [0.1, 700, 0],
    ],
    tones: [["square", 300, 100, 0.05, 0]],
    gain: 0.6,
  },
  shotgun: {
    noise: [
      [0.3, 1400, 0],
      [0.4, 260, 0],
    ],
    tones: [["sine", 140, 40, 0.3, 0]],
    gain: 1.3,
  },
  rifle: {
    noise: [
      [0.1, 2200, 0],
      [0.16, 420, 0],
    ],
    tones: [["square", 260, 70, 0.07, 0]],
    gain: 0.85,
  },
  sniper: {
    noise: [
      [0.25, 3000, 0],
      [0.6, 300, 0],
    ],
    tones: [["sine", 200, 50, 0.45, 0]],
    gain: 1.4,
  },
  rocket: {
    noise: [
      [0.5, 900, 0],
      [0.7, 2500, 0.05],
    ],
    tones: [["sawtooth", 160, 420, 0.4, 0]],
    gain: 0.9,
  },
  enemyShot: {
    noise: [
      [0.1, 1800, 0],
      [0.14, 380, 0],
    ],
    gain: 0.55,
  },
  reload: {
    tones: [
      ["square", 1500, 1300, 0.03, 0],
      ["square", 900, 800, 0.04, 0.25],
      ["square", 1700, 1600, 0.03, 0.5],
    ],
    gain: 0.35,
  },
  switch: {
    tones: [["square", 1200, 900, 0.04, 0]],
    noise: [[0.06, 3000, 0]],
    gain: 0.3,
  },
  empty: {
    tones: [["square", 2000, 1900, 0.02, 0]],
    gain: 0.4,
  },
  explosion: {
    noise: [
      [0.9, 180, 0],
      [0.5, 900, 0],
    ],
    tones: [["sine", 90, 30, 0.8, 0]],
    gain: 1.8,
  },
  hitmarker: {
    tones: [["triangle", 1800, 1600, 0.04, 0]],
    gain: 0.35,
  },
  kill: {
    tones: [
      ["triangle", 900, 900, 0.06, 0],
      ["triangle", 1350, 1350, 0.1, 0.06],
    ],
    gain: 0.45,
  },
  hurt: {
    noise: [[0.15, 300, 0]],
    tones: [["sawtooth", 180, 90, 0.15, 0]],
    gain: 0.6,
  },
  pickup: {
    tones: [
      ["triangle", 660, 880, 0.08, 0],
      ["triangle", 990, 1320, 0.12, 0.07],
    ],
    gain: 0.6,
  },
  key: {
    tones: [
      ["sine", 880, 880, 0.1, 0],
      ["sine", 1175, 1175, 0.1, 0.1],
      ["sine", 1568, 1568, 0.25, 0.2],
    ],
    noise: [[0.3, 5000, 0]],
    gain: 0.7,
  },
  gate: {
    tones: [["sawtooth", 70, 50, 1.2, 0]],
    noise: [[1.2, 400, 0]],
    gain: 0.8,
  },
  alert: {
    tones: [
      ["square", 700, 700, 0.07, 0],
      ["square", 950, 950, 0.1, 0.09],
    ],
    gain: 0.25,
  },
  victory: {
    tones: [
      ["square", 523, 523, 0.12, 0],
      ["square", 659, 659, 0.12, 0.13],
      ["square", 784, 784, 0.12, 0.26],
      ["square", 1047, 1047, 0.45, 0.39],
      ["triangle", 523, 523, 0.45, 0.39],
    ],
    gain: 0.8,
  },
  defeat: {
    tones: [
      ["triangle", 440, 415, 0.3, 0],
      ["triangle", 415, 392, 0.3, 0.32],
      ["triangle", 392, 260, 0.7, 0.64],
    ],
  },
};
/* eslint-enable @typescript-eslint/no-magic-numbers */

/**
 * Creates the sound player. Nothing plays until {@link SoundPlayer.resume}.
 *
 * @param muted - whether to start silent
 * @returns the player
 */
export function createSoundPlayer(muted: boolean): SoundPlayer {
  let ctx: AudioContext | null = null;
  let silent = muted;
  let noise: AudioBuffer | null = null;

  const resume = (): void => {
    if (ctx === null && typeof AudioContext !== "undefined") {
      ctx = new AudioContext();
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    void ctx?.resume();
  };

  const play = (event: SoundEvent, loudness = 1): void => {
    const recipe = RECIPES[event];
    if (
      !silent &&
      ctx !== null &&
      ctx.state === "running" &&
      loudness > INAUDIBLE
    ) {
      const now = ctx.currentTime;
      const loud = MASTER_GAIN * (recipe.gain ?? 1) * loudness;
      for (const tone of recipe.tones ?? []) {
        playTone(ctx, tone, now, loud);
      }
      for (const burst of recipe.noise ?? []) {
        if (noise !== null) {
          playNoise(ctx, noise, burst, now, loud);
        }
      }
    }
  };

  return {
    play,
    resume,
    setMuted: (value: boolean) => {
      silent = value;
    },
  };
}

/** One oscillator note with a quick fade. */
function playTone(
  ctx: AudioContext,
  tone: Tone,
  now: number,
  loud: number,
): void {
  const [wave, from, to, length, delay] = tone;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = wave;
  osc.frequency.setValueAtTime(from, now + delay);
  osc.frequency.exponentialRampToValueAtTime(
    Math.max(1, to),
    now + delay + length,
  );
  gain.gain.setValueAtTime(loud, now + delay);
  gain.gain.exponentialRampToValueAtTime(SILENCE, now + delay + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now + delay);
  osc.stop(now + delay + length);
}

/** A filtered burst of noise. */
function playNoise(
  ctx: AudioContext,
  buffer: AudioBuffer,
  noise: Noise,
  now: number,
  loud: number,
): void {
  const [length, pitch, delay] = noise;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  // Start somewhere random in the buffer, so shots in a row differ.
  const offset = Math.random() * Math.max(0, buffer.duration - length);
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = pitch;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(loud * NOISE_GAIN, now + delay);
  gain.gain.exponentialRampToValueAtTime(SILENCE, now + delay + length);
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(now + delay, offset);
  source.stop(now + delay + length);
}
