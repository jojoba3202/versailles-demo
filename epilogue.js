'use strict';

const Epilogue = (() => {
  const endings = {
    fragile: ['01_fragile_peace', '脆弱的和平', '一线窗口', '没有人对这份条约完全满意。但和平，至少仍有一线可能。', 'B03'],
    harsh: ['02_harsh_peace', '严厉的和平', '二十年的休战', '安全的承诺已经落笔。然而，被压抑的不满，或许仍会在未来回响。', 'B04'],
    compromise: ['03_compromise_truce', '妥协的休战', '没有掌声的签字', '协议得以维持，掌声却迟迟未至。和平的代价，也将在国内接受审视。', 'B04'],
    secret: ['04_secret_diplomacy', '秘密外交的代价', '走廊的回声', '密室里的承诺走出了密室。条约之外，信任已留下难以弥合的裂痕。', 'B05'],
    isolated: ['05_isolated_victory', '被孤立的胜利', '胜利者的孤独', '法国守住了自己的诉求，却难以确定还有多少伙伴愿意同行。', 'B05'],
    unresolved: ['06_unresolved_treaty', '悬而未决的条约', '等待下一次危机', '一些分歧被暂时搁置，却没有真正解决。下一轮磋商，仍在等待。', 'B04'],
    breakdown: ['07_conference_breakdown', '会议破裂', '无人签字', '最后的文件没有迎来签名。谈判已经中止，和平仍未找到共同的道路。', 'B05']
  };
  const tabs = ['外交态势', '最终决议', '外交记录', '历史对照'];
  const originalNarratives = {
    breakdown: '文本太苛刻，德国拒绝在签字桌前坐下。法国得到了一份可以写进报纸的草案，却没有得到一份能够执行的和平。',
    secret: '条约勉强签下，但秘密交易已经成为公开新闻。法国的信誉受损，盟友开始怀疑下一次承诺是否也会被藏进抽屉。',
    isolated: '你为法国争取到了安全条款，却同时失去了国内和盟友的信任。条约签下了，执行它的人却越来越少。',
    harsh: '法国得到了一条更安全的边界，但德国把这份条约视为羞辱。签字桌安静了，复仇的语言却在另一间房间里生长。',
    compromise: '德国更可能签字，但法国国内把你称作“在凡尔赛退让的人”。你避免了一场眼前的危机，也把另一场政治危机带回了巴黎。',
    fragile: '没有人对这份条约完全满意，但它仍然有被执行的可能。法国得到安全，德国保留谈判空间，盟友愿意继续留在桌边。历史没有因此变好，只是暂时没有变坏。',
    unresolved: '签字勉强完成。安全、可签性与国内支持之间的裂缝没有被真正弥合，只是被写进了更复杂的附件。和平仍在，但它需要下一次谈判来维持。'
  };
  const missing = '未记录';
  const empty = '本局无相关记录';
  const collectionKey = 'versailles1919.ending-collection.v1';
  const lastArchiveKey = 'versailles1919.conference.last-archive.v1';
  const dialog = document.getElementById('epilogue');
  const artPath = asset => `assets/endings/${asset}.webp`;
  const historySummary = '1919 年 6 月 28 日，《凡尔赛条约》在凡尔赛签署。当天的会后纪要记录了盟国就战俘、责任追究及后续履约磋商展开的讨论。';
  let view, report, finishAnimation;
  let savePending = false;
  let unlockPending = false;
  let sessionMusic = true;
  let sessionSound = true;
  let archiveFromCover = false;

  function button(id, text, primary = false) {
    return `<button class="ep-button${primary ? ' ep-primary' : ''}" id="${id}" type="button">${text}</button>`;
  }

  function focus(id = 'epilogueTitle') {
    document.getElementById(id)?.focus({ preventScroll: true });
  }

  function show(screen, html) {
    view = screen;
    dialog.dataset.screen = screen;
    dialog.innerHTML = html;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    focus();
  }

  function close() {
    finishAnimation = null;
    view = null;
    dialog.close();
    dialog.replaceChildren();
  }

  function result(session) {
    const stored = session.closedCase;
    return stored && Object.hasOwn(endings, stored.id) && typeof stored.signed === 'boolean'
      ? stored : classifyEnding(session);
  }

  function snapshot(session) {
    return clone({
      outcome: result(session),
      start: session.openingStats,
      end: session.stats,
      posture: { hard: '强硬草案', balanced: '平衡修正案', soft: '温和方案' }[session.finalPosture] || missing,
      resolution: session.resolutionText,
      exposure: session.exposure,
      meetings: session.meetings,
      promises: session.promises,
      briefings: session.briefings,
      briefingRecords: session.briefingRecords
    });
  }

  function collection() {
    try {
      const stored = JSON.parse(localStorage.getItem(collectionKey));
      if (stored?.version === 1 && Array.isArray(stored.ids)) {
        return new Set(stored.ids.filter(id => Object.hasOwn(endings, id)));
      }
    } catch {
      // Storage can be unavailable.
    }
    return new Set();
  }

  function unlock(id) {
    const ids = collection();
    if (ids.has(id)) return true;
    ids.add(id);
    try {
      localStorage.setItem(collectionKey, JSON.stringify({ version: 1, ids: [...ids] }));
      return true;
    } catch { return false; }
  }

  function completedArchive(entry) {
    if (entry?.state.phase !== 'ending') return null;
    const session = entry.version === 2
      ? { ...entry.state, meetings: migrateLegacyMeetings(entry) } : entry.state;
    return { report: snapshot(session), music: session.musicOn, sound: session.soundOn };
  }

  function rememberArchive(archive) {
    try {
      localStorage.setItem(lastArchiveKey, JSON.stringify(archive));
    } catch {
      // The completed single-run save can still be read.
    }
  }

  function lastArchive(entry = readSave()) {
    const current = completedArchive(entry);
    if (current) return current;
    try {
      const saved = JSON.parse(localStorage.getItem(lastArchiveKey));
      const data = saved?.report;
      if (data && Object.hasOwn(endings, data.outcome?.id) && typeof data.outcome.signed === 'boolean'
        && data.end && ['meetings', 'promises', 'briefings'].every(key => Array.isArray(data[key]))) return saved;
    } catch {
      // No readable archive.
    }
    return null;
  }

  function openLastArchive() {
    const archive = lastArchive();
    if (!archive) return;
    report = archive.report;
    archiveFromCover = true;
    savePending = false;
    unlockPending = false;
    sessionMusic = archive.music !== false;
    sessionSound = archive.sound !== false;
    showDossier();
  }

  function migrateCollection() {
    const archive = completedArchive(readSave());
    if (archive) {
      rememberArchive(archive);
      unlock(archive.report.outcome.id);
    }
  }

  function complete(session, saved) {
    report = snapshot(session);
    archiveFromCover = false;
    savePending = !saved;
    unlockPending = !unlock(report.outcome.id);
    sessionMusic = session.musicOn;
    sessionSound = session.soundOn;
    rememberArchive({ report, music: sessionMusic, sound: sessionSound });
    playClosingScene();
  }

  function resume(session) {
    report = snapshot(session);
    archiveFromCover = false;
    savePending = false;
    unlockPending = !unlock(report.outcome.id);
    sessionMusic = session.musicOn;
    sessionSound = session.soundOn;
    showDossier();
  }

  function playClosingScene() {
    if (GameAudio.reduced()) {
      showResult();
      return;
    }
    const signed = report.outcome.signed;
    const [asset, , , , track] = endings[report.outcome.id];
    GameAudio.scene('B02', sessionMusic, true);
    show('closing-scene', `
      <div class="ep-closing" data-signed="${signed}" style="--ending-art:url('${artPath(asset)}')">
        <div class="ep-table" aria-hidden="true">
          <div class="ep-folder"></div><div class="ep-inkwell"></div>
          <div class="ep-document">
            <p>法国代表团</p><p>${signed ? '最终决议' : '决议草案'}</p>
            ${signed ? '<i class="ep-ink-mark"></i><i class="ep-stamp">结案封存</i>' : '<i class="ep-unsigned">未获签署</i>'}
          </div>
          <div class="ep-pen"></div>
        </div>
        <h1 class="ep-closing-title" id="epilogueTitle" tabindex="-1">${signed ? '最后的落笔' : '未完成的落笔'}</h1>
        ${button('epSkip', '跳过动画')}
      </div>`);
    const scene = $('.ep-closing');
    const cues = (signed ? [[550, 'S04'], [1250, 'S07'], [1700, 'S05']] : [[950, 'S06'], [1350, 'S07']])
      .map(([time, cue]) => setTimeout(() => { if (sessionSound) GameAudio.effect(cue); }, time));
    const music = setTimeout(() => GameAudio.scene(track, sessionMusic), 2000);
    const fallback = setTimeout(() => finish(false), 2570);
    function finish(interrupted = true) {
      if (finishAnimation !== finish) return;
      [fallback, music, ...cues].forEach(timer => clearTimeout(timer));
      if (interrupted) GameAudio.stopEffects();
      finishAnimation = null;
      showResult(!interrupted);
    }
    finishAnimation = finish;
    scene.addEventListener('animationend', event => {
      if (event.target === scene) finish(false);
    });
    scene.addEventListener('animationcancel', event => {
      if (event.target === scene) finish();
    });
    $('#epSkip').onclick = () => finish();
    focus('epSkip');
  }

  function showResult(revealText = false, replay) {
    const id = replay?.id ?? report.outcome.id;
    const [asset, title, subtitle, story, track] = endings[id];
    GameAudio.scene(track, replay?.music ?? sessionMusic);
    show(replay ? 'gallery-result' : 'result', `
      <div class="ep-result${revealText ? ' ep-result-reveal' : ' ep-quick-reveal'}" style="--ending-art:url('${artPath(asset)}')">
        <header class="ep-result-heading">
          <p class="ep-eyebrow">1919 · 凡尔赛 · 会期终章</p>
          <h1 id="epilogueTitle" tabindex="-1">${title}</h1>
          <p class="ep-subtitle">${subtitle}</p>
        </header>
        <footer class="ep-result-footer">
          <p class="ep-story">${story}</p>
          <div class="ep-actions">
            ${replay ? button('epBackGallery', '返回结局收藏', true)
              : button('epRead', '查看结案档案', true) + button('epResultGallery', '查看结局收藏')}
          </div>
          <p class="ep-note">反事实模拟结局 · 非真实历史记录</p>
        </footer>
      </div>`);
    if (replay) {
      $('#epBackGallery').onclick = () => {
        if (replay.sound) GameAudio.effect('S02');
        replay.onBack();
      };
      return;
    }
    const read = $('#epRead');
    const browse = $('#epResultGallery');
    if (revealText) {
      read.disabled = browse.disabled = true;
      setTimeout(() => { read.disabled = browse.disabled = false; }, 700);
    }
    read.onclick = () => {
      if (sessionSound) { GameAudio.stopEffects(); GameAudio.effect('S08'); }
      showDossier(true);
    };
    browse.onclick = () => {
      if (sessionSound) GameAudio.effect('S02');
      openGallery(id, {
        label: '返回本局结局',
        restore() {
          showResult();
          focus('epResultGallery');
        }
      });
    };
  }

  function statRows() {
    return Object.entries(STAT_LABELS).map(([key, label]) => {
      const saved = report.start?.[key];
      const start = Number.isFinite(saved) ? saved : missing;
      const final = report.end[key];
      const delta = Number.isFinite(start) ? final - start : null;
      return { label, start, final, delta: delta === null ? missing : `${delta > 0 ? '+' : ''}${delta}` };
    });
  }

  function contextRows() {
    return [
      ['最终条约立场', report.posture],
      ['正式会谈', report.meetings.length],
      ['公开承诺', report.promises.filter(item => item.type === 'public').length],
      ['私下交易', report.promises.filter(item => item.type === 'private').length],
      ['泄密记录', report.promises.filter(item => item.exposed).length],
      ['递交备忘录', report.briefings.length],
      ['机密暴露程度', Number.isFinite(report.exposure) ? `${report.exposure}%` : missing]
    ];
  }

  function recordGroups() {
    const entries = [];
    for (const item of report.meetings) {
      const npc = NPCS[item.npcId];
      const option = npc?.options.find(choice => choice.id === item.optionId);
      entries.push({ day: item.day, order: item.order, text: `会谈｜${npc?.short || missing} · ${option?.title || missing}${item.estimatedDay ? '（旧档推定日期）' : ''}` });
    }
    for (const item of report.promises) {
      entries.push({ day: item.day, order: item.order, text: `${item.type === 'public' ? '公开承诺' : '私下交易'}｜${item.npc} · ${item.text}` });
      if (item.exposed) entries.push({ day: item.exposedDay, order: item.exposedOrder, text: `泄密｜${item.npc} · ${item.text}` });
    }
    for (const id of report.briefings) {
      const file = DIPLOMACY_FILES.find(item => item.id === id);
      entries.push({ ...report.briefingRecords?.[id], text: `备忘录｜${file?.task || missing}` });
    }
    const groups = DAYS.map(({ day }) => [`第 ${day} 日`, entries.filter(item => item.day === day)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)).map(item => item.text)]);
    const undated = entries.filter(item => !DAYS.some(({ day }) => item.day === day));
    if (undated.length) groups.push(['日期未记录', undated.map(item => item.text)]);
    return groups;
  }

  function decisionTitle() {
    return report.outcome.signed ? '法国代表团最终决议' : '未获签署的决议草案';
  }

  function signatureLabel() {
    return report.outcome.signed ? '已签署' : '未签署';
  }

  function comparison() {
    const [, title, , story] = endings[report.outcome.id];
    return `${title} · ${signatureLabel()}。${story}`;
  }

  function panelContent(index) {
    if (index === 0) return `
      <h2>五项态势指标</h2>
      <table class="ep-stats"><thead><tr><th scope="col">指标</th><th scope="col">初始</th><th scope="col">最终</th><th scope="col">变化</th></tr></thead>
      <tbody>${statRows().map(({ label, start, final, delta }) => `
        <tr><th scope="row">${label}</th><td>${start}${Number.isFinite(start) ? `<meter min="0" max="100" value="${start}" aria-hidden="true"></meter>` : ''}</td>
        <td>${final}<meter min="0" max="100" value="${final}" aria-hidden="true"></meter></td><td>${delta}</td></tr>`).join('')}</tbody></table>
      <h2>会期摘要</h2><dl class="ep-summary">${contextRows().map(([key, value]) => `<div><dt>${key}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
    if (index === 1) return `<h2>${decisionTitle()}</h2><p>${report.posture} · ${signatureLabel()}</p>
      <p class="ep-resolution">${escapeHtml(report.resolution || missing)}</p>`;
    if (index === 2) return `<h2>五日会期记录</h2>${recordGroups().map(([label, entries]) =>
      `<section class="ep-day"><h3>${label}</h3>${entries.length
        ? `<ul>${entries.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>` : `<p>${empty}</p>`}</section>`).join('')}`;
    const file = DIPLOMACY_FILES.find(item => item.id === 'signature');
    return `<div class="ep-comparison"><section><h2>本局反事实结果</h2><p>${comparison()}</p></section>
      <section><h2>真实历史</h2><p>${historySummary}</p><p>${file.title} · ${file.date}</p>${fileLinks(file)}</section></div>`;
  }

  function selectTab(index, focusTab = false) {
    const tabButtons = dialog.querySelectorAll('[role=tab]');
    tabButtons.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
    });
    const panel = $('#epPanel');
    panel.setAttribute('aria-labelledby', `epTab${index}`);
    panel.innerHTML = panelContent(index);
    if (!GameAudio.reduced()) panel.animate?.([{ opacity: .45 }, { opacity: 1 }], 150);
    if (focusTab) tabButtons[index].focus();
  }

  function showDossier(animate = false, initialTab = 0) {
    const selected = report.outcome.id;
    const [asset, title, subtitle, , track] = endings[selected];
    GameAudio.scene(track, sessionMusic);
    show('dossier', `
      <article class="ep-book${animate ? ' ep-book-open' : ''}">
        <header class="ep-book-cover">
          <p class="ep-eyebrow">法国代表团 · 外交档案</p><h1 id="epilogueTitle" tabindex="-1">会期结案报告</h1>
          <p class="ep-file-no">第 ${asset.slice(0, 2)} 号档案</p><img src="${artPath(asset)}" alt="" />
          <h2>${title}</h2><p>${subtitle}</p><p class="ep-seal">档案已封存</p>
          <details class="ep-narrative"><summary>会期回顾</summary><p>${originalNarratives[selected]}</p></details>
          ${button('epDossierGallery', '查看结局收藏')}
        </header>
        <div class="ep-book-pages">
          <div class="ep-tabs" role="tablist" aria-label="外交结案档案">${tabs.map((label, index) =>
            `<button id="epTab${index}" type="button" role="tab" aria-controls="epPanel">${label}</button>`).join('')}</div>
          <section id="epPanel" role="tabpanel" tabindex="0"></section>
        </div>
        <footer class="ep-book-footer">
          <p>档案已结束 · 仅供回顾</p><p class="ep-note">签字之后，历史仍在继续。</p>
          <div class="ep-actions">
            ${button('epMenu', '返回主菜单', true)}${button('epNew', '开启新会期')}
            ${button('epReplay', '回顾结局')}${button('epExport', '导出档案')}
          </div>
          <p id="epSaveNotice" role="status"></p>${button('epRetrySave', '重试保存')}
          <p id="epExportStatus" role="status"></p>
        </footer>
      </article>`);
    selectTab(initialTab);
    $('#epDossierGallery').onclick = () => {
      if (sessionSound) GameAudio.effect('S02');
      const currentTab = dialog.querySelector('[role=tab][aria-selected=true]');
      const index = tabs.indexOf(currentTab.textContent);
      const scroll = dialog.scrollTop;
      openGallery(selected, {
        label: '返回结案档案',
        restore() {
          showDossier(false, index);
          dialog.scrollTop = scroll;
          focus('epDossierGallery');
        }
      });
    };
    const tablist = dialog.querySelector('[role=tablist]');
    function changeTab(index, moveFocus) {
      if (sessionSound) GameAudio.effect('S08');
      selectTab(index, moveFocus);
    }
    tablist.addEventListener('click', event => {
      if (event.target.matches('[role=tab]')) changeTab(tabs.indexOf(event.target.textContent), false);
    });
    tablist.addEventListener('keydown', event => {
      const current = [...tablist.children].indexOf(event.target);
      const index = {
        ArrowLeft: (current + tabs.length - 1) % tabs.length,
        ArrowRight: (current + 1) % tabs.length,
        Home: 0, End: tabs.length - 1
      }[event.key];
      if (index === undefined) return;
      event.preventDefault();
      changeTab(index, true);
    });
    $('#epMenu').onclick = returnToCover;
    $('#epNew').onclick = () => {
      const notice = savePending || unlockPending ? '部分档案未能保存。' : '';
      if (!window.confirm(notice + '开启新会期会替换本机当前存档，继续吗？')) return;
      close();
      resetGame(false);
      document.dispatchEvent(new Event('versailles:new-conference'));
    };
    $('#epReplay').onclick = () => {
      if (sessionSound) GameAudio.effect('S02');
      showResult();
    };
    $('#epExport').onclick = exportReport;
    $('#epRetrySave').onclick = () => {
      if (savePending) savePending = !checkpoint();
      if (unlockPending) unlockPending = !unlock(selected);
      showSaveNotice(true);
    };
    showSaveNotice();
  }

  function showSaveNotice(retried = false) {
    const messages = [];
    if (savePending) messages.push('结案存档未能写入本机。');
    if (unlockPending) messages.push('收藏进度未能写入本机。');
    $('#epSaveNotice').textContent = messages.join('') || (retried ? '档案已保存。' : '');
    $('#epRetrySave').hidden = !messages.length;
    if (retried && !messages.length) focus('epMenu');
  }

  function exportReport() {
    let url;
    try {
      const selected = report.outcome.id;
      const [, title, subtitle] = endings[selected];
      const file = DIPLOMACY_FILES.find(item => item.id === 'signature');
      const lines = [
        '法国代表团 · 会期结案报告', `${title} · ${subtitle}`, originalNarratives[selected], '', '外交态势',
        ...statRows().map(row => `${row.label}｜初始 ${row.start}｜最终 ${row.final}｜变化 ${row.delta}`),
        ...contextRows().map(([label, value]) => `${label}｜${value}`), '',
        decisionTitle(), signatureLabel(), report.resolution || missing, '',
        '外交记录', ...recordGroups().flatMap(([label, records]) => [label, ...(records.length ? records : [empty])]), '',
        '历史对照', `本局反事实结果｜${comparison()}`, `真实历史｜${historySummary}`,
        `FRUS 原始条目｜https://history.state.gov/historicaldocuments/frus1919Parisv${file.volume}/${file.document}`
      ];
      url = URL.createObjectURL(new Blob(['\uFEFF', lines.join('\r\n')], { type: 'text/plain;charset=utf-8' }));
      const download = document.createElement('a');
      download.href = url;
      download.download = `凡尔赛1919-${title}.txt`;
      download.click();
      $('#epExportStatus').textContent = '已请求导出 UTF-8 档案。';
      setTimeout(() => URL.revokeObjectURL(url), 3000);
    } catch {
      if (url) URL.revokeObjectURL(url);
      $('#epExportStatus').textContent = '导出未能启动，请重试。';
    }
  }

  function returnToCover() {
    if (archiveFromCover) {
      close();
      GameAudio.scene('B01');
      focus('introLastArchive');
      return;
    }
    if ((savePending || unlockPending) && !window.confirm('部分档案未能保存。仍要返回主菜单吗？')) return;
    const backdrop = document.createElement('div');
    backdrop.className = 'epilogue ep-closing-backdrop';
    backdrop.dataset.screen = 'dossier';
    backdrop.inert = true;
    const scroll = dialog.scrollTop;
    backdrop.append(dialog.firstElementChild);
    document.body.append(backdrop);
    backdrop.scrollTop = scroll;
    close();
    resetGame(false);
    document.dispatchEvent(new CustomEvent('versailles:return-to-cover', { detail: { backdrop, sound: sessionSound } }));
  }

  function openGallery(preferred, origin) {
    GameAudio.scene('B04', origin ? sessionMusic : true);
    const unlocked = collection();
    const selected = unlocked.has(preferred) ? preferred : unlocked.values().next().value;
    const detail = selected ? endings[selected] : null;
    show('gallery', `
      <article class="ep-gallery">
        <header class="ep-gallery-header">
          <div><p class="ep-eyebrow">历史档案馆 · 凡尔赛 1919</p><h1 id="epilogueTitle" tabindex="-1">结局收藏</h1></div>
          <p>已解锁 ${unlocked.size} / ${Object.keys(endings).length}</p>
        </header>
        <div class="ep-gallery-layout">
          <ul class="ep-gallery-cards" aria-label="结局收藏">${Object.entries(endings).map(([id, [asset, title, subtitle]]) => `
            <li>${unlocked.has(id)
              ? `<button type="button" data-ending="${id}" aria-pressed="${selected === id}"><img src="${artPath(asset)}" alt=""><b>${title}</b><span>${subtitle}</span></button>`
              : `<div class="ep-locked"><span aria-hidden="true">🔒</span><b>档案 ${asset.slice(0, 2)}</b><span>未解锁</span></div>`}</li>`).join('')}</ul>
          <aside class="ep-gallery-detail">
            ${detail ? `<img src="${artPath(detail[0])}" alt=""><h2>${detail[1]}</h2><p>${detail[2]}</p><p>${detail[3]}</p>${button('epGalleryReplay', '回顾结局', true)}`
              : '<h2>暂无已解锁档案</h2><p>完成会期后，结局将收入本馆。</p>'}
          </aside>
        </div>
        ${button('epGalleryClose', origin?.label ?? '返回主菜单')}
      </article>`);
    dialog.querySelectorAll('[data-ending]').forEach(card => {
      card.onclick = () => {
        openGallery(card.dataset.ending, origin);
        dialog.querySelector('[aria-pressed=true]')?.focus();
      };
    });
    $('#epGalleryReplay')?.addEventListener('click', () => {
      const sound = origin ? sessionSound : true;
      if (sound) GameAudio.effect('S02');
      showResult(false, {
        id: selected,
        music: origin ? sessionMusic : true,
        sound,
        onBack() {
          openGallery(selected, origin);
          focus('epGalleryReplay');
        }
      });
    });
    $('#epGalleryClose').onclick = () => {
      if (origin) {
        origin.restore();
        return;
      }
      close();
      GameAudio.scene('B01');
      focus('introGallery');
    };
  }

  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    if (finishAnimation) finishAnimation();
    else if (view === 'gallery') $('#epGalleryClose').click();
    else if (view === 'gallery-result') $('#epBackGallery').click();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) finishAnimation?.();
  });

  return { complete, resume, openGallery, migrateCollection, openLastArchive, hasLastArchive: entry => Boolean(lastArchive(entry)) };
})();
