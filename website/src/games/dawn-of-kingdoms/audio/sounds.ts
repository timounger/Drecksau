/**
 * All sound, made in the browser with WebAudio: work and battle sounds,
 * short unit acknowledgements as a wordless babble, the ambience of
 * wind, birds, water and smithy, and music that is calm while building
 * and drums up in battle. No sound files at all.
 *
 * @module
 */

/** The sounds the game can make. */
export type SoundKind =
  | "chop"
  | "hammer"
  | "sword"
  | "arrow"
  | "impact"
  | "collapse"
  | "trained"
  | "researched"
  | "age"
  | "alarm"
  | "refuse"
  | "click"
  | "victory"
  | "defeat"
  | "relic";

/** The sound system. */
export type Audio = {
  /** Starts sound after a user gesture. */
  readonly resume: () => void;
  /**
   * Sets the volumes.
   *
   * @param effects - effects and voices, 0 to 1
   * @param music - music and ambience, 0 to 1
   */
  readonly setVolume: (effects: number, music: number) => void;
  /**
   * Plays a sound.
   *
   * @param kind - which
   * @param pan - left -1 to right 1
   * @param gain - loudness 0 to 1 (distance)
   */
  readonly play: (kind: SoundKind, pan?: number, gain?: number) => void;
  /**
   * A unit answers an order.
   *
   * @param voice - pitch class: 0 villager, 1 soldier, 2 rider, 3 monk
   */
  readonly ack: (voice: number) => void;
  /**
   * Moves music and ambience on.
   *
   * @param battle - 0 calm to 1 heavy fighting
   * @param water - 0 to 1, water in view
   * @param smithy - true when a smithy is in view
   */
  readonly tick: (battle: number, water: number, smithy: boolean) => void;
  readonly dispose: () => void;
};

/* eslint-disable @typescript-eslint/no-magic-numbers -- sound design:
   frequencies, envelopes, filter settings and the music's scales */

/** Notes of the calm and the battle scale, in semitones above the root. */
const CALM_SCALE = [0, 2, 3, 5, 7, 9, 10, 12];
const BATTLE_SCALE = [0, 1, 3, 5, 7, 8, 10, 12];

/** Root note of the music, Hz. */
const ROOT = 146.83;

/**
 * Creates the sound system (silent where WebAudio is missing).
 *
 * @returns the system
 */
export function createAudio(): Audio {
  const Ctor: typeof AudioContext | undefined =
    typeof window === "undefined"
      ? undefined
      : (window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext);
  let audio: Audio;
  if (Ctor === undefined) {
    audio = {
      resume: () => undefined,
      setVolume: () => undefined,
      play: () => undefined,
      ack: () => undefined,
      tick: () => undefined,
      dispose: () => undefined,
    };
  } else {
    audio = makeAudio(new Ctor());
  }
  return audio;
}

/**
 * The system on a real audio context.
 *
 * @param ctx - the context
 * @returns the system
 */
function makeAudio(ctx: AudioContext): Audio {
  const master = ctx.createGain();
  master.connect(ctx.destination);
  const fx = ctx.createGain();
  fx.gain.value = 0.6;
  fx.connect(master);
  const musicBus = ctx.createGain();
  musicBus.gain.value = 0.35;
  musicBus.connect(master);
  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const channel = noise.getChannelData(0);
  for (let i = 0; i < channel.length; i += 1) {
    channel[i] = Math.random() * 2 - 1;
  }
  // Wind: endless filtered noise.
  const wind = ctx.createBufferSource();
  wind.buffer = noise;
  wind.loop = true;
  const windFilter = ctx.createBiquadFilter();
  windFilter.type = "lowpass";
  windFilter.frequency.value = 420;
  const windGain = ctx.createGain();
  windGain.gain.value = 0.05;
  wind.connect(windFilter).connect(windGain).connect(musicBus);
  const water = ctx.createBufferSource();
  water.buffer = noise;
  water.loop = true;
  water.playbackRate.value = 0.7;
  const waterFilter = ctx.createBiquadFilter();
  waterFilter.type = "bandpass";
  waterFilter.frequency.value = 650;
  waterFilter.Q.value = 0.6;
  const waterGain = ctx.createGain();
  waterGain.gain.value = 0;
  water.connect(waterFilter).connect(waterGain).connect(musicBus);
  let started = false;
  let nextNote = 0;
  let nextBird = 0;
  let nextClink = 0;
  let step = 0;
  let mood = 0;
  const lastPlayed = new Map<SoundKind, number>();

  /** A burst of filtered noise. */
  const burst = (
    duration: number,
    type: BiquadFilterType,
    freq: number,
    gain: number,
    pan: number,
    sweep = 0,
  ) => {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    const now = ctx.currentTime;
    if (sweep !== 0) {
      filter.frequency.setValueAtTime(freq, now);
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(40, freq + sweep),
        now + duration,
      );
    }
    const env = ctx.createGain();
    env.gain.setValueAtTime(gain, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + duration);
    const panner = ctx.createStereoPanner();
    panner.pan.value = pan;
    source.connect(filter).connect(env).connect(panner).connect(fx);
    source.start(now, Math.random());
    source.stop(now + duration + 0.05);
  };

  /** A plucked or sung tone. */
  const tone = (
    freq: number,
    duration: number,
    gain: number,
    type: OscillatorType,
    bus: AudioNode,
    delay = 0,
    pan = 0,
    bend = 0,
  ) => {
    const osc = ctx.createOscillator();
    osc.type = type;
    const now = ctx.currentTime + delay;
    osc.frequency.setValueAtTime(freq, now);
    if (bend !== 0) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, freq + bend),
        now + duration,
      );
    }
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(gain, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    const panner = ctx.createStereoPanner();
    panner.pan.value = pan;
    osc.connect(env).connect(panner).connect(bus);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  };

  return {
    resume: () => {
      if (ctx.state === "suspended") {
        void ctx.resume();
      }
      if (!started) {
        started = true;
        wind.start();
        water.start();
      }
    },
    setVolume: (effects, music) => {
      fx.gain.value = effects * 0.8;
      musicBus.gain.value = music * 0.5;
    },
    play: (kind, pan = 0, gain = 1) => {
      const now = ctx.currentTime;
      // The same sound at most a few times per second.
      const last = lastPlayed.get(kind) ?? -1;
      if (started && now - last > 0.06) {
        lastPlayed.set(kind, now);
        const g = Math.max(0, Math.min(1, gain));
        switch (kind) {
          case "chop":
            burst(0.08, "bandpass", 900, 0.5 * g, pan);
            tone(180, 0.08, 0.2 * g, "triangle", fx, 0, pan, -60);
            break;
          case "hammer":
            tone(1400, 0.12, 0.18 * g, "square", fx, 0, pan, -200);
            burst(0.05, "highpass", 2500, 0.3 * g, pan);
            break;
          case "sword":
            burst(0.12, "highpass", 3000, 0.35 * g, pan);
            tone(
              2200 + Math.random() * 600,
              0.25,
              0.08 * g,
              "sine",
              fx,
              0,
              pan,
            );
            break;
          case "arrow":
            burst(0.25, "bandpass", 2500, 0.25 * g, pan, -1800);
            break;
          case "impact":
            tone(90, 0.35, 0.5 * g, "sine", fx, 0, pan, -40);
            burst(0.3, "lowpass", 500, 0.5 * g, pan);
            break;
          case "collapse":
            burst(1.4, "lowpass", 700, 0.8 * g, pan, -500);
            tone(55, 1, 0.4 * g, "sawtooth", fx, 0, pan, -20);
            break;
          case "trained":
            tone(660, 0.18, 0.15, "triangle", fx);
            tone(880, 0.25, 0.15, "triangle", fx, 0.12);
            break;
          case "researched":
            [523, 659, 784, 1046].forEach((f, k) =>
              tone(f, 0.3, 0.12, "sine", fx, k * 0.09),
            );
            break;
          case "age":
            [0, 4, 7, 12].forEach((s, k) =>
              tone(
                ROOT * 2 * 2 ** (s / 12),
                0.9,
                0.12,
                "sawtooth",
                fx,
                k * 0.18,
              ),
            );
            break;
          case "alarm":
            tone(ROOT, 0.7, 0.25, "sawtooth", fx);
            tone(ROOT * 1.19, 0.9, 0.25, "sawtooth", fx, 0.55);
            break;
          case "refuse":
            tone(120, 0.18, 0.2, "square", fx, 0, 0, -30);
            break;
          case "click":
            tone(1200, 0.04, 0.08, "sine", fx);
            break;
          case "relic":
            [784, 988, 1175].forEach((f, k) =>
              tone(f, 0.6, 0.1, "sine", fx, k * 0.15),
            );
            break;
          case "victory":
            [0, 4, 7, 12, 16].forEach((s, k) =>
              tone(
                ROOT * 2 * 2 ** (s / 12),
                1.2,
                0.14,
                "triangle",
                fx,
                k * 0.22,
              ),
            );
            break;
          case "defeat":
            [12, 10, 7, 3, 0].forEach((s, k) =>
              tone(ROOT * 2 ** (s / 12), 1.2, 0.14, "sawtooth", fx, k * 0.3),
            );
            break;
        }
      }
    },
    ack: (voice) => {
      if (started) {
        // A short wordless babble: a few blips around the unit's pitch.
        const base = [330, 180, 210, 260][voice] ?? 220;
        const syllables = 2 + Math.floor(Math.random() * 3);
        for (let k = 0; k < syllables; k += 1) {
          const f = base * (0.85 + Math.random() * 0.4);
          tone(
            f,
            0.08,
            0.1,
            "triangle",
            fx,
            k * 0.075,
            0,
            (Math.random() - 0.5) * 80,
          );
          tone(f * 2.5, 0.06, 0.03, "sine", fx, k * 0.075);
        }
      }
    },
    tick: (battle, waterShare, smithy) => {
      if (started) {
        const now = ctx.currentTime;
        mood += (battle - mood) * 0.05;
        waterGain.gain.setTargetAtTime(waterShare * 0.06, now, 0.5);
        windGain.gain.setTargetAtTime(0.03 + (1 - mood) * 0.03, now, 0.5);
        if (now >= nextBird && mood < 0.4) {
          nextBird = now + 2 + Math.random() * 6;
          const f = 2200 + Math.random() * 1600;
          for (let k = 0; k < 2 + Math.floor(Math.random() * 3); k += 1) {
            tone(
              f,
              0.09,
              0.025,
              "sine",
              musicBus,
              k * 0.12,
              Math.random() * 2 - 1,
              600,
            );
          }
        }
        if (smithy && now >= nextClink) {
          nextClink = now + 1.5 + Math.random() * 3;
          tone(1800, 0.25, 0.03, "triangle", musicBus, 0, 0.4);
        }
        // Music: a plucked line, faster and minor with drums in battle.
        const beat = mood > 0.35 ? 0.22 : 0.5;
        if (nextNote < now) {
          nextNote = now + 0.05;
        }
        while (nextNote < now + 0.3) {
          const delay = nextNote - now;
          const scale = mood > 0.35 ? BATTLE_SCALE : CALM_SCALE;
          const degree =
            scale[(step * 3 + Math.floor(step / 4) * 2) % scale.length];
          if (step % 2 === 0 || mood > 0.35) {
            tone(
              ROOT * 2 ** (degree / 12) * (step % 8 === 0 ? 1 : 2),
              beat * 2.2,
              0.06,
              "triangle",
              musicBus,
              delay,
            );
          }
          if (step % 8 === 0) {
            tone(ROOT / 2, beat * 8, 0.05, "sawtooth", musicBus, delay);
          }
          if (mood > 0.35 && step % 2 === 0) {
            tone(70, 0.18, 0.18, "sine", musicBus, delay, 0, -30);
          }
          step += 1;
          nextNote += beat;
        }
      }
    },
    dispose: () => {
      void ctx.close();
    },
  };
}

/* eslint-enable @typescript-eslint/no-magic-numbers */
