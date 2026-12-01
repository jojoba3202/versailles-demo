'use strict';

const Cover = (() => {
  const intro = document.getElementById('gameIntro');
  const page = intro.querySelector('.intro-page');
  const cover = intro.querySelector('.intro-cover');
  const start = document.getElementById('introStart');
  const resume = document.getElementById('introResume');
  const archive = document.getElementById('introLastArchive');
  const saveStatus = document.getElementById('introSaveStatus');
  const settings = document.getElementById('introSettingsDialog');
  const credits = document.getElementById('introCreditsDialog');
  const musicButton = document.getElementById('introMusicToggle');
  const musicLabel = document.getElementById('introMusicLabel');
  const skip = document.getElementById('introSkip');
  const gameLayers = document.querySelectorAll('.app-shell, #startOverlay, #modalOverlay, #dialoguePanel');
  const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
  const preferences = GameAudio.preferences;
  let finishTransition;
  let gameReady = false;
  let approvedSave;

  function renderPreferences() {
    for (const input of settings.querySelectorAll('[data-preference]')) {
      const value = preferences[input.dataset.preference];
      if (input.type === 'checkbox') input.checked = value;
      else {
        input.value = value;
        input.nextElementSibling.value = `${input.value}%`;
        input.disabled = preferences.mute;
      }
    }
    document.body.classList.toggle('reduced-motion', GameAudio.reduced());
    intro.classList.toggle('is-reduced', GameAudio.reduced());
    renderMusicButton();
  }

  function renderMusicButton() {
    const silent = preferences.mute || !preferences.volume || !preferences.musicVolume;
    musicButton.disabled = silent || !GameAudio.menuAvailable();
    musicLabel.textContent = !GameAudio.menuAvailable() ? '配乐暂不可用' : silent ? '配乐已静音'
      : GameAudio.menuPlaying() ? '暂停配乐' : '播放配乐';
  }

  function refreshResume() {
    if (!gameReady) return null;
    const entry = readSave();
    const finished = entry?.state.phase === 'ending';
    resume.disabled = !entry || finished;
    archive.disabled = !Epilogue.hasLastArchive(entry);
    if (!resume.disabled) saveStatus.textContent = `上次会期 · 第 ${entry.state.day} 日`;
    else if (finished || !archive.disabled) saveStatus.textContent = '可翻阅上次结案档案';
    else saveStatus.textContent = '本机暂无可读取的存档';
    return entry;
  }

  function confirmStart() {
    const saved = readSave();
    const approved = approvedSave === JSON.stringify(saved);
    approvedSave = undefined;
    return !saved || approved || window.confirm('开始新一局会替换本机存档，继续吗？');
  }

  function reveal() {
    intro.hidden = true;
    document.body.classList.remove('intro-active', 'intro-revealing');
    gameLayers.forEach(layer => { layer.inert = false; });
  }

  function transition(className, standardTime, onDone, onSound, onApproach, soundEnabled = true) {
    const reduced = GameAudio.reduced();
    cover.inert = true;
    skip.hidden = false;
    skip.focus({ preventScroll: true });
    intro.classList.add(className);
    if (soundEnabled) GameAudio.effect('S02');
    const cue = soundEnabled && !reduced
      ? setTimeout(() => GameAudio.effect(onSound), className === 'is-opening' ? 150 : 300)
      : null;
    const music = !reduced && setTimeout(onApproach, 1000);
    function finish(interrupted) {
      if (finishTransition !== finish) return;
      clearTimeout(cue);
      clearTimeout(music);
      clearTimeout(fallback);
      if (interrupted) GameAudio.stopEffects();
      page.removeEventListener('animationend', ended);
      page.removeEventListener('animationcancel', ended);
      finishTransition = null;
      intro.classList.remove(className);
      skip.hidden = true;
      cover.inert = false;
      onDone();
    }
    function ended(event) {
      if (event.target === page) finish(event.type === 'animationcancel');
    }
    page.addEventListener('animationend', ended);
    page.addEventListener('animationcancel', ended);
    const fallback = setTimeout(finish, reduced ? 250 : standardTime + 60);
    finishTransition = finish;
  }

  function enter(action, conferenceMusic = false) {
    if (finishTransition) return;
    const targetMusic = () => GameAudio.scene(conferenceMusic ? 'B02' : null);
    document.body.classList.add('intro-revealing');
    transition('is-opening', 1200, () => {
      reveal();
      targetMusic();
      action();
      if (document.getElementById('epilogue').open) return;
      if (!document.getElementById('startOverlay').classList.contains('hidden')) startBtnFocus();
      else {
        const modal = document.getElementById('modalOverlay');
        const destination = document.getElementById(modal.classList.contains('hidden') ? 'phaseTitle' : 'modalCard');
        destination.tabIndex = -1;
        destination.focus({ preventScroll: true });
      }
    }, 'S03', targetMusic);
  }

  function startBtnFocus() {
    document.getElementById('startBtn').focus();
  }

  function showCover(playMusic = true) {
    approvedSave = undefined;
    refreshResume();
    renderPreferences();
    gameLayers.forEach(layer => { layer.inert = true; });
    document.body.classList.add('intro-active');
    intro.hidden = false;
    if (playMusic) GameAudio.scene('B01');
  }

  settings.addEventListener('input', event => {
    const { target } = event;
    if (!target.dataset.preference) return;
    GameAudio.setPreference(target.dataset.preference, target.type === 'checkbox' ? target.checked : target.valueAsNumber);
  });
  musicButton.addEventListener('click', () => {
    const play = !GameAudio.menuPlaying();
    GameAudio.setPreference('music', play);
    GameAudio.unlock();
  });
  start.addEventListener('click', () => {
    const entry = refreshResume();
    if (entry && !window.confirm('开始新一局会替换本机存档，继续吗？')) return;
    approvedSave = JSON.stringify(entry);
    enter(() => {});
  });
  resume.addEventListener('click', () => {
    const entry = refreshResume();
    if (!entry || entry.state.phase === 'ending') return;
    enter(resumeGame, entry.state.musicOn);
  });
  archive.addEventListener('click', () => {
    GameAudio.effect('S02');
    Epilogue.openLastArchive();
  });
  skip.addEventListener('click', () => finishTransition?.(true));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && finishTransition) {
      event.preventDefault();
      finishTransition(true);
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) finishTransition?.(true);
  });
  for (const id of ['introSettings', 'gameSettings']) {
    document.getElementById(id).addEventListener('click', () => {
      GameAudio.effect('S02');
      musicButton.hidden = intro.hidden;
      document.getElementById('gameCredits').hidden = !intro.hidden;
      settings.showModal();
    });
  }
  for (const id of ['introCredits', 'gameCredits']) {
    document.getElementById(id).addEventListener('click', () => {
      GameAudio.effect('S02');
      credits.showModal();
    });
  }
  document.getElementById('introGallery').addEventListener('click', () => {
    GameAudio.effect('S02');
    Epilogue.openGallery();
  });
  document.addEventListener('pointerover', event => {
    const button = event.target.closest('.intro-plaque, .ep-button');
    if (button && !button.disabled && !button.contains(event.relatedTarget)) GameAudio.effect('S01');
  });
  motionQuery.addEventListener('change', renderPreferences);
  document.addEventListener('versailles:preferences', renderPreferences);
  document.addEventListener('versailles:music', renderMusicButton);
  window.addEventListener('storage', refreshResume);
  document.addEventListener('versailles:return-to-cover', event => {
    const { backdrop, sound } = event.detail;
    GameAudio.stopEffects();
    showCover(false);
    transition('is-closing', 1400, () => {
      backdrop.remove();
      GameAudio.scene('B01');
      start.focus();
    }, 'S09', () => GameAudio.scene('B01'), sound);
  });
  document.addEventListener('versailles:new-conference', () => {
    showCover();
    enter(startGame, true);
  });
  document.addEventListener('DOMContentLoaded', () => {
    gameReady = true;
    start.disabled = false;
    document.getElementById('introGallery').disabled = false;
    Epilogue.migrateCollection();
    refreshResume();
  }, { once: true });

  showCover();
  return { confirmStart };
})();
