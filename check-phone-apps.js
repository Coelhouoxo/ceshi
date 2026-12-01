/* Independent, stateful apps inside the character phone. No writes to the main conversation. */
window.PhoneSuite=(()=>{
 const A=window.PhoneArchive,R=window.PhoneRecords;
 const node=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=String(text);return n;};
 const btn=(text,fn,cls='')=>{const b=node('button',cls,text);b.type='button';b.onclick=fn;return b;};
 const key=r=>String(r.id||r.title||r.text||r.name||r.subject||'').slice(0,240);
 const uid=()=>crypto.randomUUID();
 const art=(tag,cls,key)=>{const n=node(tag,cls);n.innerHTML=PhoneIcons.app(key);return n;};
 function create(B){
  const $=id=>B.root.querySelector(id.startsWith('#')?id:'#'+id),ctx=B.context;
  let filters={},thread=null,npc=null,mediaToken=0,photoAudio=null;
  const current=()=>ctx().data,state=()=>current().appState||{},isSaved=(name,item)=>(state()[name]||[]).includes(key(item));
  function toast(e){B.toast(e?.message||String(e));}
  async function save(fn,paint=true){const token=ctx().session;try{await B.save(fn);if(paint&&ctx().session===token)render();return true;}catch(e){toast(e);return false;}}
  async function mark(name,item){await save(d=>{const values=d.appState[name]||[];d.appState[name]=values.includes(key(item))?values.filter(v=>v!==key(item)):[...values,key(item)];const module=({bought:'shopping',musicStars:'recentlyPlayed',albumStars:'album',tiktokSaved:'tiktok',searchSaved:'search'})[name];const record=module&&d[module].find(r=>key(r)===key(item));if(record)record.local=true;});}
  function stop(){npc?.abort();npc=null;thread=null;mediaToken++;photoAudio?.pause();photoAudio=null;$('#cpDetailBottom').replaceChildren();}
  function closeDetail(){stop();}
  function footer(actions,host=$('cpTabBar')){host.hidden=!actions.length;host.replaceChildren();for(const [title,fn,active]of actions){const b=btn('',fn,'cp-tool-action');b.setAttribute('aria-label',title);if(active!==undefined)b.setAttribute('aria-pressed',String(!!active));const icon=node('span','cp-tool-icon');icon.innerHTML=PhoneIcons.tool(title);b.append(icon,node('span','cp-tool-caption',title));b.classList.toggle('selected',!!active);host.append(b);}}
  function select(name,value){filters[name]=value;render();}
  function header(title,fn){const b=$('headerRefreshBtn');b.replaceChildren();b.setAttribute('aria-label',title||'');b.hidden=!title;if(title){b.textContent=title;b.onclick=fn;b.disabled=false;}}
  function form(title,fields,submit){
   const box=node('form','cp-edit-sheet');box.append(node('h3','',title));const inputs={};
   for(const field of fields){const [id,label,value,type='text']=field,l=node('label','cp-edit-field');l.append(node('span','',label));const input=node(type==='textarea'?'textarea':'input');if(type!=='textarea')input.type=type;input.value=value??'';input.setAttribute('aria-label',label);if(type==='textarea')input.rows=6;inputs[id]=input;l.append(input);box.append(l);}
   const status=node('p','cp-form-status');status.setAttribute('role','status');box.append(status);const actions=node('div','cp-sheet-actions');actions.append(btn('取消',()=>B.close()));const done=btn('保存');done.type='submit';actions.append(done);box.append(actions);
   box.onsubmit=async e=>{e.preventDefault();done.disabled=true;try{const result=await submit(Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,v.value.trim()])));if(result!==false){B.close();render();}}catch(e){status.textContent=e.message;}finally{done.disabled=false;}};
   $('cpDetailBottom').replaceChildren();B.detail(title,box,'edit');return box;
  }
  function toolbar(key){
   const tab=(text,name,value)=>[text,()=>select(name,value),filters[name]===value];
   const configs={
    msg:[[ '聊天',()=>select('msg','all'),filters.msg!=='contacts'],['通讯录',()=>select('msg','contacts'),filters.msg==='contacts'],['搜索',()=>search('msg')]],
    memo:[['按日期',()=>select('memoSort','date'),filters.memoSort!=='title'],['按标题',()=>select('memoSort','title'),filters.memoSort==='title'],['新建',()=>editMemo()]],
    shop:[tab('待购','shop','wish'),tab('已购','shop','bought'),['＋ 添加',()=>addShopping()]],
    tiktok:[tab('喜欢','tiktok','all'),tab('收藏','tiktok','saved')],
    search:[tab('历史','search','all'),tab('书签','search','saved'),['⌕ 搜索',()=>search('search')]],
    calls:[tab('所有通话','calls','all'),tab('未接来电','calls','missed')],
    alarms:[['闹钟记录',()=>{},true],['＋ 添加',()=>editAlarm()]],
    drafts:[tab('未发送','drafts','unsent'),tab('已发送','drafts','sent'),['新建草稿',()=>editDraft()]],
    music:[tab('最近播放','music','all'),tab('我的收藏','music','saved')],
    photos:[tab('照片','photos','photo'),tab('视频','photos','video'),tab('相簿','photos','albums'),['＋ 导入',()=>importPhoto()]],
    reminders:[tab('未完成','reminders','open'),tab('全部','reminders','all'),['＋ 添加',()=>editReminder()]],
    passes:[tab('有效票券','passes','active'),tab('已使用','passes','used')],settings:[]
   };
   footer(configs[key]||[]);
   const actions={msg:['＋ 联系人',()=>addContact()],memo:['＋',()=>editMemo()],shop:['＋',()=>addShopping()],search:['⌕',()=>search('search')],alarms:['编辑',()=>select('alarmEdit','yes')],drafts:['＋',()=>editDraft()],photos:['相机胶卷',()=>select('photos','photo')],reminders:['＋',()=>editReminder()]};
   header(...(actions[key]||['',null]));
  }
  function search(module){form('搜索'+({msg:'聊天',memo:'备忘录',search:'浏览记录'}[module]||''),[['query','搜索文字',filters[module+'Query']||'']],values=>{filters[module+'Query']=values.query;return true;});}
  function matches(module,text){return !filters[module+'Query']||String(text).toLowerCase().includes(filters[module+'Query'].toLowerCase());}
  function open(key){render();}
  function render(){
   const app=ctx().currentPhoneTab;
   const painters={msg:renderMessages,memo:renderMemos,shop:renderShopping,drafts:renderDrafts,alarms:renderAlarms,calls:renderCalls,photos:renderAlbum,reminders:renderReminders,passes:renderPasses,music:renderMusic,settings:renderSettings};
   if(painters[app])painters[app]();
   if(['search','tiktok','alarms'].includes(app))decorateLists();
   if(app!=='home')toolbar(app);
  }
  function listEmpty(parent,text){parent.append(node('p','cp-suite-empty',text));}
  function preview(message){const kind=classify(message).type;return ({voice:'[语音]',image:'[图片]',sticker:'[表情]',transfer:'[转账]',call:'[通话]',video:'[视频]'})[kind]||B.plain(message.text||message.reply||message.incoming||'');}
  function renderMessages(){
   const holder=$('msgListContainer');holder.replaceChildren();const char=ctx().char;if(!char)return;
   const data=current();let rows=[{name:char.userRemark||char.user_name||'我',threadId:'user',history:[...(char.messages||[]).filter(m=>!m.isHidden).map(m=>({...m,sender:m.isSelf?'other':'self'})),...(data.phoneThreads.user||[])]},...data.messages.map((m,i)=>({...m,threadId:String(i),history:historyFor(m)}))];
   rows=rows.filter(m=>matches('msg',m.name+' '+m.history.slice(-3).map(h=>B.plain(h.text)).join(' ')));
   if(filters.msg==='contacts'){const section=node('div','cp-contact-heading','本机通讯录');holder.append(section);}
   for(const record of rows){const last=record.history.at(-1),row=btn('',()=>openThread(record.threadId),'cp-suite-chat-row'),avatar=node('img','cp-suite-avatar');avatar.alt='';avatar.src=record.threadId==='user'?B.avatar('我'):B.avatar(String(record.name||'友').slice(0,1));const copy=node('span','cp-suite-chat-copy'),top=node('span','cp-suite-chat-top');top.append(node('strong','',record.name||'联系人'),node('time','',last?.time||record.time||''));copy.append(top,node('small','',filters.msg==='contacts'?(record.about||'点击打开对话'):last?preview(last):'还没有对话'));row.append(avatar,copy,node('span','cp-list-chevron','›'));holder.append(row);}
   if(!rows.length)listEmpty(holder,'没有找到相符的联系人');
  }
  function historyFor(record){if(Array.isArray(record.chatHistory))return record.chatHistory;const rows=[];if(record.incoming||record.msg)rows.push({sender:'other',text:record.incoming||record.msg,time:record.time});if(record.reply)rows.push({sender:'self',text:record.reply,time:record.time});return rows;}
  function threadInfo(id){const char=ctx().char,data=current();if(id==='user')return {name:char?.userRemark||'我',about:char?.userPersona||'',history:[...(char?.messages||[]).filter(m=>!m.isHidden).map(m=>({...m,sender:m.isSelf?'other':'self'})),...(data.phoneThreads.user||[])]};const record=data.messages[Number(id)];return record?{...record,history:historyFor(record)}:null;}
  function classify(message){
   const doc=new DOMParser().parseFromString(A.text(message.text),'text/html');doc.querySelectorAll('script,style,button,select,input').forEach(n=>n.remove());const voice=doc.querySelector('.voice-inner-container'),image=doc.querySelector('img'),video=doc.querySelector('video');
   const type=R.kind(message,{voice:!!voice,image:!!image,video:!!video,sticker:!!image?.classList.contains('chat-sticker-img')});
   const transcript=voice?.querySelector('.voice-trans-result')?.textContent||message.transcript||doc.body.textContent||A.text(message.text);
   const duration=Number(message.duration)||Number(voice?.querySelector('.voice-duration')?.textContent.match(/\d+/)?.[0])||5;
   const src=image?.getAttribute('src')||message.src||message.imageUrl;
   const audio=voice?.getAttribute('data-audio-src')||voice?.getAttribute('data-audio')||doc.querySelector('audio')?.getAttribute('src')||message.audioUrl;
   return {type,text:transcript.trim(),duration,src,audio,video:video?.getAttribute('src'),amount:message.amount||A.text(message.text).match(/[¥￥]\s*([\d.]+)/)?.[1]||''};
  }
  function messageNode(message){
   const info=classify(message),self=message.sender==='self',row=node('div','cp-rich-row '+(self?'self':'other')),avatar=node('img','cp-rich-avatar');avatar.alt='';const char=ctx().char;avatar.src=self&&B.safeImage(char?.avatar)?char.avatar:B.avatar(self?String(char?.name||'我').slice(0,1):String(thread?.name||'友').slice(0,1));const bubble=node('div','cp-rich-bubble cp-rich-'+info.type);
   if(info.type==='text')bubble.append(node('span','',info.text));
   if(info.type==='voice'){
    const play=btn('',()=>{trans.hidden=!trans.hidden;if(info.audio&&/^(https?:\/\/|data:audio\/|blob:)/i.test(info.audio)){if(photoAudio?.src===info.audio&&!photoAudio.paused){photoAudio.pause();return;}photoAudio?.pause();photoAudio=new Audio(info.audio);photoAudio.play().catch(()=>B.toast('语音暂时无法播放'));}},'cp-voice-chip');play.setAttribute('aria-label','查看语音转写');const wave=node('span','cp-voice-wave');for(let i=0;i<12;i++){const bar=node('i');bar.style.height=(6+(i*13%23))+'px';wave.append(bar);}play.append(node('span','','◖'),wave,node('strong','',info.duration+'″'));const trans=node('p','cp-voice-transcript',info.text||'暂无转写');trans.hidden=true;bubble.append(play,trans);
   }else if(['image','sticker','video'].includes(info.type)){
    if(info.type==='video'&&/^(https?:\/\/|data:video\/|blob:)/i.test(info.video||message.videoUrl||info.src||'')){const video=node('video','cp-rich-video');video.src=info.video||message.videoUrl||info.src;video.controls=true;video.playsInline=true;video.preload='metadata';bubble.append(video);}else if(B.safeImage(info.src)){const image=node('img','cp-rich-image');image.src=info.src;image.alt=info.type==='sticker'?'表情图片':'图片';image.loading='lazy';image.onerror=()=>image.replaceWith(node('span','cp-picture-fallback','图片暂时无法显示'));bubble.append(image);}else{bubble.append(node('div','cp-picture-fallback',info.type==='video'?'▶ 视频片段':'▧ 图片记录'),node('p','cp-picture-caption',info.text||'未附画面描述'));}
   }else if(info.type==='transfer'){bubble.append(node('span','cp-transfer-symbol','↔'),node('div','cp-transfer-copy','转账'),node('strong','cp-transfer-amount','¥ '+(info.amount||'—')),node('small','',info.text.replace(/^\[转账\]\s*[¥￥]?[\d.]*/,'').trim()||'转账记录'));}
   else if(info.type==='call'){bubble.append(node('span','cp-call-symbol',/视频/.test(info.text)?'▣':'☎'),node('span','',info.text.replace(/^\[|\]/g,'')||'通话记录'));}
   row.append(avatar,bubble);return row;
  }
  function openThread(id){
   stop();thread={id,session:ctx().session,limit:160};paintThread();
  }
  function paintThread(){
   if(!thread)return;const info=threadInfo(thread.id);if(!info)return;const body=node('div','cp-thread');body.append(node('p','cp-thread-time',info.time||'手机中的对话'));thread.name=info.name;const limit=thread.limit||160;if(info.history.length>limit){body.append(btn('显示更早的消息',()=>{const old=$('cpDetailContent').scrollHeight;thread.limit=limit+160;paintThread();$('cpDetailContent').scrollTop=$('cpDetailContent').scrollHeight-old;},'cp-history-more'));}const rows=info.history.slice(-limit);for(const message of rows)body.append(messageNode(message));if(!rows.length)listEmpty(body,'可以先以手机主人的身份发一句话。');
   B.detail(info.name,body,'thread');
   const bottom=$('cpDetailBottom');bottom.replaceChildren();const identity=node('div','cp-reply-identity','以 '+(ctx().char?.name||'手机主人')+' 的身份回复'),formNode=node('form','cp-thread-compose'),types=node('select');types.setAttribute('aria-label','消息类型');for(const [value,label]of [['text','文字'],['voice','语音'],['image','图片'],['transfer','转账']]){const o=node('option','',label);o.value=value;types.append(o);}const input=node('textarea');input.rows=1;input.placeholder='输入角色要说的话';input.setAttribute('aria-label','以角色身份回复');const send=btn('发送');send.type='submit';const call=btn('调用',()=>requestNPC(input,types),'cp-npc-call');call.setAttribute('aria-label','调用 NPC 回复');formNode.append(types,input,send,call);types.onchange=()=>input.placeholder=({text:'输入角色要说的话',voice:'输入这条语音的转写',image:'描述角色发出的画面',transfer:'金额，可带备注，如 10.5 午饭'})[types.value];formNode.onsubmit=async e=>{e.preventDefault();if(!input.value.trim())return;send.disabled=true;await sendOwn(input.value,types.value);};bottom.append(identity,formNode);body.parentElement.scrollTop=body.parentElement.scrollHeight;
  }
  async function appendThread(id,messages){return save(d=>{if(id==='user'){d.phoneThreads.user=[...(d.phoneThreads.user||[]),...messages];}else{const record=d.messages[Number(id)];if(!record)throw Error('联系人已变化，请重新打开对话');record.chatHistory=[...historyFor(record),...messages];record.local=true;record.id??=uid();}},false);}
  async function sendOwn(text,type='text'){
   const active=thread;if(!active||!text.trim())return false;if(ctx().busy){B.toast('正在整理记录，请稍候');paintThread();return false;}
   const amount=type==='transfer'?text.match(/^\s*(?:[¥￥])?(\d+(?:\.\d{1,2})?)/)?.[1]:'';if(type==='transfer'&&!amount){B.toast('先填写转账金额');paintThread();return false;}
   const time=typeof getVirtualTimeData==='function'?getVirtualTimeData(ctx().char,false).timeStr:'';
   const message={sender:'self',type,text:text.trim(),time,duration:Math.max(1,Math.min(60,Math.ceil(text.length/4))),amount:amount||'',id:uid()};
   const ok=await appendThread(active.id,[message]);if(ok&&thread===active)paintThread();return ok;
  }
  async function requestNPC(input,types){
   if(npc){npc.abort();return;}const active=thread;if(!active)return;
   if(input.value.trim()&&!await sendOwn(input.value,types.value))return;if(!thread||thread!==active)return;
   const controller=new AbortController();npc=controller;const button=$('cpDetailBottom').querySelector('.cp-npc-call');button.textContent='取消';const status=node('p','cp-npc-status','对方正在输入…');status.setAttribute('role','status');$('cpDetailBottom').append(status);$('cpDetailBottom').querySelectorAll('textarea,select,button[type=submit]').forEach(n=>n.disabled=true);
   const timeout=setTimeout(()=>controller.abort(),120000);
   try{
    const char=ctx().char,info=threadInfo(active.id),config=window.getApiCredentials('check_phone');if(!config?.key)throw Error('请先配置查手机使用的 API');
    const persona=typeof getFullPersona==='function'?getFullPersona(char):char.charPersona||'',world=typeof getWorldBookContext==='function'?getWorldBookContext(char,info.history.map(m=>m.text).join('\n')):'';
    const prompt=R.npcPrompt({character:char.name,persona,world,contact:info.name+'；'+(info.about||''),history:info.history.slice(-45),time:typeof getVirtualTimePrompt==='function'?getVirtualTimePrompt(char):new Date().toLocaleString('zh-CN')});
    const response=await fetch(config.endpoint.replace(/\/$/,'')+'/chat/completions',{method:'POST',signal:controller.signal,headers:{'Content-Type':'application/json',Authorization:'Bearer '+config.key},body:JSON.stringify({model:config.model,messages:[{role:'user',content:prompt}],temperature:.85})});if(!response.ok)throw Error('调用失败：'+response.status);const payload=await response.json();const messages=R.parseNPC(payload.choices?.[0]?.message?.content);if(!messages.length)throw Error('没有收到新的 NPC 回复');if(active!==thread||active.session!==ctx().session||controller.signal.aborted)return;
    if(await appendThread(active.id,messages))paintThread();
   }catch(e){if(thread===active)B.toast(controller.signal.aborted?'已取消 NPC 回复':e.message);}
   finally{clearTimeout(timeout);if(npc===controller)npc=null;if(thread===active){status.remove();const b=$('cpDetailBottom').querySelector('.cp-npc-call');if(b)b.textContent='调用';$('cpDetailBottom').querySelectorAll('textarea,select,button[type=submit]').forEach(n=>n.disabled=false);}}
  }
  function addContact(){form('添加手机联系人',[['name','联系人姓名',''],['about','关系与说话习惯','','textarea']],async v=>{if(!v.name)throw Error('填写联系人姓名');return save(d=>d.messages.push({id:uid(),name:v.name,about:v.about,chatHistory:[],local:true}),false);});}
  function renderMemos(){
   const holder=$('memoListContainer');holder.replaceChildren();const searchBox=node('div','cp-note-search');const input=node('input');input.type='search';input.placeholder='搜索备忘录';input.setAttribute('aria-label','搜索备忘录');input.value=filters.memoQuery||'';input.onchange=()=>{filters.memoQuery=input.value;renderMemos();};searchBox.append(input);holder.append(searchBox);
   const rows=current().memos.map((r,i)=>({r,i})).filter(({r})=>matches('memo',r.title+' '+r.text));rows.sort((a,b)=>filters.memoSort==='title'?String(a.r.title).localeCompare(String(b.r.title),'zh'):b.i-a.i);
   for(const {r,i}of rows){const b=btn('',()=>noteDetail(i),'cp-note-list-row'),copy=node('span');copy.append(node('strong','',r.title||B.plain(r.text).slice(0,18)||'新备忘录'),node('small','',B.plain(r.text).replace(/\s+/g,' ').slice(0,75)));b.append(copy,node('time','',r.date||''),node('span','cp-note-arrow','›'));holder.append(b);}holder.append(node('p','cp-note-count',rows.length+' 篇备忘录'));if(!rows.length)listEmpty(holder,'还没有符合条件的备忘录');
  }
  function noteDetail(index){const r=current().memos[index];if(!r)return;const paper=node('article','cp-note-paper');paper.append(node('time','',r.date||''),node('h2','',r.title||'备忘录'),node('div','cp-note-body',r.text||''));B.detail(r.title||'备忘录',paper,'memo');footer([['列表',()=>B.close()],['编辑',()=>editMemo(index)],['复制',()=>{navigator.clipboard?.writeText((r.title||'')+'\n'+(r.text||'')).then(()=>B.toast('已复制')).catch(()=>B.toast('浏览器暂不支持复制'));}]],$('cpDetailBottom'));}
  function editMemo(index){const r=current().memos[index]||{};form(index==null?'新建备忘录':'编辑备忘录',[['title','标题',r.title],['text','正文',r.text,'textarea']],v=>{if(!v.title&&!v.text)throw Error('写一点内容再保存');return save(d=>{const record={...r,...v,date:new Date().toLocaleString('zh-CN'),local:true};if(index==null)d.memos.push(record);else d.memos[index]=record;},false);});}
  function renderShopping(){const box=$('shopListContainer');box.replaceChildren();for(const [i,r]of current().shopping.entries()){const bought=isSaved('bought',r);if((filters.shop==='bought')!==bought)continue;const row=btn('',()=>{const p=node('article','cp-product-detail');p.append(art('div','cp-product-bag','shop'),node('h2','',r.title),node('strong','',r.price||''),node('p','',r.note||'购物清单里的物品。'));B.detail('购物',p,'shop');footer([[bought?'移回待购':'标记已购',async()=>{await mark('bought',r);B.close();}]],$('cpDetailBottom'));},'cp-shopping-row');row.append(art('span','cp-shopping-icon','shop'),node('strong','',r.title||'物品'),node('span','',r.price||''));box.append(row);}if(!box.children.length)listEmpty(box,filters.shop==='bought'?'还没有标记已购的物品':'购物清单是空的');}
  function addShopping(){form('加入购物清单',[['title','物品名称',''],['price','金额',''],['note','随手备注','','textarea']],v=>{if(!v.title)throw Error('填写物品名称');return save(d=>d.shopping.push({...v,id:uid(),local:true}),false);});}
  function editAlarm(index){const r=current().alarms[index]||{};form('闹钟',[['time','时间',r.time||'07:30','time'],['label','标签',r.label],['days','重复',r.days||'工作日']],v=>{if(!v.time)throw Error('选择时间');return save(d=>{const record={...r,...v,enabled:r.enabled??true,local:true};if(index==null)d.alarms.push(record);else d.alarms[index]=record;},false);});}
  function editDraft(index){const r=current().drafts[index]||{};form('写草稿',[['recipient','收件人',r.recipient],['subject','主题',r.subject],['text','正文',r.text,'textarea']],v=>{if(!v.text)throw Error('写一点内容再保存');return save(d=>{const record={...r,...v,updatedAt:new Date().toLocaleString('zh-CN'),local:true};if(index==null)d.drafts.push(record);else d.drafts[index]=record;},false);});}
  function renderDrafts(){const box=$('cpDraftsList');box.replaceChildren();current().drafts.forEach((r,i)=>{if(!!r.sent!==(filters.drafts==='sent'))return;const row=btn('',()=>{const paper=node('article','cp-mail-paper');paper.append(node('p','', '收件人：'+(r.recipient||'未填写')),node('h2','',r.subject||'无主题'),node('time','',r.updatedAt||''),node('p','cp-mail-body',r.text));B.detail('草稿箱',paper,'drafts');footer([['编辑',()=>editDraft(i)],...r.sent?[]:[['发送到手机会话',()=>sendDraft(i)]]],$('cpDetailBottom'));},'cp-mail-row');row.append(node('span','cp-mail-seal','✉'),node('span','',r.subject||r.recipient||'未发送'),node('small','',r.text||''));box.append(row);});if(!box.children.length)listEmpty(box,filters.drafts==='sent'?'还没有发出的草稿':'没有未发送的草稿');}
  async function sendDraft(index){const r=current().drafts[index];if(!r?.recipient){B.toast('先编辑收件人');return;}let target=-1;const ok=await save(d=>{target=d.messages.findIndex(m=>m.name===r.recipient);if(target<0){target=d.messages.length;d.messages.push({name:r.recipient,chatHistory:[],local:true,id:uid()});}d.messages[target].chatHistory=[...historyFor(d.messages[target]),{sender:'self',text:r.text,type:'text',id:uid()}];d.messages[target].local=true;d.messages[target].id??=uid();d.drafts[index].sent=true;d.drafts[index].local=true;},false);if(ok)openThread(String(target));}
  function renderAlbum(){
   const box=$('cpPhotosList');box.replaceChildren();const mode=filters.photos||'photo';box.classList.toggle('cp-album-folders',mode==='albums');
   if(mode==='albums'){const names=[...new Set(current().album.map(r=>r.album||'相机胶卷'))];for(const name of names){const list=current().album.filter(r=>(r.album||'相机胶卷')===name);const folder=btn('',()=>{filters.album=name;filters.photos='photo';render();},'cp-album-folder');folder.append(node('span','cp-album-folder-cover','▧'),node('strong','',name),node('small','',list.length+' 个项目'));box.append(folder);}if(!names.length)listEmpty(box,'相簿是空的；可在设置中整理手机记录，或导入自己的媒体。');return;}
   if(filters.album){const clear=btn(filters.album+' · 查看全部',()=>{delete filters.album;render();},'cp-album-section');box.append(clear);}
   let count=0;current().album.forEach((r,i)=>{if((r.kind==='video'?'video':'photo')!==mode||filters.album&&(r.album||'相机胶卷')!==filters.album)return;count++;const tile=btn('',()=>albumDetail(i),'cp-private-photo');tile.dataset.tone=String(i%5);if(B.safeImage(r.src||r.cover)){const image=node('img');image.src=r.src||r.cover;image.alt=r.title||'角色相册照片';image.loading='lazy';tile.append(image);}else tile.append(art('span','cp-latent-photo',mode==='video'?'tiktok':'photos'),node('span','cp-latent-label','待显影'));tile.append(node('span','cp-private-caption',r.title||r.location||'随手拍'));if(mode==='video')tile.append(node('span','cp-video-duration',r.duration||'视频'));box.append(tile);});
   if(!count)listEmpty(box,mode==='video'?'还没有这部手机的视频记录':'还没有这部手机的私人照片');
  }
  function albumDetail(index){
   const r=current().album[index];if(!r)return;const page=node('article','cp-private-viewer'),stage=node('div','cp-private-stage');
   const videoSrc=r.videoUrl||r.mediaSrc;
   if(r.kind==='video'&&/^(https?:\/\/|data:video\/|blob:)/i.test(videoSrc||'')){const video=node('video');video.src=videoSrc;video.controls=true;video.playsInline=true;video.preload='metadata';stage.append(video);}
   else if(B.safeImage(r.src||r.cover)){const image=node('img');image.src=r.src||r.cover;image.alt=r.title||'照片';stage.append(image);}
   else stage.append(art('span','cp-private-camera',r.kind==='video'?'tiktok':'photos'),node('p','',r.kind==='video'?'视频记录 · 尚无影像文件':'这张照片尚未显影'));
   const meta=node('div','cp-private-meta');meta.append(node('h2','',r.title||'相机胶卷'),node('p','',[r.date,r.location].filter(Boolean).join(' · ')),node('p','cp-private-scene',r.scene||r.caption||''));page.append(stage,meta);B.detail(r.title||'照片',page,'private-photo');
   const actions=[['相簿',()=>B.close()],[isSaved('albumStars',r)?'已收藏':'收藏',async()=>{await mark('albumStars',r);albumDetail(index);}]];
   if(!r.src)actions.push([r.kind==='video'?'生成封面':'显影照片',()=>develop(index,stage)]);
   if(r.kind==='video'&&!videoSrc&&Array.isArray(r.frames)&&r.frames.length)actions.push(['分镜播放',()=>{const token=++mediaToken;stage.replaceChildren();const frame=node('p','cp-storyboard');stage.append(frame);let i=0;function next(){if(token!==mediaToken||!stage.isConnected)return;frame.textContent=(i+1)+' / '+r.frames.length+'\n'+r.frames[i++];if(i<r.frames.length)setTimeout(next,1800);}next();}]);
   footer(actions,$('cpDetailBottom'));
  }
  async function develop(index,stage){
   const record=current().album[index],token=ctx().session,id=key(record);if(ctx().busy){B.toast('正在整理记录，请稍候');return;}if(!record||!record.scene){B.toast('这条记录还没有画面描述');return;}
   const provider=typeof MiuWorkshop!=='undefined'&&MiuWorkshop.ready('gpt')?'gpt':typeof MiuWorkshop!=='undefined'&&MiuWorkshop.ready('nai')?'nai':null;if(!provider){B.toast('先在生图配置中填写可用的生图服务');return;}
   const buttons=$('cpDetailBottom').querySelectorAll('button');buttons.forEach(b=>b.disabled=true);const loading=node('p','cp-develop-status','正在显影…');stage.append(loading);
   try{const src=await MiuWorkshop.generate(provider,'角色私人相册里的随手拍。'+record.scene+'。保留生活感与真实镜头，不添加文字或水印。',ctx().char);if(token!==ctx().session)return;if(!B.safeImage(src))throw Error('没有收到可显示的照片');if(await save(d=>{const target=d.album.find(r=>key(r)===id);if(!target)throw Error('相册记录已变化');target.src=src;target.local=true;},false)){if(stage.isConnected)albumDetail(index);renderAlbum();}}
   catch(e){toast(e);}finally{loading.remove();buttons.forEach(b=>b.disabled=false);}
  }
  function importPhoto(){const token=ctx().session;const input=node('input');input.type='file';input.accept='image/*,video/*';input.onchange=async()=>{const file=input.files?.[0];if(!file)return;if(!/^(image|video)\//.test(file.type)||file.size>8*1024*1024){B.toast('请选择8MB以内的图片或视频');return;}try{const src=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file);});if(token!==ctx().session)return;const kind=file.type.startsWith('video/')?'video':'photo';await save(d=>d.album.push({id:uid(),kind,title:file.name,date:new Date().toLocaleString('zh-CN'),album:'导入',local:true,...kind==='video'?{videoUrl:src}:{src}}));filters.photos=kind;renderAlbum();}catch{B.toast('媒体导入失败');}};input.click();}
  function renderReminders(){const box=$('cpRemindersList');box.replaceChildren();const groups=new Map();current().reminders.forEach((r,i)=>{if(filters.reminders!=='all'&&r.done)return;const list=r.list||'生活';if(!groups.has(list))groups.set(list,[]);groups.get(list).push({r,i});});for(const [name,rows]of groups){box.append(node('h3','cp-reminder-heading',name));const paper=node('section','cp-reminder-pad');for(const {r,i}of rows){const line=node('div','cp-reminder-line'),check=btn(r.done?'✓':'',()=>save(d=>{d.reminders[i].done=!r.done;d.reminders[i].local=true;}),'cp-reminder-check');check.setAttribute('aria-label','完成 '+r.title);check.setAttribute('aria-pressed',String(!!r.done));const copy=btn('',()=>editReminder(i),'cp-reminder-copy');copy.append(node('strong','',r.title),node('small','',r.due||''));line.append(check,copy);paper.append(line);}box.append(paper);}if(!groups.size)listEmpty(box,'暂时没有待办事项');}
  function editReminder(index){const r=current().reminders[index]||{};form('提醒事项',[['title','要记得的事',r.title],['due','日期或时间',r.due],['list','清单',r.list||'生活']],v=>{if(!v.title)throw Error('填写要记得的事');return save(d=>{const value={...r,...v,done:r.done||false,local:true};if(index==null)d.reminders.push(value);else d.reminders[index]=value;},false);});}
  function renderPasses(){const box=$('cpPassesList');box.replaceChildren();for(const [i,r]of current().passes.entries()){if(!!r.used!==(filters.passes==='used'))continue;const ticket=btn('',()=>passDetail(i),'cp-pass-card cp-pass-tone-'+i%4);ticket.append(node('small','',r.kind||'生活凭证'),node('strong','',r.title||'票券'),node('p','',r.place||''),node('time','',r.date||''));box.append(ticket);}if(!box.children.length)listEmpty(box,'票夹里暂时没有这类票券');}
  function passDetail(index){const r=current().passes[index],paper=node('article','cp-pass-detail');paper.append(node('span','cp-pass-notch',''),node('small','',r.kind||'私人票夹'),node('h2','',r.title),node('p','',r.place),node('p','',r.date),node('strong','',r.seat||''));const barcode=node('div','cp-pass-barcode');for(let i=0;i<52;i++){const bar=node('i');bar.style.width=(1+(String(r.code||r.title).charCodeAt(i%String(r.code||r.title||'0').length)+i)%3)+'px';barcode.append(bar);}paper.append(barcode,node('p','',r.code||''),node('p','cp-pass-note',r.note||''));B.detail('票券详情',paper,'pass');footer([[r.used?'放回有效票券':'标记已使用',async()=>{await save(d=>{d.passes[index].used=!r.used;d.passes[index].local=true;});B.close();}]],$('cpDetailBottom'));}
  function renderAlarms(){const box=$('cpAlarmsList');box.replaceChildren();current().alarms.forEach((r,i)=>{const row=node('div','cp-alarm-row'),copy=btn('',()=>editAlarm(i),'cp-alarm-copy');copy.append(node('strong','cp-alarm-time',r.time||'--:--'),node('small','',[r.label,r.days].filter(Boolean).join('，')));const sw=btn('',()=>save(d=>{d.alarms[i].enabled=r.enabled!==true;d.alarms[i].local=true;}),'cp-alarm-switch');sw.append(node('span','',r.enabled===true?'ON':'OFF'));sw.setAttribute('role','switch');sw.setAttribute('aria-label',r.time+' '+(r.label||''));sw.setAttribute('aria-checked',String(r.enabled===true));row.append(copy,sw);box.append(row);});if(!box.children.length)listEmpty(box,'还没有闹钟。可点击上方编辑或下方添加。');}
  function renderCalls(){const box=$('cpCallsList');box.replaceChildren();current().calls.forEach((r,i)=>{if(filters.calls==='missed'&&r.type!=='missed')return;const row=btn('',()=>{const page=node('article','cp-call-record');page.append(art('div','cp-call-avatar','calls'),node('h2','',r.name||'联系人'),node('p','',[r.time,r.duration].filter(Boolean).join(' · ')),node('p','',r.note||''));B.detail('通话详情',page,'call');footer([['打开联系人对话',async()=>{let target=-1;if(await save(d=>{target=d.messages.findIndex(m=>m.name===r.name);if(target<0){target=d.messages.length;d.messages.push({name:r.name,chatHistory:[],local:true,id:uid()});}},false))openThread(String(target));}]],$('cpDetailBottom'));},'cp-phone-call-row '+(r.type==='missed'?'cp-missed':''));row.append(node('span','cp-call-direction',r.type==='outgoing'?'↗':r.type==='missed'?'↙':'↘'),node('strong','',r.name||'联系人'),node('span','',[r.time,r.duration].filter(Boolean).join(' · ')),node('span','cp-list-chevron','›'));box.append(row);});if(!box.children.length)listEmpty(box,'暂无这类通话记录');}
  function decorateLists(){
   for(const keyName of ['tiktok','search']){const data=current()[keyName],selector=keyName==='tiktok'?'.cp-tiktok-card':'.cp-search-card';$(keyName==='tiktok'?'tiktokListContainer':'searchListContainer').querySelectorAll(selector).forEach((row,i)=>{row.hidden=filters[keyName]==='saved'&&!isSaved(keyName+'Saved',data[i])||keyName==='search'&&!matches('search',data[i]?.text||'');});}
   const alarms=$('cpAlarmsList');alarms.querySelectorAll('.cp-alarm-edit').forEach(n=>n.remove());if(filters.alarmEdit==='yes'){alarms.querySelectorAll('.cp-alarm-row').forEach((row,i)=>row.append(btn('编辑',()=>editAlarm(i),'cp-alarm-edit')));}
   const calls=$('cpCallsList');calls.querySelectorAll('.cp-archive-row').forEach((row,i)=>row.hidden=filters.calls==='missed'&&current().calls[i]?.type!=='missed');
  }
  function renderSettings(){
   const holder=$('cpPhoneSettings');if(holder.querySelector('.cp-settings-group'))return;
   const rows=[...holder.querySelectorAll('.cp-archive-row')];if(!rows.length)return;
   const owner=node('section','cp-settings-device'),art=node('span','cp-settings-device-art');art.innerHTML=PhoneIcons.app('settings');const copy=node('span');copy.append(node('strong','',(ctx().char?.name||'角色')+'的手机'),node('small','','iOS 6 · 私人生活档案'));owner.append(art,copy);holder.replaceChildren(owner);
   for(const [title,entries]of [['显示与壁纸',rows.slice(0,2)],['内容与记录',rows.slice(2,4)],['设备',rows.slice(4)]]){holder.append(node('h2','cp-settings-caption',title));const group=node('div','cp-settings-group');group.append(...entries);holder.append(group);}
   holder.append(node('p','cp-settings-footnote','私人记录按角色单独保存。'));
  }
  function renderMusic(){const box=$('cpMusicList');box.replaceChildren();for(const record of current().recentlyPlayed){if(filters.music==='saved'&&!isSaved('musicStars',record))continue;const card=node('article','cp-music-record'),cover=node('span','cp-album-placeholder','♫'),copy=node('div');copy.append(node('strong','',record.title||'曲目'),node('p','',record.artist||'未知演奏者'),node('small','',[record.playedAt,record.note].filter(Boolean).join(' · ')));const progress=node('progress');progress.max=100;progress.value=Number(record.progress)||0;copy.append(progress);let index=-1;if(typeof musicPlaylist!=='undefined')index=musicPlaylist.findIndex(t=>!t.isKeepAlive&&t.name===record.title);const play=btn('▶',()=>{if(index>=0)playTrack(index);},'cp-retro-play');play.disabled=index<0;play.setAttribute('aria-label','播放 '+record.title);if(index<0)copy.append(node('small','','这次只留下了播放记录'));const star=btn('',()=>mark('musicStars',record),'cp-music-star');star.innerHTML=PhoneIcons.tool('收藏');star.setAttribute('aria-pressed',String(isSaved('musicStars',record)));star.setAttribute('aria-label','收藏 '+record.title);card.append(cover,copy,star,play);box.append(card);}if(!box.children.length)listEmpty(box,'这里还没有播放记录');}
  function decorateDetail(type,index){
   if(!['search','tiktok'].includes(type))return;const module=type==='search'?'search':'tiktok',record=current()[module][index];if(!record)return;
   footer([[isSaved(module+'Saved',record)?'取消收藏':'收藏',async()=>{await mark(module+'Saved',record);decorateDetail(type,index);}],['留一句',()=>{form('以角色身份评论',[['text','评论内容','','textarea']],v=>{if(!v.text)throw Error('写一点内容');return save(d=>{const target=d[module][index],field=module==='search'?'forumReplies':'comments';target[field]=[...(target[field]||[]),{name:ctx().char.name,text:v.text}];target.local=true;},false);});}]],$('cpDetailBottom'));
  }
  return {open,render,stop,closeDetail,decorateDetail};
 }
 return {create};
})();
