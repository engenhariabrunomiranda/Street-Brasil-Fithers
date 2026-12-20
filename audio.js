// Street Brasil Fighters - áudio sintetizado (Web Audio API)
// Música e efeitos sonoros originais, gerados por código (osciladores/ruído),
// sem usar nenhuma trilha ou amostra de jogo existente.

const AudioEngine = (function () {
  let ctx = null;
  let musicTimer = null;
  let musicPlaying = false;

  function ensure() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, start, dur, type, gain, slideTo) {
    const ac = ensure();
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type || 'square';
    const t0 = ac.currentTime + start;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.linearRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(gain || 0.15, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g); g.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(start, dur, gain, filterFreq) {
    const ac = ensure();
    const bufferSize = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass'; filter.frequency.value = filterFreq || 1500;
    const g = ac.createGain(); g.gain.value = gain || 0.2;
    src.connect(filter); filter.connect(g); g.connect(ac.destination);
    src.start(ac.currentTime + start);
  }

  return {
    resume() { ensure(); },

    playPunch() { noise(0, 0.08, 0.25, 1800); tone(140, 0, 0.07, 'square', 0.12); },
    playKick() { noise(0, 0.1, 0.25, 900); tone(100, 0, 0.09, 'square', 0.14); },
    playSpin() { noise(0, 0.14, 0.22, 700); tone(90, 0, 0.14, 'sawtooth', 0.12); },
    playJump() { tone(300, 0, 0.12, 'square', 0.08, 500); },
    playHit() { noise(0, 0.12, 0.3, 400); tone(70, 0, 0.1, 'square', 0.15); },

    // Efeitos dos golpes especiais
    playZap() {
      tone(900, 0, 0.25, 'sawtooth', 0.18, 120);
      tone(1200, 0.03, 0.2, 'square', 0.1, 150);
    },
    playCashRegister() {
      tone(1800, 0, 0.06, 'square', 0.12);
      tone(1200, 0.08, 0.3, 'triangle', 0.1);
      noise(0.1, 0.3, 0.15, 2500);
    },
    playChains() {
      noise(0, 0.5, 0.25, 2000);
      tone(200, 0.05, 0.1, 'square', 0.08);
      tone(180, 0.25, 0.1, 'square', 0.08);
    },
    playJailOpen() {
      noise(0, 0.4, 0.25, 1600);
      tone(150, 0.3, 0.15, 'square', 0.1);
    },
    playViola() {
      [392, 494, 587, 494].forEach((f, i) => tone(f, i * 0.09, 0.14, 'triangle', 0.14));
    },
    playNotification() {
      tone(1046, 0, 0.09, 'sine', 0.15);
      tone(1318, 0.1, 0.12, 'sine', 0.15);
    },
    playHarp() {
      [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, i * 0.07, 0.4, 'sine', 0.1));
    },
    playLeaves() {
      noise(0, 0.3, 0.12, 3000);
      tone(700, 0, 0.2, 'sine', 0.06, 900);
    },

    playVictory() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.12, 0.25, 'square', 0.14));
    },
    playRoundStart() {
      tone(440, 0, 0.12, 'square', 0.14);
      tone(660, 0.12, 0.16, 'square', 0.14);
    },

    startMusic() {
      if (musicPlaying) return;
      musicPlaying = true;
      const notes = [220, 220, 261.6, 220, 196, 220, 261.6, 293.7];
      let step = 0;
      const playStep = () => {
        if (!musicPlaying) return;
        const f = notes[step % notes.length];
        tone(f, 0, 0.18, 'triangle', 0.05);
        if (step % 4 === 0) tone(f / 2, 0, 0.3, 'square', 0.04);
        step++;
        musicTimer = setTimeout(playStep, 220);
      };
      playStep();
    },
    stopMusic() {
      musicPlaying = false;
      if (musicTimer) clearTimeout(musicTimer);
    }
  };
})();
