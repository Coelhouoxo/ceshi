'use strict';
(() => {
 const $ = id => document.getElementById(id);
 const host=$('icityDiaryApp'), modal=$('icityDiaryModal');
 const state={target:'me',page:'feed',query:'',month:new Date(new Date().getFullYear(),new Date().getMonth(),1),day:null,entry:null,editing:null,photos:[],date:'',generating:null};
 const fallback='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><rect width="60" height="60" fill="#b3c6dd"/><circle cx="30" cy="22" r="10" fill="#fff"/><path d="M12 52a18 18 0 0 1 36 0" fill="#fff"/></svg>');
 const paths={back:'<path d="m15 5-7 7 7 7"/>',search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/><path d="m12 12 1 2 3 .5-2 2 .5 3-2.5-1.5L9.5 19l.5-3-2-1.5 3-.5Z"/>',book:'<path d="M4 4h16l2 16H2Z"/><path d="M11 8h2v8m-3 0h6"/>',heart:'<path d="M12 21 3 12C-3 4 6-1 12 6 18-1 27 4 21 12Z"/>',comment:'<path d="M4 3h16v14h-8l-5 4v-4H4Z"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v7l4 2"/>',more:'<circle cx="12" cy="4" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="12" cy="20" r="1" fill="currentColor"/>',pen:'<path d="m20 1 3 3-4 4-2-2-9 14-7 3 3-7L18 7l-2-2Z"/><circle cx="9" cy="16" r="1.5" fill="white"/>',globe:'<circle cx="12" cy="12" r="10"/><path d="m4 5 6 1 1 4-3 2 2 3 5 1-1 6M16 3l-2 5 6 3 1-3"/>',smile:'<path d="M4 3h16a2 2 0 0 1 2 2v12a3 3 0 0 1-3 3h-8l-7 3 2-5H2V5a2 2 0 0 1 2-2Z"/><path d="M8 7v3m8-3v3M7 14q5 6 10 0"/>',camera:'<path d="M3 6h5l2-3h4l2 3h5v15H3Z"/><circle cx="12" cy="13" r="4"/>',lock:'<rect x="5" y="10" width="14" height="12" rx="2"/><path d="M8 10V6a4 4 0 0 1 8 0v4"/>',chevron:'<path d="m9 5 7 7-7 7"/>',openbook:'<defs><linearGradient id="diary-book-edge" x2="0" y2="1"><stop stop-color="#b8d1f1"/><stop offset="1" stop-color="#769dc8"/></linearGradient></defs><path d="M2 4q6-2 10 0 4-2 10 0v17q-6-2-10 0-4-2-10 0Z" fill="url(#diary-book-edge)" stroke="#8daed5"/><path d="M4 2q4-1 8 1 4-2 8-1v16q-4-1-8 1-4-2-8-1Z" fill="#fff" stroke="#c7d5e6"/><path d="M12 3v16" stroke="#d2dbea"/>'};
 const svg=kind=>`<svg viewBox="0 0 24 24" aria-hidden="true">${paths[kind]||paths.book}</svg>`;
 const el=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text!=null)node.textContent=text;return node;};
 function button(label,icon,fn,cls=''){const node=el('button',cls);node.type='button';node.setAttribute('aria-label',label);if(icon)node.innerHTML=svg(icon);else node.textContent=label;node.onclick=fn;return node;}
 function safeImage(src){return typeof src==='string'&&/^(https?:|data:image\/(?:png|jpe?g|webp|gif|svg\+xml)|blob:)/i.test(src)?src:fallback;}
 function face(src){const node=el('img','diary-face');node.alt='';node.src=safeImage(src);node.onerror=()=>{node.onerror=null;node.src=fallback;};return node;}
 function chat(id){return chatList.find(item=>String(item.id)===String(id));}
 function author(target){if(target==='me')return{name:($('settingsUserName')?.textContent||'').trim().replace(/^默认$/,'我')||'我',avatar:$('meAvatarImg')?.src||$('avatarImg')?.src,handle:globalData.handle||'@me'};const c=chat(target);return{name:c?.name||'日记',avatar:c?.avatar,handle:c?.diaryHandle||'@'+(c?.realName&&/^[\w.]+$/.test(c.realName)?c.realName.toLowerCase():'diary_'+String(target).slice(-4))};}
 function entries(target){if(target==='me')return globalData.myDiaryEntries||(globalData.myDiaryEntries=[]);const c=chat(target);if(!c)return[];return c.diaryEntries||(c.diaryEntries=[]);}
 function targets(){return['me',...chatList.map(c=>c.id)];}
 function collection(){const all=state.target==='all'?targets():[state.target];return all.flatMap(target=>entries(target).map((entry,index)=>({entry,target,index}))).sort((a,b)=>stamp(b.entry)-stamp(a.entry)||b.index-a.index);}
 function asDate(entry){if(entry.localDate&&/^\d{4}-\d{2}-\d{2}$/.test(entry.localDate)){const [y,m,d]=entry.localDate.split('-').map(Number);return new Date(y,m-1,d);}const value=String(entry.date||'');const parts=value.match(/(?:(\d{4})[年/.-])?(\d{1,2})[月/.-](\d{1,2})/);if(parts)return new Date(Number(parts[1])||(Number(entry.timestamp)>0?new Date(Number(entry.timestamp)).getFullYear():new Date().getFullYear()),Number(parts[2])-1,Number(parts[3]));if(Number(entry.timestamp)>0){const date=new Date(Number(entry.timestamp));if(!isNaN(date))return date;}return null;}
 function stamp(entry){return asDate(entry)?.getTime()||0;}
 const dateKey=date=>date?[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-'):'';
 function formatted(entry){const d=asDate(entry);if(!d)return{date:entry.date||'日期未记录',year:'',time:''};return{date:`${d.getMonth()+1}月${d.getDate()}日·星期${'日一二三四五六'[d.getDay()]}`,year:String(d.getFullYear()),time:entry.localTime|| (Number(entry.timestamp)>0?new Date(Number(entry.timestamp)).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false}):'')};}
 function content(entry){const doc=new DOMParser().parseFromString(String(entry.content||'').replace(/<br\s*\/?\s*>/gi,'\n').replace(/<\/(p|div)>/gi,'\n'),'text/html');doc.querySelectorAll('script,style,iframe,object').forEach(n=>n.remove());return{text:doc.body.textContent||'',images:[...new Set([...(Array.isArray(entry.images)?entry.images:[]),...[...doc.images].map(img=>img.getAttribute('src'))])].filter(src=>safeImage(src)!==fallback).slice(0,9)};}
 async function persist(target){if(target==='me')await db.globalSettings.update('main',{myDiaryEntries:globalData.myDiaryEntries,handle:globalData.handle});else{const c=chat(target);if(c)await db.chats.put(c);}await saveData();}
 let toastTimer, editorSession=0;
 function notice(text){const node=$('icityDiaryToast');node.textContent=text;node.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>node.hidden=true,3500);}
 function hideModal(){modal.hidden=true;modal.replaceChildren();modal.className='icity-modal-layer';}
 function showModal(node,cls=''){modal.replaceChildren(node);modal.className='icity-modal-layer '+cls;modal.hidden=false;setTimeout(()=>node.querySelector('input,textarea,button')?.focus(),0);}
 function dialog(title,message,confirmLabel,onConfirm,options={}){const box=el('form','icity-dialog');box.append(el('h3','',title));if(message)box.append(el('p','',message));let input;if(options.input){input=el(options.multiline?'textarea':'input');input.value=options.value||'';input.setAttribute('aria-label',options.label||title);if(options.type)input.type=options.type;box.append(input);}const error=el('p','diary-modal-error');error.hidden=true;box.append(error);const actions=el('div','icity-dialog-actions');actions.append(button(options.cancel||'取消',null,hideModal));const accept=button(confirmLabel,null,()=>{} ,options.danger?'diary-danger':'');accept.type='submit';actions.append(accept);box.append(actions);box.onsubmit=async event=>{event.preventDefault();accept.disabled=true;try{await onConfirm(input?.value);if(!options.keepOpen)hideModal();}catch(e){error.textContent=e.message||'操作失败，请重试';error.hidden=false;}finally{accept.disabled=false;}};showModal(box);return box;}
 function editHandle(target){const a=author(target);dialog('修改日记 ID','显示在日记昵称下方','保存',async value=>{let handle=value.trim().replace(/^@+/,'');if(!/^[\p{L}\p{N}_.-]{1,50}$/u.test(handle))throw Error('请输入字母、数字、下划线或短横线');handle='@'+handle;if(target==='me'){globalData.handle=handle;if($('homeHandle'))$('homeHandle').textContent=handle;}else{chat(target).diaryHandle=handle;}await persist(target);render();},{input:true,value:a.handle,label:'日记 ID'});}
 function head(ref){const a=author(ref.target),date=formatted(ref.entry);const node=el('div','diary-entry-head');node.append(face(a.avatar));const meta=el('div','diary-entry-meta');meta.append(el('strong','',a.name),button(a.handle.startsWith('@')?a.handle:'@'+a.handle,null,()=>editHandle(ref.target),'diary-diary-handle'));const when=el('div','diary-entry-date',date.date);when.append(el('small','',date.year));node.append(meta,when);return node;}
 function bodyText(text,query=''){const node=el('div','diary-entry-content');if(!query){node.textContent=text;return node;}const lower=text.toLowerCase(),needle=query.toLowerCase();let from=0,index;while((index=lower.indexOf(needle,from))>=0){node.append(document.createTextNode(text.slice(from,index)),el('mark','',text.slice(index,index+query.length)));from=index+query.length;}node.append(document.createTextNode(text.slice(from)));return node;}
 function viewPhoto(src){const image=el('img','diary-media-viewer');image.src=safeImage(src);image.alt='日记照片';image.onclick=hideModal;showModal(image);}
 function photoGrid(images){const grid=el('div','diary-photos'+(images.length===1?' single':''));images.forEach((src,index)=>{const open=button('查看日记照片 '+(index+1),null,()=>viewPhoto(src));const img=el('img');img.src=safeImage(src);img.alt='日记照片';img.loading='lazy';open.replaceChildren(img);grid.append(open);});return grid;}
 function actions(ref){const box=el('div','diary-entry-actions');const e=ref.entry;
  const heart=button(e.liked?'取消喜欢':'喜欢日记','heart',async()=>{const previous=!!e.liked;e.liked=!previous;try{await persist(ref.target);}catch{e.liked=previous;notice('保存失败');}render();},e.liked?'diary-liked':'');heart.setAttribute('aria-pressed',String(!!e.liked));if(e.liked)heart.append(el('span','','1'));
  const comments=button('日记评论','comment',()=>showComments(ref));if(e.comments?.length)comments.append(el('span','',String(e.comments.length)));
  box.append(heart,comments);const time=el('time');time.innerHTML=svg('clock');time.append(document.createTextNode(formatted(e).time));box.append(time,button('日记更多操作','more',()=>showMore(ref),'diary-more'));return box;
 }
 function card(ref,detail=false){const node=el('article','diary-card');node.append(head(ref));const data=content(ref.entry);if(data.text){const body=bodyText(data.text,state.page==='search'?state.query.trim():'');body.onclick=()=>openDetail(ref);if(!detail){body.tabIndex=0;body.setAttribute('role','button');body.setAttribute('aria-label','阅读日记 '+data.text.slice(0,30));body.onkeydown=event=>{if(event.key==='Enter')openDetail(ref);};}node.append(body);}if(data.images.length)node.append(photoGrid(data.images));node.append(actions(ref));return node;}
 function toolbar(title,back,action){const bar=el('header','diary-small-header');bar.append(button('返回','back',back));bar.append(el('h2','',title));bar.append(action||el('span'));host.append(bar);}
 function header(){const bar=el('header','diary-app-header');if(state.target==='me'||state.target==='all'){
   bar.append(button('返回信息列表','back',()=>switchAppTab(0),'diary-desk-back'));const brand=button('返回信息列表',null,()=>switchAppTab(0),'diary-brand');brand.replaceChildren(el('b','','icity'),document.createTextNode(state.target==='all'?'· 所有日记':'· 我的日记'));bar.append(brand);
   const tools=el('div','diary-header-tools');tools.append(button('切换日记本','book',showBooks),button('搜索日记','search',openSearch),button('日历筛选','calendar',openCalendar));bar.append(tools);
  }else{bar.append(button('返回我的日记','back',()=>openBook('me')));const name=el('strong','diary-brand',author(state.target).name+'的日记');name.style.fontSize='19px';bar.append(name);const tools=el('div','diary-header-tools');tools.append(button('生成日记','pen',generate),button('搜索日记','search',openSearch),button('日历筛选','calendar',openCalendar));bar.append(tools);}
  host.append(bar);
 }
 function nav(){const bar=el('nav','diary-bottom-nav');bar.setAttribute('aria-label','日记导航');bar.append(button('切换日记本','openbook',showBooks,state.target!=='all'?'diary-nav-active':''),button('查看所有日记','globe',()=>openBook('all'),state.target==='all'?'diary-nav-active':''),button('写日记','pen',()=>openEditor(null),'diary-nav-pen'),button('我的日记评论','smile',()=>{state.page='comments';render();}));const me=button('我的日记',null,()=>openBook('me'));me.replaceChildren(face(author('me').avatar));bar.append(me);host.append(bar);}
 function feedList(rows,parent){if(!rows.length){parent.append(el('div','diary-empty',state.page==='search'?'没有找到相关日记':'还没有日记\n写点什么，留下今天的片刻。'));return;}rows.forEach(ref=>parent.append(card(ref)));}
 function renderFeed(){header();const feed=el('main','diary-feed');feed.id='diaryListContainer';if(state.target==='me'){const prompt=button('写点什么',null,()=>openEditor(null),'diary-compose-prompt');prompt.replaceChildren(face(author('me').avatar),el('span','','写点什么'));feed.append(prompt);}else if(state.target!=='all'){const gen=button('生成日记','pen',generate,'diary-generate-row');gen.append(el('span','',state.generating===state.target?'正在整理今天的记忆…':'生成日记'));gen.disabled=state.generating!=null;feed.append(gen);}feedList(collection(),feed);host.append(feed);if(state.generating!=null){const loading=el('div','diary-generate-row');loading.append(el('span','diary-spinner'),el('span','','正在整理今天的记忆…'));loading.setAttribute('role','status');host.append(loading);}nav();}
 function showBooks(){const panel=el('section','icity-dialog diary-book-popover');const top=el('div','diary-book-head','日记本');top.append(button('完成',null,hideModal));panel.append(top);const list=el('div','diary-book-list');targets().forEach(target=>{const a=author(target);const row=button('打开'+(target==='me'?'我的日记':a.name+'的日记'),null,()=>{hideModal();openBook(target);});row.append(face(a.avatar),el('strong','',target==='me'?'我的日记':a.name),el('small','',entries(target).length+'篇'),el('span','diary-check',state.target===target?'✓':''));list.append(row);});panel.append(list);showModal(panel);}
 function openBook(target){state.target=target;currentDiaryTargetId=target==='all'?null:target;state.page='feed';state.query='';state.entry=null;hideModal();render();}
 function openDetail(ref){state.entry=ref;state.returnPage=state.page;state.page='detail';render();}
 function renderDetail(){toolbar('日记',()=>{state.page=state.returnPage||'feed';render();},button('日记更多操作','more',()=>showMore(state.entry)));const main=el('main','diary-feed');main.append(card(state.entry,true));host.append(main);}
 function openSearch(){state.page='search';state.query='';render();$('diarySearchInput')?.focus();}
 function renderSearch(){const bar=el('header','diary-search-header');bar.append(button('返回日记','back',()=>{state.page='feed';render();}));const box=el('label','diary-search-box');box.innerHTML=svg('search');const input=el('input');input.id='diarySearchInput';input.type='search';input.placeholder='搜索日记';input.setAttribute('aria-label','搜索日记正文');input.value=state.query;box.append(input);bar.append(box,button('取消',null,()=>{state.page='feed';render();}));host.append(bar);const main=el('main','diary-feed');main.id='diarySearchResults';host.append(main);const update=()=>{main.replaceChildren();const q=state.query.trim();if(!q){main.append(el('div','diary-empty','输入关键词，查找日记。'));return;}const found=collection().filter(ref=>content(ref.entry).text.toLowerCase().includes(q.toLowerCase()));main.append(el('p','diary-section-label',`找到 ${found.length} 篇日记`));feedList(found,main);};input.oninput=()=>{state.query=input.value;update();};update();}
 function openCalendar(){state.page='calendar';const newest=collection().map(ref=>asDate(ref.entry)).find(Boolean)||new Date();state.month=new Date(newest.getFullYear(),newest.getMonth(),1);state.day=dateKey(newest);render();}
 function renderCalendar(){toolbar('日历',()=>{state.page='feed';render();});const main=el('main','diary-feed');const calendar=el('section','diary-calendar');const monthBar=el('div','diary-month-bar');monthBar.append(button('上个月','back',()=>{state.month=new Date(state.month.getFullYear(),state.month.getMonth()-1,1);render();}),el('span','',`${state.month.getFullYear()}年${state.month.getMonth()+1}月`),button('下个月','chevron',()=>{state.month=new Date(state.month.getFullYear(),state.month.getMonth()+1,1);render();}));calendar.append(monthBar);const week=el('div','diary-week');[...'日一二三四五六'].forEach(d=>week.append(el('span','',d)));calendar.append(week);const days=el('div','diary-month-grid');const year=state.month.getFullYear(),month=state.month.getMonth();for(let i=0;i<new Date(year,month,1).getDay();i++)days.append(el('span'));const rows=collection(),counts=new Map();rows.forEach(ref=>{const key=dateKey(asDate(ref.entry));if(key)counts.set(key,(counts.get(key)||0)+1);});for(let day=1;day<=new Date(year,month+1,0).getDate();day++){const date=new Date(year,month,day),key=dateKey(date);const cell=button(String(day),null,()=>{state.day=key;render();},(counts.has(key)?'has-entry ':'')+(key===state.day?'selected':''));cell.setAttribute('aria-label',`${year}年${month+1}月${day}日，${counts.get(key)||0}篇日记`);cell.setAttribute('aria-pressed',String(key===state.day));days.append(cell);}calendar.append(days);main.append(calendar);const selected=rows.filter(ref=>dateKey(asDate(ref.entry))===state.day);main.append(el('p','diary-section-label',`${state.day||'选择日期'} · ${selected.length}篇`));feedList(selected,main);host.append(main);}
 function openEditor(ref){++editorSession;state.editorReturn=state.page;state.editing=ref;state.targetBeforeEditor=state.target;state.photos=ref?[...content(ref.entry).images]:[];state.editorText=ref?content(ref.entry).text:'';state.date=ref?dateKey(asDate(ref.entry)):dateKey(new Date());state.page='editor';render();setTimeout(()=>$('diaryEditorText')?.focus(),0);}
 let saving=false;
 async function saveEditor(){if(saving)return;state.editorText=$('diaryEditorText').value;const text=state.editorText.trim();if(!text&&!state.photos.length){notice('写点什么或添加照片再保存');return;}saving=true;const save=$('diaryEditorSave');save.disabled=true;const target=state.editing?.target||'me',list=entries(target);const previous=state.editing?{...state.editing.entry}:null;const entry=state.editing?.entry||{};const now=new Date();Object.assign(entry,{content:text,images:[...state.photos],localDate:state.date||dateKey(now),date:state.date?`${Number(state.date.slice(5,7))}月${Number(state.date.slice(8))}日`:`${now.getMonth()+1}月${now.getDate()}日`,timestamp:entry.timestamp||now.getTime()});if(!state.editing)list.push(entry);try{await persist(target);const edited=state.editing;state.page=edited&&state.editorReturn==='detail'?'detail':'feed';state.target=target;currentDiaryTargetId=target;state.entry=edited;state.editing=null;render();notice('日记已保存');}catch{if(previous)Object.assign(entry,previous);else list.splice(list.indexOf(entry),1);notice('保存失败，内容仍保留，请重试');save.disabled=false;}finally{saving=false;}}
 function leaveEditor(){const dirty=$('diaryEditorText').value!==(state.editing?content(state.editing.entry).text:'')||JSON.stringify(state.photos)!==JSON.stringify(state.editing?content(state.editing.entry).images:[])||state.date!==(state.editing?dateKey(asDate(state.editing.entry)):dateKey(new Date()));const leave=()=>{state.page=state.editorReturn||'feed';state.target=state.targetBeforeEditor;render();};if(dirty)dialog('放弃这次编辑？','未保存的内容将不会保留。','放弃',leave,{danger:true,cancel:'继续编辑'});else leave();}
 function renderEditor(){const bar=el('header','diary-small-header');bar.append(button('取消',null,leaveEditor));bar.append(el('h2','',state.editing?'编辑日记':'写日记'));const save=button('保存',null,saveEditor);save.id='diaryEditorSave';bar.append(save);host.append(bar);const main=el('main','diary-editor');const body=el('div','diary-editor-body');const target=state.editing?.target||'me';body.append(head({target,entry:{localDate:state.date,timestamp:Date.now()}}));const textarea=el('textarea');textarea.id='diaryEditorText';textarea.setAttribute('aria-label','日记正文');textarea.placeholder='写点什么';textarea.value=state.editorText||'';textarea.oninput=()=>{state.editorText=textarea.value;$('diaryWordCount').textContent=Array.from(textarea.value.trim()).length+' 字';};body.append(textarea);const photos=el('div','diary-editor-photos');photos.id='diaryEditorPhotoList';body.append(photos);main.append(body);const tools=el('footer','diary-editor-toolbar');tools.append(button('添加日记照片','camera',()=>$('icityDiaryPhotos').click()),button('修改日记日期','calendar',()=>dialog('日记日期','','确定',value=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(value))throw Error('请选择有效日期');state.editorText=textarea.value;state.date=value;render();},{input:true,type:'date',value:state.date,label:'日记日期'})),button('仅自己可见','lock',()=>notice('日记保存在此浏览器，仅自己可见')));const count=el('span','diary-word-count',Array.from(textarea.value.trim()).length+' 字');count.id='diaryWordCount';tools.append(count);main.append(tools);host.append(main);renderEditorPhotos();}
 function renderEditorPhotos(){const grid=$('diaryEditorPhotoList');if(!grid)return;grid.replaceChildren();state.photos.forEach((src,index)=>{const item=el('div','diary-editor-photo');const image=el('img');image.src=safeImage(src);image.alt='待保存的日记照片';item.append(image,button('移除照片 '+(index+1),null,()=>{state.photos.splice(index,1);renderEditorPhotos();}));item.lastChild.textContent='×';grid.append(item);});}
 $('icityDiaryPhotos').addEventListener('change',async event=>{const files=[...event.target.files],session=editorSession;event.target.value='';const room=9-state.photos.length;if(files.length>room)notice('每篇日记最多添加 9 张照片');for(const file of files.slice(0,room)){if(!file.type.startsWith('image/'))continue;if(file.size>20*1024*1024){notice('请选择小于 20MB 的照片');continue;}try{const src=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file);});if(state.page==='editor'&&session===editorSession&&state.photos.length<9)state.photos.push(src);}catch{notice('照片读取失败，请重试');}}renderEditorPhotos();});
 async function copyEntry(ref){const text=content(ref.entry).text;try{await navigator.clipboard.writeText(text);notice('正文已复制');}catch{dialog('复制正文','长按文字可选择复制','完成',()=>{},{input:true,multiline:true,value:text,label:'日记正文'});}}
 function showMore(ref){const sheet=el('section','diary-action-sheet');const group=el('div','diary-sheet-group');group.append(el('p','','这篇日记'));[['阅读日记',()=>openDetail(ref)],['编辑日记',()=>openEditor(ref)],['复制正文',()=>copyEntry(ref)],['删除日记',()=>removeEntry(ref)]].forEach(([label,fn])=>group.append(button(label,null,()=>{hideModal();fn();},label==='删除日记'?'diary-danger':'')));sheet.append(group,button('取消',null,hideModal,'diary-sheet-cancel'));showModal(sheet,'diary-sheet-layer');}
 function removeEntry(ref){dialog('删除这篇日记？','删除后无法恢复。','删除',async()=>{const list=entries(ref.target),index=list.indexOf(ref.entry);if(index<0)throw Error('日记不存在，请重新打开');list.splice(index,1);try{await persist(ref.target);}catch(e){list.splice(index,0,ref.entry);throw e;}state.page='feed';state.entry=null;render();notice('日记已删除');},{danger:true});}
 function showComments(ref){const comments=Array.isArray(ref.entry.comments)?ref.entry.comments:[];const box=dialog('日记评论',comments.length?comments.map(comment=>`${comment.author||'我'}：${comment.text}`).join('\n\n'):'还没有评论','保存',async value=>{if(!value.trim())throw Error('请先填写评论');const comment={text:value.trim(),author:author('me').name,timestamp:Date.now()};ref.entry.comments=[...comments,comment];try{await persist(ref.target);}catch(e){ref.entry.comments=comments;throw e;}render();},{input:true,multiline:true,label:'写下评论'});}
 function renderComments(){toolbar('我的日记评论',()=>{state.page='feed';render();});const main=el('main','diary-feed');const refs=targets().flatMap(target=>entries(target).map((entry,index)=>({target,entry,index}))).filter(ref=>ref.entry.comments?.length);if(!refs.length)main.append(el('div','diary-empty','还没有日记评论'));refs.forEach(ref=>{const block=el('article','diary-card');block.append(head(ref));(ref.entry.comments||[]).forEach(comment=>{const row=el('div','diary-comment',comment.text);row.style.padding='12px';row.append(el('small','',comment.author||'我'));block.append(row);});block.append(button('阅读日记',null,()=>openDetail(ref)));main.append(block);});host.append(main);}
 function render(){host.replaceChildren();if(state.page==='feed')renderFeed();else if(state.page==='detail'&&state.entry)renderDetail();else if(state.page==='editor')renderEditor();else if(state.page==='search')renderSearch();else if(state.page==='calendar')renderCalendar();else if(state.page==='comments')renderComments();else{state.page='feed';renderFeed();}}
 window.renderDiarySelection=()=>openBook('me');window.openDiaryBook=openBook;window.closeDiaryBook=()=>openBook('me');
 window.renderDiaryEntries=(list,target)=>{if(String(target)===String(state.target)||state.target==='all')render();};
 window.editDiaryHandle=(target,event)=>{event?.stopPropagation();editHandle(target==='me'?'me':chat(target)?.id||target);};
 window.deleteDiaryEntry=index=>{const target=state.target,list=entries(target);if(list[index])removeEntry({target,entry:list[index],index});};
 window.addDiaryEntry=async(target,text)=>{if(!String(text).trim())return;const entry={content:String(text),timestamp:Date.now(),...(target==='me'?{localDate:dateKey(new Date())}:MiuApi.localStamp(chat(target)))};entries(target).push(entry);await persist(target);if(state.target===target)render();};
 window.DiaryUI={notice,refreshFeed(target){if(state.page==='feed'&&(String(state.target)===String(target)||state.target==='all'))render()}};
 async function generate(){if(state.generating!=null)return;if(state.target==='me'||state.target==='all'){openEditor(null);return;}const target=state.target;if(!window.getApiCredentials('diary')?.key){dialog('尚未配置 API','请先在 API 设置中配置日记使用的接口。','知道了',()=>{}, {cancel:'取消'});return;}state.generating=target;render();try{await generateDiaryForTarget(target);}catch{notice('生成失败，请重试');}finally{state.generating=null;render();}}
 window.triggerDiaryGeneration=generate;
 modal.addEventListener('click',event=>{event.stopPropagation();if(event.target===modal)hideModal();});
 document.addEventListener('keydown',event=>{if(!$('view-diary').classList.contains('active'))return;if(event.key==='Escape'){event.stopImmediatePropagation();if(!modal.hidden)hideModal();else if(state.page==='editor')leaveEditor();else if(state.page!=='feed'){state.page='feed';render();}else switchAppTab(0);}if(event.key==='Tab'&&!modal.hidden){const nodes=[...modal.querySelectorAll('button,input,textarea')].filter(node=>!node.disabled&&node.getClientRects().length);if(event.shiftKey&&document.activeElement===nodes[0]){event.preventDefault();nodes.at(-1)?.focus();}else if(!event.shiftKey&&document.activeElement===nodes.at(-1)){event.preventDefault();nodes[0]?.focus();}}},true);

async function generateDiaryForTarget(targetId) {
    if (!targetId) return;

    // 1. 如果是“我”的日记，直接弹窗输入
    if (targetId === 'me') {
        const content = prompt("写下此刻的想法...");
        if (content) addDiaryEntry('me', content);
        return;
    }

    const chat = chatList.find(c => c.id === targetId);
    if (!chat) return;

    // 使用中央路由分流
    const apiConfig = window.getApiCredentials('diary');
    const endpoint = apiConfig.endpoint;
    const apiKey = apiConfig.key;
    const model = apiConfig.model;

    if (!apiKey) { notice("请先配置 API Key"); return; }

    const loading = document.getElementById('diary-loading-indicator');
    if(loading) loading.style.display = 'block';
    
    const container = document.getElementById('diaryListContainer');
    if(container) container.scrollTop = container.scrollHeight;

    try {
        const recentMsgs = chat.messages.slice(-30).map(m => `${m.isSelf ? '用户' : '我'}: ${m.text}`).join('\n');
        
        const wbContext = typeof getWorldBookContext === 'function' ? getWorldBookContext(chat, recentMsgs) : "";
        const written=MiuApi.localStamp(chat);
        const today=written.localDate;
        const todaysMoments = typeof momentList !== 'undefined' ? momentList
            .filter(m => String(m.userId)===String(chat.id) && (m.localDate||MiuApi.authorClock(chat,null,'char',Number(m.id)||Date.now()).localDate)===today)
            .map(m => `[朋友圈]: ${m.content}`)
            .join('\n') : "";

        const systemPrompt = `
【角色指令】：
你所在的时间为 ${MiuApi.timeDescription(chat)}，只写今天的日记。
你是“${chat.name}”。请暂时忘掉AI身份，用**“茉莉”的笔触**写一篇私密日记。
${getFullPersona(chat)}
${wbContext ? `【世界观】：\n${wbContext}\n` : ''}

【素材】：
1. 今日对话：
${recentMsgs}
2. 今日动态：
${todaysMoments || "（无）"}

【写作风格要求：白水烹鲜】：
1. **洗练白描**：多用名词和动词，少用华丽形容词。语言要像清水洗过一样干净，讲究“颗粒感”。
2. **人间烟火**：着重描写身边的风物、吃食、声音。让文字带着温热的烟火气。
3. **情感温火**：切忌情感宣泄！把深情藏在递过来的一杯茶、窗外的一声鸟叫里。温火慢炖，含蓄蕴藉。
4. **口语韵律**：句子要短，要脆，读起来要有弹性，像闲话家常。

【参考范文（注意你应该学习模仿例句的结构与风格，但不应该直接抄袭/复用/套用例句）】：
“今天中午煮了碗面，葱花切得细，铺了一层。热气腾腾的。想起那天和你也是在这样的雾气里说话。你没头没脑问了一句，我没答。其实我是听见了的。窗外的蝉叫得真响，吵得人心乱。”

【强制输出格式】：
请返回 JSON 数组格式（严禁Markdown）：
[
  {"date": "日期/时间", "content": "内容..."}
]
`;

        const response = await fetch(`${endpoint}/chat/completions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
            body: JSON.stringify({
                model: model,
                messages: [{ role: "user", content: systemPrompt }],
                // ★ 温度适中，保持文笔的稳重感
                temperature: apiConfig.isSecondary ? apiConfig.temperature : 0.75,
                max_tokens: apiConfig.isSecondary ? apiConfig.maxTokens : 10000
            })
        });

        if (!response.ok) throw new Error(`API请求失败: ${response.status}`);
        
        const data = await response.json();
        let content = data.choices[0].message.content; 
        
        console.log("AI白水风日记:", content);

        // ===============================================
        // ★★★ 容错解析逻辑 (保持不变，确保稳定) ★★★
        // ===============================================
        
        let newEntries = [];
        let cleanContent = content.replace(/```json/gi, '').replace(/```/g, '').trim();

        const firstArr = cleanContent.indexOf('[');
        const lastArr = cleanContent.lastIndexOf(']');
        const firstObj = cleanContent.indexOf('{');
        const lastObj = cleanContent.lastIndexOf('}');

        try {
            if (firstArr !== -1 && lastArr > firstArr) {
                const jsonStr = cleanContent.substring(firstArr, lastArr + 1);
                newEntries = JSON.parse(jsonStr);
            } 
            else if (firstObj !== -1 && lastObj > firstObj) {
                const jsonStr = cleanContent.substring(firstObj, lastObj + 1);
                const singleObj = JSON.parse(jsonStr);
                newEntries = [singleObj];
            } 
            else {
                throw new Error("非 JSON 格式");
            }
        } catch (e) {
            console.warn("JSON解析失败，进入正则提取模式...", e);
            
            const contentMatches = cleanContent.match(/"content"\s*:\s*"(.*?)"/g);
            
            if (contentMatches && contentMatches.length > 0) {
                const now = new Date();
                const dateStr = `${now.getMonth()+1}月${now.getDate()}日`;
                
                newEntries = contentMatches.map(match => {
                    let extracted = match.replace(/"content"\s*:\s*"/, "").slice(0, -1);
                    extracted = extracted.replace(/\\n/g, '\n').replace(/\\"/g, '"');
                    return { date: dateStr, content: extracted };
                });
            } else {
                const rawText = cleanContent.replace(/[\{\}\[\]"]/g, '').trim();
                if (rawText.length > 0) {
                     const now = new Date();
                     newEntries = [{ 
                        date: `${now.getMonth()+1}月${now.getDate()}日`, 
                        content: rawText 
                     }];
                } else {
                    notice("生成内容为空，请重试");
                    return;
                }
            }
        }

        if (Array.isArray(newEntries)) {
            newEntries.forEach(item => {
                const finalContent = String(item.content || "").trim();
                if (!finalContent) return;

                if (!chat.diaryEntries) chat.diaryEntries = [];
                chat.diaryEntries.push({
                    ...written, date: written.localDate,
                    content: finalContent,
                    timestamp: Date.now()
                });
            });
            saveData();
            renderDiaryEntries(chat.diaryEntries, chat.id);
        }

    } catch (err) {
        notice("生成流程出错: " + err.message);
        console.error(err);
    } finally {
        if(loading) loading.style.display = 'none';
    }
}


})();
