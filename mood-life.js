/* Chat decides intent only. One shared publisher handles both triggers. */
(() => {
 'use strict';
 const kinds={moment:'定时发布',onChat:'聊天触发',quiet:'安静时段',diary:'主动写日记',scene:'主动写小剧场'};
 const hints={moment:'朋友圈可见。用生活化短句分享感受，隐去私聊原文、姓名和隐私。',diary:'仅写入自己的日记。用第一人称写下具体细节和没说出口的话。'};
 function storyPrompt(c){
  const recent=(c.moodScenes||[]).slice(-5).map(x=>[x.tag,x.title,x.content?.slice(0,30)]);
  return `小剧场是独立的虚构文字番外，不影响现实聊天与记忆。有灵感才写，可一次写1至3篇，每篇单独放入 moodLife，宁缺毋滥。对象为 {"kind":"scene","title":"短篇名","tag":"自拟题材","text":"分段的完整小说正文"}。
没有题材清单。可以把两个人放在平行世界，也可以只写此时生活的另一种可能。自由改变年代、身份、叙述者、篇幅、节奏和结局。若选择R18亲密题材，仅限明确为成年且双方自愿的角色，标为R18。根据人物关系自然选择，不必每次写爱情。
让读者从一句话或一个动作认出角色。写具体发生的事，给每篇一个独有的细节。可轻可重，可长可短，不套固定开头、反转或收尾。正文用自然段，直接引语用中文双引号，不写栏目、帖子、聊天记录、人物状态、心声、日记、分析或感想。不复述本轮内容。每篇约100至400字，同轮多篇总计尽量不超过600字。各篇在设定和冲突上拉开距离，不能是同一情节换皮。以下仅为近期作品资料，请避开相似桥段和题名：${JSON.stringify(recent)}。`;
 }
 function normalize(s){
  return typeof s==='string'?s.normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu,''):'';
 }
 function overlaps(a,b){
  const n=Math.min(a.length,b.length);
  if(!n)return false;
  if(a===b)return true;
  if(n<6)return false;
  if(a.includes(b)||b.includes(a))return true;
  if(n<10)return false;
  if(a.length>b.length)[a,b]=[b,a];
  const grams=new Set();
  for(let i=0;i<b.length-2;i++)grams.add(b.slice(i,i+3));
  let hit=0;
  for(let i=0;i<a.length-2;i++)if(grams.has(a.slice(i,i+3)))hit++;
  return hit/(n-2)>.62;
 }
 function makeScene(c,row,data,result){
  const title=clean(row.title,36),content=clean(row.text,1800),tag=clean(row.tag,14);
  if(!content||/<[^>]+>|https?:\/\//i.test([title,tag,content].join(' ')))return;
  const past=c.moodScenes||[];
  if(past.some(x=>(title&&normalize(x.title)===normalize(title))||normalize(x.content)===normalize(content)))return;
  const prior=[];
  for(const v of [result?.heartVoice,c.currentHeartVoice,...(c.heartVoiceHistory||[]).slice(-10).map(x=>x.voice)]){
   if(v)prior.push(v.content,v.mutter,v.quote,v.bottomText);
  }
  for(const x of past.slice(-15))prior.push(x.content,...(x.items||[]).map(y=>y.line));
  for(const m of (c.messages||[]).slice(-8))if(typeof m.text==='string'&&m.text.length<8000)prior.push(m.text);
  for(const d of (c.diaryEntries||[]).slice(-3))prior.push(d.content);
  for(const x of data)if(x?.kind==='diary')prior.push(x.text);
  const blocked=prior.map(normalize).filter(Boolean);
  if(blocked.some(s=>normalize(title)===s))return;
  const key=normalize(content);
  if(!key||blocked.some(s=>overlaps(key,s)))return;
  for(const line of content.split(/\n+/)){
   const part=normalize(line);
   if(part.length>=12&&blocked.some(s=>overlaps(part,s)))return;
  }
  return {title,tag,content};
 }
 const clean=(s,n)=>typeof s==='string'&&!/^(?:\.{3}|待生成|null|undefined|无)$/i.test(s.trim())?s.trim().slice(0,n):'';
 const settings=c=>c.moodSettings||{};
 const enabled=c=>Object.keys(kinds).filter(k=>k!=='quiet'&&settings(c)[k]===true);
 const periods=s=>s.periods?.length?s.periods:[{start:'09:00',end:'22:00',min:1,max:3}];
 const within=(time,a,b)=>a<b?time>=a&&time<b:time>=a||time<b;
 const quiet=(s,t)=>s.quiet&&within(t,s.quietStart,s.quietEnd);
 function slot(c,stamp){
  const s=settings(c),t=stamp.localTime;
  if(!s.moment||quiet(s,t))return null;
  const p=periods(s).find(r=>within(t,r.start,r.end));
  if(!p)return null;
  const day=Date.parse(stamp.localDate+'T00:00:00Z')-(t<p.start?86400000:0);
  const key=day+'-'+p.start+'-'+p.end;
  let hash=0;
  for(const x of c.id+key)hash=(hash*31+x.charCodeAt(0))>>>0;
  const target=p.min+hash%(p.max-p.min+1);
  const count=momentList.filter(r=>String(r.userId)===String(c.id)&&r.localTime&&r.localDate&&
   within(r.localTime,p.start,p.end)&&Date.parse(r.localDate+'T00:00:00Z')-(r.localTime<p.start?86400000:0)===day).length;
  if(count>=target)return null;
  const minutes=t=>Number(t.slice(0,2))*60+Number(t.slice(3));
  const length=(minutes(p.end)-minutes(p.start)+1440)%1440;
  const elapsed=(minutes(t)-minutes(p.start)+1440)%1440;
  return elapsed>=Math.floor(length*count/target)?key:null;
 }
 const eligible=c=>chatList.includes(c)&&!window.ContactLink?.blocked(c)&&!c.isBlocked&&!c.isUserBlocked;
 const pending=new WeakSet();
 function plan(c){
  if(!eligible(c))return null;
  const allowed=enabled(c).filter(k=>k==='diary'||k==='scene');
  const onChat=settings(c).onChat&&!quiet(settings(c),MiuApi.localStamp(c).localTime);
  if(!allowed.length&&!onChat)return null;
  let prompt='\n【主动生活】照常生成 replies 和 heartVoice。';
  const scene=allowed.includes('scene')?storyPrompt(c):null;
  if(allowed.length)prompt+='创作完全可选，通常留空。顶层 moodLife 默认为 []，日记最多一篇。';
  if(allowed.includes('diary'))prompt+='日记格式 {"kind":"diary","text":"正文，最多450字","mood":"心情"}。'+hints.diary;
  if(scene)prompt+='\n'+scene;
  if(onChat)prompt+='\n结合本轮对话和心情判断自己是否真的想发朋友圈。仅在有分享冲动时把顶层字段 wantsMoment 设为 true，通常为 false。不要在本次回复中生成动态正文。';
  return {allowed,revision:c.contactRevision||0,onChat,prompt:prompt+'\n'};
 }
 function afterReply(c,request,result){
  if(!request||request.revision!==(c.contactRevision||0)||!eligible(c))return;
  apply(c,request,result.moodLife,result);
  if(request.onChat&&result.wantsMoment===true)publish(c,'onChat');
 }
 async function publish(c,mode){
  if(pending.has(c)||!eligible(c)||!Archive.writable())return;
  const s=settings(c),stamp=MiuApi.localStamp(c),auto=mode==='moment';
  if(!s[mode]||quiet(s,stamp.localTime))return;
  const key=auto?slot(c,stamp):null;
  if(auto&&(!key||document.hidden||Date.now()-(c.lastMomentCheck||0)<(s.minutes||180)*60000))return;
  const v=c.currentHeartVoice||{};
  const reason=auto?'按自己的生活和心情决定是否分享近况，不想发可以返回 {"action":"NONE"}。':'你刚在聊天时决定发一条朋友圈，写出此刻真正想分享的内容。';
  const request={allowed:['moment'],mode,key,config:s,revision:c.contactRevision||0,
   prompt:reason+'只返回 {"action":"POST","content":"动态正文"}。'+hints.moment+'不要复述心声、聊天原文或重复旧动态。心情参考：'+JSON.stringify([clean(v.content,300),clean(v.mutter,90)])};
  pending.add(c);
  try{
   if(auto){c.lastMomentCheck=Date.now();await db.chats.put(c)}
   if(settings(c)===s&&eligible(c)&&(!auto||!document.hidden))await triggerAiSocialAction(c,'moment',request);
  }catch(e){console.warn('动态未发布',e)}finally{pending.delete(c)}
 }
 function apply(c,request,data,result){
  if(!request||!eligible(c)||request.revision!==(c.contactRevision||0))return false;
  const seen=new Set(),now=Date.now(),stamp=MiuApi.localStamp(c);
  const batch=(Array.isArray(data)?data:[data]).slice(0,8);
  let stories=0;
  for(const row of batch){
   const kind=row?.kind,text=clean(row?.text,1800);
   if(!request.allowed.includes(kind)||!settings(c)[request.mode||kind]||(kind==='scene'?stories>=3:seen.has(kind))||!text||/<[^>]+>/.test(text))continue;
   if(kind==='moment'){
    if(request.config!==settings(c)||quiet(settings(c),stamp.localTime))continue;
    if(request.mode==='moment'&&(document.hidden||slot(c,stamp)!==request.key))continue;
    if(momentList.some(m=>String(m.userId)===String(c.id)&&m.content===text))continue;
    let id=now;
    while(momentList.some(m=>String(m.id)===String(id)))id++;
    momentList.unshift({id,userId:c.id,userName:c.name,userAvatar:c.avatar,pinned:row.pinned===true,pinnedAt:row.pinned===true?now:0,
     handle:'@'+c.name,...stamp,time:stamp.localDate+' '+stamp.localTime,content:text,images:[],likes:0,isLiked:false,comments:[]});
    globalData.moments=momentList;c.lastMomentCheck=now;
   }else if(kind==='scene'){
    const scene=makeScene(c,row,batch,result);
    if(!scene)continue;
    stories++;
    (c.moodScenes??=[]).push({...scene,timestamp:now,...stamp});
   }else{
    const list=c.diaryEntries??=[];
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
  if(document.hidden||!Archive.writable())return;
  for(const c of [...chatList]){
   if(document.hidden)break;
   if(settings(c).moment)await publish(c,'moment');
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
   onChat:'M21 11a9 8 0 0 1-9 8l-3-.4L4 21l1-5a9 8 0 1 1 16-5ZM8 10h8m-8 4h5',
   quiet:'M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z',
   moment:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM3 12h18M12 3c5 5 5 13 0 18-5-5-5-13 0-18Z'
  };
  for(const key of ['diary','scene','onChat','moment','quiet']){
   const row=node('label'),input=node('input'),copy=node('span',({diary:'写日记',scene:'写小剧场',moment:'定时发布',onChat:'聊天触发',quiet:'安静时段'})[key]);
   const icon=node('i');icon.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[key]+'"/></svg>';
   input.type='checkbox';input.setAttribute('role','switch');input.setAttribute('aria-label',kinds[key]);input.checked=settings(c)[key]===true;
   inputs[key]=input;row.append(icon,copy,input);(['moment','onChat','quiet'].includes(key)?social:writing).append(row);
  }
  const current=settings(c),schedule=node('section','','ml-schedule'),windows=node('div'),add=node('button','＋ 添加发布时段');
  function field(type,value,name,min,max){
   const input=node('input');input.type=type;input.value=value;input.setAttribute('aria-label',name);
   if(type==='number'){input.min=min;input.max=max;input.inputMode='numeric'}
   return input;
  }
  const pair=(a,b)=>{const row=node('div','','ml-range');row.append(a,node('span','至'),b);return row};
  function period(p){
   const group=node('div','','ml-period'),title=node('div','','ml-between'),remove=node('button','移除');
   title.append(node('strong','发布时段'),remove);
   const amount=node('div','','ml-between');amount.append(node('span','目标条数'),pair(field('number',p.min,'最少条数',0,20),field('number',p.max,'最多条数',0,20)));
   group.append(title,pair(field('time',p.start,'开始时间'),field('time',p.end,'结束时间')),amount);
   remove.onclick=()=>{group.remove();update()};windows.append(group);update();
  }
  function update(){
   for(const b of windows.querySelectorAll('button'))b.hidden=windows.children.length===1;
  }
  for(const p of periods(current))period(p);
  add.onclick=()=>period({start:'22:00',end:'23:00',min:0,max:1});
  const gap=field('number',current.minutes||180,'最短间隔（分钟）',10,10080);
  const line=node('div','','ml-between');line.append(node('span','最短间隔（分钟）'),gap);
  schedule.append(windows,add,line);
  const quietStart=field('time',current.quietStart||'23:00','安静开始'),quietEnd=field('time',current.quietEnd||'07:00','安静结束');
  const rest=pair(quietStart,quietEnd);social.append(rest);
  const caption=node('p','按角色当地时间分散发布。聊天触发的动态也计入时段条数。页面关闭或暂停时不补发。');
  const sync=()=>{schedule.hidden=caption.hidden=!inputs.moment.checked;rest.hidden=!inputs.quiet.checked};
  inputs.moment.onchange=inputs.quiet.onchange=sync;sync();
  const status=node('p','','ml-error');
  status.setAttribute('role','status');
  const author=node('div','','ml-author'),clock=MiuApi.localStamp(c);
  author.append(node('strong',c.name),node('span',clock.localDate+'  '+clock.localTime));
  body.append(author,node('h3','随聊天生成'),writing,node('p','看心情写，和聊天共用一次回复。'),node('h3','朋友圈'),social,
   node('p','聊天时想发才单独生成动态。定时发布可独立开启。安静时段内两种方式都不发布。'),schedule,caption,status);
  dialog.append(head,body);
  cancel.onclick=()=>dialog.close();dialog.onclose=()=>dialog.remove();
  dialog.onkeydown=e=>e.stopPropagation();
  dialog.oncancel=e=>{if(done.disabled)e.preventDefault()};
  done.onclick=async()=>{
   if(done.disabled||!chatList.includes(c))return;
   function error(text){status.textContent=text;status.scrollIntoView({block:'nearest'})}
   const old=c.moodSettings,previous=c.lastMomentCheck;
   const next={...current};
   for(const key in inputs)next[key]=inputs[key].checked;
   if(next.quiet){
    if(!quietStart.value||!quietEnd.value||quietStart.value===quietEnd.value)return error('请设置不同的安静开始和结束时间。');
    next.quietStart=quietStart.value;next.quietEnd=quietEnd.value;
   }
   if(next.moment){
    if(!gap.value||!gap.validity.valid)return error('最短间隔为 10 到 10080 分钟。');
    next.minutes=+gap.value;next.periods=[];
    for(const group of windows.children){
     const [a,b,min,max]=group.querySelectorAll('input'),start=a.value,end=b.value;
     if(!start||!end||start===end)return error('请设置不同的发布开始和结束时间。');
     if(!min.value||!max.value||!min.validity.valid||!max.validity.valid||+min.value>+max.value)return error('条数范围应在 0 到 20 之间，最少条数不能大于最多条数。');
     if(next.periods.some(p=>within(start,p.start,p.end)||within(p.start,start,end)))return error('发布时段有重叠，请调整时间。');
     next.periods.push({start,end,min:+min.value,max:+max.value});
    }
   }
   cancel.disabled=done.disabled=true;
   c.moodSettings=next;
   if(next.moment&&!old?.moment)c.lastMomentCheck=Date.now();
   try{
    if(!Archive.writable())throw Error();
    await db.chats.put(c);
   }catch{c.moodSettings=old;c.lastMomentCheck=previous;status.textContent='未能保存，请检查存储空间后重试。';cancel.disabled=done.disabled=false;return}
   dialog.close();document.dispatchEvent(new CustomEvent('mood-life-change',{detail:c}));
  };
  document.body.append(dialog);dialog.showModal();
 }
 // Deal frames only when a story opens, never for collapsed or hidden entries.
 let reel=[],previous=[];
 function dealFrames(){
  if(!reel.length){
   const pool=Array.from({length:9},(_,i)=>i);
   while(pool.length){
    const choices=reel.length<3?pool.filter(n=>!previous.includes(n)):pool;
    const n=choices[Math.floor(Math.random()*choices.length)];
    reel.push(n);
    pool.splice(pool.indexOf(n),1);
   }
  }
  previous=reel.splice(0,3);
  return previous;
 }
 function sceneArt(){
  const strip=node('span',null,'sc-strip');
  strip.setAttribute('aria-hidden','true');
  return strip;
 }
 const scenes=document.getElementById('hvView-scenes');
 function syncFrames(){
  if(!scenes||scenes.hidden)return;
  for(const strip of scenes.querySelectorAll('details[open] .sc-strip:empty')){
   for(const n of dealFrames()){
    const frame=node('span',null,'sc-frame');
    frame.style.backgroundPosition=(n%3*50)+'% '+(Math.floor(n/3)*50)+'%';
    strip.append(frame);
   }
  }
 }
 if(scenes)new MutationObserver(changes=>{
  for(const {target,attributeName} of changes){
   if(attributeName==='open'&&!target.open)target.querySelector('.sc-strip')?.replaceChildren();
  }
  syncFrames();
 }).observe(scenes,{subtree:true,attributes:true,attributeFilter:['open','hidden']});
 function readerControls(entry,index,total){
  const bar=node('div',null,'sc-tools');
  const list=document.getElementById('hvView-scenes');
  function action(label,icon,run){
   const b=node('button');b.type='button';b.setAttribute('aria-label',label);b.title=label;
   if(icon)b.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icon}"/></svg>`;
   else b.textContent='Aa';
   b.onclick=run;bar.append(b);return b;
  }
  function step(delta){
   const target=delta===1?entry.previousElementSibling:entry.nextElementSibling;
   if(!target)return;
   entry.open=false;target.open=true;
   target.querySelector('summary').focus({preventScroll:true});
   const scroll=list.closest('.hv-scroll');
   scroll.scrollTop+=target.getBoundingClientRect().top-scroll.getBoundingClientRect().top-scroll.querySelector('.hv-tabs').offsetHeight-10;
  }
  action('上一篇','m15 5-7 7 7 7',()=>step(-1)).disabled=index===1;
  bar.append(node('span',String(index).padStart(2,'0')+' / '+String(total).padStart(2,'0'),'sc-count'));
  action('下一篇','m9 5 7 7-7 7',()=>step(1)).disabled=index===total;
  bar.append(node('i'));
  const toggle=(key)=>{list.classList.toggle(key);list.querySelectorAll('.'+key+'-btn').forEach(b=>b.setAttribute('aria-pressed',String(list.classList.contains(key))))};
  for(const [name,key,icon] of [['放大正文','sc-big',''],['夜间阅读','sc-dark','M20.6 14A9 9 0 0 1 10 3.4 9 9 0 1 0 20.6 14Z']]){
   const b=action(name,icon,()=>toggle(key));b.className=key+'-btn';b.setAttribute('aria-pressed',String(list.classList.contains(key)));
  }
  return bar;
 }
 function sceneEntry(item,number,opened,total){
  const entry=node('details'),head=node('summary'),body=node('article',null,'sc-story');
  entry.open=opened;
  const date=item.localDate||new Date(item.timestamp).toLocaleDateString('zh-CN');
  const stamp=[date.replaceAll('-','.'),item.localTime].filter(Boolean).join('  ');
  const index=String(number).padStart(2,'0');
  const label=node('span','SCENE  '+index,'sc-no');
  const mast=node('span',null,'sc-mast');
  mast.append(node('em','Side Story'),node('span','NO. '+index));
  head.append(label,mast,sceneArt(),node('strong',item.title||item.mood||'无题'),node('span',stamp,'sc-date'));
  if(item.tag)head.append(node('small',item.tag,'sc-tag'));
  // Preserve entries written with the earlier structured preview as plain prose.
  const lines=[item.content,...(item.items||[]).map(x=>[x.name,x.line].filter(Boolean).join('：'))];
  for(const line of lines.join('\n').split(/\n+/)){
   if(!line.trim())continue;
   const p=node('p');
   for(const part of line.trim().split(/(“[^”]+”|「[^」]+」)/g)){
    if(part)p.append(/^[“「]/.test(part)?node('q',part):document.createTextNode(part));
   }
   body.append(p);
  }
  const footer=node('footer',null,'sc-end');
  footer.append(node('span','FIN'),node('span',index));
  body.append(footer);entry.append(head,readerControls(entry,number,total),body);return entry;
 }
 let drawn,latest;
 function draw(c){
  const list=document.getElementById('hvView-scenes');
  const items=c.moodScenes||[];
  if(!list.hidden&&list.childElementCount===items.length&&items.length&&drawn===c.id&&latest===items.at(-1))return;
  drawn=c.id;latest=items.at(-1);
  list.replaceChildren();
  if(!items.length){
   const empty=node('div',null,'sc-empty');
   empty.append(node('strong','小剧场'),node('p','有了新的番外，就会收在这里。'));
   list.append(empty);return;
  }
  for(let i=items.length-1;i>=0;i--)list.append(sceneEntry(items[i],i+1,i===items.length-1,items.length));
  syncFrames();
 }
 window.MoodLife={plan,apply,afterReply,open,draw,tick};
})();
