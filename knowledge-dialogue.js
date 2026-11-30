'use strict';
function dialogueTopics(npcId, day) { return (DIPLOMATIC_DIALOGUES[npcId] || []).filter(t=>t[5]<=day); }
function resolveHistoricalQuestion(npcId, day, question, topicId=null) {
 if (!topicId && /未来|后来|二战|希特勒|192[0-9]|193[0-9]|194[0-9]|预言|预测|最终结果/.test(question)) return {text:CHAT_FALLBACK,topic:"权限边界",refs:[]};
 const list=dialogueTopics(npcId,day);
 const topic=topicId ? list.find(t=>t[0]===topicId) : list.find(t=>new RegExp(t[2],'i').test(question));
 return topic ? {text:topic[3],topic:topic[1],refs:topic[4]} : {text:CHAT_FALLBACK,topic:'权限边界',refs:[]};
}
function chatHistory(npcId) { state.dialogueLog ||= {}; return state.dialogueLog[npcId] ||= []; }

const DAILY_QUESTION_LIMIT = 4;

function todaysQuestions(npcId) {
  return chatHistory(npcId).filter(turn => turn.day === state.day);
}

function meetingOpening(npc) {
  if (!lastMeetingOption(npc)) return TALKS[npc.id][0];
  const newTopic = dialogueTopics(npc.id, state.day).find(topic => topic[5] === state.day);
  return newTopic
    ? `特使先生，今天我们可以就「${newTopic[1]}」继续交换意见。`
    : '特使先生，又见面了。上次桌上还有几项议题，您今天想先谈哪一项？';
}

function meetingHeader(npc, status, memory) {
  const portrait = `assets/portraits/${delegateArtId(npc.id)}.jpg`;
  return `<header class="dialogue-top meeting-header">
    <div class="dialogue-heading" data-npc="${npc.id}">
      <img class="meeting-portrait" src="${portrait}" alt="">
      <div>
        <div class="meeting-location">${currentDay().name} · ${ROOM_POSITIONS[npc.room].label} · ${status}</div>
        <h2 class="dialogue-name" id="meetingName" tabindex="-1">${npc.name}</h2>
        <div class="dialogue-role">${npc.role}</div>
        <details class="meeting-memory"><summary>会谈备忘</summary><p>${escapeHtml(memory)}</p></details>
      </div>
    </div>
  </header>`;
}

function meetingBubbleHtml(id, name, message) {
  const side = id === 'envoy' ? 'kb-player' : 'kb-npc';
  const sprite = `<img class="speaker-icon" src="assets/conference/${delegateArtId(id)}.png" alt="">`;
  return `<div class="meeting-turn ${side}">${sprite}<div class="kb-bubble ${side}"><small>${escapeHtml(name)}</small><p>${escapeHtml(message)}</p></div></div>`;
}

function renderChat(npcId) {
 const npc=NPCS[npcId], log=todaysQuestions(npcId), box=$('#chatTranscript'); if(!box)return;
 let lines = meetingBubbleHtml(npcId, npc.short, meetingOpening(npc));
 for (const turn of log) {
   lines += meetingBubbleHtml('envoy', '你 · 法国特使', turn.question);
   lines += meetingBubbleHtml(npcId, npc.short, turn.answer);
 }
 box.innerHTML = lines;
 box.scrollTop=box.scrollHeight;
 $('#chatCounter').textContent = `今日 ${log.length}/${DAILY_QUESTION_LIMIT} 次试探`;
 const exhausted = log.length >= DAILY_QUESTION_LIMIT;
 $$('.kb-topic',dom.dialogueContent).forEach(button => { button.disabled = exhausted; });
 $('#chatInput').disabled = exhausted;
 $('#chatSend').disabled = exhausted;
}

function mountHistoricalChat(npcId) {
 const npc = NPCS[npcId];
 const body = $('.dialogue-body', dom.dialogueContent);
 const topics = dialogueTopics(npcId, state.day);
 const chat = document.createElement('section');
 chat.className = 'kb-chat';
 chat.innerHTML = `
   <div class="kb-chat-head"><span>会谈 · 自由试探</span><small id="chatCounter"></small></div>
   <div class="kb-chat-notice">历史约束下的虚构对话 · 本地规则式响应</div>
   <div id="chatTranscript" class="kb-transcript" role="log" aria-live="polite"></div>
   <div class="kb-topics">${topics.map(([id, title, , , , day]) => `
     <button type="button" class="kb-topic" data-topic="${escapeHtml(id)}">${escapeHtml(title)}
       ${day === state.day && day > npc.unlockDay ? '<small>今日开放</small>' : ''}
     </button>`).join('')}</div>
   <form id="chatForm" class="kb-chat-form">
     <input id="chatInput" maxlength="180" autocomplete="off" placeholder="输入想向代表了解的问题" aria-label="向代表提问">
     <button id="chatSend" type="submit">发送</button>
   </form>
   <small class="kb-chat-notice">试探不消耗会面次数。正式回应会形成当日会谈记录。</small>
   ${meetingRecordHtml(npcId, true)}`;
 body.prepend(chat);
 const input = $('#chatInput');
 function send(question, topicId) {
   const text = question.trim();
   if (!text || state.currentNpc !== npcId || hasMetToday(npcId) ||
     todaysQuestions(npcId).length >= DAILY_QUESTION_LIMIT) return;
   const answer = resolveHistoricalQuestion(npcId, state.day, text, topicId);
   chatHistory(npcId).push({
     day: state.day, question: text, answer: answer.text, topic: answer.topic, refs: answer.refs, kind: 'FICTION'
   });
   input.value = '';
   renderChat(npcId);
   checkpoint();
 }
 $$('.kb-topic', chat).forEach((button, index) => {
   button.onclick = () => send('请谈谈：' + topics[index][1], button.dataset.topic);
 });
 $('#chatForm').onsubmit = (event) => {
   event.preventDefault();
   send(input.value);
 };
 renderChat(npcId);
}

function meetingRecordHtml(npcId, showPrevious = false) {
 const log = showPrevious
   ? chatHistory(npcId).filter(turn => turn.day < state.day)
   : todaysQuestions(npcId);
 if (!log.length) return '';
 return `<details class="kb-record"><summary>${showPrevious ? '往日问答' : '今日试探记录'}（${log.length}轮）</summary>
   ${log.map(turn => `<p><b>${showPrevious ? `第 ${escapeHtml(turn.day)} 日 · ` : ''}你：</b>${escapeHtml(turn.question)}</p>
     <p><b>代表：</b>${escapeHtml(turn.answer)}</p>`).join('')}
 </details>`;
}
function historicalBriefingHtml(day) {
 const iso=`1919-06-${23+day}`;
 const allowed=HISTORICAL_KB.facts.filter(f=>f.available_from_conservative<=iso&&['F001','F002','F004','F009','F012','F014'].includes(f.fact_id));
 // Only selected conference-level facts, disclosed as dramatized delegation briefing; no private source excerpts.
 return `<section class="kb-brief"><b>历史基线 · 6月${23+day}日</b><p>德国已于6月23日接受签署条件。以下为按日期开放的策划者整理史料；本局后续方案属于反事实。</p>${allowed.slice(-3).map(f=>`<p>${escapeHtml(f.statement_zh)} <small>〔${escapeHtml(f.evidence.source_id)} · p.${f.evidence.pdf_page}〕</small></p>`).join('')}</section>`;
}
