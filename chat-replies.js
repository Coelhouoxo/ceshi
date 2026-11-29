/* KISS reply contours and focused conversations, adapted to per-chat palettes. */
(function(root){
 'use strict';
 function plain(value){return String(value||'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();}
 function resolve(chat,context,before=chat?.messages?.length||0){
  if(!context)return null;
  const messages=(chat?.messages||[]).slice(0,before);
  if(context.messageKey)return messages.find(m=>m.replyKey===context.messageKey)||null;
  const content=plain(context.content);if(!content)return null;
  const mine=['我',chat.userRemark,chat.userRealName].filter(Boolean).includes(context.name);
  return messages.reverse().find(m=>!m.isHidden&&!m.isRecalled&&m.isSelf===mine&&plain(m.text)===content)||null;
 }
 function context(message,previous){message.replyKey ||= (root?.crypto?.randomUUID?.()||'reply-'+Date.now()+'-'+Math.random().toString(36).slice(2));return{...previous,messageKey:message.replyKey,isSelf:message.isSelf===true};}
 function create({host,root:shadow,chat,source,makeRow,cancel,schedule}){
  const $=s=>shadow.querySelector(s);let focused=null,chatId;
  const resize=new ResizeObserver(entries=>{for(const {target} of entries)trace(target);});
  const connector=()=>{const n=document.createElement('span');n.className='reply-connector';n.setAttribute('aria-hidden','true');return n;};
  function trace(excerpt){const w=excerpt.offsetWidth,h=excerpt.offsetHeight,r=Math.min(13,w/2);if(!w||!h)return;const outline=excerpt.querySelector('.quote-outline');if(!outline)return;const d=`M${r} .5 H${w-r} Q${w-.5} .5 ${w-.5} ${r} V${h-r} Q${w-.5} ${h-.5} ${w-r} ${h-.5} H${Math.min(r+2,w-r)} C12 ${h-.5} 9 ${h+3} 6 ${h+4} Q4 ${h+4.8} 5 ${h+3.2} Q7.8 ${h} 5.2 ${h-2.4} Q.5 ${h-6.5} .5 ${h-r} V${r} Q.5 .5 ${r} .5Z`;outline.firstElementChild.setAttribute('d',d);excerpt.style.setProperty('--quote-shape',`path('${d}')`);}
  function available(m){return m&&!m.isHidden&&!m.isRecalled;}
  function renderOriginal(c,m,ctx){
   const index=c.messages.indexOf(m),native=index>=0?[...source.children].find(n=>Number(n.querySelector('.content')?.dataset.index)===index):null;
   let row=native?makeRow(native):null;
   if(!row){row=document.createElement('div');row.className='message-wrapper '+((m?.isSelf??ctx?.isSelf)?'sent':'received');const line=document.createElement('div');line.className='message-bubble-row';const bubble=document.createElement('div');bubble.className='message-bubble';bubble.textContent=available(m)?plain(m.contentDescription||m.text):(m?'已撤回或隐藏的信息':ctx?.messageKey?'原消息已删除':ctx?.content||'原消息已删除');line.append(bubble);row.append(line);}
   row.classList.add('reply-origin','tail');row.querySelectorAll('.reply-reference,.quoted-message,.reply-count,.reply-connector').forEach(n=>n.remove());return row;
  }
  function decorate(row,m,c,previous){
   if(!m?.replyCtx)return;
   const target=resolve(c,m.replyCtx,c.messages.indexOf(m)),sent=target?.isSelf??m.replyCtx.isSelf??['我',c.userRemark,c.userRealName].filter(Boolean).includes(m.replyCtx.name);
   const missing=!available(target),ref=document.createElement('button');ref.type='button';ref.className='reply-reference '+(sent?'from-me':'from-them');if(missing&&m.replyCtx.messageKey)ref.classList.add('reply-unavailable');ref.setAttribute('aria-label','查看被引用的信息');
   const excerpt=document.createElement('span');excerpt.className='reply-excerpt';
   const native=target?[...source.children].find(n=>Number(n.querySelector('.content')?.dataset.index)===c.messages.indexOf(target)):null;
   const photo=available(target)&&native?.querySelector('.conversation-photo img,.chat-sticker-img');
   if(photo){ref.classList.add('reply-with-photo');const image=document.createElement('img');image.src=photo.src;image.alt='被引用的图片';excerpt.append(image);}else{
    const ns='http://www.w3.org/2000/svg',outline=document.createElementNS(ns,'svg');outline.setAttribute('class','quote-outline');outline.setAttribute('aria-hidden','true');outline.append(document.createElementNS(ns,'path'));const text=document.createElement('span');text.textContent=missing&&m.replyCtx.messageKey?(target?'已撤回或隐藏的信息':'原消息已删除'):plain(target?.contentDescription||target?.text||m.replyCtx.content);excerpt.append(outline,text);
   }
   ref.append(excerpt);ref.onclick=e=>{e.stopPropagation();focused={message:target,context:m.replyCtx};schedule();};row.classList.add('has-reply',sent?'source-sent':'source-received');row.classList.toggle('reply-same-side',sent===row.classList.contains('sent'));if(target&&target===previous&&available(target)){row.classList.add('reply-adjacent');row.prepend(connector());}else{row.prepend(ref);const line=row.querySelector('.message-bubble-row');if(line){line.classList.add('reply-anchor');line.prepend(connector());}resize.observe(excerpt);}
  }
  function sync(rows,pending){
   resize.disconnect();const c=chat();if(!c)return;if(chatId!==c.id){focused=null;chatId=c.id;}
   let previous=null;const counts=new Map(),separated=new Set();
   for(let i=0;i<c.messages.length;i++){const m=c.messages[i];if(!available(m)||!m.replyCtx)continue;const target=resolve(c,m.replyCtx,i);if(!available(target))continue;counts.set(target,(counts.get(target)||0)+1);const prior=c.messages.slice(0,i).filter(available).at(-1);if(prior!==target)separated.add(target);}
   for(const row of rows){if(!row.classList.contains('message-wrapper'))continue;const m=c.messages[Number(row.dataset.index)];decorate(row,m,c,previous);previous=m;if(separated.has(m)){const count=document.createElement('button');count.type='button';count.className='reply-count';count.textContent=counts.get(m)+'个回复';count.onclick=e=>{e.stopPropagation();focused={message:m,context:{isSelf:m.isSelf,content:plain(m.text)}};schedule();};row.append(count);}}
   const current=pending?{message:resolve(c,pending),context:pending}:focused,focus=$('.reply-focus'),feed=$('.reply-feed');const open=!!current;
   focus.hidden=$('.reply-close').hidden=!open;$('.back').hidden=$('.video').hidden=open;$('.surface').classList.toggle('replying',open);$('.history').inert=open;$('.composer textarea').placeholder=open?'回复':'iMessage信息';
   feed.replaceChildren();if(!open)return;
   const target=current.message;if(target&&!c.messages.includes(target)){current.message=null;}
   if(target?.timestamp){const date=document.createElement('time');date.className='reply-date';date.textContent=new Date(target.timestamp).toLocaleString('zh-CN',{month:'long',day:'numeric',weekday:'short',hour:'2-digit',minute:'2-digit'});feed.append(date);}
   feed.append(renderOriginal(c,current.message,current.context));
   if(available(current.message))for(let i=0;i<c.messages.length;i++){const m=c.messages[i];if(available(m)&&m.replyCtx&&resolve(c,m.replyCtx,i)===current.message)feed.append(renderOriginal(c,m,m.replyCtx));}
   feed.scrollTop=feed.scrollHeight;
  }
  $('.reply-close').onclick=()=>{focused=null;cancel();schedule();};
  return{sync,context,composeContext:()=>{const c=chat(),m=focused?.message;if(!c||!available(m)||!c.messages.includes(m))return null;return context(m,{name:m.isSelf?(c.userRemark||'我'):(c.realName||c.name),content:plain(m.contentDescription||m.text)});},clear:()=>{focused=null;}};
 }
 const api={plain,resolve,context,create};if(root)root.ChatReplies=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:null);
