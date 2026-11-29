'use strict';
function dialogueTopics(npcId, day) { return (DIPLOMATIC_DIALOGUES[npcId] || []).filter(t=>t[5]<=day); }
function resolveHistoricalQuestion(npcId, day, question, topicId=null) {
 if (!topicId && /未来|后来|二战|希特勒|192[0-9]|193[0-9]|194[0-9]|预言|预测|最终结果/.test(question)) return {text:CHAT_FALLBACK,topic:"权限边界",refs:[]};
 const list=dialogueTopics(npcId,day);
 const topic=topicId ? list.find(t=>t[0]===topicId) : list.find(t=>new RegExp(t[2],'i').test(question));
 return topic ? {text:topic[3],topic:topic[1],refs:topic[4]} : {text:CHAT_FALLBACK,topic:'权限边界',refs:[]};
}
function chatHistory(npcId) { state.dialogueLog ||= {}; return state.dialogueLog[npcId] ||= []; }

function meetingHeader(npc, status, memory) {
  const portrait = npc.id === 'orlando'
    ? 'assets/conference/italian-delegate.png'
    : `assets/portraits/${npc.id}.jpg`;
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
  const move = `<img class="speaker-icon" src="assets/conference/${id}.png" alt="">`;
  return `<div class="meeting-turn ${side}">${move}<div class="kb-bubble ${side}"><small>${escapeHtml(name)}</small><p>${escapeHtml(message)}</p></div></div>`;
}

function renderChat(npcId) {
 const npc=NPCS[npcId], log=chatHistory(npcId), box=$('#chatTranscript'); if(!box)return;
 let lines = meetingBubbleHtml(npcId, npc.short, TALKS[npcId][0]);
 for (const turn of log) {
   lines += meetingBubbleHtml('envoy', '你 · 法国特使', turn.question);
   lines += meetingBubbleHtml(npcId, npc.short, turn.answer);
 }
 box.innerHTML = lines;
 box.scrollTop=box.scrollHeight;
 const counter=$('#chatCounter'); if(counter)counter.textContent=`${log.length}/4 次试探 · 不消耗会面次数`;
 const disabled=log.length>=4; $$('.kb-topic',dom.dialogueContent).forEach(b=>b.disabled=disabled); $('#chatInput').disabled=disabled; $('#chatSend').disabled=disabled;
}
function mountHistoricalChat(npcId) {
 const npc=NPCS[npcId], body=$('.dialogue-body',dom.dialogueContent); if(!body)return;
 const topics=dialogueTopics(npcId,state.day);
 const div=document.createElement('section'); div.className='kb-chat';div.innerHTML=`<div class="kb-chat-head"><span>会谈 · 自由试探</span><small id="chatCounter"></small></div><div class="kb-chat-notice">历史约束下的虚构对话 · 本地规则式响应，非实时大模型 · 先问再决定</div><div id="chatTranscript" class="kb-transcript" role="log" aria-live="polite"></div><div class="kb-topics">${topics.map(t=>`<button type="button" class="kb-topic" data-topic="${t[0]}">${escapeHtml(t[1])}</button>`).join('')}</div><form id="chatForm" class="kb-chat-form"><input id="chatInput" maxlength="180" autocomplete="off" placeholder="输入问题，如：这项保证需要谁批准？" aria-label="向代表提问"><button id="chatSend" type="submit">发送</button></form><small class="kb-chat-notice">试探不改变指标；下方正式选择才会消耗一次会面并形成承诺。</small>`;
 body.prepend(div);
 const send=(q,topicId)=>{q=q.trim();if(!q||state.currentNpc!==npcId||npc.resolved||chatHistory(npcId).length>=4)return;const r=resolveHistoricalQuestion(npcId,state.day,q,topicId);chatHistory(npcId).push({day:state.day,question:q,answer:r.text,topic:r.topic,refs:r.refs,kind:'FICTION'});$('#chatInput').value='';renderChat(npcId);checkpoint();};
 $$('.kb-topic',div).forEach(b=>b.onclick=()=>send('请谈谈：'+b.textContent,b.dataset.topic)); $('#chatForm').onsubmit=e=>{e.preventDefault();send($('#chatInput').value);};renderChat(npcId);
}
function meetingRecordHtml(npcId) {
 const log=chatHistory(npcId);if(!log.length)return '';
 return `<details class="kb-record"><summary>本场试探记录（${log.length}轮）</summary>${log.map(t=>`<p><b>你：</b>${escapeHtml(t.question)}</p><p><b>代表：</b>${escapeHtml(t.answer)}</p>`).join('')}</details>`;
}
function historicalBriefingHtml(day) {
 const iso=`1919-06-${23+day}`;
 const allowed=HISTORICAL_KB.facts.filter(f=>f.available_from_conservative<=iso&&['F001','F002','F004','F009','F012','F014'].includes(f.fact_id));
 // Only selected conference-level facts, disclosed as dramatized delegation briefing; no private source excerpts.
 return `<section class="kb-brief"><b>历史基线 · 6月${23+day}日</b><p>德国已于6月23日接受签署条件。以下为按日期开放的策划者整理史料；本局后续方案属于反事实。</p>${allowed.slice(-3).map(f=>`<p>${escapeHtml(f.statement_zh)} <small>〔${escapeHtml(f.evidence.source_id)} · p.${f.evidence.pdf_page}〕</small></p>`).join('')}</section>`;
}
