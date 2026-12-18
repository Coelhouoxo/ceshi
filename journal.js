'use strict';
const Journal=(()=>{
 const $=id=>document.getElementById(id),stage=$('offline-chat-overlay'),settings=$('offline-setup-overlay');
 const current=()=>chatList.find(c=>c.id===currentOfflineChatId);
 const make=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;n.className=cls;return n};
 const paths={
  back:'M15 5l-7 7 7 7',send:'M2 2l20 10L2 22l3-9 11-1-11-1z',
  info:'M12 2a10 10 0 1 0 .01 0M12 10v7m0-11v.4',
  undo:'M9 4L3 10l6 6M4 10h11a5 5 0 1 1 0 10h-3',
  redo:'M15 4l6 6-6 6m5-6H9a5 5 0 1 0 0 10h3',
  inner:'M8 16C4 16 2 13.5 2 10S5 4 8 4C10 1 16 2 17 5C23 5 24 15 17 16ZM8 20a1 1 0 1 0 0-.1M4 22h.1',
  quote:'M10 4Q2 6 2 14a4 4 0 1 0 5-4q0-2 4-4zM21 4q-8 2-8 10a4 4 0 1 0 5-4q0-2 4-4z',
  settings:'M4 7h4m4 0h8M4 17h8m4 0h4M8 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0m4 10a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  layers:'M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
  pen:'M4 16 16 4q2-2 4 0t0 4L8 20l-5 1zM14 6l4 4',
  type:'M2 19 8 4l6 15M4 14h8m3 5 4-10 4 10m-6-4h4',
  stars:'M10 3q0 9 8 9-8 0-8 9 0-9-8-9 8 0 8-9ZM19 2v6m-3-3h6',
  memory:'M5 6q0-3 3-3h11v18l-7-5-7 5z',more:'M5 12h.2m6.8 0h.2m6.8 0h.2'
 };
 function glyph(key){
   const span=make('span','','jr-icon');
   span.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(key==='more'?3.5:1.9)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[key]+'"/></svg>';
   return span;
 }
 document.querySelectorAll('[data-jicon]').forEach(b=>b.prepend(glyph(b.dataset.jicon)));
 const titles={home:'线下设置',style:'线下设置',scene:'场景与叙事',books:'关联世界书',floors:'自定义范围',summary:'剧情总结',memory:'管理记忆'};
 settings.querySelectorAll('[data-page],[data-tab]').forEach(b=>b.onclick=()=>page(b.dataset.page||b.dataset.tab));
 settings.onclick=e=>{if(e.target===settings)closeOfflineSettings()};
 function page(id){
   const top=id==='home'||id==='style';
   $('jr-tabs').hidden=!top;
   $('jr-tabs').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===id));
   settings.querySelectorAll('[data-jpage]').forEach(s=>s.hidden=s.dataset.jpage!==id);
   $('jr-heading').textContent=titles[id];
   $('jr-back').hidden=top;
   $('jr-back').onclick=()=>page('home');
   settings.querySelector('main').scrollTop=0;
   if(id==='floors')floors();
   if(id==='home')counts();
 }
 const input=$('offline-msg-input'),undo=[],redo=[];
 let owner,editing=false,previous='';
 function refresh(){
   previous=input.value;
   $('jr-undo').disabled=!undo.length;
   $('jr-redo').disabled=!redo.length;
 }
 function record(){
   if(previous===input.value)return;
   undo.push(previous);if(undo.length>100)undo.shift();
   redo.length=0;refresh();
 }
 function restore(from,to){
   if(!from.length)return;
   to.push(input.value);input.value=from.pop();
   autoResizeOfflineInput(input);input.focus();refresh();
 }
 input.addEventListener('input',e=>{if(!e.isComposing)record()});
 input.addEventListener('compositionend',record);
 $('jr-undo').onclick=()=>restore(undo,redo);
 $('jr-redo').onclick=()=>restore(redo,undo);
 function surround(left,right){
   const a=input.selectionStart,b=input.selectionEnd;
   input.setRangeText(left+input.value.slice(a,b)+right,a,b);
   input.focus();input.setSelectionRange(a+1,b+1);autoResizeOfflineInput(input);record();
 }
 $('jr-quote').onclick=()=>surround('“','”');
 if($('jr-inner'))$('jr-inner').onclick=()=>surround('〔','〕');
 function editMode(on){
   editing=on;stage.classList.toggle('jr-editing',on);
   $('jr-edit').setAttribute('aria-pressed',on);
 }
 $('jr-edit').onclick=()=>editMode(!editing);
 const available=m=>!m.isSystem&&!m.isLoading&&!m.isError;
 function busy(chat){return chat.isOfflineSummarizing||chat.offlineMessages.some(m=>m.isLoading)}
 function counts(){
   const chat=current();if(!chat)return;
   const rows=chat.offlineMessages.filter(available);
   const mode=!rows.some(m=>m.isHidden)?'none':rows.every((m,i)=>!!m.isHidden===(i<10))?'ten':'custom';
   for(const key of ['none','ten','custom'])$('jr-'+key).setAttribute('aria-pressed',mode===key);
   $('jr-ten').disabled=!rows.length;
   $('jr-auto').textContent='每 '+$('offline-mem-threshold').value+' 层';
   $('jr-hidden-count').textContent='已隐藏 '+rows.filter(m=>m.isHidden).length+' / '+rows.length+' 层';
   $('jr-books-count').textContent=$('offline-wb-list').querySelectorAll(':checked').length+' 本';
   const saved=draft.filter(m=>m.content?.trim());
   $('jr-count').textContent='已启用 '+saved.filter(m=>m.enabled!==false).length+' / '+saved.length;
   calculateOfflineTokens(chat);
 }
 async function preset(n){
   const chat=current();if(!chat||busy(chat))return alert('请等待生成结束');
   const rows=chat.offlineMessages.filter(available),old=rows.map(m=>m.isHidden);
   if(n&&rows.length<=n&&!confirm('当前只有 '+rows.length+' 层，确定隐藏全部内容吗？'))return;
   if(rows.some((m,i)=>i>=n&&m.isHidden)&&!confirm('将恢复之前隐藏的楼层，原文会重新参与对话。继续吗？'))return;
   rows.forEach((m,i)=>m.isHidden=i<n);
   if(!await saveData())rows.forEach((m,i)=>m.isHidden=old[i]);
   selected.clear();counts();render(chat);
 }
 $('jr-none').onclick=()=>preset(0);
 $('jr-ten').onclick=()=>preset(10);
 function typography(target,s){
   target.style.setProperty('--jr-size',(Number(s.fontSize)||17)+'px');
   target.style.setProperty('--jr-leading',Number(s.leading)||1.54);
   target.style.setProperty('--jr-gap',(Number(s.paragraphGap)||1.26)+'em');
 }
 function reading(){
   return {fontSize:+$('jr-size').value,leading:+$('jr-leading').value,paragraphGap:+$('jr-gap').value,showNumbers:$('jr-numbers').checked};
 }
 function preview(){
   const box=$('jr-preview'),s=reading();
   typography(box,s);
   format(box,'雨停了。*他收起伞，回头看了我一眼。*\n〔要是这条路再长一点就好了。〕\n“走吧，一起回家。”',$('offline-color-input').value);
   if(s.showNumbers)box.prepend(make('small','#1'));
 }
 function setReading(s){
   $('jr-size').value=s.fontSize||17;
   $('jr-leading').value=s.leading||1.54;
   $('jr-gap').value=s.paragraphGap||1.26;
   $('jr-numbers').checked=!!s.showNumbers;
   preview();
 }
 settings.querySelector('[data-jpage="style"]').addEventListener('input',preview);
 $('jr-reset').onclick=()=>{$('offline-color-input').value='#1d1d1f';setReading({})};
 $('offline-wb-list').addEventListener('change',counts);
 let draft=[],base='',selected=new Set();
 function setup(chat,view){
   const s=chat.offlineSettings||{};
   for(const [id,val] of Object.entries({limit:s.historyLimit||30,first:1,last:chat.offlineMessages.length}))$('jr-'+id).value=val;
   for(const [id,val] of Object.entries({use:s.useMemory!==false,share:s.shareMemory!==false,online:s.useOnline!==false,after:!!s.hideAfter}))$('jr-'+id).checked=val;
   $('offline-mem-auto-toggle').checked=!!s.autoSummary;
   $('offline-opening-input').value='';
   $('jr-story').value=s.storyTitle||'';
   $('offline-color-input').value=s.textColor==='#6254bf'?'#1d1d1f':s.textColor||'#1d1d1f';
   setReading(s);
   $('offline-wb-list').replaceChildren();
   for(const wb of worldBooks){
     const label=make('label',wb.name),input=make('input');label.dataset.noI18n='';
     input.className='offline-wb-checkbox';input.type='checkbox';input.value=wb.id;input.checked=chat.offlineWbSelection?.includes(wb.id)||false;
     label.append(input);$('offline-wb-list').append(label);
   }
   if(!worldBooks.length)$('offline-wb-list').append(make('p','暂无世界书'));
   renderOfflinePresetDropdown();
   selected.clear();base=JSON.stringify(chat.offlineSummaries);draft=structuredClone(chat.offlineSummaries);
   memories();page(view||'home');
 }
 function values(chat){
   if(base!==JSON.stringify(chat.offlineSummaries)){alert('记忆有更新，请重新打开设置。');return null}
   const threshold=Number($('offline-mem-threshold').value);
   if(!Number.isInteger(threshold)||threshold<1||threshold>500){page('summary');alert('请输入 1 到 500 之间的整数');return null}
   return {storyTitle:$('jr-story').value.trim(),historyLimit:+$('jr-limit').value,...reading(),useMemory:$('jr-use').checked,shareMemory:$('jr-share').checked,useOnline:$('jr-online').checked,hideAfter:$('jr-after').checked};
 }
 function memories(){
   const root=$('offlineSummaryList');root.replaceChildren();
   draft.forEach((m,i)=>{
     const block=make('div','','jr-list'),label=make('label',m.range||'记忆 '+(i+1)),toggle=make('input','','jr-switch');
     toggle.type='checkbox';toggle.checked=m.enabled!==false;toggle.onchange=()=>m.enabled=toggle.checked;label.append(toggle);
     const text=make('textarea');text.value=m.content||'';text.placeholder='记录值得记住的事情…';text.oninput=()=>m.content=text.value;
     const del=make('button','删除','jr-danger');del.onclick=()=>{draft.splice(i,1);memories()};
     block.append(label,text,del);root.append(block);
   });
   if(!draft.length)root.append(make('p','还没有记忆。可手动添加，或在剧情总结中选择楼层归档。'));
   counts();
 }
 function sync(chat){
   if(chat!==current()||!settings.classList.contains('active'))return;
   const old=JSON.parse(base);
   if(JSON.stringify(chat.offlineSummaries.slice(0,old.length))!==base)return;
   draft.push(...structuredClone(chat.offlineSummaries.slice(old.length)));base=JSON.stringify(chat.offlineSummaries);memories();floors();
 }
 function floors(){
   const chat=current(),list=$('jr-floors');list.replaceChildren();
   chat.offlineMessages.forEach((m,i)=>{
     if(!available(m))return;
     const label=make('label'),box=make('input'),text=make('span',(i+1)+' 楼 · '+(m.isSelf?'我':chat.name)+(m.isHidden?' · 已隐藏':''));
     text.append(make('small',String(m.text).slice(0,65)));
     box.type='checkbox';box.checked=selected.has(i);box.onchange=()=>{if(box.checked)selected.add(i);else selected.delete(i);counter()};
     label.append(text,box);list.append(label);
   });
   if(!list.children.length)list.append(make('p','暂无可管理的楼层'));
   counter();
 }
 function counter(){
   $('jr-all').textContent=selected.size?'取消选择 ('+selected.size+')':'全选';
   settings.querySelectorAll('.jr-controls button:not(:first-child)').forEach(b=>b.disabled=!selected.size);
 }
 function all(){
   if(selected.size)selected.clear();else current().offlineMessages.forEach((m,i)=>{if(available(m))selected.add(i)});
   floors();
 }
 function range(){
   const a=+$('jr-first').value,b=+$('jr-last').value,msgs=current().offlineMessages;
   if(!Number.isInteger(a)||!Number.isInteger(b)||a<1||b<a||b>msgs.length)return alert('请检查楼层范围');
   selected.clear();for(let i=a-1;i<b;i++)if(available(msgs[i]))selected.add(i);
   floors();
 }
 async function hide(hidden){
   const chat=current();if(busy(chat))return alert('请等待生成结束');
   const rows=[...selected].map(i=>chat.offlineMessages[i]),old=rows.map(m=>m.isHidden);
   rows.forEach(m=>m.isHidden=hidden);
   if(!await saveData()){rows.forEach((m,i)=>m.isHidden=old[i]);return}
   selected.clear();floors();counts();render(chat);
 }
 function dialogueInk(color){
   const hex=String(color||'').trim();
   if(!/^#[\da-f]{6}$/i.test(hex)||/^#(?:6254bf|171717|28545b)$/i.test(hex))return '#1d1d1f';
   const [r,g,b]=hex.slice(1).match(/../g).map(v=>parseInt(v,16));
   const scale=Math.min(1,108/(.2126*r+.7152*g+.0722*b));
   return 'rgb('+[r,g,b].map(v=>Math.round(scale*v)).join(',')+')';
 }
 function format(el,text,color){
   const frag=document.createDocumentFragment();
   el.style.setProperty('--jr-dialogue',dialogueInk(color));
   const tokens=/〔[^〕]+〕|【(?:心声|心理|内心(?:独白)?)[：:][^】]+】|(?:心想|暗想|心道|心里想|心中暗道)[：:]?[“「『"][^”」』"]+[”」』"]|“[^”]+”|「[^」]+」|『[^』]+』|"[^"]+"|\*\*[^*]+\*\*|\*[^*]+\*/g;
   for(const raw of String(text||'').split(/\r?\n/)){
     const line=raw.trim();
     if(!line)continue;
     const p=make('div','','jr-prose');
     if(/^(?:【(?:内心独白|心声|心理|内心)】|(?:内心独白|心声|心理|内心)[：:])/.test(line)){
       p.append(make('span',line,'jr-thought'));
     }else{
       let cursor=0;
       for(const match of line.matchAll(tokens)){
         const part=match[0];
         if(match.index>cursor)p.append(line.slice(cursor,match.index));
         if(part.startsWith('**'))p.append(make('strong',part.slice(2,-2)));
         else if(part.startsWith('*'))p.append(make('span',part.slice(1,-1),'jr-action'));
         else if(/^[“「『"]/.test(part))p.append(make('span',part,'jr-quote'));
         else p.append(make('span',part,'jr-thought'));
         cursor=match.index+part.length;
       }
       if(cursor<line.length)p.append(line.slice(cursor));
     }
     if(p.childNodes.length===1 && p.firstElementChild?.classList.contains('jr-quote'))p.classList.add('jr-speech');
     frag.append(p);
   }
   el.replaceChildren(frag);
 }
 function actions(chat,m,i){
   const menu=make('dialog','','jr-menu jr');menu.append(make('h3','第 '+(i+1)+' 楼 · '+(m.tokens||m.text.length)+' tokens · '+(m.genTime||m.time||'')));
   const action=(name,fn,cls='')=>{const b=make('button',name,cls);b.onclick=()=>{menu.close();if(current()===chat&&chat.offlineMessages[i]===m&&!busy(chat))fn()};menu.append(b)};
   action('编辑',()=>editOfflineMessage(i));
   if(!m.isSelf)action('重新生成',()=>regenOfflineMessage(i,false));
   if(available(m))action('隐藏楼层',()=>{selected=new Set([i]);hide(true)});
   action('删除',()=>deleteOfflineMessage(i),'jr-danger');action('取消',()=>{});
   menu.onclose=()=>menu.remove();document.body.append(menu);menu.showModal();
 }
 const pageSize=40;
 let shown=pageSize;
 function render(chat,mode='latest'){
   if(current()!==chat)return;
   const root=$('offline-messages-container'),s=chat.offlineSettings||{},list=chat.offlineMessages;
   const fragment=document.createDocumentFragment();
   const keep=owner===chat && mode==='keep' && root.scrollHeight-root.scrollTop-root.clientHeight>64;
   const previousTop=root.scrollTop;
   if(owner!==chat||mode==='latest')shown=pageSize;
   typography(stage,s);
   if(owner!==chat||previous!==input.value){
     if(owner!==chat)editMode(false);
     owner=chat;undo.length=redo.length=0;refresh();autoResizeOfflineInput(input);
   }
   const visible=[];
   list.forEach((m,i)=>{if(m&&!m.isSystem&&!m.isHidden)visible.push(i)});
   const locked=busy(chat);
   const heading=make('div','','jr-heading');
   heading.append(make('h1',s.storyTitle||s.scene?.split(/[,，。\n]/)[0].slice(0,18)||'未命名'),make('small','#'+chat.name));
   fragment.append(heading);
   $('jr-send').disabled=list.some(m=>m.isLoading);
   if(!visible.length){
     const empty=make('div','','jr-empty'),button=make('button',list.length?'管理楼层':'设置场景','jr-primary');
     button.onclick=()=>openOfflineSettings(list.length?'floors':'scene');
     empty.append(make('h2',list.length?'楼层已隐藏':'与'+chat.name+'见面'),make('p',list.length?'恢复楼层后可以继续阅读。':'从一个场景开始，或直接写下第一句话。'),button);fragment.append(empty);root.replaceChildren(fragment);return;
   }
   const start=Math.max(0,visible.length-shown);
   if(start){
     const earlier=make('button','查看更早的 '+Math.min(pageSize,start)+' 楼','jr-earlier');
     earlier.onclick=()=>{
       const first=root.querySelector('article .offline-card-body');
       const y=first.getBoundingClientRect().top;
       shown+=pageSize;
       render(chat,'older');
       const anchor=$(first.id);
       if(anchor)root.scrollTop+=anchor.getBoundingClientRect().top-y;
     };
     fragment.append(earlier);
   }
   visible.slice(start).forEach(i=>{
     const m=list[i];
     const item=make('article','',m.isSelf?'jr-self':''),line=make('div','','jr-meta'),more=make('button'),body=make('div','','offline-card-body');
     more.setAttribute('aria-label','第 '+(i+1)+' 楼操作');more.append(glyph('more'));more.disabled=locked;more.onclick=()=>actions(chat,m,i);
     const author=make('small','','jr-author');
     if(m.isSelf)author.append(glyph('pen'));
     author.append(make('span',m.isSelf?'我':chat.name||'AI'));
     line.append(author);
     line.append(make('small',(i+1)+' 楼',s.showNumbers?'jr-number':'jr-number jr-edit-only'));
     line.append(more);
     body.id='offline-body-'+i;format(body,m.isLoading?'正在续写…':m.text,s.textColor);
     item.append(line,body);fragment.append(item);
   });
   root.replaceChildren(fragment);
   if(mode!=='older')root.scrollTop=keep?previousTop:root.scrollHeight;
 }
 return {setup,values,render,format,all,range,hide,busy,sync,page,memories:()=>draft.filter(m=>m.content?.trim()),add(){draft.push({content:''});memories();$('offlineSummaryList').lastChild.querySelector('textarea').focus()}};
})();
