'use strict';

(() => {
  const intro = document.getElementById('gameIntro');
  const page = intro.querySelector('.intro-page');
  const controls = intro.querySelector('.intro-controls');
  const start = document.getElementById('introStart');
  const resume = document.getElementById('introResume');
  const saveStatus = document.getElementById('introSaveStatus');
  const settings = document.getElementById('introSettingsDialog');
  const credits = document.getElementById('introCreditsDialog');
  const mute = document.getElementById('introMute');
  const volume = document.getElementById('introVolume');
  const volumeValue = document.getElementById('introVolumeValue');
  const music = document.getElementById('introMusic');
  const musicButton = document.getElementById('introMusicToggle');
  const musicLabel = document.getElementById('introMusicLabel');
  const reduceMotion = document.getElementById('introReduceMotion');
  const systemReduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const gameLayers = document.querySelectorAll('.app-shell, #startOverlay, #modalOverlay, #dialoguePanel');
  const settingsKey = 'versailles1919.intro.settings';
  let opening = false;
  let gameReady = false;
  let autoplayBlocked = false;

  function loadPreferences() {
    try {
      return JSON.parse(localStorage.getItem(settingsKey)) || {};
    } catch {
      return {};
    }
  }

  const saved = loadPreferences();
  let musicWanted = saved.music !== false;
  mute.checked = saved.mute === true;
  volume.value = Number.isFinite(saved.volume) ? saved.volume : 65;
  reduceMotion.checked = saved.reduceMotion === true;

  function renderPreferences() {
    volumeValue.value = volume.value + '%';
    volume.disabled = mute.checked;
    intro.classList.toggle('is-reduced', reduceMotion.checked || systemReduceMotion.matches);
  }

  function renderMusicButton() {
    const silent = mute.checked || volume.valueAsNumber === 0;
    musicButton.disabled = opening || silent || Boolean(music.error);
    if (music.error) musicLabel.textContent = '配乐暂不可用';
    else if (silent) musicLabel.textContent = '配乐已静音';
    else musicLabel.textContent = music.paused ? '播放配乐' : '暂停配乐';
  }

  function syncIntroMusic() {
    music.volume = volume.valueAsNumber / 100 * .42;
    if (opening || intro.hidden || !musicWanted || mute.checked || music.volume === 0) {
      music.pause();
    } else if (music.paused && !music.error) {
      music.play().then(() => {
        autoplayBlocked = false;
      }).catch((error) => {
        if (error.name === 'NotAllowedError') autoplayBlocked = true;
        renderMusicButton();
      });
    }
    renderMusicButton();
  }

  function savePreferences() {
    renderPreferences();
    syncIntroMusic();
    try {
      localStorage.setItem(settingsKey, JSON.stringify({
        mute: mute.checked,
        volume: volume.valueAsNumber,
        reduceMotion: reduceMotion.checked,
        music: musicWanted,
      }));
    } catch {
      // Browser storage can be unavailable when the game is opened directly from disk.
    }
  }

  function refreshResume() {
    if (!gameReady) return false;
    const available = typeof readSave === 'function' && Boolean(readSave());
    resume.disabled = !available;
    saveStatus.hidden = available;
    return available;
  }

  function playOpeningSound(reduced) {
    if (mute.checked || volume.valueAsNumber === 0) return;
    try {
      const sound = new Audio(reduced ? 'assets/intro/confirm.wav' : 'assets/intro/open-book.wav');
      sound.volume = volume.valueAsNumber / 100;
      sound.play().catch(() => {});
    } catch {
      // The cover can always be opened without audio.
    }
  }

  function enter(resuming) {
    if (opening || (resuming && !refreshResume())) return;
    opening = true;
    controls.inert = true;
    syncIntroMusic();
    renderPreferences();
    const reduced = intro.classList.contains('is-reduced');
    playOpeningSound(reduced);

    const finish = () => {
      window.clearTimeout(fallback);
      page.removeEventListener('animationend', onAnimationEnd);
      page.removeEventListener('animationcancel', onAnimationEnd);
      intro.hidden = true;
      document.body.classList.remove('intro-active', 'intro-revealing');
      gameLayers.forEach((layer) => { layer.inert = false; });

      if (resuming) resumeGame();
      const initialPage = document.getElementById('startOverlay');
      if (!initialPage.classList.contains('hidden')) {
        document.getElementById('startBtn').focus();
      } else {
        const modal = document.getElementById('modalOverlay');
        const destination = modal.classList.contains('hidden')
          ? document.getElementById('phaseTitle')
          : document.getElementById('modalCard');
        destination.tabIndex = -1;
        destination.focus({ preventScroll: true });
      }
    };
    const onAnimationEnd = (event) => {
      if (event.target === page) finish();
    };
    const fallback = window.setTimeout(finish, reduced ? 280 : 1350);
    page.addEventListener('animationend', onAnimationEnd);
    page.addEventListener('animationcancel', onAnimationEnd);
    document.body.classList.add('intro-revealing');
    intro.classList.add('is-opening');
  }

  function showCover() {
    opening = false;
    controls.inert = false;
    intro.classList.remove('is-opening');
    refreshResume();
    renderPreferences();
    gameLayers.forEach((layer) => { layer.inert = true; });
    document.body.classList.add('intro-active');
    intro.hidden = false;
    syncIntroMusic();
  }

  mute.addEventListener('change', savePreferences);
  volume.addEventListener('input', savePreferences);
  reduceMotion.addEventListener('change', savePreferences);
  musicButton.addEventListener('click', () => {
    musicWanted = music.paused;
    savePreferences();
  });
  intro.addEventListener('click', (event) => {
    if (autoplayBlocked && !event.target.closest('#introMusicToggle')) syncIntroMusic();
  });
  for (const event of ['play', 'pause', 'error']) {
    music.addEventListener(event, renderMusicButton);
  }
  systemReduceMotion.addEventListener('change', renderPreferences);
  start.addEventListener('click', () => enter(false));
  resume.addEventListener('click', () => enter(true));
  document.getElementById('introSettings').addEventListener('click', () => settings.showModal());
  document.getElementById('introCredits').addEventListener('click', () => credits.showModal());
  window.addEventListener('storage', refreshResume);
  document.addEventListener('versailles:return-to-cover', () => {
    showCover();
    start.focus();
  });
  document.addEventListener('DOMContentLoaded', () => {
    gameReady = true;
    start.disabled = false;
    refreshResume();
  }, { once: true });

  showCover();
})();
