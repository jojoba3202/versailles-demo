'use strict';

const GameAudio = (() => {
  const key = 'versailles1919.intro.settings';
  const tracks = {
    B01: 'assets/intro/satie-gymnopedie-1.mp3',
    B02: 'synth',
    B03: 'assets/audio/bgm/ending-hope.mp3',
    B04: 'assets/audio/bgm/ending-uneasy.mp3',
    B05: 'assets/audio/bgm/ending-somber.mp3'
  };
  const cues = {
    S01: ['assets/intro/confirm.wav', .13], S02: ['assets/intro/confirm.wav', .65],
    S03: ['assets/intro/open-book.wav', .65, .15],
    S04: ['assets/audio/sfx/pen-write.wav', .75],
    S05: ['assets/audio/sfx/wax-seal.wav', .72],
    S06: ['assets/audio/sfx/pen-rest.wav', .68],
    S07: ['assets/audio/sfx/paper-gather.wav', .60],
    S08: ['assets/audio/sfx/archive-page.wav', .55],
    S09: ['assets/audio/sfx/book-close.wav', .65]
  };
  const defaults = { volume: 80, musicVolume: 40, effectsVolume: 65, mute: false, music: true, reduceMotion: false };
  let preferences;
  try { preferences = { ...defaults, ...JSON.parse(localStorage.getItem(key)) }; }
  catch { preferences = { ...defaults }; }

  const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
  const harmony = [[50,57,65],[55,62,67],[48,55,64],[53,60,65],[46,53,62],[52,59,67],[45,57,64],[50,57,65]];
  const melody = [69,0,72,70,69,67,67,64,0,65,69,72,74,0,70,71,67,64,69,67,61,62,0,0];
  const voices = new Map();
  const failedTracks = new Set();
  const failedCues = new Set();
  const transients = new Map();
  let context, effectsBus, frame, activeScene;
  let unlocked = false;
  let sessionMusic = true;
  let ducked = false;
  let lastHover = -Infinity;

  const reduced = () => preferences.reduceMotion || motionQuery.matches;
  const volume = key => preferences.mute || document.hidden ? 0 :
    Math.max(0, Math.min(1, (Number(preferences.volume) || 0) / 100)) *
    Math.max(0, Math.min(1, (Number(preferences[key]) || 0) / 100));

  function setPreference(keyName, value) {
    preferences[keyName] = value;
    try { localStorage.setItem(key, JSON.stringify(preferences)); } catch { /* optional storage */ }
    if (!volume('effectsVolume')) stopEffects();
    else for (const [audio, { scale }] of transients) audio.volume = volume('effectsVolume') * scale;
    updateMusic();
    document.dispatchEvent(new Event('versailles:preferences'));
  }

  function tone(note, length, amplitude, destination, delay = 0) {
    if (!note || context?.state !== 'running') return;
    const now = context.currentTime + delay;
    const oscillator = context.createOscillator(), envelope = context.createGain();
    oscillator.type = 'triangle';
    oscillator.frequency.value = 440 * 2 ** ((note - 69) / 12);
    envelope.gain.setValueAtTime(.0001, now);
    envelope.gain.exponentialRampToValueAtTime(amplitude, now + .018);
    envelope.gain.exponentialRampToValueAtTime(.0001, now + length);
    oscillator.connect(envelope);
    envelope.connect(destination);
    oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
    oscillator.start(now);
    oscillator.stop(now + length);
  }

  function startVoice(id) {
    if (tracks[id] === 'synth') {
      if (context?.state !== 'running') return null;
      const bus = context.createGain();
      bus.gain.value = 0;
      bus.connect(context.destination);
      let beat = 0;
      const play = () => {
        const chord = harmony[Math.floor(beat / 3)];
        if (beat % 3 === 0) tone(chord[0], .75, .032, bus);
        else { tone(chord[1], .39, .019, bus); tone(chord[2], .43, .014, bus); }
        tone(melody[beat], .64, .025, bus);
        beat = (beat + 1) % melody.length;
      };
      play();
      const timer = setInterval(play, 545);
      return { gain: 0, set: gain => { bus.gain.value = gain; }, stop: () => { clearInterval(timer); bus.disconnect(); } };
    }
    try {
      const media = new Audio(tracks[id]);
      media.loop = true;
      media.volume = 0;
      const voice = { gain: 0, set: gain => { media.volume = .52 * gain; }, stop: () => media.pause() };
      const discard = failed => {
        if (failed) failedTracks.add(id);
        if (voices.get(id) === voice) voices.delete(id);
        voice.stop();
        document.dispatchEvent(new Event('versailles:music'));
      };
      media.addEventListener('error', () => discard(true), { once: true });
      media.play().catch(error => {
        if (voices.get(id) === voice) discard(error.name !== 'NotAllowedError' && error.name !== 'AbortError');
      });
      return voice;
    } catch {
      failedTracks.add(id);
      return null;
    }
  }

  function updateMusic() {
    cancelAnimationFrame(frame);
    const gain = volume('musicVolume');
    const enabled = activeScene === 'B01' ? preferences.music : sessionMusic;
    const target = unlocked && enabled && gain && tracks[activeScene] && !failedTracks.has(activeScene) ? activeScene : null;
    if (target && !voices.has(target)) {
      if (voices.size > 1) {
        const fading = [...voices.entries()].sort((a, b) => b[1].gain - a[1].gain).slice(1);
        for (const [id, voice] of fading) {
          voice.stop();
          voices.delete(id);
        }
      }
      const voice = startVoice(target);
      if (voice) voices.set(target, voice);
    }
    if (effectsBus) effectsBus.gain.value = volume('effectsVolume');
    const start = performance.now();
    const layers = Array.from(voices, ([id, voice]) => ({
      id, voice, from: voice.gain, to: id === target ? gain * (ducked ? .5 : 1) : 0
    }));
    const duration = gain ? 650 : 0;
    function tick(now) {
      const progress = duration ? Math.min(1, Math.max(0, (now - start) / duration)) : 1;
      for (const { id, voice, from, to } of layers) {
        if (voices.get(id) !== voice) continue;
        voice.gain = from + (to - from) * progress;
        voice.set(voice.gain);
        if (progress === 1 && to === 0) { voice.stop(); voices.delete(id); }
      }
      if (progress < 1 && layers.length) frame = requestAnimationFrame(tick);
    }
    tick(start);
    document.dispatchEvent(new Event('versailles:music'));
  }

  function scene(id, enabled = true, quiet = false) {
    if (id === activeScene && enabled === sessionMusic && quiet === ducked) return;
    activeScene = id;
    sessionMusic = enabled;
    ducked = quiet;
    updateMusic();
  }

  function unlock() {
    const first = !unlocked;
    unlocked = true;
    try {
      const AudioEngine = window.AudioContext || window.webkitAudioContext;
      if (!context && AudioEngine) {
        context = new AudioEngine();
        effectsBus = context.createGain();
        effectsBus.connect(context.destination);
      }
      if (context?.state === 'suspended') context.resume().then(updateMusic).catch(() => {});
    } catch { /* static playback remains available */ }
    if (first || (tracks[activeScene] && !failedTracks.has(activeScene) && !voices.has(activeScene))) updateMusic();
  }

  function effect(id) {
    const cue = cues[id];
    const gain = volume('effectsVolume');
    if (!cue || failedCues.has(cue[0]) || !unlocked || !gain) return;
    if (id === 'S01') {
      if (performance.now() - lastHover < 400) return;
      lastHover = performance.now();
    }
    try {
      const [path, scale, offset] = cue;
      const audio = new Audio(path);
      audio.volume = gain * scale;
      if (offset) audio.currentTime = offset;
      const deadline = setTimeout(stop, 300);
      function stop() {
        audio.pause();
        forget();
      }
      function forget() {
        clearTimeout(deadline);
        transients.delete(audio);
      }
      transients.set(audio, { scale, stop });
      audio.addEventListener('playing', () => clearTimeout(deadline), { once: true });
      audio.addEventListener('ended', forget, { once: true });
      audio.addEventListener('error', () => {
        if (audio.error && audio.error.code !== 1) failedCues.add(path);
        forget();
      }, { once: true });
      audio.play().catch(error => {
        if (error.name === 'NotSupportedError') failedCues.add(path);
        forget();
      });
    } catch { /* missing or blocked cue */ }
  }

  function stopEffects() {
    for (const { stop } of transients.values()) stop();
  }

  function gameplayEffect(kind) {
    if (!effectsBus || !volume('effectsVolume')) return;
    const patterns = { click: [74], move: [57], success: [67, 74], alert: [62, 61] };
    (patterns[kind] || patterns.click).forEach((note, i) => tone(note, kind === 'move' ? .08 : .22, .038, effectsBus, i * .115));
  }

  document.addEventListener('click', event => {
    if (!event.target.closest('#introMusicToggle')) unlock();
  }, true);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopEffects();
    updateMusic();
  });

  return {
    preferences, setPreference, reduced, scene, effect, stopEffects, gameplayEffect, unlock,
    menuPlaying: () => voices.has('B01') && preferences.music && Boolean(volume('musicVolume')),
    menuAvailable: () => !failedTracks.has('B01')
  };
})();
