'use strict';
(() => {
 const $=id=>document.getElementById(id),page=$('chatSettingsPage');if(!page)return;
 const root=document.createElement('section');root.id='csRoot';root.setAttribute('aria-label','聊天设置');page.append(root);
 const popup=document.createElement('div');popup.id='csPopup';popup.hidden=true;page.append(popup);
 const files=document.createElement('input');files.type='file';files.accept='image/*';files.hidden=true;page.append(files);
 let draft=null,chatId=null,screen='main',uploadKind='wallpaper',toastTimer,saving=false;
 const fields=['name','realName','userRealName','userRemark','avatar','userAvatar','charPersona','userPersona','replyMin','replyMax','charTimezone','userTimezone','charTimeOffset','userTimeOffset','chatMemory','memContextLimit','memThreshold','memAutoSummary','showAiAvatar','showUserAvatar','chatWallpaper','bubbleUserColor','bubbleAiColor','proactiveEnabled','proactiveHours','idleMinutes','messageQuiet','quietFrom','quietUntil','customCss','maskId','aiReactionsEnabled','aiReactionMessageCount','worldBooks','worldBookPresets','activeWorldBookPresetId','worldBookBindingVersion','stickerMatchingEnabled'];
 const glyphs={back:'<path d="m15 5-7 7 7 7"/>',done:'<path d="m5 12 4 4L19 6"/>',phone:'<path d="m6 3 4 4-2 3c2 3 3 4 6 6l3-2 4 4-3 3C10 22 2 14 3 6Z"/>',video:'<rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 9 6-3v12l-6-3"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v1"/>',edit:'<path d="m4 16 12-12 4 4L8 20H4Z"/>',settings:'<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="10" cy="18" r="2"/>',memory:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h8M8 15h5"/>',photo:'<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r="1"/><path d="m3 16 5-5 4 4 4-5 5 6"/>',bubble:'<path d="M3 4h18v13H9l-6 4Z"/>',person:'<circle cx="12" cy="7" r="4"/><path d="M4 22v-3a8 8 0 0 1 16 0v3"/>',block:'<circle cx="12" cy="12" r="9"/><path d="m6 6 12 12"/>',trash:'<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',heart:'<path d="M12 21 3 12C-3 4 6-1 12 6 18-1 27 4 21 12Z"/>'};
 const svg=kind=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(glyphs[kind]||glyphs.info)+'</svg>';
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
 const button=(label,fn,cls='')=>{const n=el('button',cls,label);n.type='button';n.onclick=fn;return n;};
 const chat=()=>chatList.find(c=>String(c.id)===String(chatId));
 const fallback='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="#b5c9e0"/><circle cx="50" cy="35" r="17" fill="white"/><path d="M17 100a33 33 0 0 1 66 0" fill="white"/></svg>');
 const img=(src,cls)=>{const n=el('img',cls);n.src=src||fallback;n.alt='';n.onerror=()=>{n.onerror=null;n.src=fallback;};return n;};
 function toast(text){let n=$('csToast');if(!n){n=el('div');n.id='csToast';n.setAttribute('role','status');page.append(n);}n.textContent=text;n.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.hidden=true,2700);}
 function closePopup(){popup.hidden=true;popup.replaceChildren();}
 function showPopup(node){popup.replaceChildren(node);popup.hidden=false;popup.setAttribute('role','dialog');popup.setAttribute('aria-modal','true');}
 function sheet(title,items){const box=el('section','cs-sheet');if(title)box.append(el('p','',title));items.forEach(([label,fn])=>box.append(button(label,()=>{closePopup();fn();})));box.append(button('取消',closePopup));showPopup(box);}
 function promptText(title,value,apply,multiline=false){const form=el('form','cs-dialog');form.append(el('h2','',title));const input=el(multiline?'textarea':'input');input.setAttribute('aria-label',title);input.value=value||'';form.append(input);const actions=el('div','cs-dialog-actions');actions.append(button('取消',closePopup));const done=button('保存');done.type='submit';actions.append(done);form.append(actions);form.onsubmit=async e=>{e.preventDefault();done.disabled=true;try{await apply(input.value);closePopup();render();}catch(e){toast(e.message||'保存失败');}finally{done.disabled=false;}};showPopup(form);input.focus();}
 function row(label,value,fn,icon){const n=button('',fn,'cs-row');if(icon){const i=el('span','cs-icon');i.innerHTML=svg(icon);n.append(i);}n.append(el('span','cs-label',label));if(value!=null)n.append(el('span','cs-value',value));if(fn)n.append(el('span','cs-chevron','›'));return n;}
 function group(parent,title){if(title)parent.append(el('h2','cs-caption',title));const n=el('div','cs-group');parent.append(n);return n;}
 function toggle(parent,label,key,icon){const n=el('div','cs-row');if(icon){const i=el('span','cs-icon');i.innerHTML=svg(icon);n.append(i);}n.append(el('span','cs-label',label));const sw=button('',()=>{draft[key]=!draft[key];sw.setAttribute('aria-checked',String(!!draft[key]));},'cs-switch');sw.setAttribute('role','switch');sw.setAttribute('aria-label',label);sw.setAttribute('aria-checked',String(!!draft[key]));n.append(sw);parent.append(n);}
 function textField(parent,label,key,{multi=false,type='text',min,max}={}){const n=el('label','cs-field'+(multi?' cs-multi':''));n.append(el('span','',label));const input=el(multi?'textarea':'input');if(!multi)input.type=type;input.value=draft[key]??'';input.setAttribute('aria-label',label);if(min!=null)input.min=min;if(max!=null)input.max=max;input.oninput=()=>{draft[key]=type==='number'?input.value:input.value;};n.append(input);parent.append(n);return input;}
 function nav(title){const n=el('header','cs-nav');const back=button('',async()=>{if(screen==='main'){if(await save())close();}else{screen=screen==='summaries'?'memory':screen==='worldbooks'?'persona':'main';render();}},'cs-glass cs-back');back.innerHTML=svg('back');back.setAttribute('aria-label',screen==='main'?'返回聊天':'返回聊天设置');n.append(back,el('h1','',title));const done=button('完成',async()=>{if(await save()){if(screen==='main')close();else{screen='main';render();}}},'cs-glass cs-done');done.setAttribute('aria-label','保存聊天设置');n.append(done);root.append(n);}
 function go(value){screen=value;render();}
 function hydrateLegacy(c){for(const [id,key]of Object.entries({charPersona:'charPersona',userPersona:'userPersona',charReplyMin:'replyMin',charReplyMax:'replyMax',charTimezone:'charTimezone',userTimezone:'userTimezone',chatMemory:'chatMemory',customCssInput:'customCss',memContextLimit:'memContextLimit',memThreshold:'memThreshold'}))if($(id))$(id).value=c[key]??'';for(const [id,key]of [['toggleAiAvatar','showAiAvatar'],['toggleUserAvatar','showUserAvatar'],['memAutoToggle','memAutoSummary']])$(id)?.classList.toggle('checked',!!c[key]);$('settingsUserName').textContent=c.userRemark||'默认';$('settingsUserRealNameDisplay').textContent=c.userRealName||'我的';$('settingsCharName').textContent=c.name;$('settingsCharRealNameDisplay').textContent=c.realName||c.name;}
 function proactiveEnabled(c){return c.proactiveEnabled===true||(c.proactiveEnabled==null&&!!globalData.autoActivityEnabled&&(globalData.autoAllowedCharIds||[]).some(id=>String(id)===String(c.id)));}
 async function save(){if(saving||bindingSaving)return false;const c=chat();if(!c)return false;if(!String(draft.name||'').trim()){toast('请填写备注名');return false;}for(const key of ['bubbleUserColor','bubbleAiColor'])if(draft[key]&&!ChatOptions.hex(draft[key])){screen='appearance';render();toast('请输入六位色号，例如 000000');return false;}
  const min=Number(draft.replyMin),max=Number(draft.replyMax);if(!Number.isInteger(min)||min<1||!Number.isInteger(max)||max<min||max>100){screen='persona';render();toast('回复条数需为 1–100，最大值不能小于最小值');return false;}
  for(const key of ['memContextLimit','memThreshold']){const n=Number(draft[key]);if(!Number.isInteger(n)||n<1||n>100000){screen='memory';render();toast('记忆条数需为 1–100000 的整数');return false;}}
  const reactionCount=Number(draft.aiReactionMessageCount);if(!Number.isInteger(reactionCount)||reactionCount<1||reactionCount>100){screen='appearance';render();toast('AI 可贴消息数需为 1–100 的整数');return false;}
  draft.idleMinutes=Number(draft.idleMinutes);
  if(!Number.isInteger(draft.idleMinutes)||draft.idleMinutes<1||draft.idleMinutes>10080){go('proactive');toast('请输入 1 至 10080 分钟的整数');return false;}
  if(draft.messageQuiet&&(!draft.quietFrom||!draft.quietUntil||draft.quietFrom===draft.quietUntil)){go('proactive');toast('请设置不同的开始和结束时间');return false;}
  saving=true;const before=Object.fromEntries(fields.map(k=>[k,c[k]]));try{for(const key of fields)if(key in draft)c[key]=draft[key];
   if(c.proactiveEnabled&&(!before.proactiveEnabled||before.idleMinutes!==c.idleMinutes))c.lastProactiveCheck=Date.now();for(const key of ['replyMin','replyMax','memContextLimit','memThreshold','proactiveHours','aiReactionMessageCount'])c[key]=Number(c[key]);for(const key of ['bubbleUserColor','bubbleAiColor'])c[key]=ChatOptions.hex(c[key])||'';await db.chats.put(c);
   // Preserve compatibility with the existing life and moment automation selection.
   const ids=(globalData.autoAllowedCharIds||[]).filter(id=>String(id)!==String(c.id));if(c.proactiveEnabled)ids.push(c.id);globalData.autoAllowedCharIds=ids;if(c.proactiveEnabled)globalData.autoActivityEnabled=true;$('autoActivityToggle')?.classList.toggle('checked',!!globalData.autoActivityEnabled);await db.globalSettings.update('main',{autoAllowedCharIds:ids,autoActivityEnabled:!!globalData.autoActivityEnabled});
   hydrateLegacy(c);if(String(currentChatId)===String(c.id)){populateConversationContact(document,c);applyWallpaper(c);applyChatCustomCss(c.customCss);renderMessages(c);}renderChatList();return true;
  }catch(e){Object.assign(c,before);toast('保存失败，请重试');return false;}finally{saving=false;}}
 function close(){page.classList.remove('active');closePopup();root.replaceChildren();draft=null;}
 function applyWallpaper(c){if(!c)return;const room=$('chatRoom'),src=ChatOptions.wallpaper(c,globalData.chatRoomWallpaper);const image=src?'url('+JSON.stringify(src)+')':'none';if(room.style.backgroundImage!==image)room.style.backgroundImage=image;room.style.backgroundSize='cover';room.style.backgroundPosition='center';room.style.backgroundRepeat='no-repeat';room.dispatchEvent(new CustomEvent('chat-appearance-change'));}
 const nativeOpen=window.openChatSettings;
 window.openChatSettings=()=>{const c=chatList.find(c=>String(c.id)===String(currentChatId));if(!c)return;nativeOpen?.();chatId=c.id;draft=Object.fromEntries(fields.filter(k=>c[k]!==undefined).map(k=>[k,structuredClone(c[k])]));draft.worldBooks=MiuWorldBook.bindingIds(c.worldBooks,worldBooks);draft.worldBookPresets=structuredClone(c.worldBookPresets||[]);Object.assign(draft,{replyMin:c.replyMin??1,replyMax:c.replyMax??3,memContextLimit:c.memContextLimit||50,memThreshold:c.memThreshold||50,charTimezone:c.charTimezone||'Asia/Shanghai',userTimezone:c.userTimezone||'Asia/Shanghai',aiReactionsEnabled:c.aiReactionsEnabled===true,aiReactionMessageCount:MessageReactions.limit(c),stickerMatchingEnabled:c.stickerMatchingEnabled!==false,showAiAvatar:c.showAiAvatar===true,showUserAvatar:c.showUserAvatar===true,proactiveEnabled:proactiveEnabled(c),idleMinutes:c.idleMinutes||Math.round((c.proactiveHours||(proactiveEnabled(c)&&[6,3,1][Number(globalData.autoFreq)])||1)*60),messageQuiet:!!c.messageQuiet,quietFrom:c.quietFrom||'23:00',quietUntil:c.quietUntil||'07:00',proactiveHours:c.proactiveHours||[6,3,1][Number(globalData.autoFreq)||0]||6});screen='main';render();page.classList.add('active');};
 window.closeChatSettings=async()=>{if(!draft){close();return;}if(await save())close();};
 function render(){if(!draft)return;root.replaceChildren();nav(({main:'',persona:'对话设定',memory:'记忆与总结',summaries:'总结记忆库',appearance:'气泡外观',wallpaper:'聊天背景',proactive:'主动消息',media:'共享图片',worldbooks:'世界书'})[screen]??'聊天详情');const main=el('main','cs-scroll');root.append(main);
  if(screen==='main')mainPage(main);else if(screen==='persona')personaPage(main);else if(screen==='memory')memoryPage(main);else if(screen==='summaries')summaryPage(main);else if(screen==='appearance')appearancePage(main);else if(screen==='wallpaper')wallpaperPage(main);else if(screen==='proactive')proactivePage(main);else if(screen==='media')mediaPage(main);else if(screen==='worldbooks')worldbooksPage(main);
 }
 function mainPage(main){const profile=el('section','cs-profile');const avatar=button('',()=>visualMenu('avatar'),'cs-avatar-button');avatar.setAttribute('aria-label','更换联系人头像');avatar.append(img(draft.avatar,'cs-avatar'));profile.append(avatar,el('h2','',draft.name||'联系人'),el('p','','iMessage'));main.append(profile);const actions=el('div','cs-contact-actions');for(const [label,icon,fn]of [['音频','phone',()=>{close();startVoiceCallUI();}],['视频','video',()=>{close();startVideoCallUI();}],['资料','info',()=>go('persona')]]){const b=button('',fn,'cs-glass');b.innerHTML=svg(icon);b.append(el('span','',label));b.setAttribute('aria-label',label);actions.append(b);}main.append(actions);
  const a=group(main);a.append(row('反查设置',null,()=>PhoneVisit.settings(chat()),'phone'),row('记忆与总结',null,()=>go('memory'),'memory'),row('主动消息',draft.proactiveEnabled?'已开启':'已关闭',()=>go('proactive'),'clock'),row('主动生活','动态与创作',()=>window.MoodLife?.open(chat()),'heart'));
  const b=group(main);b.append(row('聊天背景',ChatOptions.wallpaper(draft,globalData.chatRoomWallpaper)?'自定义':'默认',()=>go('wallpaper'),'photo'),row('气泡外观',draft.bubbleUserColor||draft.bubbleAiColor?'自定义':'默认',()=>go('appearance'),'bubble'));toggle(b,'显示对方头像','showAiAvatar','person');toggle(b,'显示我的头像','showUserAvatar','person');
  const stickers=group(main,'表情包');toggle(stickers,'表情包匹配','stickerMatchingEnabled','bubble');stickers.append(el('p','cs-note','开启后，AI可按名称使用你上传的表情；关闭后仍可手动发送。'));stickers.append(row('管理表情包',null,async()=>{if(await save())window.MiuStickers?.open();},'photo'));
  const photos=media();const mediaGroup=group(main);mediaGroup.append(row('共享图片','查看全部',()=>go('media'),'photo'));if(photos.length){const strip=el('div','cs-media-strip');photos.slice(-3).forEach(src=>{const b=button('',()=>previewPhoto(src));b.setAttribute('aria-label','查看共享图片');b.append(img(src));strip.append(b);});mediaGroup.append(strip);}else mediaGroup.append(el('p','cs-note','暂无共享图片'));
  const data=group(main);data.append(row('聊天记录',null,async()=>{if(await save())openSingleChatDataModal();},'memory'));
  const danger=group(main);const count=ContactLink.requests(chat()).filter(r=>r.status==='pending').length;danger.append(row('好友验证',count?count+' 条待处理':chat()?.isUserBlocked?'对方已拉黑你':'查看记录',async()=>{if(await save())window.MiuContacts.open(chatId);},'person'));const block=row(chat()?.isBlocked?'解除拉黑':'拉黑此联系人',null,async()=>{if(await save())window.toggleBlockChar();},'block');block.classList.add('cs-danger');danger.append(block);const clear=row('清除聊天记录',null,async()=>{if(await save())clearCurrentChat();},'trash');clear.classList.add('cs-danger');danger.append(clear);
 }
 function personaPage(main){let g=group(main,'世界书');g.append(row('绑定与预设',(draft.worldBooks||[]).length+' 本',()=>go('worldbooks'),'memory'));g=group(main,'角色');textField(g,'真实姓名','realName');textField(g,'备注','name');textField(g,'对方人设','charPersona',{multi:true});g=group(main,'我的');const masks=typeof userMasks!=='undefined'?userMasks:[];const applyMask=m=>{
   draft.maskId=m.id;draft.userRealName=m.name;draft.userPersona=m.persona||'';draft.userAvatar=m.avatar||'';
   render();toast('已应用「'+m.name+'」，点完成保存聊天资料');
  };
  const savePreset=()=>{const owner=draft;saveUserMaskPreset(owner,m=>{if(draft===owner)applyMask(m)})};
  g.append(row('我的面具',masks.find(m=>String(m.id)===String(draft.maskId))?.name||'选择预设',()=>sheet('选择面具',[
   ...masks.map(m=>[m.name,()=>applyMask(m)]),
   ['新建面具并使用',()=>{const owner=draft;saveUserMaskPreset(null,m=>{if(owner===draft)applyMask(m)})}],
   ['解除关联，保留当前资料',()=>{draft.maskId=null;render()}]
  ])),row('将我的资料存为面具',null,savePreset));
  g.append(row('我的头像',null,()=>visualMenu('userAvatar')));textField(g,'我的真实姓名','userRealName');textField(g,'对方对我的称呼','userRemark');textField(g,'我方设定','userPersona',{multi:true});g=group(main,'回复');textField(g,'最少消息条数','replyMin',{type:'number',min:1,max:100});textField(g,'最多消息条数','replyMax',{type:'number',min:1,max:100});g=group(main,'时区');for(const [label,key,id]of [['对方时区','charTimezone','charTimezone'],['我的时区','userTimezone','userTimezone']]){const labelEl=el('label','cs-field');labelEl.append(el('span','',label));const select=$(''+id).cloneNode(true);select.removeAttribute('id');select.removeAttribute('onchange');select.setAttribute('aria-label',label);select.value=draft[key];select.onchange=()=>draft[key]=select.value;labelEl.append(select);g.append(labelEl);}main.append(el('p','cs-note','系统会按双方时区理解对话时间。'));g=group(main,'虚拟时间');for(const [label,prefix]of [['对方虚拟时间','char'],['我的虚拟时间','user']])g.append(row(label,draft[prefix+'TimeOffset']!=null?'已设置':'跟随真实时间',()=>virtualTime(prefix,label)));}
 function bookState(){return {worldBookBindingVersion:2,worldBooks:structuredClone(draft.worldBooks||[]),worldBookPresets:structuredClone(draft.worldBookPresets||[]),activeWorldBookPresetId:draft.activeWorldBookPresetId||null};}
 let bindingSaving=false;
 async function persistBooks(next=bookState()){
  if(bindingSaving)return false;bindingSaving=true;const c=chat();
  try{await db.chats.put({...c,...next});Object.assign(c,next);Object.assign(draft,structuredClone(next));hydrateLegacy(c);return true;}
  catch(e){toast('世界书保存失败，请重试');return false;}finally{bindingSaving=false;}
 }
 function worldbooksPage(main){
  main.append(el('p','cs-note cs-books-intro','点组名展开，勾选整组或单本，点右上角“完成”保存。不同组合可以存成预设，点“使用”立即切换。'));
  let g=group(main,'绑定世界书');
  const groups=new Map();
  for(const book of worldBooks){
   const name=book.group||'默认分组';
   if(!groups.has(name))groups.set(name,[]);
   groups.get(name).push(book);
  }
  for(const [name,books] of groups){
   const header=el('div','cs-row cs-book-check'),list=el('div','cs-book-items');
   const toggle=button(name,()=>{list.hidden=!list.hidden;sync()},'cs-book-toggle');
   const count=el('small'),all=el('input'),checks=[];
   all.type='checkbox';all.setAttribute('aria-label','全选'+name);
   list.hidden=groups.size>1;
   header.append(toggle,count,all);g.append(header,list);
   function sync(){
    const n=checks.filter(c=>c.checked).length;
    all.checked=n===books.length;all.indeterminate=n>0&&!all.checked;
    count.textContent=n+' / '+books.length;
    toggle.setAttribute('aria-expanded',String(!list.hidden));
   }
   function update(){
    const ids=new Set(books.map(b=>String(b.id)));
    draft.worldBooks=(draft.worldBooks||[]).filter(id=>!ids.has(String(id))).concat(books.filter((b,i)=>checks[i].checked).map(b=>b.id));
    sync();
   }
   all.onchange=()=>{for(const c of checks)c.checked=all.checked;update()};
   const selected=new Set((draft.worldBooks||[]).map(String));
   for(const book of books){
    const label=el('label','cs-row cs-book-check'),check=el('input');
    check.type='checkbox';check.checked=selected.has(String(book.id));check.onchange=update;
    check.setAttribute('aria-label','绑定'+book.name);checks.push(check);
    label.append(el('span','cs-label',book.name),check);list.append(label);
   }
   sync();
  }
  if(!worldBooks.length)g.append(el('p','cs-note','先回桌面的“世界书”新建内容，再来这里绑定。'));
  g=group(main,'此角色的预设');
  const presets=draft.worldBookPresets||[];
  for(const preset of presets){const wrap=el('div','cs-book-preset');const info=el('div');info.append(el('strong','',preset.name),el('small','',(preset.bookIds||[]).length+' 本'+(draft.activeWorldBookPresetId===preset.id?' · 当前预设':'')));const use=button('使用',async()=>{try{const next=MiuWorldBook.usePreset(bookState(),preset.id,worldBooks);if(await persistBooks(next)){toast('已切换到“'+preset.name+'”');render();}}catch(e){toast(e.message);}},'cs-books-use');wrap.append(info,use);g.append(wrap);}
  if(!presets.length)g.append(el('p','cs-note','还没有预设。先选好世界书，再保存一套。'));
  g.append(button('将当前选择保存为新预设',()=>promptText('预设名称','',async name=>{const next=MiuWorldBook.savePreset(bookState(),name,draft.worldBooks,worldBooks);if(!await persistBooks(next))throw Error('保存失败，请重试');toast('预设已保存');}),'cs-books-action'));
  const active=presets.find(p=>p.id===draft.activeWorldBookPresetId);
  if(active)g.append(button('用当前选择更新“'+active.name+'”',async()=>{const next=MiuWorldBook.savePreset(bookState(),active.name,draft.worldBooks,worldBooks,active.id);if(await persistBooks(next)){toast('预设已更新');render();}},'cs-books-action'));
 }
 function virtualTime(prefix,title){const form=el('form','cs-dialog');form.append(el('h2','',title));const date=el('input'),time=el('input');date.type='date';time.type='time';date.setAttribute('aria-label','日期');time.setAttribute('aria-label','时间');form.append(date,time);form.append(button('恢复真实时间',()=>{draft[prefix+'TimeOffset']=undefined;closePopup();render();}));const done=button('完成');done.type='submit';form.append(done,button('取消',closePopup));form.onsubmit=e=>{e.preventDefault();if(!date.value&&!time.value){toast('请选择日期或时间');return;}draft[prefix+'TimeOffset']=calculateTimeOffset(date.value,time.value,draft[prefix+'Timezone'],draft[prefix+'TimeOffset']);closePopup();render();};showPopup(form);}
 function memoryPage(main){let g=group(main);toggle(g,'自动总结','memAutoSummary');textField(g,'携带上下文','memContextLimit',{type:'number',min:1,max:100000});textField(g,'触发阈值','memThreshold',{type:'number',min:1,max:100000});g=group(main,'总结要求');textField(g,'总结指令','chatMemory',{multi:true});g=group(main,'手动总结');const start=el('input'),end=el('input');for(const [label,input,value]of [['起始消息',start,1],['结束消息',end,chat()?.messages?.length||0]]){const field=el('label','cs-field');field.append(el('span','',label));input.type='number';input.min=1;input.value=value;input.setAttribute('aria-label',label);field.append(input);g.append(field);}const run=row('立即总结',null,async()=>{if(!await save())return;$('summaryStart').value=start.value;$('summaryEnd').value=end.value;await triggerRangeSummary();if(draft&&screen==='memory')render();});run.classList.add('cs-blue-action');g.append(run);g=group(main);g.append(row('总结记忆库',(chat()?.summaries||[]).length+' 条',()=>go('summaries'),'memory'));g=group(main);updateMemStats(chat());g.append(row('消息总数',String(chat()?.messages?.length||0)+' 条'),row('估算 Token',$('statTokenCount').textContent));}
 function summaryPage(main){const c=chat();if(!c?.summaries?.length){main.append(el('p','cs-empty','暂无总结记录'));return;}[...c.summaries].reverse().forEach(item=>{const g=group(main,item.date);g.append(el('p','cs-summary-text',item.content));g.append(row('编辑',null,()=>promptText('编辑总结',item.content,async text=>{const old=item.content;item.content=text;try{await db.chats.put(c);}catch(e){item.content=old;throw e;}},true)));g.append(row('删除',null,()=>{if(!confirm('确认删除这条记忆总结？此操作不可恢复。'))return;const index=c.summaries.indexOf(item);c.summaries.splice(index,1);db.chats.put(c).then(render).catch(()=>{c.summaries.splice(index,0,item);toast('保存失败');render();});}));});}
 function proactivePage(main){
  const g=group(main,'消息与通话');
  toggle(g,'允许主动消息','proactiveEnabled','bubble');
  const input=textField(g,'无操作时间（分钟）','idleMinutes',{type:'number',min:1,max:10080});
  input.inputMode='numeric';
  main.append(el('p','cs-note','这段时间没有新消息后，角色会决定是否联系你。收到或发出新消息都会重新计时。'));
  const silent=group(main,'免打扰');
  toggle(silent,'开启安静时段','messageQuiet','clock');
  const start=textField(silent,'开始','quietFrom',{type:'time'}),end=textField(silent,'结束','quietUntil',{type:'time'});
  const sync=()=>{for(const n of [start,end])n.parentElement.style.display=draft.messageQuiet?'':'none'};
  silent.querySelector('[role=switch]').addEventListener('click',sync);sync();
  main.append(el('p','cs-note','按角色当地时间执行，可跨午夜。当前 '+MiuApi.localStamp(draft).localTime+'。网页暂停时无法主动发送。'));
 }
 function appearancePage(main){const preview=el('div','cs-live-preview');preview.style.cssText='display:block;position:relative;height:250px;margin:12px 0 24px;border-radius:24px;overflow:hidden';preview.setAttribute('aria-label','iMessage 气泡及贴表情实时预览');main.append(preview);const live=MessageReactions.preview(preview,draft,globalData.chatRoomWallpaper);const paint=()=>live.update(draft);let g=group(main,'气泡颜色');for(const [label,key,defaultColor]of [['对方气泡','bubbleAiColor','#E9E9EB'],['我的气泡','bubbleUserColor','#009BFF']]){const field=el('div','cs-color-field');field.append(el('span','',label));const picker=el('input'),hex=el('input');picker.type='color';picker.value=ChatOptions.hex(draft[key])||defaultColor;picker.setAttribute('aria-label',label+'调色');hex.type='text';hex.value=draft[key]||'';hex.placeholder=defaultColor.slice(1);hex.maxLength=7;hex.setAttribute('aria-label',label+'色号');hex.autocomplete='off';hex.spellcheck=false;hex.oninput=()=>{draft[key]=hex.value;const color=ChatOptions.hex(hex.value);hex.setAttribute('aria-invalid',String(!!hex.value&&!color));if(color)picker.value=color;paint();};picker.oninput=()=>{draft[key]=picker.value.toUpperCase();hex.value=draft[key];hex.setAttribute('aria-invalid','false');paint();};field.append(picker,hex);g.append(field);}g.append(row('恢复默认气泡颜色',null,()=>{draft.bubbleUserColor='';draft.bubbleAiColor='';render();}));main.append(el('p','cs-note','支持 000000 或 #000000。清空色号会恢复原有磨砂玻璃及背景自动切换效果。'));g=group(main,'贴表情');toggle(g,'允许 AI 给我的消息贴表情','aiReactionsEnabled');textField(g,'每轮可贴的用户消息数','aiReactionMessageCount',{type:'number',min:1,max:100});main.append(el('p','cs-note','AI 每轮只从最近指定数量的用户消息中选择，可以不贴。小气泡跟随贴表情一方的气泡颜色。'));g=group(main,'高级');textField(g,'自定义气泡 CSS','customCss',{multi:true});}
 function wallpaperPage(main){const preview=el('div','cs-wallpaper-preview'),src=ChatOptions.wallpaper(draft,globalData.chatRoomWallpaper);if(src)preview.style.backgroundImage='url('+JSON.stringify(src)+')';preview.append(el('div','cs-demo received','这是我们的聊天背景。'),el('div','cs-demo sent','只属于这段聊天。'));main.append(preview);const g=group(main);g.append(row('从照片选择',null,()=>visualMenu('wallpaper'),'photo'),row('使用图片链接',null,()=>imageLink('wallpaper')),row('移除聊天背景',null,()=>{draft.chatWallpaper='';render();}));main.append(el('p','cs-note','此背景仅用于当前聊天。其他联系人的背景保持各自设置。'));}
 function visualMenu(kind){uploadKind=kind;sheet(kind==='wallpaper'?'聊天背景':'更换头像',[['从照片选择',()=>files.click()],['使用图片链接',()=>imageLink(kind)]]);}
 function imageLink(kind){promptText('图片链接','',async src=>{let url;try{url=new URL(src.trim());if(!['https:','http:'].includes(url.protocol))throw Error();}catch{throw Error('请输入有效的图片链接');}await loadImage(url.href);draft[kind==='wallpaper'?'chatWallpaper':kind]=url.href;});}
 function loadImage(src){return new Promise((resolve,reject)=>{const image=new Image(),timer=setTimeout(()=>reject(Error('图片加载超时')),15000);image.onload=()=>{clearTimeout(timer);resolve();};image.onerror=()=>{clearTimeout(timer);reject(Error('图片无法加载'));};image.src=src;});}
 files.onchange=async()=>{const file=files.files?.[0],id=chatId,kind=uploadKind;files.value='';if(!file)return;try{if(!file.type.startsWith('image/')||file.size>20*1024*1024)throw Error('请选择小于 20MB 的图片');const src=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file);});if(!draft||String(chatId)!==String(id))return;draft[kind==='wallpaper'?'chatWallpaper':kind]=src;render();}catch(e){toast(e.message||'图片读取失败');}};
 function media(){const photos=[];for(const message of chat()?.messages||[]){const doc=new DOMParser().parseFromString(message.text||'','text/html');doc.querySelectorAll('img:not(.chat-sticker-img)').forEach(n=>{const src=n.getAttribute('src');if(src&&/^(https?:|data:image\/|blob:)/i.test(src)&&!photos.includes(src))photos.push(src);});}return photos;}
 function mediaPage(main){const all=media();if(!all.length){main.append(el('p','cs-empty','暂无共享图片'));return;}const grid=el('div','cs-media-grid');all.forEach(src=>{const b=button('',()=>previewPhoto(src));b.setAttribute('aria-label','查看共享图片');b.append(img(src));grid.append(b);});main.append(grid);}
 function previewPhoto(src){const viewer=button('',closePopup,'cs-photo-viewer');viewer.setAttribute('aria-label','关闭照片预览');viewer.append(img(src));showPopup(viewer);}
 popup.onclick=e=>{if(e.target===popup)closePopup();};document.addEventListener('keydown',e=>{if(!page.classList.contains('active'))return;if(['contactLayer','expressionLibrary'].some(id=>$(id)&&!$(id).hidden))return;if(e.key==='Escape'){e.stopImmediatePropagation();if(!popup.hidden)closePopup();else if(screen!=='main'){screen='main';render();}else window.closeChatSettings();}},true);
 window.ChatDetails={applyWallpaper,proactiveEnabled,openWallpaperFromDesktop:()=>{const c=chatList.find(c=>String(c.id)===String(globalData.lastPersonalChatId));if(!c){alert('先打开一个聊天，再设置该聊天的背景。');return;}closeBeautifyPage();openChatRoom(c.id);window.openChatSettings();go('wallpaper');},refresh:()=>{if(draft)render();}};
})();
