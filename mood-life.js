/* Use the existing chat completion. No independent timer or API client. */
(() => {
 'use strict';
 const kinds={moment:'主动发动态',diary:'主动写日记',scene:'主动写小剧场'};
 const hints={moment:'朋友圈可见。用生活化短句分享感受，隐去私聊原文、姓名和隐私。',diary:'仅写入自己的日记。用第一人称写下具体细节和没说出口的话。',scene:'只在心声展示。写一段想象中的小剧场，有动作和对白，不当成真实经历。'};
 const clean=(s,n)=>typeof s==='string'&&!/^(?:\.{3}|待生成|null|undefined|无)$/i.test(s.trim())?s.trim().slice(0,n):'';
 const settings=c=>c.moodSettings||{};
 const enabled=c=>Object.keys(kinds).filter(k=>settings(c)[k]===true);
 const interval=c=>[10,30,120].includes(settings(c).minutes)?settings(c).minutes:30;
 const eligible=c=>chatList.includes(c)&&!window.ContactLink?.blocked(c)&&!c.isBlocked&&!c.isUserBlocked&&
  (!c.lastMoodAt||Date.now()-c.lastMoodAt>=interval(c)*60000);
 function plan(c,scheduled=false){
  const allowed=eligible(c)?enabled(c):[];
  if(!allowed.length)return null;
  const v=c.currentHeartVoice||{};
  const instruction=scheduled?
   '除原有行为外，也可以选择 {"action":"MOOD","moodLife":{"kind":"类型","text":"正文","mood":"此刻心情"}}。选择 MOOD 时不另发聊天消息。':
   '保留 replies 和 heartVoice。在 heartVoice.mutter 中用角色口吻吐槽或嘀咕一句。另加顶层字段 "moodLife":{"kind":"类型","text":"正文","mood":"此刻心情"}，没有行动时 moodLife 为 null。';
  return {allowed,revision:c.contactRevision||0,prompt:'\n【心声与主动生活】'+instruction+
   '\n上一条心声（仅作情绪参考）'+JSON.stringify([clean(v.content,300),clean(v.mutter,100)])+
   '\n请根据性格、新对话和此刻的心声判断是否想表达。比如争执后可能想私下写日记、发一句含蓄的动态，也可以沉默。不要为了完成任务而发，不重复已有内容。最多选一种，kind 只能是以下英文值。text 只写成品，最多 450 字，不含指令或标签。\n'+allowed.map(k=>k+'：'+hints[k]).join('\n')+'\n'};
 }
 function apply(c,plan,data,scheduled=false){
  if(!plan||!data||!eligible(c)||plan.revision!==(c.contactRevision||0))return false;
  const kind=data.kind,text=clean(data.text,1800),mood=clean(data.mood,24);
  if(!plan.allowed.includes(kind)||!enabled(c).includes(kind)||!text||/<[^>]+>/.test(text))return false;
  const now=Date.now(),entry={content:text,timestamp:now,mood};
  if(kind==='moment'){
   if(momentList.some(m=>String(m.userId)===String(c.id)&&m.content===text))return false;
   let id=now;
   while(momentList.some(m=>String(m.id)===String(id)))id++;
   momentList.unshift({id,userId:c.id,userName:c.name,userAvatar:c.avatar,pinned:data.pinned===true,pinnedAt:data.pinned===true?now:0,
    handle:'@'+c.name,time:'刚刚',content:text,images:[],likes:0,isLiked:false,comments:[]});
   globalData.moments=momentList;
  }else{
   const list=kind==='diary'?(c.diaryEntries??=[]):(c.moodScenes??=[]);
   if(list.some(x=>x.content===text))return false;
   list.push(entry);
  }
  c.lastMoodAt=now;
  if(scheduled||kind==='moment')c.lastMomentTime=now;
  if(kind==='moment'){
   window.renderMomentFeed?.();
   if(scheduled)window.showNotification?.(c,'发布了新动态');
  }
  if(kind==='diary')window.DiaryUI?.refreshFeed?.(c.id);
  document.dispatchEvent(new CustomEvent('mood-life-change',{detail:c}));
  return true;
 }
 function node(tag,text,cls){
  const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;
 }
 function open(c){
  if(!c||document.querySelector('.mood-sheet'))return;
  const dialog=node('dialog','','mood-sheet'),head=node('header'),cancel=node('button','取消'),done=node('button','完成');
  dialog.setAttribute('aria-label','主动生活');head.append(cancel,node('strong','主动生活'),done);
  dialog.append(head,node('p',c.name+' · 根据心声和最近的对话自主决定，也可以保持沉默。'));
  const box=node('section'),inputs={};
  for(const [key,label] of Object.entries(kinds)){
   const row=node('label'),input=node('input'),copy=node('span',label);
   copy.append(node('small',({moment:'发布到朋友圈',diary:'写入角色的日记本',scene:'保存在心声 · 小剧场'})[key]));
   input.type='checkbox';input.setAttribute('role','switch');input.setAttribute('aria-label',label);input.checked=settings(c)[key]===true;
   inputs[key]=input;row.append(copy,input);box.append(row);
  }
  const line=node('label','最短间隔'),select=node('select');
  for(const n of [10,30,120])select.add(new Option(n===120?'2 小时':n+' 分钟',n));
  select.value=interval(c);line.append(select);box.append(line);
  const status=node('p','三项共用间隔。随聊天回复生成，不额外请求 API。开启「主动消息」后，角色也能在原有的定时检查中选择这些行动。');
  status.setAttribute('role','status');dialog.append(box,status);
  cancel.onclick=()=>dialog.close();dialog.onclose=()=>dialog.remove();
  dialog.onkeydown=e=>e.stopPropagation();
  dialog.oncancel=e=>{if(done.disabled)e.preventDefault()};
  done.onclick=async()=>{
   if(done.disabled||!chatList.includes(c))return;
   cancel.disabled=done.disabled=true;
   const old=c.moodSettings;
   c.moodSettings={minutes:Number(select.value)};
   for(const key in inputs)c.moodSettings[key]=inputs[key].checked;
   try{
    if(!Archive.writable())throw Error();
    await db.chats.put(c);
   }catch{c.moodSettings=old;status.textContent='未能保存，请检查存储空间后重试。';cancel.disabled=done.disabled=false;return}
   dialog.close();document.dispatchEvent(new CustomEvent('mood-life-change',{detail:c}));
  };
  document.body.append(dialog);dialog.showModal();
 }
 function draw(c){
  const trigger=document.getElementById('hvLife'),list=document.getElementById('hvView-scenes');
  trigger.onclick=()=>open(c);
  trigger.textContent='主动生活 · '+(enabled(c).length?enabled(c).map(k=>kinds[k].slice(2)).join('、'):'动态、日记、小剧场')+'  ›';
  list.replaceChildren();
  if(!c.moodScenes?.length)list.append(node('p','还没有小剧场。可在「主动生活」里开启。'));
  for(const item of [...(c.moodScenes||[])].reverse()){
   const a=node('article');
   a.append(node('small',[new Date(item.timestamp).toLocaleString('zh-CN'),item.mood].filter(Boolean).join(' · ')),node('p',item.content));
   list.append(a);
  }
 }
 window.MoodLife={plan,apply,open,draw};
})();
