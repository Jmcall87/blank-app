let ctx: AudioContext | null = null;
let master: GainNode | null = null;
const loops = new Map<string, () => void>();
let bellTimer: number | null = null;

function ac(): AudioContext {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function out(): GainNode {
  ac();
  return master!;
}

let noiseBuffer: AudioBuffer | null = null;
function noise(): AudioBuffer {
  const c = ac();
  if (!noiseBuffer) {
    noiseBuffer = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let brown = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      brown = (brown + 0.02 * white) / 1.02;
      data[i] = brown * 3.2 + white * 0.25;
    }
  }
  return noiseBuffer;
}

export function strike(params: { kind?: string; baseFreq?: number; decay?: number; partials?: number }) {
  const c = ac();
  const base = params.baseFreq ?? 220;
  const kind = params.kind ?? "bell";
  const decay = params.decay ?? (kind === "gong" ? 12 : kind === "bowl" ? 9 : 5);
  const count = Math.min(8, params.partials ?? (kind === "bowl" ? 6 : 4));
  const ratios =
    kind === "bowl"
      ? [1, 2.71, 4.84, 7.62, 10.9, 14.3]
      : kind === "gong"
        ? [1, 1.48, 2.19, 3.41, 4.72, 6.2]
        : [1, 2.76, 5.4, 8.93];
  const gains = [1, 0.55, 0.34, 0.22, 0.15, 0.09];
  for (let i = 0; i < Math.min(count, ratios.length); i++) {
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = "sine";
    osc.frequency.value = base * ratios[i] * (1 + (Math.random() - 0.5) * 0.004);
    const peak = 0.28 * gains[i];
    g.gain.setValueAtTime(0, c.currentTime);
    g.gain.linearRampToValueAtTime(peak, c.currentTime + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + decay);
    osc.connect(g).connect(out());
    osc.start();
    osc.stop(c.currentTime + decay + 0.1);
  }
}

function startNoiseLoop(
  id: string,
  setup: (src: AudioBufferSourceNode, c: AudioContext) => { stop(): void }
) {
  stopLoop(id);
  const c = ac();
  const src = c.createBufferSource();
  src.buffer = noise();
  src.loop = true;
  const handle = setup(src, c);
  src.start();
  loops.set(id, () => {
    try {
      handle.stop();
      src.stop();
    } catch {}
  });
}

export function startSound(id: string, synth: any): void {
  if (!synth?.kind) return;
  const kind = synth.kind as string;
  if (["bowl", "bell", "gong"].includes(kind)) {
    strike(synth);
    return;
  }
  if (kind === "rain") {
    startNoiseLoop(id, (src, c) => {
      const f = c.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = 1400 + (synth.intensity ?? 0.4) * 2600;
      f.Q.value = 0.45;
      const g = c.createGain();
      g.gain.value = 0.16 + (synth.intensity ?? 0.4) * 0.2;
      src.connect(f).connect(g).connect(out());
      return { stop() { g.gain.linearRampToValueAtTime(0, c.currentTime + 0.6); } };
    });
  } else if (kind === "ocean") {
    startNoiseLoop(id, (src, c) => {
      const lp = c.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 520;
      const g = c.createGain();
      g.gain.value = 0.05;
      const lfo = c.createOscillator();
      const lfoGain = c.createGain();
      lfo.frequency.value = 1 / (synth.period ?? 11);
      lfoGain.gain.value = 0.13;
      lfo.connect(lfoGain).connect(g.gain);
      src.connect(lp).connect(g).connect(out());
      lfo.start();
      g.gain.linearRampToValueAtTime(0.18, c.currentTime + 3);
      return { stop() { lfo.stop(); g.gain.linearRampToValueAtTime(0, c.currentTime + 0.8); } };
    });
  } else if (kind === "stream") {
    startNoiseLoop(id, (src, c) => {
      const bp = c.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 3200;
      bp.Q.value = 0.7;
      const wob = c.createOscillator();
      const wobGain = c.createGain();
      wob.frequency.value = 3.1;
      wobGain.gain.value = 900;
      wob.connect(wobGain).connect(bp.frequency);
      const g = c.createGain();
      g.gain.value = 0.11;
      src.connect(bp).connect(g).connect(out());
      wob.start();
      return { stop() { wob.stop(); g.gain.linearRampToValueAtTime(0, c.currentTime + 0.5); } };
    });
  } else if (kind === "wind") {
    startNoiseLoop(id, (src, c) => {
      const lp = c.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 380;
      const drift = c.createOscillator();
      const driftGain = c.createGain();
      drift.frequency.value = 0.07;
      driftGain.gain.value = 240;
      drift.connect(driftGain).connect(lp.frequency);
      const g = c.createGain();
      g.gain.value = 0.1 + (synth.intensity ?? 0.5) * 0.12;
      src.connect(lp).connect(g).connect(out());
      drift.start();
      return { stop() { drift.stop(); g.gain.linearRampToValueAtTime(0, c.currentTime + 0.8); } };
    });
  } else if (kind === "crickets") {
    startNoiseLoop(id, (_src, c) => {
      const bed = c.createBiquadFilter();
      bed.type = "lowpass";
      bed.frequency.value = 300;
      const bedGain = c.createGain();
      bedGain.gain.value = 0.04;
      _src.connect(bed).connect(bedGain).connect(out());
      const chirp = window.setInterval(() => {
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = "triangle";
        o.frequency.value = 4200 + Math.random() * 600;
        const t = c.currentTime;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.03, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
        o.connect(g).connect(out());
        o.start(t);
        o.stop(t + 0.12);
      }, 700 + Math.random() * 500);
      return {
        stop() {
          clearInterval(chirp);
          bedGain.gain.linearRampToValueAtTime(0, c.currentTime + 0.5);
        },
      };
    });
  } else if (kind === "drone") {
    const c = ac();
    const freqs: number[] = Array.isArray(synth.freqs) ? synth.freqs : [110];
    const oscs: OscillatorNode[] = [];
    const g = c.createGain();
    g.gain.setValueAtTime(0, c.currentTime);
    g.gain.linearRampToValueAtTime(0.07 / Math.sqrt(freqs.length), c.currentTime + 4);
    g.connect(out());
    for (const f of freqs) {
      for (const detune of [-3, 3]) {
        const o = c.createOscillator();
        o.type = "triangle";
        o.frequency.value = f;
        o.detune.value = detune;
        o.connect(g);
        o.start();
        oscs.push(o);
      }
    }
    loops.set(id, () => {
      try {
        g.gain.linearRampToValueAtTime(0, c.currentTime + 1.2);
        setTimeout(() => oscs.forEach((o) => o.stop()), 1500);
      } catch {}
    });
  }
}

export function stopLoop(id: string) {
  const stop = loops.get(id);
  if (stop) {
    stop();
    loops.delete(id);
  }
}

export function stopAllSounds(fadeSec = 0.8) {
  bellTimer && clearInterval(bellTimer);
  bellTimer = null;
  for (const [id] of loops) stopLoop(id);
}

export function fadeOutAll(seconds: number) {
  const c = ac();
  master!.gain.setValueAtTime(master!.gain.value, c.currentTime);
  master!.gain.linearRampToValueAtTime(0, c.currentTime + seconds);
  setTimeout(() => {
    stopAllSounds();
    master!.gain.setValueAtTime(0.9, c.currentTime);
  }, seconds * 1000 + 200);
}

export function scheduleIntervalBell(intervalMin: number, bellSynth: any) {
  bellTimer && clearInterval(bellTimer);
  if (intervalMin <= 0) return;
  strike(bellSynth ?? { kind: "bell", baseFreq: 528, decay: 6 });
  bellTimer = window.setInterval(() => strike(bellSynth ?? { kind: "bell", baseFreq: 528, decay: 6 }), intervalMin * 60000);
}
