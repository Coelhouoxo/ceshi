/* Original expression library interface, sharing only the phone's existing data. */
(() => {
 'use strict';
 const M=ExpressionLibrary;
 const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
 const button=(label,fn,cls='')=>{const b=make('button',cls,label);b.type='button';b.onclick=fn;return b;};
 const root=make('section');root.id='expressionLibrary';root.hidden=true;root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','表情包');document.body.append(root);
 const overlay=make('section');overlay.id='expressionEditor';overlay.hidden=true;overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');document.body.append(overlay);
 let group='all',query='',manage=false,selection=new Set(),busy=false,draft=[],editId=null,returnFocus,uploadToken=0;
 const read=()=>Array.isArray(myStickers)?myStickers:[];
 const groups=()=>[...new Set(read().map(x=>x.category||'默认'))];
 function notice(message){let n=root.querySelector('[role=status]');if(!n){n=make('p','expression-status');n.setAttribute('role','status');root.append(n);}n.textContent=message;}
 async function persist(items){
  await db.transaction('rw',db.globalSettings,async()=>{const previous=await db.globalSettings.get('main');await db.globalSettings.put({...previous,id:'main',stickers:items});});
  myStickers=items;globalData.stickers=items;
 }
 async function run(fn){if(busy)return;busy=true;root.classList.add('saving');try{await fn();}catch(e){const target=overlay.hidden?root:overlay.querySelector('.expression-dialog');let n=target.querySelector('[role=status]');if(!n){n=make('p','expression-status');n.setAttribute('role','status');target.append(n);}n.textContent=e.message||'没有保存，请重试';}finally{busy=false;root.classList.remove('saving');overlay.querySelectorAll('button[data-submit]').forEach(b=>b.disabled=false);}}
 function closeEditor(){if(busy)return;uploadToken++;overlay.hidden=true;overlay.replaceChildren();}
 function close(){if(busy)return;closeEditor();root.hidden=true;manage=false;selection.clear();returnFocus?.focus?.();}
 function open(){document.getElementById('chatToolsPanel')?.classList.remove('active');document.getElementById('newRoomFooter')?.classList.remove('tools-active');returnFocus=document.activeElement?.shadowRoot?.activeElement||document.activeElement;root.hidden=false;manage=false;selection.clear();paint();root.querySelector('button').focus();}
 function shell(title){overlay.replaceChildren();overlay.hidden=false;overlay.setAttribute('aria-label',title);const card=make('div','expression-dialog');const head=make('header');head.append(button('取消',closeEditor),make('h2','',title));card.append(head);overlay.append(card);return card;}
 function field(parent,label,value='',type='text'){
  const wrap=make('label','expression-field'),input=make(type==='textarea'?'textarea':'input');if(type!=='textarea')input.type=type;input.value=value;wrap.append(make('span','',label),input);parent.append(wrap);return input;
 }
 function category(parent,value=''){const input=field(parent,'分组',value);input.placeholder='未填写时放入默认分组';input.maxLength=40;const id='expressionGroups';let list=document.getElementById(id);if(list)list.remove();list=make('datalist');list.id=id;groups().forEach(g=>{const o=make('option');o.value=g;list.append(o);});parent.append(list);input.setAttribute('list',id);return input;}
 function submit(parent,label,fn){const b=button(label,()=>{if(busy)return;b.disabled=true;run(fn);},'expression-primary');b.dataset.submit='1';parent.append(b);return b;}
 function image(src,alt=''){const n=make('img');n.src=src;n.alt=alt;n.loading='lazy';n.onerror=()=>{n.classList.add('failed');n.alt='图片未能加载';};return n;}
 async function send(sticker){const c=chatList.find(c=>String(c.id)===String(currentChatId));if(!c)return;if(c.isBlocked&&!c.isUserBlocked){root.hidden=true;window.MiuContacts?.open(c.id);return;}await run(async()=>{// sendStickerMsg saves the message and myStickers in the same snapshot.
   if(root.hidden)return;
   const item=read().find(s=>s.id===sticker.id);
   if(!item)return;
   item.lastUsedAt=Date.now();
   root.hidden=true;
   document.getElementById('chatToolsPanel')?.classList.add('active');document.getElementById('newRoomFooter')?.classList.add('tools-active');sendStickerMsg(item);});}
 function paint(){
  const active=document.activeElement===root.querySelector('[type=search]'),caret=active?document.activeElement.selectionStart:null;root.replaceChildren();
  const head=make('header','expression-header');head.append(make('div','expression-heading','表情包'),button(manage?'完成':'管理',()=>{manage=!manage;selection.clear();paint();},'expression-link'),button('关闭',close,'expression-close'));root.append(head);
  const search=make('input','expression-search');search.type='search';search.placeholder='搜索表情或分组';search.setAttribute('aria-label','搜索表情包');search.value=query;search.oninput=()=>{query=search.value;paint();};root.append(search);
  const filters=make('div','expression-filters');const selectedGroup=group==='all'?'所有表情':group==='ungrouped'?'未分类':group==='recent'?'最近使用':group;filters.append(button(selectedGroup+' ⌄',collections,'expression-collection'),button('最近使用',()=>{group=group==='recent'?'all':'recent';paint();},group==='recent'?'selected':''));root.append(filters);
  const list=M.filter(read(),group,query),grid=make('div','expression-grid');
  for(const s of list){let longPress=false,timer,start;const b=button('',()=>{if(longPress){longPress=false;return;}if(manage){selection.has(s.id)?selection.delete(s.id):selection.add(s.id);paint();}else send(s);},selection.has(s.id)?'selected':'');b.setAttribute('aria-label',(manage?'选择':'发送')+s.name);if(manage)b.setAttribute('aria-pressed',String(selection.has(s.id)));b.append(image(s.src),make('span','',s.name||'未命名'));b.oncontextmenu=e=>{e.preventDefault();edit(s);};b.onpointerdown=e=>{start=[e.clientX,e.clientY];timer=setTimeout(()=>{longPress=true;edit(s);},500);};b.onpointermove=e=>{if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>10)clearTimeout(timer);};b.onpointerup=b.onpointercancel=()=>clearTimeout(timer);grid.append(b);}
  if(!list.length){const empty=make('div','expression-empty',group==='recent'?'用过的表情会出现在这里':'这里还没有表情');empty.append(make('p','','可以上传图片，也可以批量导入。'));grid.append(empty);}root.append(grid);
  const actions=make('footer','expression-actions');
  if(manage){actions.append(make('span','expression-count','已选 '+selection.size),button('全选本组',()=>{list.forEach(s=>selection.add(s.id));paint();}),button('移动',move),button('删除',remove,'danger'));actions.querySelectorAll('button').forEach((b,i)=>{if(i>0)b.disabled=!selection.size;});}
  else{actions.append(button('添加表情',addSources,'expression-primary expression-add'),button('工具',more));}
  root.append(actions);
  if(active){search.focus();try{search.setSelectionRange(caret,caret);}catch{}}
 }
 function collections(){const card=shell('选择分类');for(const [key,label] of [['all','所有表情'],['ungrouped','未分类'],...groups().filter(g=>!['默认','Default'].includes(g)).map(g=>[g,g])]){const b=button(label,()=>{group=key;closeEditor();paint();},'expression-tool');b.setAttribute('aria-pressed',String(group===key));card.append(b);}}
 function addSources(){const card=shell('添加表情');card.append(button('从照片选择',()=>{edit(null,'photos');overlay.querySelector('input[type=file]').click();},'expression-tool'),button('粘贴图片链接',()=>{edit(null,'link');overlay.querySelector('input[type=url]').focus();},'expression-tool'),button('导入表情文件',batch,'expression-tool'));}
 function more(){const card=shell('表情包工具');card.append(button('导出当前分组',exportItems,'expression-tool'),button('管理多个表情',()=>{closeEditor();manage=true;paint();},'expression-tool'),button('AI可用分组',aiGroups,'expression-tool'));}
 function exportItems(){const rows=manage?read().filter(s=>selection.has(s.id)):M.filter(read(),group,query);if(!rows.length){const n=make('p','expression-status','当前分组没有可导出的表情');overlay.firstChild.append(n);return;}const url=URL.createObjectURL(new Blob([JSON.stringify({format:'ceshi-expressions',version:1,stickers:rows},null,2)],{type:'application/json'})),a=make('a');a.href=url;a.download='表情包-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);closeEditor();}
 async function readImage(file){
  if(!/^image\/(png|jpeg|webp|gif|avif|bmp)$/i.test(file.type)||file.size>16*1024*1024)throw Error('请使用16MB以内的常见图片格式');
  const raw=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result));r.onerror=()=>reject(Error('图片读取失败'));r.readAsDataURL(file);});
  if(file.type==='image/gif')return raw;
  const img=await new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(Error('无法识别这张图片'));i.src=raw;});
  if(img.width<=512&&img.height<=512&&file.size<256*1024)return raw;
  const scale=Math.min(1,512/Math.max(img.width,img.height)),canvas=make('canvas');canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);return canvas.toDataURL('image/webp',.86);
 }
 function edit(sticker,sourceKind=''){
  if(manage)return;editId=sticker?.id??null;const card=shell(sticker?'编辑表情':'添加表情'),preview=make('div','expression-preview');let src=sticker?.src||'';if(src)preview.append(image(src,'表情预览'));else preview.textContent='先选一张图片';card.append(preview);
  const file=field(card,'本地图片','','file');file.accept='image/png,image/jpeg,image/webp,image/gif,image/avif,image/bmp';const name=field(card,'表情名称',sticker?.name||''),groupInput=category(card,sticker?.category||''),url=field(card,'或使用图片链接',/^https?:/i.test(src)?src:'','url');
  if(sourceKind==='photos')url.closest('label').hidden=true;if(sourceKind==='link')file.closest('label').hidden=true;
  let loading=false;
  file.onchange=async()=>{const f=file.files[0];if(!f)return;const token=++uploadToken;loading=true;try{const value=await readImage(f);if(token!==uploadToken)return;src=value;url.value='';if(!name.value)name.value=f.name.replace(/\.[^.]+$/,'');preview.replaceChildren(image(src,'表情预览'));}catch(e){if(token===uploadToken){preview.textContent=e.message;src='';}}finally{if(token===uploadToken)loading=false;}};
  url.oninput=()=>{uploadToken++;loading=false;src=M.source(url.value);file.value='';preview.replaceChildren(...(src?[image(src,'表情预览')]:[make('span','','请输入有效图片链接')]));};
  submit(card,'保存表情',async()=>{if(loading)throw Error('图片还在读取，请稍候');if(!name.value.trim()||!M.source(src))throw Error('请填写表情名称并选择有效图片');const row=M.normalize({id:editId??M.uid(),name:name.value,src,category:groupInput.value,lastUsedAt:sticker?.lastUsedAt});const rows=read().slice(),index=rows.findIndex(s=>s.id===editId);if(index>=0)rows[index]=row;else{const merged=M.merge(rows,[row]);if(!merged.added)throw Error('这个表情已存在');rows.push(merged.items.at(-1));}await persist(rows);overlay.hidden=true;group=row.category==='默认'?'ungrouped':row.category;paint();notice('已保存');});
 }
 async function documentRows(file){
  if(file.size>32*1024*1024)throw Error('导入文件请小于32MB');
  if(!/\.docx$/i.test(file.name))return M.parse(await file.text());
  if(!window.mammoth)throw Error('Word读取组件未加载，请稍后重试');
  const result=await mammoth.convertToHtml({arrayBuffer:await file.arrayBuffer()}),doc=new DOMParser().parseFromString(result.value,'text/html'),rows=[];
  for(const block of doc.querySelectorAll('p,li,h1,h2,h3')){
   if(block.matches('li')&&block.querySelector('p'))continue;
   const text=block.textContent.trim(),parsed=M.parse(text);rows.push(...parsed.filter(r=>M.source(r.src)));
   for(const img of block.querySelectorAll('img'))rows.push({name:text||img.alt||'表情 '+(rows.length+1),src:img.getAttribute('src')});
   for(const a of block.querySelectorAll('a[href]')){
    const src=M.source(a.getAttribute('href'));
    if(!src||parsed.some(r=>M.source(r.src)===src))continue;
    const label=a.textContent.trim();
    rows.push({name:M.source(label)?text.replace(label,'').trim():label||text,src});
   }
  }return rows;
 }
 function batch(){
  draft=[];const card=shell('批量导入'),file=field(card,'选择图片或文件','','file');file.multiple=true;file.accept='image/png,image/jpeg,image/webp,image/gif,image/avif,image/bmp,.txt,.json,.docx';const pasted=field(card,'或粘贴链接列表','','textarea');pasted.placeholder='每行一项：名称:图片链接\n也可以直接粘贴JSON列表';const target=category(card,''),status=make('p','expression-status'),preview=make('div','expression-import-preview');status.setAttribute('role','status');card.append(status,preview);
  let reading=false;
  const draw=()=>{preview.replaceChildren();draft.forEach((row,i)=>{const n=make('div','expression-import-row');n.append(image(row.src));const input=make('input');input.value=row.name;input.setAttribute('aria-label','第'+(i+1)+'项名称');input.oninput=()=>row.name=input.value;n.append(input,button('移除',()=>{draft.splice(i,1);draw();status.textContent='待导入 '+draft.length+' 项';}));preview.append(n);});};
  file.onchange=async()=>{const files=[...file.files];const token=++uploadToken;reading=true;draft=[];preview.replaceChildren();if(files.length>200||files.reduce((sum,f)=>sum+f.size,0)>64*1024*1024){status.textContent='每批最多200个文件，总大小不超过64MB';reading=false;return;}status.textContent='正在读取…';try{let rows=[];for(const f of files){if(/^image\//i.test(f.type))rows.push({name:f.name.replace(/\.[^.]+$/,''),src:await readImage(f)});else rows.push(...await documentRows(f));if(token!==uploadToken)return;}draft=M.merge([],rows).items;if(draft.length>500)throw Error('每批最多500个表情，请分批导入');draw();status.textContent='已读取 '+draft.length+' 项，可修改名称后保存';}catch(e){if(token===uploadToken){draft=[];status.textContent=e.message;}}finally{if(token===uploadToken)reading=false;}};
  submit(card,'确认导入',async()=>{if(reading)throw Error('文件还在读取，请稍候');const rows=[...draft,...M.parse(pasted.value)];const result=M.merge(read(),rows,target.value.trim());if(result.added>500)throw Error('每批最多500个表情');if(!result.added)throw Error('没有可导入的新表情，请检查格式或重复项');await persist(result.items);overlay.hidden=true;group='all';paint();notice('已导入 '+result.added+' 项'+(result.duplicate?'，跳过重复 '+result.duplicate+' 项':'')+(result.invalid?'，无效 '+result.invalid+' 项':''));});
 }
 function move(){if(!selection.size)return;const card=shell('移动分组'),target=category(card,'');submit(card,'移动 '+selection.size+' 个表情',async()=>{const category=target.value.trim()||'默认';await persist(read().map(s=>selection.has(s.id)?{...s,category}:s));overlay.hidden=true;selection.clear();manage=false;group=category==='默认'?'ungrouped':category;paint();notice('分组已更新');});}
 function remove(){if(!selection.size)return;const card=shell('删除表情');card.append(make('p','expression-copy','将删除选中的 '+selection.size+' 个表情。已经发送的聊天记录不会改变。'));submit(card,'删除这 '+selection.size+' 项',async()=>{await persist(read().filter(s=>!selection.has(s.id)));overlay.hidden=true;selection.clear();paint();notice('已删除所选表情');});}
 function aiGroups(){const chat=chatList.find(c=>String(c.id)===String(currentChatId)),card=shell('AI可用分组');if(!chat){card.append(make('p','expression-copy','打开一个角色的聊天后，可以设置Ta能使用哪些分组。'));return;}card.append(make('p','expression-copy','只影响当前角色。你自己仍能使用所有表情。'));const disabled=new Set(chat.disabledStickerCategories||[]);for(const g of groups()){const label=make('label','expression-group-check'),input=make('input');input.type='checkbox';input.checked=!disabled.has(g);input.onchange=()=>input.checked?disabled.delete(g):disabled.add(g);label.append(make('span','',g),input);card.append(label);}submit(card,'保存范围',async()=>{const next={...chat,disabledStickerCategories:[...disabled]};await db.chats.put(next);Object.assign(chat,next);overlay.hidden=true;notice('当前角色的可用分组已保存');});}
 document.addEventListener('keydown',e=>{if(root.hidden)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();overlay.hidden?close():closeEditor();}if(e.key==='Tab'){const panel=overlay.hidden?root:overlay,controls=[...panel.querySelectorAll('button,input,textarea,select')].filter(n=>!n.disabled&&n.getClientRects().length),first=controls[0],last=controls.at(-1);if(!first)return;if(e.shiftKey&&(document.activeElement===first||!panel.contains(document.activeElement))){e.preventDefault();last.focus();}else if(!e.shiftKey&&(document.activeElement===last||!panel.contains(document.activeElement))){e.preventDefault();first.focus();}}},true);
 window.MiuStickers={open,close};window.openStickerView=open;
})();
