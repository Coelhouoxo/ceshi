/* Chat decides intent only. One shared publisher handles both triggers. */
(() => {
 'use strict';
 const kinds={moment:'定时发布',onChat:'聊天触发',quiet:'安静时段',diary:'主动写日记',scene:'主动写小剧场'};
 const hints={moment:'朋友圈可见。用生活化短句分享感受，隐去私聊原文、姓名和隐私。',diary:'仅写入自己的日记。用第一人称写下具体细节和没说出口的话。'};
 const formats={
  parallel:['平行观察','把角色变成猫、狗或兔子，animal 填 cat/dog/rabbit。text 写一条旁观者看到的反常行为。items 是匿名求助帖，首条楼主讲事件，此后三个陌生人接楼出主意或发现新证据，最后一条带出意外真相。'],
  channel:['虚构频道','设想一个不可能存在的频道。text 是频道简介，items 是同一事件的三集迷你视频，name 是片名，line 写镜头里实际发生的事，三集连起来有反转。'],
  cast:['幕后群聊','让现场的物件、宠物或临时演员背着主角开群聊。text 交代起因，items 为4至6条来回交锋，name 是发言者，line 是发言。至少两个不同立场，最后一条翻案。'],
  casefile:['事件档案','把日常小事写成一桩荒谬的悬案。text 为案情，items 为三件物证和最后一条结案，name 是物证名或结案，line 为发现，证据互相呼应。']
 };
 function choices(c){
  const recent=(c.moodScenes||[]).slice(-3).reverse();
  const options=Object.keys(formats).filter(key=>!recent.slice(0,2).some(x=>x.format===key));
  const avoid=recent.map(x=>x.title||x.content?.slice(0,18)).filter(Boolean);
  return {options,prompt:`小剧场是独立的虚构番外。只借角色性格或一个小习惯，换世界、叙事者和事件。禁止复述本轮、摘抄台词、写心理状态、独白、日记、感想或换词重发串文；不写真实动态，不纳入共同经历。若没有新点子，直接省略。近期篇名仅用于避开相同情节：${JSON.stringify(avoid)}。
若写，选且只选下列一种，返回 {"kind":"scene","format":"类型英文名","title":"具体短标题","text":"引子","items":[{"name":"短署名或片名","line":"内容"}]}。全文不超过400字。角色口吻和关系要对得上，靠行动、细节和因果推进，不解释笑点。不要链接、图片地址或HTML。
${options.map(key=>key+'：'+formats[key][1]).join('\n')}`};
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
 function makeScene(c,request,row,data,result){
  const format=row.format,title=clean(row.title,24),content=clean(row.text,220);
  if(!request.options?.includes(format)||!title||!content||!Array.isArray(row.items))return;
  const items=row.items.slice(0,format==='channel'?3:6).map(x=>({name:clean(x?.name,26),line:clean(x?.line,140)}));
  if(items.length<(format==='channel'?3:4)||items.some(x=>!x.name||!x.line))return;
  if(format==='cast'&&new Set(items.map(x=>x.name)).size<2)return;
  if(/<[^>]+>|https?:\/\//i.test([title,content,...items.flatMap(x=>[x.name,x.line])].join(' ')))return;
  const past=c.moodScenes||[];
  if(past.some(x=>normalize(x.title)===normalize(title)||normalize(x.content)===normalize(content)))return;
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
  for(const piece of [content,...items.map(x=>x.line)]){
   const key=normalize(piece);
   if(!key||blocked.some(s=>overlaps(key,s)))return;
   blocked.push(key);
  }
  const scene={format,title,content,items};
  if(format==='parallel')scene.animal=['cat','dog','rabbit'].includes(row.animal)?row.animal:'cat';
  return scene;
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
  const scene=allowed.includes('scene')?choices(c):null;
  if(allowed.length)prompt+='创作完全可选，通常留空。顶层 moodLife 默认为 []，有内容时每种最多一个对象。';
  if(allowed.includes('diary'))prompt+='日记格式 {"kind":"diary","text":"正文，最多450字","mood":"心情"}。'+hints.diary;
  if(scene)prompt+='\n'+scene.prompt;
  if(onChat)prompt+='\n结合本轮对话和心情判断自己是否真的想发朋友圈。仅在有分享冲动时把顶层字段 wantsMoment 设为 true，通常为 false。不要在本次回复中生成动态正文。';
  return {allowed,options:scene?.options,revision:c.contactRevision||0,onChat,prompt:prompt+'\n'};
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
  for(const row of (Array.isArray(data)?data:[data]).slice(0,2)){
   const kind=row?.kind,text=clean(row?.text,1800);
   if(!request.allowed.includes(kind)||!settings(c)[request.mode||kind]||seen.has(kind)||!text||/<[^>]+>/.test(text))continue;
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
    const scene=makeScene(c,request,row,Array.isArray(data)?data:[data],result);
    if(!scene)continue;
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
 function frame(animal,i){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 120 94');svg.setAttribute('aria-hidden','true');
  const ears={
   cat:'M27 51L28 15Q29 10 50 31M71 31Q90 11 92 16L94 51',
   rabbit:'M41 41Q20 -6 41 3Q48 5 55 35M65 35Q77 -11 86 6Q91 16 78 41',
   dog:'M39 33Q20 22 15 60Q14 83 35 63M81 33Q100 22 105 60Q106 83 85 63'
  };
  const face=['M42 54v4m34-4v4','M41 53l6 4-6 2m36-6-6 4 6 2','M40 57q4-7 8 0m23 0q4-7 8 0'][i];
  const bg=['#e4e9ec','#f3eadd','#e1e7dc'][i];
  svg.innerHTML=`<rect width="120" height="94" fill="${bg}"/>
  <path d="M0 14H120M0 32H120M0 50H120M0 68H120M0 86H120M14 0V94M32 0V94M50 0V94M68 0V94M86 0V94M104 0V94" stroke="white" opacity=".65"/>
  <g transform="rotate(${[-10,6,0][i]} 60 60)" stroke="#3f3c39" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" fill="#fffcf4">
  <path d="M32 98Q60 37 88 98"/><path d="${ears[animal]||ears.cat}" fill="${animal==='dog'?'#b28863':'#fffcf4'}"/>
  <path d="M26 56C26 18 94 18 94 56C100 93 20 93 26 56Z"/>
  <path d="${face}" fill="none" stroke-width="3.6"/><path d="M54 66Q58 70 60 64Q62 70 66 66" fill="none"/><path d="M57 62h6l-3 2Z" fill="#37332d"/>
  <path d="M35 63h6m37 0h6" stroke="#e6b9a2" stroke-width="4"/>
  <path d="M28 92q-2-19 10-12q9 1 6 12m32 0q-3-19 10-12q9 1 6 12"/></g>
  <path fill="#fff" d="M13 7Q13 16 22 16Q13 16 13 25Q13 16 4 16Q13 16 13 7M101 8Q101 20 113 20Q101 20 101 32Q101 20 89 20Q101 20 101 8"/>`;
  return svg;
 }
 function sceneEntry(item,number,opened){
  const entry=node('details'),head=node('summary'),body=node('div',null,'sc-story');
  entry.open=opened;
  const date=item.localDate||new Date(item.timestamp).toLocaleDateString('zh-CN');
  const time=item.localTime||'';
  const format=Object.hasOwn(formats,item.format)&&Array.isArray(item.items)?item.format:'archive';
  entry.dataset.kind=format;
  const label=node('span','SCENE  '+String(number).padStart(2,'0'),'sc-no');
  head.append(label,node('strong',item.title||item.mood||'未命名片段'),node('span',[date.replaceAll('-','.'),time].filter(Boolean).join('  '),'sc-date'));
  if(format!=='archive')head.append(node('small',formats[format][0],'sc-format'));
  body.append(node('p',item.content,'sc-lead'));
  if(format==='parallel'){
   const strip=node('div',null,'sc-strip');
   for(let i=0;i<3;i++)strip.append(frame(item.animal,i));
   body.append(strip);
  }
  if(format!=='archive'){
   const headings={parallel:'匿名求助板',cast:'群聊记录',casefile:'证物清单',channel:'本期选集'};
   const caption=node('div',headings[format],'sc-section');
   caption.append(node('span',({parallel:'BBS',channel:'ON AIR',cast:'BACKSTAGE',casefile:'EVIDENCE'})[format]));
   body.append(caption);
   const list=node('div',null,'sc-items');
   const speakers=new Set();
   item.items.forEach(({name,line},i)=>{
    const row=node('div',null,'sc-part'),index=String(i+1).padStart(2,'0');
    const who=node('b',name);
    if(format==='parallel')who.prepend(node('i',i?'#'+String(i).padStart(2,'0'):'楼主'));
    if(format==='cast'){speakers.add(name);row.classList.toggle('sc-side',[...speakers].indexOf(name)%2===1)}
    if(format==='casefile')who.prepend(node('i',index));
    if(format==='channel'){
     const clip=node('details',null,'sc-clip'),cap=node('summary');
     cap.append(node('i','EP. '+index),who);clip.open=!i;
     clip.append(cap,node('p',line));list.append(clip);
    }else{
     row.append(who,node('p',line));list.append(row);
    }
   });
   body.append(list);
  }
  entry.append(head,body);return entry;
 }
 function draw(c){
  const list=document.getElementById('hvView-scenes');
  const items=c.moodScenes||[];
  list.replaceChildren();
  if(!items.length){
   const empty=node('div',null,'sc-empty');
   empty.append(node('strong','小剧场'),node('p','偶尔开场。下一次，主角也许会变成一只猫。'));
   list.append(empty);return;
  }
  for(let i=items.length-1;i>=0;i--)list.append(sceneEntry(items[i],i+1,i===items.length-1));
 }
 window.MoodLife={plan,apply,afterReply,open,draw,tick};
})();
