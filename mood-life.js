/* Use the existing chat completion. No independent timer or API client. */
(() => {
 'use strict';
 const kinds={moment:'主动发动态',diary:'主动写日记',scene:'主动写小剧场'};
 const hints={moment:'朋友圈可见。用生活化短句分享感受，隐去私聊原文、姓名和隐私。',diary:'仅写入自己的日记。用第一人称写下具体细节和没说出口的话。',scene:'只在心声展示。写一段想象中的小剧场，有动作和对白，不当成真实经历。'};
 const clean=(s,n)=>typeof s==='string'&&!/^(?:\.{3}|待生成|null|undefined|无)$/i.test(s.trim())?s.trim().slice(0,n):'';
 const settings=c=>c.moodSettings||{};
 const enabled=c=>Object.keys(kinds).filter(k=>settings(c)[k]===true);
 const interval=c=>[10,30,120].includes(settings(c).minutes)?settings(c).minutes:30;
 const eligible=c=>chatList.includes(c)&&!window.ContactLink?.blocked(c)&&!c.isBlocked&&!c.isUserBlocked;
 const pending=new WeakSet();
 function plan(c,scheduled=false){
  if(!eligible(c))return null;
  const allowed=enabled(c).filter(k=>(k==='moment')===scheduled);
  if(!allowed.length)return null;
  const v=c.currentHeartVoice||{};
  const instruction=scheduled?
   '只决定是否在朋友圈发布一条动态。返回 {"action":"POST","content":"正文"} 或 {"action":"NONE"}。不可发消息或通话。':
   '照常生成 replies 和 heartVoice，心声里的 mutter 是角色的一句小声吐槽。依据本轮心声再决定是否写日记、构想小剧场。两者独立可选，通常不写，只有触动时才写。顶层 moodLife 默认为 []，有内容时才放入 {"kind":"类型","text":"正文","mood":"心情"}，每种最多一条，不得发朋友圈。';
  return {allowed,revision:c.contactRevision||0,scheduled,prompt:'\n【主动生活】'+instruction+
   '\n上次心声（情绪参考）'+JSON.stringify([clean(v.content,300),clean(v.mutter,100)])+
   '\n结合性格、最近对话及此刻心情判断，争执后也可以沉默。不要重复旧内容或透露私人对话。每项最多 450 字。\n'+allowed.map(k=>k+'：'+hints[k]).join('\n')+'\n'};
 }
 function apply(c,request,data){
  if(!request||!eligible(c)||request.revision!==(c.contactRevision||0))return false;
  const seen=new Set(),now=Date.now(),stamp=MiuApi.localStamp(c);
  for(const row of (Array.isArray(data)?data:[data]).slice(0,2)){
   const kind=row?.kind,text=clean(row?.text,1800);
   if(!request.allowed.includes(kind)||!enabled(c).includes(kind)||seen.has(kind)||!text||/<[^>]+>/.test(text))continue;
   if(kind==='moment'){
    if(momentList.some(m=>String(m.userId)===String(c.id)&&m.content===text))continue;
    let id=now;
    while(momentList.some(m=>String(m.id)===String(id)))id++;
    momentList.unshift({id,userId:c.id,userName:c.name,userAvatar:c.avatar,pinned:row.pinned===true,pinnedAt:row.pinned===true?now:0,
     handle:'@'+c.name,...stamp,time:stamp.localDate+' '+stamp.localTime,content:text,images:[],likes:0,isLiked:false,comments:[]});
    globalData.moments=momentList;
   }else{
    const list=kind==='diary'?(c.diaryEntries??=[]):(c.moodScenes??=[]);
    if(list.some(x=>x.content===text))continue;
    list.push({content:text,timestamp:now,...stamp,mood:clean(row.mood,24)});
   }
   seen.add(kind);
  }
  if(seen.has('moment')){window.renderMomentFeed?.();window.showNotification?.(c,'发布了新动态')}
  if(seen.has('diary'))window.DiaryUI?.refreshFeed?.(c.id);
  if(seen.size)document.dispatchEvent(new CustomEvent('mood-life-change',{detail:c}));
  return !!seen.size;
 }
 async function tick(){
  if(!Archive.writable())return;
  for(const c of [...chatList]){
   if(!settings(c).moment||pending.has(c)||!eligible(c))continue;
   const now=Date.now();
   if(!c.lastMomentCheck){c.lastMomentCheck=now;continue}
   if(now-c.lastMomentCheck<interval(c)*60000)continue;
   pending.add(c);c.lastMomentCheck=now;
   try{
    await db.chats.put(c);
    if(eligible(c)&&settings(c).moment)await triggerAiSocialAction(c,'moment');
   }catch(e){console.warn('动态检查未完成',e)}finally{pending.delete(c)}
  }
 }
 function node(tag,text,cls){
  const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;
 }
 function open(c){
  if(!c||document.querySelector('.mood-sheet'))return;
  const dialog=node('dialog','','mood-sheet'),head=node('header'),cancel=node('button','取消'),done=node('button','完成');
  dialog.setAttribute('aria-label','主动生活');head.append(cancel,node('strong','主动生活'),done);
  const body=node('div','','ml-body'),inputs={},writing=node('section'),social=node('section');
  const paths={
   diary:'M5 3h13a2 2 0 0 1 2 2v16H6a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2Zm-2 15a3 3 0 0 1 3-3h14M8 3v12m4-7h4',
   scene:'M3 10h18v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Zm0 0L2 6l18-4 1 4-18 4Zm4-5 3 3m3-4 3 3',
   moment:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM3 12h18M12 3c5 5 5 13 0 18-5-5-5-13 0-18Z'
  };
  for(const key of ['diary','scene','moment']){
   const row=node('label'),input=node('input'),copy=node('span',({diary:'写日记',scene:'写小剧场',moment:'主动发动态'})[key]);
   const icon=node('i');icon.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[key]+'"/></svg>';
   input.type='checkbox';input.setAttribute('role','switch');input.setAttribute('aria-label',kinds[key]);input.checked=settings(c)[key]===true;
   inputs[key]=input;row.append(icon,copy,input);(key==='moment'?social:writing).append(row);
  }
  const line=node('div','','ml-interval'),select=node('select');
  select.setAttribute('aria-label','动态检查间隔');
  for(const n of [10,30,120])select.add(new Option(n===120?'2 小时':n+' 分钟',n));
  select.value=interval(c);line.append(node('span','检查间隔'),select);social.append(line);
  const sync=()=>{line.hidden=!inputs.moment.checked};inputs.moment.onchange=sync;sync();
  const status=node('p','页面运行时单独调用聊天 API，角色自行决定是否发布。');
  status.setAttribute('role','status');
  const author=node('div','','ml-author'),clock=MiuApi.localStamp(c);
  author.append(node('strong',c.name),node('span',clock.localDate+'  '+clock.localTime));
  body.append(author,node('h3','随聊天生成'),writing,node('p','每轮回复时根据心情决定，可不写。不额外调用 API。'),node('h3','朋友圈'),social,status);
  dialog.append(head,body);
  cancel.onclick=()=>dialog.close();dialog.onclose=()=>dialog.remove();
  dialog.onkeydown=e=>e.stopPropagation();
  dialog.oncancel=e=>{if(done.disabled)e.preventDefault()};
  done.onclick=async()=>{
   if(done.disabled||!chatList.includes(c))return;
   cancel.disabled=done.disabled=true;
   const old=c.moodSettings,previous=c.lastMomentCheck;
   c.moodSettings={minutes:Number(select.value)};
   for(const key in inputs)c.moodSettings[key]=inputs[key].checked;
   if(c.moodSettings.moment&&!old?.moment)c.lastMomentCheck=Date.now();
   try{
    if(!Archive.writable())throw Error();
    await db.chats.put(c);
   }catch{c.moodSettings=old;c.lastMomentCheck=previous;status.textContent='未能保存，请检查存储空间后重试。';cancel.disabled=done.disabled=false;return}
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
   a.append(node('small',[item.localDate?item.localDate+' '+item.localTime:new Date(item.timestamp).toLocaleString('zh-CN'),item.mood].filter(Boolean).join(' · ')),node('p',item.content));
   list.append(a);
  }
 }
 window.MoodLife={plan,apply,open,draw,tick};
})();
