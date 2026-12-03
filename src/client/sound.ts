const MUTE_STORAGE_KEY = 'velvet-paws:muted';
const MAX_ACTIVE_VOICES = 10;

let audioCtx: AudioContext | null = null;
let masterBus: GainNode | null = null;
let activeVoices = 0;
let mutedState = readInitialMuted();

function readInitialMuted(): boolean {
  try {
    return window.localStorage.getItem(MUTE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function isMuted(): boolean {
  return mutedState;
}

export function toggleMute(): boolean {
  mutedState = !mutedState;
  try {
    window.localStorage.setItem(MUTE_STORAGE_KEY, mutedState ? '1' : '0');
  } catch {
    // Ignore storage privacy restrictions
  }
  if (masterBus && audioCtx) {
    masterBus.gain.setValueAtTime(mutedState ? 0 : 0.88, audioCtx.currentTime);
  }
  return mutedState;
}

function getAudioGraph(): { readonly ctx: AudioContext; readonly out: AudioNode } | null {
  if (mutedState) return null;
  if (typeof window === 'undefined') return null;

  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;

  if (!audioCtx) {
    try {
      audioCtx = new Ctor();
      const compressor = audioCtx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-14, audioCtx.currentTime);
      compressor.knee.setValueAtTime(12, audioCtx.currentTime);
      compressor.ratio.setValueAtTime(6, audioCtx.currentTime);
      compressor.attack.setValueAtTime(0.003, audioCtx.currentTime);
      compressor.release.setValueAtTime(0.18, audioCtx.currentTime);

      masterBus = audioCtx.createGain();
      masterBus.gain.setValueAtTime(mutedState ? 0 : 0.88, audioCtx.currentTime);

      masterBus.connect(compressor);
      compressor.connect(audioCtx.destination);
    } catch {
      return null;
    }
  }

  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => undefined);
  }

  if (!masterBus) return null;
  return { ctx: audioCtx, out: masterBus };
}

/** ±5% organic randomization per Agency Game Audio Engineer foley spec */
function vary(base: number, spread = 0.05): number {
  const offset = (Math.random() * 2 - 1) * spread;
  return base * (1 + offset);
}

function claimVoice(durationSec: number, priority = false): boolean {
  if (activeVoices >= MAX_ACTIVE_VOICES && !priority) {
    return false;
  }
  activeVoices += 1;
  window.setTimeout(() => {
    activeVoices = Math.max(0, activeVoices - 1);
  }, Math.ceil(durationSec * 1000) + 40);
  return true;
}

function createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

/**
 * Soft cushioned velvet paw pad thump (+ silky velvet drape rustle when slipping into a hideout).
 */
export function playPawStep(inHideout = false): void {
  const graph = getAudioGraph();
  if (!graph || !claimVoice(0.22)) return;
  const { ctx, out } = graph;
  const now = ctx.currentTime;

  // Soft velvet sub-pad thump
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(vary(142), now);
  osc.frequency.exponentialRampToValueAtTime(vary(56), now + 0.095);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(vary(0.24), now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

  osc.connect(gain);
  gain.connect(out);
  osc.start(now);
  osc.stop(now + 0.12);

  // Subtle paw brush or rich velvet curtain swoosh
  const noiseDur = inHideout ? 0.19 : 0.065;
  const noise = ctx.createBufferSource();
  noise.buffer = createNoiseBuffer(ctx, noiseDur);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(vary(inHideout ? 1350 : 920), now);
  filter.Q.setValueAtTime(inHideout ? 1.8 : 2.6, now);
  if (inHideout) {
    filter.frequency.exponentialRampToValueAtTime(vary(680), now + noiseDur);
  }

  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.001, now);
  nGain.gain.linearRampToValueAtTime(vary(inHideout ? 0.14 : 0.055), now + 0.018);
  nGain.gain.exponentialRampToValueAtTime(0.001, now + noiseDur);

  noise.connect(filter);
  filter.connect(nGain);
  nGain.connect(out);
  noise.start(now);
  noise.stop(now + noiseDur + 0.01);
}

/**
 * Gentle cat purr murmur + crisp brass pocket-watch double tick.
 */
export function playWait(): void {
  const graph = getAudioGraph();
  if (!graph || !claimVoice(0.26)) return;
  const { ctx, out } = graph;
  const now = ctx.currentTime;

  // Two delicate pocket-watch escapement ticks
  const tickTimes = [0, 0.09];
  for (const offset of tickTimes) {
    const t = now + offset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(vary(offset === 0 ? 1720 : 1440), t);
    osc.frequency.exponentialRampToValueAtTime(760, t + 0.028);

    gain.gain.setValueAtTime(vary(0.11), t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.032);

    osc.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + 0.036);
  }

  // Warm low purr breath
  const purr = ctx.createOscillator();
  const purrGain = ctx.createGain();
  purr.type = 'sine';
  purr.frequency.setValueAtTime(vary(96), now + 0.01);
  purr.frequency.linearRampToValueAtTime(vary(82), now + 0.18);

  purrGain.gain.setValueAtTime(0.001, now);
  purrGain.gain.linearRampToValueAtTime(vary(0.09), now + 0.04);
  purrGain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);

  purr.connect(purrGain);
  purrGain.connect(out);
  purr.start(now);
  purr.stop(now + 0.2);
}

/**
 * Playful pizzicato string pluck + bouncy cartoon yarn boing!
 */
export function playYarnToss(): void {
  const graph = getAudioGraph();
  if (!graph || !claimVoice(0.36)) return;
  const { ctx, out } = graph;
  const now = ctx.currentTime;

  // Pizzicato toss pluck
  const pluck = ctx.createOscillator();
  const pluckGain = ctx.createGain();
  pluck.type = 'triangle';
  pluck.frequency.setValueAtTime(vary(330), now);
  pluck.frequency.exponentialRampToValueAtTime(vary(540), now + 0.08);

  pluckGain.gain.setValueAtTime(vary(0.22), now);
  pluckGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

  pluck.connect(pluckGain);
  pluckGain.connect(out);
  pluck.start(now);
  pluck.stop(now + 0.13);

  // Soft landing boing
  const boing = ctx.createOscillator();
  const boingGain = ctx.createGain();
  boing.type = 'sine';
  boing.frequency.setValueAtTime(vary(240), now + 0.09);
  boing.frequency.exponentialRampToValueAtTime(vary(475), now + 0.21);
  boing.frequency.exponentialRampToValueAtTime(vary(360), now + 0.31);

  boingGain.gain.setValueAtTime(0.001, now + 0.09);
  boingGain.gain.linearRampToValueAtTime(vary(0.2), now + 0.115);
  boingGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

  boing.connect(boingGain);
  boingGain.connect(out);
  boing.start(now + 0.09);
  boing.stop(now + 0.33);
}

/**
 * Crisp ceramic Ming porcelain vase shatter + comic low thump!
 */
export function playVaseSmash(): void {
  const graph = getAudioGraph();
  if (!graph || !claimVoice(0.45, true)) return;
  const { ctx, out } = graph;
  const now = ctx.currentTime;

  // Comic low floor thump
  const thump = ctx.createOscillator();
  const thumpGain = ctx.createGain();
  thump.type = 'sine';
  thump.frequency.setValueAtTime(vary(155), now);
  thump.frequency.exponentialRampToValueAtTime(48, now + 0.15);

  thumpGain.gain.setValueAtTime(vary(0.32), now);
  thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
  thump.connect(thumpGain);
  thumpGain.connect(out);
  thump.start(now);
  thump.stop(now + 0.18);

  // High porcelain shard clinks
  const shardFreqs = [1890, 2460, 3180, 4120, 2760];
  shardFreqs.forEach((freq, idx) => {
    const t = now + idx * 0.024;
    const shard = ctx.createOscillator();
    const sGain = ctx.createGain();
    shard.type = idx % 2 === 0 ? 'sine' : 'triangle';
    shard.frequency.setValueAtTime(vary(freq), t);
    shard.frequency.exponentialRampToValueAtTime(vary(freq * 0.84), t + 0.12);

    sGain.gain.setValueAtTime(vary(0.14 - idx * 0.015), t);
    sGain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

    shard.connect(sGain);
    sGain.connect(out);
    shard.start(t);
    shard.stop(t + 0.15);
  });

  // Ceramic scatter burst
  const crash = ctx.createBufferSource();
  crash.buffer = createNoiseBuffer(ctx, 0.24);
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.setValueAtTime(vary(2400), now);

  const cGain = ctx.createGain();
  cGain.gain.setValueAtTime(vary(0.22), now);
  cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);

  crash.connect(hp);
  hp.connect(cGain);
  cGain.connect(out);
  crash.start(now);
  crash.stop(now + 0.24);
}

/**
 * Heavy brass pressure-plate latch click + subtle laser power hum up/down.
 */
export function playPlateClick(lasersOn: boolean): void {
  const graph = getAudioGraph();
  if (!graph || !claimVoice(0.3)) return;
  const { ctx, out } = graph;
  const now = ctx.currentTime;

  // Brass mechanical latch click
  const latch = ctx.createOscillator();
  const lGain = ctx.createGain();
  latch.type = 'square';
  latch.frequency.setValueAtTime(vary(680), now);
  latch.frequency.exponentialRampToValueAtTime(220, now + 0.045);

  lGain.gain.setValueAtTime(vary(0.16), now);
  lGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
  latch.connect(lGain);
  lGain.connect(out);
  latch.start(now);
  latch.stop(now + 0.055);

  // Subtle power-up / power-down hum
  const hum = ctx.createOscillator();
  const hGain = ctx.createGain();
  hum.type = 'sawtooth';
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(950, now);

  const startHz = lasersOn ? 180 : 420;
  const endHz = lasersOn ? 440 : 145;
  hum.frequency.setValueAtTime(vary(startHz), now + 0.03);
  hum.frequency.exponentialRampToValueAtTime(vary(endHz), now + 0.24);

  hGain.gain.setValueAtTime(0.001, now + 0.03);
  hGain.gain.linearRampToValueAtTime(vary(0.11), now + 0.06);
  hGain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

  hum.connect(filter);
  filter.connect(hGain);
  hGain.connect(out);
  hum.start(now + 0.03);
  hum.stop(now + 0.26);
}

/**
 * Inquisitive double bassoon/woodwind staccato pluck ("?").
 */
export function playGuardAlert(): void {
  const graph = getAudioGraph();
  if (!graph || !claimVoice(0.28)) return;
  const { ctx, out } = graph;
  const now = ctx.currentTime;

  const notes = [
    { hz: 196, start: 0.04, dur: 0.085 },
    { hz: 261.6, start: 0.135, dur: 0.11 },
  ];

  for (const n of notes) {
    const t = now + n.start;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(vary(n.hz), t);
    if (n.start > 0.1) {
      osc.frequency.exponentialRampToValueAtTime(vary(n.hz * 1.12), t + n.dur);
    }

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(vary(580), t);
    filter.Q.setValueAtTime(2.4, t);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vary(0.22), t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t + n.dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + n.dur + 0.01);
  }
}

/**
 * Hilarious cartoon hollow woodblock BONK + sparkling dizzy-star arpeggio!
 */
export function playGuardBonk(): void {
  const graph = getAudioGraph();
  if (!graph || !claimVoice(0.5, true)) return;
  const { ctx, out } = graph;
  const now = ctx.currentTime;

  // Hollow cartoon woodblock bonk
  const bonk = ctx.createOscillator();
  const bonkGain = ctx.createGain();
  bonk.type = 'sine';
  bonk.frequency.setValueAtTime(vary(520), now);
  bonk.frequency.exponentialRampToValueAtTime(vary(285), now + 0.045);
  bonk.frequency.exponentialRampToValueAtTime(vary(390), now + 0.095);

  bonkGain.gain.setValueAtTime(vary(0.36), now);
  bonkGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

  bonk.connect(bonkGain);
  bonkGain.connect(out);
  bonk.start(now);
  bonk.stop(now + 0.13);

  // Sparkling dizzy-star arpeggio
  const stars = [659.25, 783.99, 987.77, 1318.5];
  stars.forEach((hz, idx) => {
    const t = now + 0.09 + idx * 0.055;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(vary(hz), t);

    gain.gain.setValueAtTime(vary(0.15), t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);

    osc.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + 0.16);
  });
}

/**
 * Sparkling music-box / diamond chime when snatching the Relic or Golden Anchovy!
 */
export function playLoot(isRelic: boolean): void {
  const graph = getAudioGraph();
  if (!graph || !claimVoice(0.55, true)) return;
  const { ctx, out } = graph;
  const now = ctx.currentTime;

  const notes = isRelic
    ? [587.33, 739.99, 880, 1174.66, 1479.98]
    : [659.25, 880, 1046.5];

  notes.forEach((hz, idx) => {
    const t = now + idx * 0.052;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(vary(hz, 0.02), t);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(vary(hz * 2, 0.02), t);

    const oGain = ctx.createGain();
    oGain.gain.setValueAtTime(0.25, t);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vary(isRelic ? 0.2 : 0.16), t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

    osc.connect(gain);
    overtone.connect(oGain);
    oGain.connect(gain);
    gain.connect(out);

    osc.start(t);
    overtone.start(t);
    osc.stop(t + 0.3);
    overtone.stop(t + 0.3);
  });
}

/**
 * Dramatic French gendarme police whistle trill + low upright-bass sting!
 */
export function playBusted(): void {
  const graph = getAudioGraph();
  if (!graph || !claimVoice(0.65, true)) return;
  const { ctx, out } = graph;
  const now = ctx.currentTime;

  // Modulated brass whistle pea-trill
  const whistle = ctx.createOscillator();
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  const wGain = ctx.createGain();

  whistle.type = 'triangle';
  whistle.frequency.setValueAtTime(vary(2480, 0.03), now);
  whistle.frequency.linearRampToValueAtTime(vary(2260, 0.03), now + 0.34);

  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(34, now);
  lfoGain.gain.setValueAtTime(115, now);

  wGain.gain.setValueAtTime(0.001, now);
  wGain.gain.linearRampToValueAtTime(vary(0.22), now + 0.02);
  wGain.gain.setValueAtTime(vary(0.2), now + 0.26);
  wGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

  lfo.connect(lfoGain);
  lfoGain.connect(whistle.frequency);
  whistle.connect(wGain);
  wGain.connect(out);

  lfo.start(now);
  whistle.start(now);
  lfo.stop(now + 0.39);
  whistle.stop(now + 0.39);

  // Low upright-bass minor-second sting
  const bassNotes = [110, 103.83];
  bassNotes.forEach((hz, idx) => {
    const t = now + 0.06 + idx * 0.14;
    const bass = ctx.createOscillator();
    const bGain = ctx.createGain();
    bass.type = 'triangle';
    bass.frequency.setValueAtTime(vary(hz, 0.02), t);

    bGain.gain.setValueAtTime(vary(0.28), t);
    bGain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);

    bass.connect(bGain);
    bGain.connect(out);
    bass.start(t);
    bass.stop(t + 0.34);
  });
}

/**
 * Jazzy vibraphone + walking upright-bass heist getaway chord!
 */
export function playEscape(badgeCount: number): void {
  const graph = getAudioGraph();
  if (!graph || !claimVoice(1.2, true)) return;
  const { ctx, out } = graph;
  const now = ctx.currentTime;

  // Walking upright bass 3-note turnaround into root
  const bassLine = [
    { hz: 130.81, t: 0, dur: 0.14 }, // C3
    { hz: 146.83, t: 0.11, dur: 0.14 }, // D3
    { hz: 164.81, t: 0.22, dur: 0.14 }, // E3
    { hz: 196.0, t: 0.33, dur: 0.55 }, // G3
  ];
  for (const b of bassLine) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(vary(b.hz, 0.015), now + b.t);

    gain.gain.setValueAtTime(vary(0.24), now + b.t);
    gain.gain.exponentialRampToValueAtTime(0.001, now + b.t + b.dur);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now + b.t);
    osc.stop(now + b.t + b.dur + 0.02);
  }

  // Cool jazz vibraphone G6/9 chord (+ extra top sparkle for 2+ badges!)
  const chord =
    badgeCount >= 2
      ? [392.0, 493.88, 587.33, 659.25, 880.0, 1174.66]
      : [392.0, 493.88, 587.33, 659.25, 880.0];

  chord.forEach((hz, idx) => {
    const t = now + 0.32 + idx * 0.045;
    const vibe = ctx.createOscillator();
    const trem = ctx.createOscillator();
    const tremGain = ctx.createGain();
    const vGain = ctx.createGain();

    vibe.type = 'sine';
    vibe.frequency.setValueAtTime(vary(hz, 0.012), t);

    // Classic vibraphone motor tremolo
    trem.type = 'sine';
    trem.frequency.setValueAtTime(6.2, t);
    tremGain.gain.setValueAtTime(0.035, t);

    vGain.gain.setValueAtTime(0.001, t);
    vGain.gain.linearRampToValueAtTime(vary(0.16), t + 0.016);
    vGain.gain.exponentialRampToValueAtTime(0.001, t + 0.78);

    trem.connect(tremGain);
    tremGain.connect(vGain.gain);
    vibe.connect(vGain);
    vGain.connect(out);

    trem.start(t);
    vibe.start(t);
    trem.stop(t + 0.8);
    vibe.stop(t + 0.8);
  });
}

/**
 * Crisp clockwork rewind click when undoing a turn.
 */
export function playRewind(): void {
  const graph = getAudioGraph();
  if (!graph || !claimVoice(0.18)) return;
  const { ctx, out } = graph;
  const now = ctx.currentTime;

  const freqs = [880, 660];
  freqs.forEach((hz, idx) => {
    const t = now + idx * 0.045;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(vary(hz), t);
    gain.gain.setValueAtTime(vary(0.12), t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    osc.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + 0.07);
  });
}
