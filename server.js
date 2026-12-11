// <script> 내부에 추가할 Web Audio 신스 사운드 엔진
const SoundEngine = (() => {
  let ctx = null;
  let muted = false;
  let bgmTimer = null;
  let bgmMode = null; // "lobby" | "battle" | null
  let step = 0;

  const NOTE_FREQ = {
    C4: 261.63, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23,
    G4: 392.00, Ab4: 415.30, A4: 440.00, Bb4: 466.16, B4: 493.88,
    C5: 523.25, D5: 587.33, Eb5: 622.25, E5: 659.25, G5: 783.99, A5: 880.00
  };

  function ensureCtx() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, duration, type = "square", gainPeak = 0.06, delay = 0, slideTo = null) {
    if (muted) return;
    const ac = ensureCtx();
    if (!ac) return;

    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playNoise(duration, gainPeak = 0.08, filterFreq = 900) {
    if (muted) return;
    const ac = ensureCtx();
    if (!ac) return;

    const sampleCount = Math.max(1, Math.floor(ac.sampleRate * duration));
    const buffer = ac.createBuffer(1, sampleCount, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const src = ac.createBufferSource();
    src.buffer = buffer;

    const filter = ac.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(filterFreq, ac.currentTime);

    const gain = ac.createGain();
    const now = ac.currentTime;
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start(now);
    src.stop(now + duration + 0.01);
  }

  function startBgm(mode) {
    if (bgmMode === mode && bgmTimer) return;
    stopBgm();
    bgmMode = mode;
    step = 0;

    const lobbyPattern = ["C4", null, "G4", null, "E4", null, "G4", null, "F4", null, "A4", null, "G4", null, "E4", null];
    const battlePattern = ["E4", "E5", "Eb4", "Eb5", "D4", "D5", "C4", "G4", "A4", "E5", "G4", "D5", "F4", "C5", "G4", "B4"];

    const tempoMs = mode === "battle" ? 175 : 280;
    const seq = mode === "battle" ? battlePattern : lobbyPattern;
    const wave = mode === "battle" ? "sawtooth" : "triangle";
    const vol = mode === "battle" ? 0.028 : 0.035;

    bgmTimer = setInterval(() => {
      if (muted) return;
      const note = seq[step % seq.length];
      if (note && NOTE_FREQ[note]) {
        playTone(NOTE_FREQ[note], tempoMs / 1000 * 0.85, wave, vol);
      }
      step++;
    }, tempoMs);
  }

  function stopBgm() {
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
    bgmMode = null;
  }

  function sfxSwitch() {
    playTone(340, 0.09, "sine", 0.07, 0, 620);
    playTone(620, 0.11, "triangle", 0.06, 0.08, 880);
  }

  function sfxMove(action) {
    if (!action) return;
    if (action.kind === "switch" || action.kind === "send_out") {
      sfxSwitch();
      return;
    }
    if (action.missed) {
      playTone(320, 0.14, "triangle", 0.05, 0, 160);
      return;
    }
    if (action.isStatusMove) {
      playTone(440, 0.1, "sine", 0.06, 0);
      playTone(554.37, 0.1, "sine", 0.06, 0.08);
      playTone(659.25, 0.14, "sine", 0.06, 0.16);
      return;
    }

    const isSpecial = action.moveCat === "특수";
    playNoise(0.11, isSpecial ? 0.06 : 0.11, isSpecial ? 1800 : 750);
    playTone(isSpecial ? 520 : 190, 0.13, isSpecial ? "sawtooth" : "square", 0.07, 0, isSpecial ? 240 : 65);

    if (action.effectiveness >= 2 || action.isCrit) {
      playTone(523.25, 0.09, "square", 0.07, 0.06);
      playTone(659.25, 0.09, "square", 0.07, 0.13);
      playTone(783.99, 0.18, "square", 0.08, 0.2);
    } else if (action.effectiveness === 0) {
      playTone(150, 0.2, "sawtooth", 0.05, 0, 90);
    }

    if (action.ko) {
      playTone(392.0, 0.12, "sawtooth", 0.07, 0.15, 261.63);
      playTone(261.63, 0.22, "sawtooth", 0.07, 0.27, 110);
    }
  }

  function sfxMatchWin() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      playTone(f, 0.16, "square", 0.07, idx * 0.11);
    });
  }

  function setMuted(val) {
    muted = Boolean(val);
    if (muted) stopBgm();
  }

  function isMuted() {
    return muted;
  }

  return { ensureCtx, startBgm, stopBgm, sfxSwitch, sfxMove, sfxMatchWin, setMuted, isMuted };
})();

function toggleSoundMute() {
  const next = !SoundEngine.isMuted();
  SoundEngine.setMuted(next);
  const btn = document.getElementById("muteBtn");
  if (btn) btn.textContent = next ? "🔇 소리 OFF" : "🔊 소리 ON";
  if (!next && state) {
    if (state.phase === "battle") SoundEngine.startBgm("battle");
    else if (state.phase !== "match_over") SoundEngine.startBgm("lobby");
  }
}
