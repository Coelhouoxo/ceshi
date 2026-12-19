/* Chat decides intent only. One shared publisher handles both triggers. */
(() => {
 'use strict';
 const kinds={moment:'定时发布',onChat:'聊天触发',quiet:'安静时段',diary:'主动写日记',scene:'主动写小剧场'};
 const hints={moment:'朋友圈可见。用生活化短句分享感受，隐去私聊原文、姓名和隐私。',diary:'仅写入自己的日记。用第一人称写下具体细节和没说出口的话。',scene:'只在心声展示。写一段想象中的小剧场，不当成真实经历。另填 title 字段，取一个具体、含蓄的中文短标题（只写标题，不加书名号）。正文从一个细小的动作写起，穿插带中文双引号的对白，按场景节奏换行，结尾留白。不重复标题，不加舞台指令或 Markdown。'};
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
  if(allowed.length)prompt+='根据本轮心声自主决定下列创作，通常留空，也可同时写，每种最多一次。顶层 moodLife 默认为 []，有内容时放入 {"kind":"下列英文类型","text":"正文，最多450字","mood":"心情"}。\n'+allowed.map(k=>k+'：'+hints[k]).join('\n');
  if(onChat)prompt+='\n结合本轮对话和心情判断自己是否真的想发朋友圈。仅在有分享冲动时把顶层字段 wantsMoment 设为 true，通常为 false。不要在本次回复中生成动态正文。';
  return {allowed,revision:c.contactRevision||0,onChat,prompt:prompt+'\n'};
 }
 function afterReply(c,request,result){
  if(!request||request.revision!==(c.contactRevision||0)||!eligible(c))return;
  apply(c,request,result.moodLife);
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
 function apply(c,request,data){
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
   }else{
    const list=kind==='diary'?(c.diaryEntries??=[]):(c.moodScenes??=[]);
    if(list.some(x=>x.content===text))continue;
    const entry={content:text,timestamp:now,...stamp,mood:clean(row.mood,24)};
    if(kind==='scene')entry.title=clean(row.title,18);
    list.push(entry);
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
 function sceneArt(){
  const art=node('div',null,'sc-sky');
  art.setAttribute('aria-hidden','true');
  art.innerHTML=`<svg viewBox="0 0 340 124" preserveAspectRatio="xMidYMax slice" fill="none">
   <path fill="#fff4d6" d="M275 16a12 12 0 1 0 15 16 13 13 0 0 1-15-16Z"/>
   <g fill="#fcf3d9"><circle cx="220" cy="24" r=".9"/><circle cx="248" cy="46" r="1"/><circle cx="303" cy="12" r=".6"/><circle cx="162" cy="33" r=".8"/><circle cx="191" cy="10" r=".6"/><circle cx="226" cy="53" r=".5"/><path d="M239 11l.7 3 3 .7-3 .6-.7 3-.7-3-3-.6 3-.7Z"/></g>
   <path d="M0 100L38 89 73 94 119 77 165 89 209 73 231 81 276 62 340 92V124H0" fill="#7b8b9c" opacity=".55"/>
   <path d="M0 99L56 92 108 105 177 84 215 91 258 78 309 94 340 80V124H0" fill="#435d74"/>
   <path d="M0 97Q94 120 170 101T340 93V124H0" fill="#253e54"/>
   <path d="M204 110V88l20-15 24 15v22m11-4V86l13-12 16 13v19" fill="#182e44"/>
   <path fill="#ffd595" d="M215 90h4v6h-4zm6 0h4v6h-4zm13 1h3v4h-3zm35-3h5v6h-5z"/>
   <g stroke="#192e43"><path stroke-width="2" d="M308 45v72m-10-66h19m-17 5h15M178 74v39m-6-35h12"/>
   <path stroke-width=".8" d="M340 39Q255 88 178 78Q99 130 0 103M340 46Q249 94 178 80Q75 133 0 108"/></g>
   <path fill="#142a3e" d="M0 110Q116 99 161 108T340 95V124H0"/>
  </svg>`;return art;
 }
 function sceneEntry(item,number,opened){
  const entry=node('details'),head=node('summary'),body=node('div',null,'sc-story');
  entry.open=opened;
  const date=item.localDate||new Date(item.timestamp).toLocaleDateString('zh-CN');
  const time=item.localTime||'';
  const label=node('span','SCENE  '+String(number).padStart(2,'0'),'sc-no');
  const title=node('strong',item.title||item.mood||'未命名片段');
  head.append(sceneArt(),label,title,node('span',[date.replaceAll('-','.'),time].filter(Boolean).join('  '),'sc-date'));
  if(item.mood&&item.title)body.append(node('small',item.mood,'sc-mood'));
  for(const line of String(item.content||'').split(/\n+/)){
   if(!line.trim())continue;
   const p=node('p');
   for(const part of line.trim().split(/(“[^”]+”|「[^」]+」|"[^"]+")/g)){
    if(part)p.append(/^[“「"]/.test(part)?node('q',part):document.createTextNode(part));
   }
   body.append(p);
  }
  body.append(node('div','✦','sc-end'));
  entry.append(head,body);return entry;
 }
 function draw(c){
  const list=document.getElementById('hvView-scenes');
  const items=c.moodScenes||[];
  list.replaceChildren();
  if(!items.length){
   const empty=node('div',null,'sc-empty');
   empty.append(sceneArt(),node('strong','小剧场'),node('p','角色偶尔会把聊天时想到的画面写在这里。'));
   list.append(empty);return;
  }
  for(let i=items.length-1;i>=0;i--)list.append(sceneEntry(items[i],i+1,i===items.length-1));
 }
 window.MoodLife={plan,apply,afterReply,open,draw,tick};
})();
