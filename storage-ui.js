'use strict';
window.StorageUI=(()=>{
 const t=key=>PhoneLocale.t(key);
 const el=(tag,cls='',value='')=>{const x=document.createElement(tag);x.className=cls;x.textContent=value;return x};
 const dlg=el('dialog','su');dlg.id='storageCenter';dlg.dataset.noI18n='';document.body.append(dlg);
 const fmt=n=>n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KB':n<1073741824?(n/1048576).toFixed(1)+' MB':(n/1073741824).toFixed(2)+' GB';
 const date=n=>new Date(Number(n)).toLocaleString(PhoneLocale.code(),{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
 const abort=()=>new DOMException('Cancelled','AbortError');
 let back=null,epoch=0,locked=false;
 function close(){if(locked)return;epoch++;dlg.close();dlg.replaceChildren();back=null}
 function error(e){
   if(e?.name==='AbortError')return;
   const msg=e?.name==='QuotaExceededError'?'存储空间不足':e?.message||'操作失败';
   if(!dlg.open)return alert(t(msg));
   dlg.querySelector('.su-error')?.remove();
   const notice=el('div','su-error',t(msg));notice.role='alert';dlg.prepend(notice);
   setTimeout(()=>notice.remove(),5000);
 }
 function btn(label,fn,cls=''){
   const b=el('button',cls,t(label));b.type='button';
   b.onclick=async()=>{if(locked||b.disabled)return;b.disabled=true;try{await fn()}catch(e){error(e)}finally{b.disabled=false}};
   return b;
 }
 const glyph={
  back:'M15 5l-7 7 7 7',close:'M6 6l12 12M18 6 6 18',next:'M9 5l7 7-7 7',
  export:'M4 13v6q0 2 2 2h12q2 0 2-2v-6M12 15V3m-5 5 5-5 5 5',
  import:'M4 14v5q0 2 2 2h12q2 0 2-2v-5M12 3v12m-5-5 5 5 5-5',
  clock:'M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v5l4 2',
  cloud:'M6 18a5 5 0 1 1 0-10 6 6 0 0 1 11 1 4.5 4.5 0 0 1 0 9Z',
  clean:'M10 10l8-8 4 4-8 8M10 10l4 4q-1 6-12 7 4-4 3-7zM4 18l2 2',
  file:'M5 3h9l5 5v13H5zM14 3v6h5M8 13h8m-8 4h5',
  check:'M4 12l5 5L20 6',lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2',
  photos:'M3 4h18v16H3zM3 17l6-6 5 5 3-3 4 4M15 8h1',
  x:'M4 4h4l12 16h-4zM20 4l-7 8m-2 2-7 6'
 };
 function icon(key){
   const n=el('span','su-icon '+key);
   n.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+glyph[key]+'"/></svg>';return n
 }
 function row(key,label,fn,detail=''){
   const b=btn('',fn,'su-row');if(key)b.append(icon(key));
   b.append(el('span','su-label',t(label)));
   if(detail)b.append(el('small','',detail));b.append(icon('next'));return b
 }
 function group(main,caption=''){
   if(caption)main.append(el('h3','',t(caption)));
   const g=el('section','su-group');main.append(g);return g;
 }
 function note(main,text){main.append(el('p','su-note',t(text)))}
 function page(title,previous=null){
   if(!dlg.open)dlg.showModal();
   epoch++;back=previous;
   const top=el('header'),main=el('main');
   const b=btn('',previous||close,'su-back');b.append(icon(previous?'back':'close'));b.ariaLabel=t(previous?'返回':'关闭');
   top.append(b,el('h2','',t(title)));dlg.replaceChildren(top,main);
   return main;
 }
 dlg.oncancel=e=>{e.preventDefault();if(!locked)(back||close)()};
 async function progress(label,fn){
   const overlay=el('div','su-busy',t(label));locked=true;dlg.append(overlay);
   try{return await fn()}finally{locked=false;overlay.remove()}
 }
 const categories=['聊天记录','设置与世界书','音乐资料','X 论坛','钱包','桌面布局','Else','MCP'];
 const colors=['#3784ff','#9473f1','#f4638b','#363d50','#f4a448','#58b7c8','#49bd95','#7789aa','#bcc5d5'];
 function localGroup(k){return k==='miu_wallet_data'?4:/^(else_|ai_sim_)/.test(k)?6:k.startsWith('miu.mcp.')?7:k.startsWith('ceshi.heartVoice.')?0:5}
 function tableGroup(name,item){return name==='chats'?0:name==='posts'?3:name==='playlist'||(name==='globalSettings'&&item.id==='music-app-v1')?2:1}
 function partition(x){
   const groups=new Map();
   const part=i=>{if(!groups.has(i))groups.set(i,{format:'miu4',data:{},local:{},forum:{}});return groups.get(i)};
   for(const [name,rows] of Object.entries(x.data))for(const item of rows)(part(tableGroup(name,item)).data[name]??=[]).push(item);
   for(const [k,v] of Object.entries(x.local))part(localGroup(k)).local[k]=v;
   for(const [k,v] of Object.entries(x.forum))part(3).forum[k]=v;
   if(x.galleries?.length)part(0).galleries=x.galleries;
   return groups;
 }
 function pick(groups,selected){
   const result={format:'miu4',data:{},local:{},forum:{}};
   for(const [id,g] of groups)if(selected.has(id)){
     for(const [k,v] of Object.entries(g.data))(result.data[k]??=[]).push(...v);
     Object.assign(result.local,g.local);Object.assign(result.forum,g.forum);
     if(g.galleries)result.galleries=g.galleries;
   }
   if(!Object.keys(result.data).length&&!Object.keys(result.local).length&&!Object.keys(result.forum).length&&!result.galleries)throw Error('请先选择内容');
   return result;
 }
 // Estimate logical sizes without serializing large binary tracks into strings.
 const encoder=new TextEncoder();
 function size(v,seen=new WeakSet()){
   if(typeof v==='string')return v.length<65536?encoder.encode(v).length:new Blob([v]).size;
   if(v==null)return 0;
   if(typeof v!=='object')return 8;
   if(v instanceof Blob)return v.size;
   if(seen.has(v))return 0;seen.add(v);
   let bytes=0;
   for(const k of Object.keys(v))bytes+=k.length+size(v[k],seen);
   return bytes;
 }
 async function snapshotsList(){
   const out=[];
   for(const id of await Archive.ids()){
     const item=await db.globalSettings.get(id);
     if(item)out.push({id,reason:item.reason,bytes:size(item.value),time:id.split('.').at(-1)});
   }
   return out;
 }
 // Keep the exact scanned values until confirmation. Never clear data added during review.
 const photo=m=>typeof m?.text==='string'&&/^\s*(?:<img\s+[^>]*class="album-msg-img"[^>]*>\s*)+$/i.test(m.text)&&m.text.includes('data:image');
 function textMonth(m){
   if(!m||typeof m.text!=='string'||!m.text.trim()||m.isLoading||m.isRecalled||m.isSystem||m.isFailed||m.isContextDisabled||
      (m.type&&m.type!=='text')||/[<>]|^\s*\[/.test(m.text)||m.replyTo||m.quote)return null;
   const d=new Date(m.timestamp||NaN);
   return Number.isFinite(d.getTime())?d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'):t('无日期');
 }
 function collectContent(item,table,clean){
   const chat=table==='chats';
   if(!chat&&!(table==='globalSettings'&&item.id==='main'))return;
   const fields=chat?[['messages','聊天中的本地图片'],['galleryDeleted','相册最近删除'],['gallery','角色相册'],['offlineMessages','线下对话'],['offlineSummaries','线下记忆'],['offlineSummary','旧版线下记忆'],['summaries','线上记忆']]:
     [['homePresets','桌面预设'],['offlineWallpaper','线下壁纸'],['chatRoomWallpaper','聊天壁纸'],['momentBanner','朋友圈封面'],['momentPageBg','朋友圈背景']];
   for(const [key,name] of fields){
     const value=item[key];
     if(!value?.length||(!Array.isArray(value)&&typeof value!=='string'))continue;
     if(key==='messages'){
       const months=new Map();
       for(const msg of value){
         const month=textMonth(msg);if(!month)continue;
         if(!months.has(month))months.set(month,{bytes:0,count:0});
         const group=months.get(month);group.count++;group.bytes+=size(msg.text);
       }
       for(const [month,group] of months)clean.push({category:0,owner:item.name||item.remark||String(item.id),id:item.id,key,value,chat,month,
         title:t('普通文字')+' · '+month,bytes:Math.max(0,group.bytes-group.count*size('[已清理]')),desc:group.count+' '+t('项')+' · '+t('清除正文，保留消息位置')});
     }
     const data=key==='messages'?value.filter(photo):value;
     if(!data.length)continue;
     clean.push({category:chat?0:1,owner:chat?(item.name||item.remark||String(item.id)):'',id:item.id,key,value,chat,
       title:t(name),bytes:size(data),desc:(Array.isArray(data)?data.length+' '+t('项')+' · ':'')+t(key==='messages'?'用占位文字替换图片，保留消息位置':'将删除原始内容')});
   }
 }
 async function removeContent(items){
   const edits=[],processed=new Set();
   for(const x of items){
     const obj=x.chat?chatList.find(c=>c.id===x.id):globalData;
     if(x.key==='messages'&&processed.has(x.id))continue;
     if(!obj||JSON.stringify(obj[x.key])!==JSON.stringify(x.value)||obj.offlineMessages?.some(m=>m.isLoading)||obj.isOfflineSummarizing)throw Error('请重新扫描');
     let next=Array.isArray(x.value)?[]:'';
     if(x.key==='messages'){
       processed.add(x.id);
       const selected=new Set(items.filter(y=>y.key==='messages'&&y.id===x.id).map(y=>y.month));
       next=obj.messages.map(m=>{
         if(selected.has(undefined)&&photo(m))return {...m,text:'[图片已清理]',isContextDisabled:true};
         if(selected.has(textMonth(m)))return {...m,text:'[已清理]',isContextDisabled:true};
         return m;
       });
       if(next.at(-1)!==obj.messages.at(-1))edits.push([obj,'msg',obj.msg,next.at(-1).text]);
     }
     edits.push([obj,x.key,obj[x.key],next]);
     if(x.key==='offlineMessages')edits.push([obj,'offlineLastSummarizedIndex',obj.offlineLastSummarizedIndex,0]);

   }
   for(const [obj,key,,next] of edits)obj[key]=next;
   try{if(!await saveData())throw Error('清理未完成')}
   catch(e){for(const [obj,key,old,next] of edits)if(obj[key]===next)obj[key]=old;throw e}
   if(processed.size&&typeof renderChatList==='function')renderChatList();
 }
 async function scan(){
   const totals=Array(9).fill(0),clean=[],ids=await snapshotsList();
   for(const [i,s] of ids.entries()){
     totals[8]+=s.bytes;
     if(i)clean.push({category:8,type:'snapshot',id:s.id,title:t('旧快照')+' · '+date(s.time),desc:t(s.reason),bytes:s.bytes});
   }
   for(const table of ['globalSettings','chats','apiConfig','playlist','posts','userMasks']){
     const keys=table==='globalSettings'?['main','music-app-v1']:await db.table(table).toCollection().primaryKeys();
     for(let i=0;i<keys.length;i+=15){
       for(const item of await db.table(table).bulkGet(keys.slice(i,i+15))){
         if(!item)continue;
         totals[tableGroup(table,item)]+=size(item);
         collectContent(item,table,clean);
         const recent=table==='globalSettings'&&item.id==='music-app-v1'&&item.value?.settings?.searchHistory;
         if(Array.isArray(recent)&&recent.length)clean.push({category:2,title:t('音乐搜索记录'),desc:t('保留歌曲和歌单'),bytes:size(recent),run:()=>MiuMusic.clearRecent(JSON.stringify(recent))});
       }
     }
   }
   for(const k of await localforage.keys())if(/^(forum|mono|xForum:)/.test(k)){
     const value=await localforage.getItem(k);totals[3]+=size(value);
     if(k.startsWith('xForum:history:')&&Array.isArray(value)&&value.length){
       const expected=JSON.stringify(value);
       clean.push({category:3,title:t('X 浏览记录')+' · '+k.slice(15),desc:t('保留帖子、私信和收藏'),bytes:size(value),run:()=>XForum.clearVisitHistory(k,expected)});
     }
   }
   for(const k of Object.keys(localStorage))if(/^(miu-home-|miu\.mcp\.|miu_wallet_data|avatarImg|else_|ai_sim_|ceshi\.heartVoice\.)/.test(k))totals[localGroup(k)]+=size(localStorage.getItem(k));
   const logs=(window.MiuMCPRuntime?.logs()||[]).filter(l=>l.status!=='running'&&l.id);
   if(logs.length)clean.push({category:7,title:t('MCP 已完成日志'),desc:t('保留进行中的任务和连接'),bytes:size(logs),run:()=>{
     const ids=logs.map(x=>x.id);MiuMCPRuntime.purge(ids);
     if(JSON.parse(localStorage.getItem('miu.mcp.activity.v2')||'[]').some(x=>ids.includes(x.id)))throw Error('清理未完成');
   }});
   const quota=await navigator.storage?.estimate?.().catch(()=>null);
   return {totals,ids,clean,quota};
 }
 function summary(main,info){
   const box=el('div','su-summary'),bar=el('div','su-meter'),grid=el('div','su-grid');
   const total=info.totals.reduce((a,b)=>a+b,0);
   box.append(el('small','',t('本机数据估算')),el('strong','',fmt(total)));
   info.totals.forEach((n,i)=>{
     if(!n)return;
     const segment=el('i');segment.style.cssText='background:'+colors[i]+';flex:'+n;bar.append(segment);
     const cell=btn('',()=>cleanup(i)),dot=el('i');dot.style.background=colors[i];cell.append(dot,el('span','',t(categories[i]||'本机快照')),el('b','',fmt(n)));grid.append(cell);
   });
   box.append(bar,grid);
   if(info.quota?.quota)box.append(el('small','',t('网站可用空间约')+' '+fmt(Math.max(0,info.quota.quota-info.quota.usage))));
   main.append(box);
 }
 async function open(){
   const main=page('存储与备份');
   const holder=el('div','su-summary',t('正在统计…'));main.append(holder);
   const actions=el('div','su-actions');
   for(const [name,key,fn] of [['导出备份','export',()=>exportPage()],['导入备份','import',importPick]]){
     const b=btn(name,fn);b.prepend(icon(key));actions.append(b);
   }
   main.append(actions);
   const last=localStorage.getItem('miu_last_backup_time');
   note(main,last?t('上次完整备份')+' · '+date(last):'尚未确认完整备份');
   const g=group(main);
   const clean=row('clean','空间清理',()=>cleanup());
   g.append(clean,row('clock','本机快照',snapshots),row('cloud','GitHub 云备份',()=>openGithubModal()));
   group(main,'更多工具').append(row('x','找回旧版 X 数据',()=>Archive.legacy()),row('photos','压缩相册图片',async()=>{await progress('正在压缩…',compressAlbumImagesInDB);return open()}));
   main.append(btn('重置所有数据',()=>{close();return resetAllData()},'su-danger'));
   const rev=epoch;
   try{
     const info=await scan();if(rev!==epoch)return;
     const view=el('div');summary(view,info);holder.replaceWith(view);
     clean.insertBefore(el('small','',fmt(info.clean.reduce((n,x)=>n+x.bytes,0))),clean.lastChild);
   }catch(e){holder.textContent=t('统计失败，仍可导出备份');console.error(e)}
 }
 function choose(g,title,desc,checked,change){
   const label=el('label','su-choice'),text=el('span'),input=el('input');
   text.append(el('b','',title));if(desc)text.append(el('small','',desc));
   input.type='checkbox';input.checked=checked;input.onchange=()=>change(input.checked);label.append(text,input);g.append(label);return input;
 }
 async function cleanup(focus){
   const main=page('空间清理',open),rev=epoch;
   const info=await progress('正在统计…',scan);if(epoch!==rev)return;
   const selected=new Set(),controls=[];
   const head=el('div','su-summary su-review'),count=el('strong');
   const submit=btn('检查所选项目',()=>confirmCleanup([...selected],()=>{page('空间清理',open).replaceWith(main)}),'su-primary');
   const box=el('div');box.append(el('small','',t('已选项目估算')),count);head.append(box,submit);main.append(head);
   note(main,'展开分类勾选明细。删除原始内容前建议先导出备份。');
   const update=()=>{
     count.textContent=fmt([...selected].reduce((n,x)=>n+x.bytes,0));submit.disabled=!selected.size;
     for(const {items,master,detail,index} of controls){
       const n=items.filter(x=>selected.has(x)).length;
       master.indeterminate=n>0&&n<items.length;master.checked=!!n&&n===items.length;
       detail.textContent=items.length?n+' / '+items.length+' · '+fmt(items.reduce((v,x)=>v+x.bytes,0)):t('仅查看')+' · '+fmt(info.totals[index]);
     }
   };
   for(const [i,title] of [...categories,'本机快照'].entries()){
     const items=info.clean.filter(x=>x.category===i);
     if(!items.length&&!info.totals[i])continue;
     const g=group(main),line=el('div','su-category'),master=el('input'),detail=el('small');
     const children=el('div','su-children'),list=[];
     master.type='checkbox';master.disabled=!items.length;
     if(!items.length)master.hidden=true;master.setAttribute('aria-label',t(title));
     const expand=btn('',()=>{children.hidden=!children.hidden;expand.setAttribute('aria-expanded',String(!children.hidden))},'su-row');
     const label=el('span','su-label',t(title));label.append(detail);expand.append(label,icon('next'));
     if(items.length)line.append(master);else line.append(el('i','su-protected'));line.append(expand);g.append(line,children);
     children.hidden=focus===undefined?i!==info.clean[0]?.category:i!==focus;
     expand.setAttribute('aria-expanded',String(!children.hidden));
     const preserved=['角色资料和其他消息','世界书、接口密钥和设置','歌曲、歌单和播放队列','帖子、私信和收藏','余额、卡片和交易记录','桌面位置和自定义文字','作品与阅读进度','连接和进行中的任务','最新快照'];
     note(children,t('保留')+' · '+t(preserved[i])+' · '+fmt(Math.max(0,info.totals[i]-items.reduce((n,x)=>n+x.bytes,0))));
     let last;
     for(const x of items){
       if(x.owner&&last!==x.id){children.append(el('h4','',x.owner));last=x.id}
       list.push(choose(children,x.title,x.desc+' · '+fmt(x.bytes),false,on=>{if(on)selected.add(x);else selected.delete(x);update()}));
     }
     master.onchange=()=>{
       items.forEach((x,j)=>{list[j].checked=master.checked;if(master.checked)selected.add(x);else selected.delete(x)});
       children.hidden=false;expand.setAttribute('aria-expanded','true');update();
     };
     controls.push({master,items,detail,index:i});
     if(i===focus)requestAnimationFrame(()=>{main.scrollTop=g.offsetTop-head.offsetHeight-70});
   }
   update();
   group(main,'运行内存').append(row('clean','释放音乐临时缓存',()=>{
     if(!MiuMusic.releaseResults())throw Error('请先关闭音乐页面');
     note(main,'已释放临时搜索结果，正在播放的队列保持不变。');
   }));
   note(main,'仅管理小手机内部数据。浏览器实际释放的空间可能与估算不同。');
 }
 function confirmCleanup(items,previous){
   const main=page('确认清理',previous),g=group(main);
   for(const item of items)g.append(el('div','su-choice',(item.owner?item.owner+' · ':'')+item.title+' · '+fmt(item.bytes)));
   note(main,'所选记录将从本机删除，无法撤销。');
   const confirmButton=btn('确认清理',async()=>{
     if(!Archive.writable())throw Error('存档暂时不可写，请刷新页面');
     const failed=[];
     await progress('正在清理…',async()=>{
       const content=items.filter(x=>x.key);
       if(content.length)try{await removeContent(content)}catch(e){failed.push(...content.map(x=>[x.owner,x.title].filter(Boolean).join(' · ')),t(e.message))}
       const ids=items.filter(x=>x.type==='snapshot').map(x=>x.id);
       if(ids.length)try{await Archive.dropOld(ids)}catch{failed.push(t('旧快照'))}
       for(const item of items)if(item.run)try{await item.run()}catch{failed.push(item.title)}
     });
     const report=page(failed.length?'清理未完成':'清理完成',open);
     if(failed.length)note(report,failed.join(' · '));
     report.append(btn('重新扫描',cleanup,'su-primary'));
   },'su-primary destructive');
   if(items.some(x=>x.month||x.key==='offlineMessages')){
     confirmButton.disabled=true;
     choose(group(main),t('确认清除所选对话原文'),t('已有总结、引用和快照可能仍包含原文。'),false,on=>confirmButton.disabled=!on);
   }
   main.append(confirmButton);
 }
 async function snapshots(){
   const main=page('本机快照',open);
   note(main,'每日自动保存，最多保留三份。清除网站数据也会删除快照。');
   const g=group(main);
   for(const x of await snapshotsList())g.append(row('clock',date(x.time),()=>Archive.fromSnapshot(x.id),t(x.reason)+' · '+fmt(x.bytes)));
   if(!g.children.length)note(main,'暂无本机快照');
   main.append(btn('立即创建快照',async()=>{await progress('正在保存…',Archive.createSnapshot);return snapshots()},'su-primary'));
 }
 function password(create){
   return new Promise((resolve,reject)=>{
     const d=el('dialog','su su-pass');d.dataset.noI18n='';const form=el('form');
     form.append(icon('lock'),el('h2','',t(create?'设置备份密码':'解密备份')));
     note(form,create?'至少 8 位。备份可能包含私信和密钥，密码遗失无法找回。':'密码只在本机用于解密。');
     function field(label){
       const f=el('input');f.type='password';f.required=true;f.placeholder=t(label);f.autocomplete=create?'new-password':'current-password';f.setAttribute('aria-label',f.placeholder);form.append(f);return f;
     }
     const pass=field('备份密码'),again=create?field('再次输入密码'):null;
     const msg=el('p','su-invalid'),submit=el('button','su-primary',t('继续'));submit.type='submit';
     form.append(msg,submit,btn('取消',()=>d.close(),'su-link'));d.append(form);document.body.append(d);
     form.onsubmit=e=>{
       e.preventDefault();
       if(create&&pass.value.length<8){msg.textContent=t('密码至少需要 8 位');return}
       if(create&&pass.value!==again.value){msg.textContent=t('两次密码不一致');return}
       d.close('ok');
     };
     d.onclose=()=>{d.remove();if(d.returnValue==='ok')resolve(pass.value);else reject(abort())};d.showModal();
   });
 }
 function exportPage(kind='full'){
   const main=page('导出备份',open),g=group(main,'导出方式');
   const custom=el('section','su-group'),selected=new Set(categories.map((_,i)=>i));
   categories.forEach((k,i)=>choose(custom,t(k),'',true,on=>on?selected.add(i):selected.delete(i)));
   const opts=[['full','压缩整机备份','一个加密文件，推荐日常使用'],['split','分卷备份','每卷约 12 MB，恢复时需全部选中'],['chats','仅聊天','包含角色、聊天和相册'],['custom','自选内容','按模块选择要导出的内容'],['compatible','兼容格式','适用于旧版加密备份工具']];
   for(const [id,name,desc] of opts){
     const option=choose(g,t(name),t(desc),id===kind,()=>{kind=id;custom.hidden=id!=='custom'});
     option.type='radio';option.name='kind';option.value=id;
   }
   custom.hidden=true;main.append(custom);
   note(main,'仅备份已保存的数据。快照不会重复打包。');
   main.append(btn('生成加密备份',async()=>{
     if(kind==='custom'&&!selected.size)throw Error('请先选择内容');
     const pass=await password(true);
     const files=await progress('正在打包…',()=>Archive.prepare(kind,pass,kind==='custom'?x=>pick(partition(x),selected):null));
     downloads(files,kind);
   },'su-primary'));
 }
 function downloads(files,kind){
   const main=page('备份已生成',open),g=group(main),stamp=Date.now(),requested=new Set();
   note(main,'逐个下载并检查文件。离开此页后需重新生成。');
   const finish=btn('已确认文件保存完整',()=>{
     if(requested.size!==files.length)return;
     if(['full','compatible','split'].includes(kind))localStorage.setItem('miu_last_backup_time',String(stamp));
     return open();
   },'su-primary');finish.disabled=true;
   files.forEach((file,i)=>{
     const name='Miu_'+kind+'_'+stamp+'_'+(i+1)+'-of-'+files.length+'.json';
     const b=row('export',t('下载')+' '+(i+1)+' / '+files.length,()=>{
       const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(file)],{type:'application/json'}));
       a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
       requested.add(i);b.lastChild.replaceWith(icon('check'));finish.disabled=requested.size!==files.length;
     },fmt(file.payload.length));
     g.append(b);
   });
   main.append(finish);
 }
 function importPick(){
   const main=page('导入备份',open);
   const panel=el('div','su-summary');panel.append(icon('file'),el('h2','',t('选择备份文件')));
   note(panel,'支持旧版 JSON 和新加密文件。新分卷一次选齐，旧版分卷逐个导入。');
   panel.append(btn('选择文件',()=>document.getElementById('importInput').click(),'su-primary'));main.append(panel);
   note(main,'先验证文件并预览内容，确认后才写入。仅使用可信来源的备份。');
 }
 async function preview(x,apply){
   const groups=partition(x);
   if(!groups.size)throw Error('未找到可恢复的内容');
   const selected=new Set(groups.keys()),main=page('恢复预览',open);
   const panel=el('div','su-summary'),count=el('strong');
   panel.append(el('small','',t('已选内容')),count);main.append(panel);
   const ids=new Set(await db.chats.toCollection().primaryKeys());
   const g=group(main,'恢复内容');
   let mode='1';
   const submit=btn('继续',()=>{
     const confirmPage=page('确认恢复',()=>preview(x,apply));
     const detail=group(confirmPage);
     for(const i of selected)detail.append(el('div','su-choice',t(categories[i])));
     note(confirmPage,mode==='1'?'合并并保留本机冲突项':'替换同编号记录，可能覆盖本机较新的内容');
     note(confirmPage,'写入前会创建快照。恢复完成后自动重载。');
     confirmPage.append(btn('确认恢复',()=>progress('正在恢复…',()=>apply(pick(groups,selected),mode)),'su-primary'));
   },'su-primary');
   function update(){
     count.textContent=fmt([...selected].reduce((n,i)=>n+sizes[i],0));submit.disabled=!selected.size;
   }
   const sizes={};
   for(const [i,data] of groups){
     sizes[i]=size(data);
     const chats=data.data.chats;
     let detail=fmt(sizes[i]);
     if(chats)detail+=' · '+t('角色')+' '+chats.length+' · '+t('同编号')+' '+chats.filter(c=>ids.has(c.id)).length+' · '+t('消息')+' '+chats.reduce((n,c)=>n+c.messages.length,0);
     choose(g,t(categories[i]),detail,true,on=>{if(on)selected.add(i);else selected.delete(i);update()});
   }
   const modes=group(main,'冲突处理');
   for(const [id,label,desc] of [['1','合并','保留现有值、钱包和布局，补入缺失内容'],['2','替换','用备份替换同编号记录和对应设置']]){
     const option=choose(modes,t(label),t(desc),id===mode,()=>mode=id);option.type='radio';option.name='mode';option.value=id;
   }
   main.append(submit);update();
 }
 function language(){
   const main=page('语言');
   const g=group(main);
   for(const [id,title] of Object.entries(PhoneLocale.names)){
     const current=id===PhoneLocale.code();
     const b=btn('',()=>{PhoneLocale.set(id);language()},'su-row');
     b.lang=id;b.append(el('span','su-label',title));if(current)b.append(icon('check'));
     b.setAttribute('aria-pressed',String(current));g.append(b);
   }
   note(main,'更改小手机界面语言。聊天、角色设定和自定义内容保持原文。');
   main.append(btn('完成',close,'su-primary'));
 }
 return {open,close,password,progress,preview,exportPage,snapshots,language,error};
})();
