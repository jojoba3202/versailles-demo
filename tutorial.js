'use strict';

(() => {
  const opener = document.getElementById('introTutorial');
  const dialog = document.getElementById('tutorialDialog');
  const pages = [...dialog.querySelectorAll('.tutorial-page')];
  const progress = document.getElementById('tutorialProgress');
  const feedback = document.getElementById('tutorialFeedback');
  const previous = document.getElementById('tutorialPrev');
  const next = document.getElementById('tutorialNext');
  const start = document.getElementById('tutorialStart');
  let currentPage = 0;

  function showPage(index) {
    currentPage = index;
    pages.forEach((page, pageIndex) => { page.hidden = pageIndex !== index; });
    progress.textContent = `第 ${index + 1} 步，共 ${pages.length} 步`;
    previous.disabled = index === 0;
    next.hidden = index === pages.length - 1;
    start.hidden = !next.hidden;
    dialog.scrollTop = 0;
    pages[index].querySelector('h3').focus({ preventScroll: true });
  }

  opener.addEventListener('click', () => {
    GameAudio.effect('S02');
    feedback.textContent = '';
    dialog.showModal();
    showPage(0);
  });
  previous.addEventListener('click', () => showPage(currentPage - 1));
  next.addEventListener('click', () => showPage(currentPage + 1));
  dialog.querySelectorAll('[data-feedback]').forEach(button => {
    button.addEventListener('click', () => { feedback.textContent = button.dataset.feedback; });
  });
  start.addEventListener('click', () => {
    dialog.close();
    const newGame = document.getElementById('introStart');
    newGame.focus();
    newGame.click();
  });
})();
