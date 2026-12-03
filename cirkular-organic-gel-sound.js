(() => {
  'use strict';

  /**
   * CIRKULAR — Organic Gel & Glass Loading Sound Engine
   * Procedural Web Audio tactile sound design synced mathematically to the
   * 5-beat 3D metaball loader phase [0..1]. Zero external audio assets.
   */

  const PALETTE = {
    subFreq: 55.0, // A1 warm sub
    chord: [220.0, 329.63, 440.0, 554.37, 659.25], // A major9 frosted glass
    popPitch: [680, 810, 960, 1140],
    reverbWet: 0.34,
    reverbDecay: 1.9,
    chimeGain: 0.24,
    popGain: 0.30,
    whooshGain: 0.20,
    subGain: 0.34,
    filterBright: 1.0,
  };

  const CYCLE_EVENTS = [
    { id: 'antic',  t: 0.055 }, // Seed orb anticipation inhale
    { id: 'burst',  t: 0.120 }, // 3D Mitosis liquid burst + sub haptic
    { id: 'bloomL', t: 0.185 }, // Upper lobes stretching out (stereo L/R)
    { id: 'bloomR', t: 0.235 }, // Lower lobes stretching out
    { id: 'lockup', t: 0.365 }, // Hero Cirkular lock-in crystalline bloom
    { id: 'snap1',  t: 0.585 }, // Bridge 1 snaps free (TL)
    { id: 'snap2',  t: 0.610 }, // Bridge 2 snaps free (TR)
    { id: 'snap3',  t: 0.635 }, // Bridge 3 snaps free (BL)
    { id: 'snap4',  t: 0.660 }, // Bridge 4 snaps free (BR)
    { id: 'swirl',  t: 0.790 }, // Spiral inward whip whoosh
    { id: 'merge',  t: 0.935 }, // Juicy magnetic re-merge impact thump
  ];

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function createVelvetImpulse(ctx, seconds = 1.9, seed = 1337) {
    const rate = ctx.sampleRate;
    const len = Math.max(1, Math.floor(rate * seconds));
    const buf = ctx.createBuffer(2, len, rate);
    const rand = mulberry32(seed);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const fadeIn = Math.min(1, i / (rate * 0.012));
        const env = fadeIn * Math.pow(1 - t, 3.1);
        const white = rand() * 2 - 1;
        const damp = 0.22 + 0.55 * (1 - t);
        lp = lp + damp * (white - lp);
        data[i] = lp * env * 0.55;
      }
    }
    return buf;
  }

  function createPinkNoiseBuffer(ctx, seconds = 3.0, seed = 4242) {
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const buf = ctx.createBuffer(2, len, rate);
    const rand = mulberry32(seed);
    for (let ch = 0; ch < 2; ch++) {
      const out = buf.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const w = rand() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.0168980;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.07;
        b6 = w * 0.115926;
      }
    }
    return buf;
  }

  function connectStereo(ctx, src, bus, pan = 0, wetAmt = 0.6) {
    const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    const wetGain = ctx.createGain();
    wetGain.gain.value = wetAmt;
    if (panner) {
      panner.pan.value = Math.max(-1, Math.min(1, pan));
      src.connect(panner);
      panner.connect(bus.dryBus);
      panner.connect(wetGain);
      wetGain.connect(bus.wetSend);
    } else {
      src.connect(bus.dryBus);
      src.connect(wetGain);
      wetGain.connect(bus.wetSend);
    }
    return panner;
  }

  function playLiquidPop(ctx, bus, when, freq, gainAmt, pan = 0, duration = 0.085) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.44, when);
    osc.frequency.exponentialRampToValueAtTime(freq, when + 0.022);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.18, when + duration);

    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gainAmt, when + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, when + duration);

    osc.connect(g);
    connectStereo(ctx, g, bus, pan, 0.55);
    osc.start(when);
    osc.stop(when + duration + 0.02);

    const tick = ctx.createOscillator();
    const tg = ctx.createGain();
    tick.type = 'triangle';
    tick.frequency.setValueAtTime(freq * 2.45, when);
    tick.frequency.exponentialRampToValueAtTime(freq * 1.9, when + 0.022);
    tg.gain.setValueAtTime(0.0001, when);
    tg.gain.linearRampToValueAtTime(gainAmt * 0.28, when + 0.003);
    tg.gain.exponentialRampToValueAtTime(0.0001, when + 0.026);
    tick.connect(tg);
    connectStereo(ctx, tg, bus, pan, 0.75);
    tick.start(when);
    tick.stop(when + 0.04);
  }

  function playSubThump(ctx, bus, when, startHz, endHz, gainAmt, dur = 0.26) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startHz, when);
    osc.frequency.exponentialRampToValueAtTime(endHz, when + dur * 0.55);
    osc.frequency.exponentialRampToValueAtTime(endHz * 0.88, when + dur);

    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gainAmt, when + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    const body = ctx.createOscillator();
    const bg = ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(startHz * 1.5, when);
    body.frequency.exponentialRampToValueAtTime(endHz * 2.0, when + dur * 0.45);
    bg.gain.setValueAtTime(0.0001, when);
    bg.gain.linearRampToValueAtTime(gainAmt * 0.14, when + 0.006);
    bg.gain.exponentialRampToValueAtTime(0.0001, when + dur * 0.45);

    osc.connect(g);
    body.connect(bg);
    connectStereo(ctx, g, bus, 0, 0.14);
    connectStereo(ctx, bg, bus, 0, 0.25);

    osc.start(when);
    osc.stop(when + dur + 0.03);
    body.start(when);
    body.stop(when + dur * 0.55);
  }

  function playWhoosh(ctx, bus, noiseBuf, when, dur, fStart, fPeak, fEnd, gainAmt, panStart = 0, panEnd = 0) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.65;
    bp.frequency.setValueAtTime(fStart, when);
    bp.frequency.exponentialRampToValueAtTime(fPeak, when + dur * 0.45);
    bp.frequency.exponentialRampToValueAtTime(fEnd, when + dur);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gainAmt, when + dur * 0.42);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    src.connect(bp);
    bp.connect(g);
    const panner = connectStereo(ctx, g, bus, panStart, 0.72);
    if (panner) {
      panner.pan.setValueAtTime(panStart, when);
      panner.pan.linearRampToValueAtTime(panEnd, when + dur);
    }

    src.start(when);
    src.stop(when + dur + 0.04);
  }

  function playGlassChord(ctx, bus, when, freqs, dur, gainAmt, bright = 1.0) {
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const lpf = ctx.createBiquadFilter();
      const g = ctx.createGain();

      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      const detune = (idx % 2 === 0 ? 1 : -1) * (2.5 + idx * 1.1);
      osc.frequency.setValueAtTime(f, when);
      osc.detune.setValueAtTime(detune, when);

      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(f * 1.6 * bright, when);
      lpf.frequency.exponentialRampToValueAtTime(f * 3.4 * bright, when + dur * 0.35);
      lpf.frequency.exponentialRampToValueAtTime(f * 1.4 * bright, when + dur);

      const stagger = idx * 0.022;
      const amp = gainAmt / (1 + idx * 0.35);
      g.gain.setValueAtTime(0.0001, when + stagger);
      g.gain.linearRampToValueAtTime(amp, when + stagger + Math.min(0.14, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, when + dur);

      osc.connect(lpf);
      lpf.connect(g);
      const pan = (idx % 2 === 0 ? -1 : 1) * (0.18 + idx * 0.14);
      connectStereo(ctx, g, bus, pan, 0.85);

      osc.start(when + stagger);
      osc.stop(when + dur + 0.06);
    });
  }

  function triggerEvent(ctx, bus, noiseBuf, eventId, when, loopDur) {
    const p = PALETTE;
    const scale = Math.max(0.65, Math.min(1.5, loopDur / 4.0));
    const b = p.filterBright;

    switch (eventId) {
      case 'antic':
        playWhoosh(ctx, bus, noiseBuf, when, 0.28 * scale, 160 * b, 540 * b, 280 * b, p.whooshGain * 0.72, 0, 0);
        break;
      case 'burst':
        playSubThump(ctx, bus, when, 138, p.subFreq, p.subGain * 0.95, 0.24 * scale);
        playLiquidPop(ctx, bus, when + 0.01, p.popPitch[0] * 0.72, p.popGain * 0.9, 0, 0.095);
        playWhoosh(ctx, bus, noiseBuf, when, 0.42 * scale, 240 * b, 1150 * b, 380 * b, p.whooshGain * 1.05, -0.15, 0.15);
        break;
      case 'bloomL':
        playLiquidPop(ctx, bus, when, p.popPitch[1] * 0.86, p.popGain * 0.58, -0.52, 0.08);
        playLiquidPop(ctx, bus, when + 0.025, p.popPitch[2] * 0.86, p.popGain * 0.58, 0.52, 0.08);
        break;
      case 'bloomR':
        playLiquidPop(ctx, bus, when, p.popPitch[0] * 0.95, p.popGain * 0.48, -0.35, 0.075);
        playLiquidPop(ctx, bus, when + 0.02, p.popPitch[1] * 0.95, p.popGain * 0.48, 0.35, 0.075);
        break;
      case 'lockup':
        playSubThump(ctx, bus, when, 96, p.subFreq, p.subGain * 0.72, 0.36 * scale);
        playGlassChord(ctx, bus, when, p.chord, 0.92 * scale, p.chimeGain, b);
        playWhoosh(ctx, bus, noiseBuf, when + 0.06, 0.52 * scale, 480 * b, 1450 * b, 420 * b, p.whooshGain * 0.55, 0.35, -0.35);
        break;
      case 'snap1':
        playLiquidPop(ctx, bus, when, p.popPitch[0], p.popGain * 0.85, -0.68, 0.075);
        break;
      case 'snap2':
        playLiquidPop(ctx, bus, when, p.popPitch[1], p.popGain * 0.85, 0.68, 0.075);
        break;
      case 'snap3':
        playLiquidPop(ctx, bus, when, p.popPitch[2], p.popGain * 0.82, -0.45, 0.07);
        break;
      case 'snap4':
        playLiquidPop(ctx, bus, when, p.popPitch[3], p.popGain * 0.88, 0.45, 0.08);
        playGlassChord(ctx, bus, when + 0.02, p.chord.slice(2), 0.58 * scale, p.chimeGain * 0.52, b * 1.15);
        break;
      case 'swirl':
        playWhoosh(ctx, bus, noiseBuf, when, 0.56 * scale, 1280 * b, 520 * b, 170 * b, p.whooshGain * 1.15, -0.65, 0.0);
        playWhoosh(ctx, bus, noiseBuf, when + 0.04, 0.52 * scale, 980 * b, 420 * b, 150 * b, p.whooshGain * 0.85, 0.65, 0.0);
        break;
      case 'merge':
        playSubThump(ctx, bus, when, 172, p.subFreq * 0.94, p.subGain * 1.15, 0.30 * scale);
        playLiquidPop(ctx, bus, when + 0.015, p.popPitch[0] * 0.62, p.popGain * 0.72, 0, 0.09);
        break;
    }
  }

  function createOrganicGelLoaderSound(options = {}) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      return {
        unlock: async () => false,
        update: () => {},
        fadeOutAndDestroy: () => {},
        isRunning: () => false,
      };
    }

    const volume = typeof options.volume === 'number' ? options.volume : 0.76;
    const onStateChange = typeof options.onStateChange === 'function' ? options.onStateChange : null;

    let ctx = null;
    let bus = null;
    let noiseBuf = null;
    let bedOsc = null;
    let bedOsc2 = null;
    let bedFilter = null;
    let bedGain = null;
    let lastPhase = null;
    let disposed = false;

    function init() {
      if (ctx || disposed) return;
      try {
        ctx = new AudioCtx();
      } catch {
        return;
      }

      const masterGain = ctx.createGain();
      masterGain.gain.value = volume;

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.knee.value = 14;
      comp.ratio.value = 3.2;
      comp.attack.value = 0.004;
      comp.release.value = 0.18;

      const hpf = ctx.createBiquadFilter();
      hpf.type = 'highpass';
      hpf.frequency.value = 28;

      const dryBus = ctx.createGain();
      dryBus.gain.value = 1.0;

      const wetSend = ctx.createGain();
      wetSend.gain.value = PALETTE.reverbWet;

      const convolver = ctx.createConvolver();
      convolver.buffer = createVelvetImpulse(ctx, PALETTE.reverbDecay);

      const wetFilter = ctx.createBiquadFilter();
      wetFilter.type = 'lowpass';
      wetFilter.frequency.value = 4200 * PALETTE.filterBright;

      dryBus.connect(hpf);
      wetSend.connect(convolver);
      convolver.connect(wetFilter);
      wetFilter.connect(hpf);
      hpf.connect(comp);
      comp.connect(masterGain);
      masterGain.connect(ctx.destination);

      bus = { dryBus, wetSend, masterGain };
      noiseBuf = createPinkNoiseBuffer(ctx, 3.0);

      // Warm breathing sub-bass bed
      bedOsc = ctx.createOscillator();
      bedOsc2 = ctx.createOscillator();
      bedFilter = ctx.createBiquadFilter();
      bedGain = ctx.createGain();
      const g2 = ctx.createGain();

      bedOsc.type = 'sine';
      bedOsc.frequency.value = PALETTE.subFreq;
      bedOsc2.type = 'triangle';
      bedOsc2.frequency.value = PALETTE.subFreq * 2;
      g2.gain.value = 0.14;

      bedFilter.type = 'lowpass';
      bedFilter.frequency.value = 140;
      bedGain.gain.value = 0.0001;

      bedOsc.connect(bedFilter);
      bedOsc2.connect(g2);
      g2.connect(bedFilter);
      bedFilter.connect(bedGain);
      connectStereo(ctx, bedGain, bus, 0, 0.20);

      bedOsc.start();
      bedOsc2.start();

      ctx.onstatechange = () => {
        if (onStateChange && ctx) onStateChange(ctx.state);
      };
      if (onStateChange) onStateChange(ctx.state);
    }

    init();

    // Attempt immediate resume (succeeds automatically on in-site navigation or engaged sessions)
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    return {
      async unlock() {
        if (disposed) return false;
        init();
        if (!ctx) return false;
        if (ctx.state === 'suspended') {
          try {
            await ctx.resume();
          } catch {
            return false;
          }
        }
        if (onStateChange) onStateChange(ctx.state);
        return ctx.state === 'running';
      },

      isRunning() {
        return Boolean(ctx && ctx.state === 'running' && !disposed);
      },

      update(phase, loopDur = 4.6) {
        if (disposed || !ctx || !bus || ctx.state !== 'running') {
          lastPhase = phase;
          return;
        }
        const now = ctx.currentTime;
        const breath = 0.5 + 0.5 * Math.sin(phase * Math.PI * 2 - 0.7);
        if (bedGain && bedFilter && bedOsc) {
          bedGain.gain.setTargetAtTime(PALETTE.subGain * 0.44, now, 0.06);
          bedFilter.frequency.setTargetAtTime((105 + 145 * breath) * PALETTE.filterBright, now, 0.05);
          bedOsc.frequency.setTargetAtTime(PALETTE.subFreq * (1 + 0.045 * breath), now, 0.06);
        }

        if (lastPhase === null) {
          lastPhase = phase;
          return;
        }

        const prev = lastPhase;
        const curr = phase;
        const wrapped = curr < prev && (prev - curr) > 0.5;

        for (const ev of CYCLE_EVENTS) {
          const crossed = wrapped
            ? (ev.t > prev || ev.t <= curr)
            : (ev.t > prev && ev.t <= curr);
          if (crossed) {
            triggerEvent(ctx, bus, noiseBuf, ev.id, now + 0.004, loopDur);
          }
        }
        lastPhase = curr;
      },

      fadeOutAndDestroy(fadeMs = 420) {
        if (disposed) return;
        disposed = true;
        if (!ctx || !bus) return;
        const localCtx = ctx;
        const now = localCtx.currentTime;
        try {
          if (bedGain) {
            bedGain.gain.cancelScheduledValues(now);
            bedGain.gain.setTargetAtTime(0.0001, now, 0.07);
          }
          bus.masterGain.gain.cancelScheduledValues(now);
          bus.masterGain.gain.setTargetAtTime(0.0001, now, Math.max(0.06, fadeMs / 3200));
        } catch {}
        setTimeout(() => {
          try { bedOsc?.stop(); } catch {}
          try { bedOsc2?.stop(); } catch {}
          try { localCtx.close(); } catch {}
        }, fadeMs + 280);
      },
    };
  }

  window.CirkularOrganicGelSound = {
    create: createOrganicGelLoaderSound,
  };
})();
