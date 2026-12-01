'use strict';

// Original dramatized dialogue. Responses follow each delegate's three authored choices.
const TALKS = {
  clemenceau: ['特使先生，条约签了以后，谁来守法国的边境？','把这句话带回议场。法国的边境得有人守。','萨尔可以谈，但你要给我一份能向议会交代的保证。','我需要的是遇事会兑现的保证。请先问伦敦。'],
  lloyd: ['一个无力偿付的德国，能给法国带来多少赔偿？','把援助的条件写清楚，伦敦才有办法讨论。','海军问题可以另谈。赔款也得让德国付得出来。','那恐怕只是一纸休战。我们还得和德国做邻居。'],
  wilson: ['设想一下，大小国家都能在同一张桌上请求公断。法国愿意给它机会吗？','那就请法国一起把国联盟约写得更有力量。','我可以支持这项保证。至于批准，我得回去面对参议院。','总统能在巴黎签字，不能代替参议院投票。'],
  orlando: ['罗马已有新政府。请告诉我，法国准备如何处理未决议题？','请把建议形成文字，我才能转报。','我可以听取方案，但交换还需政府授权。','新政府必须重新评估这些问题，我不能替它作最终决定。'],
  koo: ['请先看山东的地图。讨论这些权利归属时，中国的意见会写在哪里？','请让秘书处记下您的立场。我希望它能进入正式记录。','我会记得您的支持。也请让公开文本留下痕迹。','如果原则在这里得不到兑现，您要我怎样向国内解释？'],
  journalist: ['明早报纸付印以前，法国代表团愿意让读者知道什么？','我会注明这是法国代表团的公开表态。','独家消息可以谈。我得先判断它值不值得刊发。','走廊上有人谈起一份备忘录。您也听到了吗？'],
  german: ['您肯来花园，至少说明签字之前还有人愿意听。','一条能执行的条约，得给我们留下恢复的可能。','我会转达。今晚这次见面，暂且留在我们之间。','那么我只好告辞。正式的回复会走另一条路。'],
  foch: ['地图上的线挡不住军队。您准备怎样守住它？','那么请给驻军一份清楚的命令。','给我明确的履约条件，再谈撤军期限。','我相信能核查的条文。其余的，只能算愿望。'],
  gray: ['巴黎可以作出保证。您想过华盛顿要如何投票吗？','如果要说服议员，就必须讲清楚美国承担什么责任。','措辞克制一些，我才有机会把它带进辩论。','自动参战？这恐怕正是许多人要投反对票的原因。'],
  secretary: ['签字桌已经备好。特使先生，您的修改还要多久？','我会把表决列进日程。请您准备最后的文本。','我可以调整次序。请在代表离开前把条款送来。','有两个代表团问过离开的车次。我建议您尽快落笔。']
};

const SAVE_KEY = 'versailles1919.conference.v2';
function checkpoint() {
  if (!state.started || movementFrame !== null) return false;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ version: 3, state }));
    return true;
  } catch { return false; }
}

function readSave() {
  try {
    const entry = JSON.parse(localStorage.getItem(SAVE_KEY));
    const s = entry?.state;
    const recognized = entry?.version === 2 && Array.isArray(entry.chosen) ||
      entry?.version === 3 && Array.isArray(s?.meetings);
    if (!recognized || !s?.started ||
      !Number.isInteger(s.day) || s.day < 1 || s.day > 5 || !['morning','evening','treaty','ending'].includes(s.phase) ||
      !ROOM_POSITIONS[s.currentRoom] || !Number.isFinite(s.player?.x) || !Number.isFinite(s.player?.y) ||
      !Object.keys(STAT_LABELS).every(k => Number.isFinite(s.stats?.[k])) ||
      !['promises','evidence','briefings','signatureDeltas'].every(k => Array.isArray(s[k]))) return null;
    return entry;
  } catch { return null; }
}

function migrateLegacyMeetings(entry) {
  const saved = entry.state;
  // Older saves kept the selected option, without a date for purely informational choices.
  const fallbackDay = saved.phase === 'morning' && saved.ap === saved.maxAp
    ? saved.day - 1 : saved.day;
  const meetings = [];
  for (const npc of Object.values(NPCS)) {
    const option = npc.options.find(choice => entry.chosen.includes(choice.id));
    if (!option) continue;
    const promise = saved.promises.find(item => item.npc === npc.short && item.text === option.promise?.text);
    const day = clamp(promise?.day ?? fallbackDay, npc.unlockDay, saved.day);
    meetings.push({ day, npcId: npc.id, optionId: option.id });
  }
  return meetings;
}

function updateResumeButton() {
  const entry = readSave();
  const btn = $('#resumeBtn');
  btn.hidden = !entry;
  if (entry) btn.textContent = entry.state.phase === 'ending' ? '翻阅上次结案档案' : '继续上次会期 · 第 ' + entry.state.day + ' 日';
}

function resumeGame() {
  const entry = readSave();
  if (!entry) { updateResumeButton(); showToast('本机暂时没有可读取的存档'); return; }
  state = Object.assign(clone(INITIAL_STATE), entry.state, { currentNpc: null });
  if (entry.version === 2) state.meetings = migrateLegacyMeetings(entry);
  if (!canStand(state.player.x, state.player.y)) {
    state.player = safeRoomPoint(state.player.x, state.player.y, state.currentRoom);
  }
  state.currentRoom = walkRegion(state.player.x, state.player.y) || state.currentRoom;
  dom.startOverlay.classList.add('hidden');
  dom.soundBtn.dataset.sound = state.soundOn ? 'on' : 'off';
  dom.soundBtn.textContent = state.soundOn ? '音效：开' : '音效：关';
  hideModal();
  syncMusic();
  renderAll();
  followPlayer();
  if (state.phase === 'ending') showEnding(classifyEnding(), state.signatureDeltas);
  else if (state.phase === 'treaty') showFinalTreaty();
  else if (state.phase === 'evening') showDaySummary();
  else if (!state.ap) endDay();
  else setMapNote('会期已恢复 · ' + ROOM_POSITIONS[state.currentRoom].label);
}

const DRAFTS = {
  hard: '法国代表团主张以明确的履约核查和安全保证作为签署条件。',
  balanced: '法国代表团提议分期核查履约情况，由盟国共同审议安全保证与赔偿安排。',
  soft: '法国代表团提议保留复审条款，根据实际偿付能力调整赔偿安排。'
};
function mountResolutionEditor() {
  const initialDraft = () => [DRAFTS[state.draftPosture], ...DIPLOMACY_FILES.filter(f => state.briefings.includes(f.id)).map(f => f.proposal)].join('\n\n');
  const editor = document.createElement('section');
  editor.className = 'resolution-editor';
  editor.innerHTML = '<label for="resolutionBody">决议正文</label><p>立场影响结局指标。你写下的条款将逐字收入结案档案。</p><textarea id="resolutionBody" rows="6" maxlength="8000"></textarea><div class="modal-actions"><small id="draftStatus" role="status"></small><button id="signResolution" class="primary-button" type="button">签署决议并闭幕 →</button></div>';
  dom.modalCard.append(editor);
  const area = $('#resolutionBody');
  const sign = $('#signResolution');
  function refresh() {
    area.value = state.resolutionText ?? initialDraft();
    sign.disabled = !area.value.trim();
    $$('[data-posture]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.posture === state.draftPosture)));
  }
  function saveDraft() { $('#draftStatus').textContent = checkpoint() ? '草稿已存至此浏览器' : '此浏览器未能保存草稿'; }
  $$('[data-posture]').forEach(b => b.onclick = () => { state.draftPosture = b.dataset.posture; refresh(); saveDraft(); });
  area.oninput = () => { state.resolutionText = area.value; sign.disabled = !area.value.trim(); saveDraft(); };
  sign.onclick = () => {
    if (!area.value.trim() || state.phase !== 'treaty') return;
    state.resolutionText = area.value;
    chooseTreaty(state.draftPosture);
  };
  refresh(); saveDraft();
}

function followPlayer() {
  const v = $('#mapViewport');
  const x = dom.map.offsetWidth * state.player.x / 100, y = dom.map.offsetHeight * state.player.y / 100;
  if (x < v.scrollLeft + 35 || x > v.scrollLeft + v.clientWidth - 35) v.scrollLeft = x - v.clientWidth / 2;
  if (y < v.scrollTop + 65 || y > v.scrollTop + v.clientHeight - 25) v.scrollTop = y - v.clientHeight / 2;
}

const KEYS = { arrowup:[0,-1], w:[0,-1], arrowdown:[0,1], s:[0,1], arrowleft:[-1,0], a:[-1,0], arrowright:[1,0], d:[1,0] };
const held = new Set();
let freeFrame = null;
function stopFreeWalk() {
  held.clear();
  if (freeFrame === null) return;
  cancelAnimationFrame(freeFrame);
  freeFrame = null;
  if (movementFrame === null) dom.player.classList.remove('walking');
  checkpoint();
}
function beginFreeStep(event, key) {
  if (!KEYS[key]) return;
  event.preventDefault(); held.add(key);
  if (freeFrame !== null) return;
  let last = performance.now() - 12;
  dom.player.classList.add('walking');
  function tick(now) {
    if (!held.size || !canExplore() || movementFrame !== null) { stopFreeWalk(); return; }
    let dx = 0, dy = 0;
    for (const k of held) { dx += KEYS[k][0]; dy += KEYS[k][1]; }
    const dist = Math.min(40, now-last) * .17 / (Math.hypot(dx,dy) || 1);
    last = now;
    const p = state.player;
    const x = p.x + dx * dist * 100 / dom.map.offsetWidth;
    const y = p.y + dy * dist * 100 / dom.map.offsetHeight;
    if (canStand(x, p.y)) p.x = x;
    if (canStand(p.x, y)) p.y = y;
    const id = walkRegion(p.x,p.y);
    if (id && id !== state.currentRoom) { state.currentRoom = id; renderSandbox(); }
    renderPlayer(); followPlayer();
    freeFrame = requestAnimationFrame(tick);
  }
  freeFrame = requestAnimationFrame(tick);
}

let musicTimer = null;
let beat = 0;
const HARMONY = [[50,57,65],[55,62,67],[48,55,64],[53,60,65],[46,53,62],[52,59,67],[45,57,64],[50,57,65]];
const MELODY = [69,0,72,70,69,67,67,64,0,65,69,72,74,0,70,71,67,64,69,67,61,62,0,0];
function piano(note, length, level, delay = 0) {
  if (!note) return;
  const now = audioContext.currentTime + delay;
  const osc = audioContext.createOscillator(), env = audioContext.createGain();
  osc.type = 'triangle'; osc.frequency.value = 440 * 2 ** ((note - 69) / 12);
  env.gain.setValueAtTime(.0001,now); env.gain.exponentialRampToValueAtTime(level,now+.018);
  env.gain.exponentialRampToValueAtTime(.0001,now+length);
  osc.connect(env); env.connect(audioContext.destination); osc.start(now); osc.stop(now+length);
}
function syncMusic() {
  clearInterval(musicTimer); musicTimer = null;
  $('#musicBtn').textContent = state.musicOn ? '配乐：开' : '配乐：关';
  if (!state.musicOn || !state.started || document.hidden || state.phase === 'ending') return;
  try {
    audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
    audioContext.resume().catch(() => {});
    const play = () => {
      const chord = HARMONY[Math.floor(beat / 3)];
      if (beat % 3 === 0) piano(chord[0], .75, .032);
      else { piano(chord[1], .39, .019); piano(chord[2], .43, .014); }
      piano(MELODY[beat], .64, .025);
      beat = (beat + 1) % MELODY.length;
    };
    play(); musicTimer = setInterval(play, 545);
  } catch { $('#musicBtn').textContent = '配乐不可用'; }
}

function delegateArtId(npcId) {
  // Tittoni keeps Orlando's original NPC ID for saved games and dialogue choices.
  return npcId === 'orlando' ? 'tittoni' : npcId;
}

function setupConference() {
  $$('.room').forEach(el => {
    const id = el.dataset.room;
    const [x,y,w,h,label] = FLOOR_PLAN[id];
    Object.assign(el.style, {left:x+'%',top:y+'%',width:w+'%',height:h+'%'});
    el.querySelector('b').textContent = label;
    el.setAttribute('aria-label','前往'+label);
  });
  setupHall();
  $$('.npc').forEach(el => {
    const artId = delegateArtId(el.dataset.npc);
    el.style.setProperty('--figure', `url("assets/conference/${artId}.png")`);
  });
  dom.map.addEventListener('click', event => {
    if (event.target.closest('.room,.npc,.floor-staff') || !canExplore() || movementFrame !== null) return;
    const rect = dom.map.getBoundingClientRect(), x = (event.clientX-rect.left)*100/rect.width, y = (event.clientY-rect.top)*100/rect.height;
    if (walkRegion(x,y) === 'corridor') movePlayerTo(x,y,'corridor');
  });
  document.addEventListener('keyup', e => { held.delete(e.key.toLowerCase()); if (!held.size) stopFreeWalk(); });
  window.addEventListener('blur',stopFreeWalk);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopFreeWalk(); syncMusic(); });
  $('#musicBtn').onclick = () => { state.musicOn = !state.musicOn; syncMusic(); checkpoint(); };
  $('#saveBtn').onclick = () => showToast(checkpoint() ? '已存至此浏览器，可从封面继续。' : '暂未保存。请在停步后重试，并检查浏览器存储权限。');
  $('#resumeBtn').onclick = resumeGame;
  updateResumeButton();
}
