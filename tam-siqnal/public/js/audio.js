/* TAM SİQNAL — səs mühərriki (Web Audio API, xarici fayl tələb etmir) */
(function (global) {
  const STORE_SOUND = 'ts_sound';
  const STORE_MODE = 'ts_audio_mode'; // 'device' | 'screen'

  let ctx = null;
  let master = null;
  let noiseBuffer = null;
  let enabled = true;
  let mode = 'device';

  try {
    const s = localStorage.getItem(STORE_SOUND);
    if (s !== null) enabled = s === '1';
    const m = localStorage.getItem(STORE_MODE);
    if (m === 'device' || m === 'screen') mode = m;
  } catch (e) {}

  function ensureCtx() {
    if (ctx) return ctx;
    const AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
    // ağ səs buferi (şəbəkə çökməsi üçün)
    const len = ctx.sampleRate * 1.2;
    noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return ctx;
  }

  function resume() {
    ensureCtx();
    if (ctx && ctx.state === 'suspended') ctx.resume();
  }

  function isSilent() {
    return !enabled || mode === 'screen';
  }

  function tone(opts) {
    if (!ctx) return;
    const {
      freq = 440, to = null, type = 'sine', start = 0, dur = 0.2,
      gain = 0.2, attack = 0.008, release = null, detune = 0, pan = 0
    } = opts || {};
    const t0 = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (to) osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), t0 + dur);
    if (detune) osc.detune.value = detune;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + attack);
    const rel = release || Math.max(0.05, dur * 0.55);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + rel);
    let node = osc;
    if (pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      node.connect(p);
      p.connect(g);
    } else {
      node.connect(g);
    }
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + rel + 0.05);
  }

  function noise(opts) {
    if (!ctx || !noiseBuffer) return;
    const { start = 0, dur = 0.5, gain = 0.22, from = 4000, to = 200, q = 1 } = opts || {};
    const t0 = ctx.currentTime + start;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = q;
    filter.frequency.setValueAtTime(from, t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(60, to), t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
  }

  const SOUNDS = {
    join() {
      tone({ freq: 380, to: 760, type: 'sine', dur: 0.16, gain: 0.16 });
      tone({ freq: 760, to: 1140, type: 'sine', start: 0.13, dur: 0.16, gain: 0.12 });
    },
    missionStart() {
      [330, 440, 554, 660].forEach((f, i) => {
        tone({ freq: f, type: 'triangle', start: i * 0.09, dur: 0.9, gain: 0.12 });
      });
      tone({ freq: 110, type: 'sine', start: 0, dur: 1.2, gain: 0.14 });
      noise({ start: 0.3, dur: 0.5, gain: 0.05, from: 2200, to: 400 });
    },
    crash() {
      noise({ start: 0, dur: 1.1, gain: 0.3, from: 6000, to: 120, q: 0.8 });
      tone({ freq: 420, to: 55, type: 'sawtooth', dur: 1.0, gain: 0.18 });
      tone({ freq: 210, to: 40, type: 'square', start: 0.05, dur: 0.9, gain: 0.1 });
      noise({ start: 0.7, dur: 0.5, gain: 0.12, from: 1200, to: 200 });
    },
    key() {
      tone({ freq: 1180, type: 'square', dur: 0.03, gain: 0.07 });
      tone({ freq: 1560, type: 'sine', dur: 0.05, gain: 0.05 });
    },
    wrong() {
      tone({ freq: 220, type: 'sawtooth', dur: 0.18, gain: 0.14 });
      tone({ freq: 165, type: 'square', start: 0.16, dur: 0.26, gain: 0.12 });
      tone({ freq: 110, type: 'sine', start: 0.16, dur: 0.3, gain: 0.1 });
    },
    unlock() {
      tone({ freq: 900, type: 'square', dur: 0.04, gain: 0.1 });
      tone({ freq: 620, to: 1240, type: 'triangle', start: 0.06, dur: 0.24, gain: 0.14 });
      tone({ freq: 1860, type: 'sine', start: 0.28, dur: 0.18, gain: 0.08 });
    },
    missionComplete() {
      [523, 659, 784, 1046].forEach((f, i) => {
        tone({ freq: f, type: 'triangle', start: i * 0.1, dur: 0.34, gain: 0.13 });
      });
    },
    warn5() {
      [0, 0.24, 0.48].forEach((s) => {
        tone({ freq: 740, type: 'sine', start: s, dur: 0.11, gain: 0.13 });
        tone({ freq: 1108, type: 'sine', start: s + 0.11, dur: 0.09, gain: 0.09 });
      });
    },
    tick60() {
      tone({ freq: 1320, type: 'square', dur: 0.045, gain: 0.1 });
    },
    countdown() {
      tone({ freq: 880, type: 'sine', dur: 0.09, gain: 0.12 });
    },
    countdownGo() {
      tone({ freq: 880, to: 1760, type: 'sine', dur: 0.35, gain: 0.16 });
      tone({ freq: 440, type: 'triangle', dur: 0.5, gain: 0.12 });
    },
    success() {
      // final uğur melodiyası
      const melody = [
        [523.25, 0], [659.25, 0.16], [783.99, 0.32], [1046.5, 0.48],
        [987.77, 0.72], [1046.5, 0.88], [1318.5, 1.06], [1567.98, 1.32]
      ];
      melody.forEach(([f, s]) => {
        tone({ freq: f, type: 'triangle', start: s, dur: 0.4, gain: 0.12 });
        tone({ freq: f / 2, type: 'sine', start: s, dur: 0.42, gain: 0.05 });
      });
      [261.63, 329.63, 392, 523.25].forEach((f) => {
        tone({ freq: f, type: 'sine', start: 1.5, dur: 1.6, gain: 0.09 });
      });
      noise({ start: 1.4, dur: 0.9, gain: 0.05, from: 5000, to: 800 });
    },
    restore() {
      // şəbəkə xətlərinin işıqlanması
      for (let i = 0; i < 8; i++) {
        tone({ freq: 300 + i * 90, type: 'sine', start: i * 0.09, dur: 0.2, gain: 0.06 });
      }
    },
    click() {
      tone({ freq: 520, type: 'sine', dur: 0.04, gain: 0.06 });
    },
    notify() {
      tone({ freq: 880, type: 'sine', dur: 0.09, gain: 0.1 });
      tone({ freq: 1170, type: 'sine', start: 0.1, dur: 0.14, gain: 0.08 });
    }
  };

  const Sound = {
    unlock() { resume(); },
    play(name) {
      if (isSilent()) return;
      if (!SOUNDS[name]) return;
      ensureCtx();
      resume();
      try { SOUNDS[name](); } catch (e) { /* sus */ }
    },
    playForce(name) {
      const prevMode = mode;
      mode = 'device';
      const prevEnabled = enabled;
      enabled = true;
      this.play(name);
      mode = prevMode;
      enabled = prevEnabled;
    },
    test() {
      ensureCtx();
      resume();
      const seq = ['join', 'key', 'unlock', 'missionComplete', 'wrong'];
      seq.forEach((n, i) => {
        setTimeout(() => {
          const prevMode = mode; mode = 'device';
          const prevEn = enabled; enabled = true;
          try { Sound.play(n); } catch (e) {}
          mode = prevMode; enabled = prevEn;
        }, i * 700);
      });
      setTimeout(() => { const m = mode; mode = 'device'; Sound.play('success'); mode = m; }, seq.length * 700 + 400);
    },
    isEnabled() { return enabled; },
    setEnabled(v) {
      enabled = !!v;
      try { localStorage.setItem(STORE_SOUND, enabled ? '1' : '0'); } catch (e) {}
      if (enabled) { resume(); this.play('notify'); }
      document.dispatchEvent(new CustomEvent('soundchange', { detail: { enabled, mode } }));
    },
    toggle() { this.setEnabled(!enabled); return enabled; },
    getMode() { return mode; },
    setMode(next) {
      if (next !== 'device' && next !== 'screen') return;
      mode = next;
      try { localStorage.setItem(STORE_MODE, mode); } catch (e) {}
      document.dispatchEvent(new CustomEvent('soundchange', { detail: { enabled, mode } }));
    },
    mountToggle(button) {
      if (!button) return;
      const svg = {
        off: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.2L12 5.4v13.2L7.2 14.5H4z"/><path d="m16.2 9.6 4.4 4.8M20.6 9.6l-4.4 4.8"/></svg>',
        screen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.6" width="18" height="12" rx="2"/><path d="M9 20.4h6M12 16.6v3.8"/></svg>',
        on: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.2L12 5.4v13.2L7.2 14.5H4z"/><path d="M15.6 8.6a4.8 4.8 0 0 1 0 6.8"/><path d="M18.2 6a8.4 8.4 0 0 1 0 12"/></svg>'
      };
      const render = () => {
        button.classList.toggle('is-off', !enabled || mode === 'screen');
        button.innerHTML = '<span class="ic">' + (!enabled ? svg.off : mode === 'screen' ? svg.screen : svg.on) + '</span>';
        button.setAttribute('aria-label', I18N.t(enabled ? 'common.soundOn' : 'common.soundOff'));
        button.title = I18N.t(!enabled ? 'common.soundOff' : mode === 'screen' ? 'admin.screen' : 'common.soundOn');
      };
      button.addEventListener('click', () => {
        resume();
        if (!enabled) { this.setEnabled(true); this.setMode('device'); }
        else if (mode === 'device') { this.setMode('screen'); }
        else { this.setEnabled(false); }
        render();
      });
      render();
      document.addEventListener('soundchange', render);
      document.addEventListener('langchange', render);
    }
  };

  // ilk istifadəçi interaksiyası ilə audio aktivləşdir
  ['pointerdown', 'keydown', 'touchstart'].forEach((ev) => {
    document.addEventListener(ev, function once() {
      resume();
      document.removeEventListener(ev, once);
    }, { passive: true });
  });

  global.Sound = Sound;
})(window);
