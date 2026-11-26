let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === "suspended") {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/**
 * Synthesizes an authentic tactile disposable camera mechanical shutter click
 * followed by a brief manual film-advance winding click-ratchet via Web Audio API.
 */
export function playDisposableShutterSound(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    // 1. Crisp mechanical shutter snap (filtered short noise burst)
    const clickDur = 0.045;
    const clickBuffer = ctx.createBuffer(
      1,
      Math.floor(ctx.sampleRate * clickDur),
      ctx.sampleRate
    );
    const clickData = clickBuffer.getChannelData(0);
    for (let i = 0; i < clickData.length; i++) {
      const env = Math.pow(1 - i / clickData.length, 2.8);
      clickData[i] = (Math.random() * 2 - 1) * env;
    }

    const clickSource = ctx.createBufferSource();
    clickSource.buffer = clickBuffer;

    const clickFilter = ctx.createBiquadFilter();
    clickFilter.type = "bandpass";
    clickFilter.frequency.setValueAtTime(2400, now);
    clickFilter.Q.setValueAtTime(1.1, now);

    const clickGain = ctx.createGain();
    clickGain.gain.setValueAtTime(0.45, now);

    clickSource.connect(clickFilter);
    clickFilter.connect(clickGain);
    clickGain.connect(ctx.destination);
    clickSource.start(now);

    // 2. Low body thump of plastic shutter leaf
    const thumpOsc = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thumpOsc.type = "triangle";
    thumpOsc.frequency.setValueAtTime(175, now);
    thumpOsc.frequency.exponentialRampToValueAtTime(52, now + 0.04);
    thumpGain.gain.setValueAtTime(0.22, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    thumpOsc.connect(thumpGain);
    thumpGain.connect(ctx.destination);
    thumpOsc.start(now);
    thumpOsc.stop(now + 0.05);

    // 3. Subtle disposable plastic wheel film-advance ratchet (4 tiny ticks)
    const tickTimes = [0.14, 0.21, 0.28, 0.35];
    tickTimes.forEach((offset, idx) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(950 + idx * 70, t);
      osc.frequency.exponentialRampToValueAtTime(320, t + 0.018);

      gain.gain.setValueAtTime(0.045, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.02);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.022);
    });
  } catch {
    // Audio playback is best-effort only
  }
}
