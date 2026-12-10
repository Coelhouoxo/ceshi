/* Contact settings and verification, presented as native-style sheets. */
(() => {
 'use strict';
 const M=ContactLink,$=id=>document.getElementById(id),el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
 const button=(text,fn,cls='')=>{const b=el('button',cls,text);b.type='button';b.onclick=fn;return b;};
 const find=id=>chatList.find(c=>String(c.id)===String(id));
 const layer=el('section');layer.id='contactLayer';layer.hidden=true;layer.setAttribute('role','dialog');layer.setAttribute('aria-modal','true');document.body.append(layer);
 let view='list',contactId=null,requestId=null,previousFocus,filter='pending',error='',working=false,composerText='';
 const service=M.create({find,persist:next=>db.chats.put(next),requestAI,changed:c=>{if(String(currentChatId)===String(c.id)){renderMessages(c);$('chatRoom')?.dispatchEvent(new CustomEvent('chat-appearance-change'));}renderChatList();window.ChatDetails?.refresh();if(!layer.hidden&&String(contactId)===String(c.id))paint();}});
 function avatar(c){const wrap=el('span','cl-avatar',Array.from(c.name||'朋友')[0]);if(c.avatar){const img=el('img');img.src=c.avatar;img.alt='';img.onerror=()=>img.remove();wrap.append(img);}return wrap;}
 function status(c){return c.isBlocked&&c.isUserBlocked?'双方均已拉黑':c.isBlocked?'你已拉黑此联系人':c.isUserBlocked?'对方已将你拉黑':'可以正常聊天';}
 function open(id=currentChatId){if(!find(id))return;previousFocus=document.activeElement;contactId=id;view='list';filter='pending';requestId=null;error='';composerText='';layer.hidden=false;paint();layer.querySelector('button')?.focus();}
 function close(){layer.hidden=true;error='';previousFocus?.focus?.();}
 function screen(title,back){layer.replaceChildren();const card=el('div','cl-card');const header=el('header','cl-nav'),b=button('',null);b.onclick=back||close;b.className='cl-glass cl-back';b.setAttribute('aria-label','返回');b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m14.5 5-7 7 7 7"/></svg>';header.append(b,el('h1','',title),button('完成',close,'cl-glass'));card.append(header);const main=el('main','cl-content');card.append(main);layer.append(card);return main;}
 async function run(fn){if(working)return;working=true;error='';paint();try{await fn();}catch(e){error=e.verificationSaved?'留言已保存，回复未完成：'+e.message:e.message||'操作未完成，请重试';}finally{working=false;if(!layer.hidden)paint();}}
 function profile(parent,c,compact=false){const n=el('div',compact?'cl-profile cl-compact-profile':'cl-profile');n.append(avatar(c),el('h2','',c.name||'联系人'),el('p','cl-subtitle',status(c)));parent.append(n);}
 function hint(parent,text){parent.append(el('p','cl-hint',text));}
 function req(c){return M.requests(c).find(r=>r.id===requestId);}
 function showRequest(id,rid){if(layer.hidden||String(contactId)!==String(id))open(id);contactId=id;requestId=rid;view='request';error='';paint();}
 function compose(id=currentChatId){if(layer.hidden||String(contactId)!==String(id))open(id);const c=find(id);if(!c?.isUserBlocked)return openFailure(id);const existing=M.requests(c).findLast(r=>r.direction==='outgoing'&&r.status==='pending');if(existing)return showRequest(id,existing.id);view='compose';composerText='';error='';paint();}
 function stateAction(side,on){const c=find(contactId);view='confirm';requestId=null;layer.dataset.side=side;layer.dataset.on=String(on);error='';paint();}
 function paint(){
  const c=find(contactId);if(!c){close();return;}layer.setAttribute('aria-busy',String(working));
  const main=screen(({list:'好友验证',request:'验证详情',compose:'发送好友验证',confirm:'联系人状态',failure:'消息未送达'})[view],view==='list'?close:()=>{view='list';error='';paint();});profile(main,c,view==='request'||view==='compose');
  if(view==='list'){
   const preferences=el('details','cl-preferences');preferences.append(el('summary','','联系设置'));const state=el('section','cl-group');state.append(button(c.isBlocked?'解除拉黑':'拉黑此联系人',()=>stateAction('user',!c.isBlocked),c.isBlocked?'cl-row':'cl-row cl-danger'));state.append(button(c.isUserBlocked?'解除模拟被拉黑':'模拟被对方拉黑',()=>stateAction('role',!c.isUserBlocked),'cl-row'));preferences.append(state);preferences.append(el('p','cl-hint','双方的接收状态分别设置，已有留言会保留。'));
   if(c.isUserBlocked)main.append(button('发送好友验证',()=>compose(c.id),'cl-primary'));
   const tabs=el('nav','cl-tabs');for(const [key,label] of [['pending','待处理'],['history','历史记录']]){const b=button(label,()=>{filter=key;paint();},filter===key?'chosen':'');b.setAttribute('aria-pressed',String(filter===key));tabs.append(b);}tabs.setAttribute('aria-label','验证消息筛选');main.append(tabs);
   const rows=M.requests(c).filter(r=>filter==='pending'?r.status==='pending':r.status!=='pending').slice().reverse();if(!rows.length){const empty=el('div','cl-empty',filter==='pending'?'没有待处理的验证':'还没有历史记录');empty.append(el('p','','有申请和留言后，会保存在这里。'));main.append(empty);}
   const list=el('section','cl-request-list');for(const r of rows){const b=button('',()=>showRequest(c.id,r.id),'cl-request-row'),copy=el('span');copy.append(el('b','',r.direction==='incoming'?'对方向你申请':'你向对方申请'),el('small','',r.entries?.at(-1)?.text||'等待对方的验证留言'));const labels={pending:'待验证',accepted:'已通过',declined:'未通过',closed:'已结束'};b.append(copy,el('span','cl-badge '+r.status,labels[r.status]||'已结束'));list.append(b);}main.append(list,preferences);
  }
  if(view==='compose'){
   hint(main,'写一句想对TA说的话。验证通过前，普通聊天消息仍会被拒收。');const form=el('form','cl-compose'),input=el('textarea');input.maxLength=500;input.rows=4;input.placeholder='填写验证留言';input.setAttribute('aria-label','验证留言');input.value=composerText;input.oninput=()=>composerText=input.value;const send=button('发送申请',null,'cl-primary');send.type='submit';form.append(input,send);form.onsubmit=e=>{e.preventDefault();const text=composerText.trim();if(!text){error='请填写验证留言';paint();return;}const id=c.id;run(async()=>{const rid=await service.newRequest(id,'outgoing',text);if(!layer.hidden&&String(contactId)===String(id)){requestId=rid;view='request';composerText='';paint();}await service.respond(id,rid);});};main.append(form);
  }
  if(view==='request'){
   const r=req(c);if(!r){view='list';paint();return;}const labels={pending:'等待验证',accepted:'已通过验证',declined:r.direction==='outgoing'?'对方暂未通过':'你暂未接受',closed:'本次验证已结束'};const label=el('p','cl-request-state '+r.status,labels[r.status]);main.append(label);
   const thread=el('div','cl-thread');for(const m of r.entries||[]){const row=el('div','cl-entry '+(m.from==='user'?'self':'role'));row.append(el('small','',m.from==='user'?'我':c.name),el('p','',m.text));thread.append(row);}if(!r.entries?.length)hint(thread,'等待对方的验证留言。');main.append(thread);
   const editable=!['accepted','closed'].includes(r.status)&&(r.direction==='incoming'?c.isBlocked:c.isUserBlocked);
   if(editable){const form=el('form','cl-reply'),input=el('textarea');input.rows=2;input.maxLength=500;input.placeholder='回复验证留言';input.setAttribute('aria-label','回复验证留言');input.value=composerText;input.oninput=()=>composerText=input.value;const send=button('发送留言',null,'cl-primary');send.type='submit';form.append(input,send);form.onsubmit=e=>{e.preventDefault();const text=composerText.trim();if(!text)return;const id=c.id,rid=r.id;run(async()=>{try{await service.respond(id,rid,text);composerText='';}catch(e){if(e.verificationSaved)composerText='';throw e;}});};main.append(form);
    if(r.direction==='incoming'){const actions=el('div','cl-actions');actions.append(button('暂不接受',()=>run(()=>service.review(c.id,r.id,false)),'cl-secondary'),button('接受并解除拉黑',()=>run(()=>service.review(c.id,r.id,true)),'cl-primary'));main.append(actions);}
    if(error||!r.entries?.length||(r.status==='pending'&&r.entries.at(-1)?.from==='user'))main.append(button('重试获取回复',()=>run(()=>service.respond(c.id,r.id)),'cl-text-button'));
    hint(main,r.direction==='incoming'?'回复留言不会自动解除拉黑。接受申请后，才会恢复接收TA的消息。':'对方会结合人设和验证留言决定是否通过。没有通过时，留言记录会保留。');
   }else hint(main,'当时未送达的聊天消息仍保留红色标记，需要时请重新发送。');
  }
  if(view==='confirm'){
   const side=layer.dataset.side,on=layer.dataset.on==='true';hint(main,side==='user'?(on?'拉黑后，TA的普通回复会停止。TA仍可通过好友验证向你留言，你可以选择接受或拒绝。':'解除后可继续聊天。历史未送达消息不会自动补发。'):(on?'开启后，你发送的文字、图片、语音和表情包会显示未送达。可通过好友验证申请恢复联系。':'解除模拟状态后可正常发送，已有红色感叹号会保留。'));
   main.append(button(on?'确认拉黑':'确认解除',()=>{const id=c.id;run(async()=>{await service.setBlock(id,side,on);if(!layer.hidden&&String(contactId)===String(id))view='list';if(side==='user'&&on){const rid=await service.newRequest(id,'incoming');if(!layer.hidden&&String(contactId)===String(id)){requestId=rid;view='request';paint();}await service.respond(id,rid);}});},on?'cl-primary cl-destructive':'cl-primary'));
  }
  if(view==='failure'){hint(main,c.isUserBlocked?'这条消息被对方拒收了。可以发送好友验证，申请恢复联系。':'这条消息当时没有送达。联系恢复后，请重新发送。');main.append(button(c.isUserBlocked?'发送好友验证':'查看验证记录',()=>c.isUserBlocked?compose(c.id):(view='list',paint()),'cl-primary'));}
  if(working){const n=el('p','cl-status','正在处理…');n.setAttribute('role','status');main.append(n);main.querySelectorAll('button,input,textarea').forEach(n=>n.disabled=true);}
  if(error){const n=el('p','cl-error',error);n.setAttribute('role','status');main.append(n);}
 }
 async function requestAI(c,r){
  const cfg=window.getApiCredentials('quiz');if(!cfg?.key||!cfg.endpoint||!cfg.model)throw Error('请先在 API 设置中配置地址、Key 和模型');
  const incoming=r.direction==='incoming';const context=(c.messages||[]).filter(m=>M.eligible(m)&&!m.isHidden&&!m.isLoading).slice(-15).map(m=>({from:m.isSelf?'我':c.name,text:m.contentDescription||m.text}));
  const persona=typeof getFullPersona==='function'?getFullPersona(c):c.charPersona||'';const wb=typeof getWorldBookContext==='function'?getWorldBookContext(c,JSON.stringify(context)):'';
  const task=incoming?'用户已将你拉黑。你只能通过好友验证留言，尚未恢复正常聊天。按人设自然回应，或发出第一条申请。不要替用户接受申请。只返回JSON：{"text":"你的简短留言"}。':'你已将用户拉黑。用户通过好友验证申请恢复联系。结合人设、最近对话与验证留言决定是否接受；可以拒绝，不要自动一律接受。只返回JSON：{"accept":true或false,"text":"你的简短回应"}。';
  const response=await MiuApi.request(MiuApi.endpoint(cfg.endpoint.replace(/\/+$/,'').replace(/\/chat\/completions$/,''),'/chat/completions'),{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+cfg.key},body:JSON.stringify({model:cfg.model,messages:[{role:'system',content:'你扮演'+c.name+'。'+task+'\n角色资料：'+persona+'\n世界设定：'+wb},{role:'user',content:JSON.stringify({recentConversation:context,verification:r.entries||[]})}],temperature:cfg.temperature??.8,max_tokens:Math.min(Number(cfg.maxTokens)||1024,2048),stream:false})},60000);
  const data=await response.json(),raw=data.choices?.[0]?.message?.content;if(typeof raw!=='string')throw Error('没有收到验证回复');try{return JSON.parse(raw.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,''));}catch{throw Error('验证回复格式错误，留言已保留');}
 }
 function openFailure(id=currentChatId){if(find(id)?.isUserBlocked){compose(id);return;}if(layer.hidden||String(contactId)!==String(id))open(id);view='failure';error='';paint();}
 function beforeSend(c){if(c?.isBlocked&&!c.isUserBlocked){open(c.id);return false;}return true;}
 function decorateFailure(row,line,message,c){if(!message?.isSelf||!message.isFailed)return;row.classList.add('contact-rejected');const b=button('',e=>{e.stopPropagation();openFailure(c.id);},'contact-failed-mark');b.setAttribute('aria-label','消息未送达，查看好友验证');b.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 6.8v7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="17" r="1" fill="currentColor"/></svg>';line.prepend(b);}
 function renderNotice(message){const row=el('div','contact-notice');row.textContent=message.text;return row;}
 layer.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();}if(e.key==='Tab'){const all=[...layer.querySelectorAll('button,input,textarea')].filter(n=>!n.disabled&&n.getClientRects().length),first=all[0],last=all.at(-1);if(e.shiftKey&&(document.activeElement===first||!layer.contains(document.activeElement))){e.preventDefault();last?.focus();}else if(!e.shiftKey&&(document.activeElement===last||!layer.contains(document.activeElement))){e.preventDefault();first?.focus();}}});
 function aiContext(c){const r=M.requests(c).slice().reverse().find(r=>r.status==='accepted');return r?'\n【最近已通过的好友验证，作为事件资料参考】'+JSON.stringify({direction:r.direction,status:r.status,entries:(r.entries||[]).slice(-4),updatedAt:r.updatedAt}):'';}
 window.MiuContacts={open,close,compose,openFailure,beforeSend,decorateFailure,renderNotice,service,aiContext};
 window.toggleBlockChar=()=>{open();stateAction('user',!find(currentChatId)?.isBlocked);};
 window.showFriendRequestModal=async(c,text)=>{try{const rid=await service.newRequest(c.id,'incoming',text);showRequest(c.id,rid);}catch(e){console.error(e);}};
})();
