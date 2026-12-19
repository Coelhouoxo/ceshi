'use strict';
(() => {
 const $=id=>document.getElementById(id),host=$('wxMoments'),modal=$('wxMomentModal');
 const state={page:'feed',target:'all',post:null,popover:null,comment:null,text:'',photos:[],location:'',audience:'all',audienceIds:[],session:0,visual:'cover',pending:0};
 const icons={back:'<path d="m15 5-7 7 7 7"/>',camera:'<path d="M3.5 6.75h3.3l1.6-2.5h7.2l1.6 2.5h3.3a1.8 1.8 0 0 1 1.8 1.8v9.7a1.8 1.8 0 0 1-1.8 1.8h-17a1.8 1.8 0 0 1-1.8-1.8v-9.7a1.8 1.8 0 0 1 1.8-1.8Z"/><circle cx="12" cy="13" r="4.1"/>',heart:'<path d="M12 21 3 12C-3 4 6-1 12 6 18-1 27 4 21 12Z"/>',comment:'<path d="M3 4h18v13h-7l-6 4v-4H3Z"/>',plus:'<path d="M12 4v16M4 12h16"/>',chevron:'<path d="m9 5 7 7-7 7"/>',pin:'<path d="M12 22S4 14 4 9a8 8 0 0 1 16 0c0 5-8 13-8 13Z"/><circle cx="12" cy="9" r="3"/>',person:'<circle cx="12" cy="6" r="4"/><path d="M4 22v-3a8 8 0 0 1 16 0v3"/>',smile:'<circle cx="12" cy="12" r="10"/><path d="M8 7v2m8-2v2M7 14q5 6 10 0"/>',dots:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'};
 const svg=kind=>`<svg viewBox="0 0 24 24" aria-hidden="true">${icons[kind]||icons.dots}</svg>`;
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
 function btn(label,kind,fn,cls=''){const n=el('button',cls);n.type='button';n.setAttribute('aria-label',label);if(kind)n.innerHTML=svg(kind);else n.textContent=label;n.onclick=e=>{e.stopPropagation();fn?.(e);};return n;}
 const fallback='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#b7c3b9"/><circle cx="40" cy="28" r="13" fill="#f3f5f3"/><path d="M15 75a25 25 0 0 1 50 0" fill="#f3f5f3"/></svg>');
 const coverDefault='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 750 600"><defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="#b7c6c7"/><stop offset="1" stop-color="#e1e4dc"/></linearGradient></defs><rect width="750" height="600" fill="url(#a)"/><path d="m0 340 170-145 170 130 130-100 280 165v210H0" fill="#8daba1"/><path d="m0 460 220-150 210 160 170-140 150 110v160H0" fill="#5d7c72"/><path d="m0 510 200-70 200 90 200-50 150 60v60H0" fill="#38564c"/></svg>');
 const safe=src=>typeof src==='string'&&/^(https?:|data:image\/(png|jpe?g|webp|gif|svg\+xml)|blob:)/i.test(src)?src:fallback;
 function image(src,cls){const img=el('img',cls);img.src=safe(src);img.alt='';img.onerror=()=>{img.onerror=null;img.src=fallback;};return img;}
 function own(){const name=($('settingsUserName')?.textContent||'').trim();return{name:globalData.momentName||(name&&name!=='默认'?name:'我'),avatar:globalData.momentAvatar||$('meAvatarImg')?.src||$('avatarImg')?.src,bio:globalData.momentBio||globalData.bio||'',cover:globalData.momentBanner||globalData.momentPageBg||coverDefault};}
 function profile(target){if(target==='all'||target==='me')return own();const chat=chatList.find(c=>String(c.id)===String(target));const post=momentList.find(m=>String(m.userId)===String(target));return{name:chat?.name||post?.userName||'朋友',avatar:chat?.avatar||post?.userAvatar,bio:'',cover:chat?.momentCover||coverDefault};}
 function find(id){return momentList.find(item=>String(item.id)===String(id));}
 function textOf(value){const doc=new DOMParser().parseFromString(String(value||'').replace(/<br\s*\/?\s*>/gi,'\n'),'text/html');doc.querySelectorAll('script,style,iframe,object').forEach(n=>n.remove());return doc.body.textContent||'';}
 function author(item){
  if(item.userId==='me')return own();
  const contact=chatList.find(c=>String(c.id)===String(item.userId));
  return {name:contact?.name||item.userName||'朋友',avatar:contact?.avatar||item.userAvatar};
 }
 const pictures=item=>(Array.isArray(item.images)?item.images:[]).filter(src=>safe(src)!==fallback).slice(0,9);
 async function persist(){globalData.moments=momentList;const found=await db.globalSettings.update('main',{moments:momentList});if(!found)await db.globalSettings.put({...globalData,id:'main',moments:momentList});await saveData();}
 async function persistProfile(){const data={momentName:globalData.momentName||'',momentAvatar:globalData.momentAvatar||'',momentBanner:globalData.momentBanner||'',momentBio:globalData.momentBio||''};await db.globalSettings.update('main',data);await saveData();}
 let toastTimer;
 function toast(text){const n=$('wxMomentToast');n.textContent=text;n.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.hidden=true,3000);}
 function hideModal(){modal.hidden=true;modal.replaceChildren();modal.className='';}
 function showModal(node,cls=''){modal.replaceChildren(node);modal.className=cls;modal.hidden=false;modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');setTimeout(()=>node.querySelector('input,button')?.focus(),0);}
 function dialog(title,message,confirm,onConfirm,opt={}){const form=el('form','wx-dialog');form.append(el('h2','',title));if(message)form.append(el('p','',message));let input;if(opt.input){input=el('input');input.type=opt.type||'text';input.value=opt.value||'';input.setAttribute('aria-label',title);form.append(input);}const error=el('p','wx-error');error.hidden=true;form.append(error);const buttons=el('div','wx-dialog-actions');buttons.append(btn(opt.cancel||'取消',null,hideModal));const accept=btn(confirm,null,null,opt.danger?'wx-danger':'');accept.type='submit';buttons.append(accept);form.append(buttons);form.onsubmit=async e=>{e.preventDefault();accept.disabled=true;try{await onConfirm(input?.value);if(modal.firstChild===form)hideModal();}catch(err){error.textContent=err.message||'操作失败，请重试';error.hidden=false;}finally{accept.disabled=false;}};showModal(form);}
 function sheet(title,items){const panel=el('section','wx-sheet');if(title)panel.append(el('p','',title));items.forEach(([name,fn])=>panel.append(btn(name,null,()=>{hideModal();fn();})));panel.append(btn('取消',null,hideModal));showModal(panel,'wx-sheet-modal');}
 function setVisual(kind){state.visual=kind;sheet(kind==='cover'?'更换相册封面':'更换头像',[['从相册选择',()=>$('wxMomentVisual').click()],['使用图片链接',()=>dialog('图片链接','','确定',async value=>{let url;try{url=new URL(value.trim());if(!['http:','https:'].includes(url.protocol))throw Error();}catch{throw Error('请输入有效的图片链接');}await loadImage(url.href);await saveVisual(url.href);},{input:true,type:'url',value:''})]]);}
 function loadImage(src){return new Promise((resolve,reject)=>{const img=new Image(),timer=setTimeout(()=>{img.onload=img.onerror=null;reject(Error('图片加载超时，请重试'));},20000);img.onload=()=>{clearTimeout(timer);resolve(img);};img.onerror=()=>{clearTimeout(timer);reject(Error('图片无法加载，请检查链接'));};img.src=src;});}
 async function saveVisual(src){const key=state.visual==='cover'?'momentBanner':'momentAvatar';const old=globalData[key];globalData[key]=src;try{await persistProfile();render();}catch(e){globalData[key]=old;throw e;}}
 async function fileData(file){if(!file.type.startsWith('image/'))throw Error('请选择图片文件');if(file.size>20*1024*1024)throw Error('请选择小于 20MB 的图片');return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('图片读取失败'));reader.readAsDataURL(file);});}
 $('wxMomentVisual').addEventListener('change',async event=>{const file=event.target.files?.[0];event.target.value='';if(!file)return;try{await saveVisual(await fileData(file));toast('已更新');}catch(e){toast(e.message);}});
 function editText(field){const key=field==='name'?'momentName':'momentBio';dialog(field==='name'?'修改昵称':'修改个性签名','','保存',async value=>{value=value.trim();if(field==='name'&&!value)throw Error('请填写昵称');const previous=globalData[key];globalData[key]=value;try{await persistProfile();render();}catch(e){globalData[key]=previous;throw e;}},{input:true,value:field==='name'?own().name:own().bio});}
 function userMenu(){sheet('',[['更换头像',()=>setVisual('avatar')],['我的相册',()=>openAlbum('me')],['朋友圈权限',permissionSettings],['联系人分组',()=>manageGroups()],['修改昵称',()=>editText('name')],['修改个性签名',()=>editText('bio')]]);}
 function openAlbum(target){state.page='feed';state.target=target;currentMomentFilter=target==='me'?'me':'all';state.comment=null;state.popover=null;render(false);}
 function bar(solid=false,title='朋友圈'){const n=el('header','wx-bar'+(solid?' wx-solid':''));n.id='wxMomentBar';n.append(btn('返回','back',()=>{if(state.page==='detail'){state.page='feed';state.post=null;render();}else if(state.target!=='all')openAlbum('all');else switchAppTab(0);}),el('h1','',title),btn(solid?'更多操作':'发表朋友圈',solid?'dots':'camera',()=>solid?morePost(state.post):publishMenu()));if(!solid)bindCamera(n.lastElementChild);
  host.append(n);return n;}
 function bindCamera(camera){
  let timer,held=false;
  const cancel=()=>clearTimeout(timer);
  camera.oncontextmenu=e=>e.preventDefault();
  camera.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return;
   cancel();held=false;
   timer=setTimeout(()=>{
    if(!camera.isConnected)return;
    held=true;openPublish();
   },500);
  };
  for(const event of ['pointerup','pointerleave','pointercancel'])camera.addEventListener(event,cancel);
  camera.addEventListener('click',e=>{if(held)e.stopImmediatePropagation()},true);
 }
 function cover(){const p=profile(state.target);const n=el('section','wx-cover');const c=btn('更换相册封面',null,()=>{if(state.target==='all'||state.target==='me')setVisual('cover');else viewImages([p.cover],0);},'wx-cover-image');const pic=image(p.cover);pic.id='momentBannerImg';c.replaceChildren(pic);n.append(c);const row=el('div','wx-cover-profile');const name=btn(p.name,null,()=>openAlbum(state.target==='all'?'me':state.target),'wx-cover-name');name.id='momentUserName';const av=btn('个人头像与相册',null,()=>{if(state.target==='all'||state.target==='me')userMenu();else openAlbum(state.target);});const img=image(p.avatar,'wx-profile-avatar');img.id='momentUserAvatar';av.replaceChildren(img);row.append(name,av);n.append(row);const bio=el('div','wx-signature',p.bio);bio.id='momentUserBio';n.append(bio);return n;}
 function postPhotos(item){const photos=pictures(item),grid=el('div','wx-photo-grid'+(photos.length===1?' single':photos.length===4?' four':''));photos.forEach((src,index)=>{const open=btn('查看朋友圈照片 '+(index+1),null,()=>viewImages(photos,index));const img=image(src);img.alt='朋友圈照片';img.loading='lazy';open.replaceChildren(img);grid.append(open);});return grid;}
 const expanded=new WeakSet();
 const folds=new ResizeObserver(entries=>{
  for(const {target} of entries){
   const link=target.nextElementSibling;
   if(!link||!target.isConnected)continue;
   link.hidden=target.classList.contains('collapsed')&&target.scrollHeight<=target.clientHeight+1;
  }
 });
 function prose(main,item,content){
  const text=el('div','wx-post-text',content);
  main.append(text);
  if(state.page==='detail')return;
  const more=btn('全文',null,()=>{
   if(expanded.has(item))expanded.delete(item);else expanded.add(item);
   update();
   if(!expanded.has(item)&&text.getBoundingClientRect().top<host.getBoundingClientRect().top)
    text.scrollIntoView({block:'start'});
  },'wx-expand');
  function update(){
   const open=expanded.has(item);
   text.classList.toggle('collapsed',!open);
   more.textContent=open?'收起':'全文';
   more.setAttribute('aria-label',more.textContent);
   more.setAttribute('aria-expanded',String(open));
  }
  update();more.hidden=!expanded.has(item);main.append(more);folds.observe(text);
 }
 function closeActions(){
  state.popover=null;
  host.querySelector('.wx-like-pop')?.remove();
  host.querySelector('.wx-dots[aria-expanded="true"]')?.setAttribute('aria-expanded','false');
 }
 function actions(item,meta,dots){
  const hide=state.popover===item;
  closeActions();
  if(hide)return;
  state.popover=item;
  dots.setAttribute('aria-expanded','true');
  const pop=el('div','wx-like-pop');
  const like=btn(item.isLiked?'取消赞':'赞','heart',()=>toggleLike(item));
  like.append(document.createTextNode(item.isLiked?'取消':'赞'));
  const comment=btn('评论','comment',()=>beginComment(item));
  comment.append(document.createTextNode('评论'));
  pop.append(like,comment);meta.append(pop);
 }
 function refreshPost(item){
  const old=[...host.querySelectorAll('.wx-post')].find(row=>row.dataset.momentId===String(item.id));
  if(!old)return;
  const text=old.querySelector('.wx-post-text');
  if(text)folds.unobserve(text);
  old.replaceWith(post(item));
 }
 function post(item){const who=author(item),row=el('article','wx-post');row.dataset.momentId=item.id;const av=btn('查看'+who.name+'的相册',null,()=>openAlbum(item.userId),'wx-post-avatar');av.replaceChildren(image(who.avatar,'wx-avatar'));row.append(av);const main=el('div','wx-post-main');main.append(btn(who.name,null,()=>openAlbum(item.userId),'wx-author'));const content=textOf(item.content);if(content)prose(main,item,content);if(pictures(item).length)main.append(postPhotos(item));if(item.location)main.append(btn(item.location,null,()=>toast(item.location),'wx-location'));
  const meta=el('div','wx-post-meta');const time=btn(item.localTime?item.localDate+' '+item.localTime:formatTimeAgo(item.id),null,()=>openDetail(item));time.style.cssText='color:#aaa;font-size:12px!important;min-height:22px';meta.append(time);if(item.userId==='me')meta.append(btn('删除',null,()=>removePost(item),'wx-delete-link'));if(item.userId==='me'&&item.visibility&&item.visibility!=='all')meta.append(btn(audienceLabel(item),null,()=>editAudience(item),'wx-delete-link'));const dots=btn('赞和评论',null,()=>actions(item,meta,dots),'wx-dots');
  dots.replaceChildren();dots.setAttribute('aria-expanded','false');meta.append(dots);
  main.append(meta);
  const names=Array.isArray(item.likedBy)?item.likedBy.map(v=>typeof v==='string'?v:v?.name).filter(Boolean):[];if(item.isLiked&&!names.includes(own().name))names.push(own().name);const comments=Array.isArray(item.comments)?item.comments:[];
  if(names.length||comments.length||Number(item.likes)>0){const social=el('div','wx-social');if(names.length||Number(item.likes)>0){const likes=el('div','wx-likes');likes.innerHTML=svg('heart');const unknown=Math.max(0,Number(item.likes||0)-names.length);likes.append(el('span','',names.join('，')+(unknown?`${names.length?'，':''}${unknown}人赞过`:'')));social.append(likes);}if(comments.length){const list=el('div','wx-comment-list');comments.forEach((comment,index)=>{const ownComment=comment.userId==='me'||(!comment.userId&&comment.name===own().name);const c=btn((ownComment?'管理评论：':'回复评论：')+(comment.name||'朋友'),null,()=>ownComment?commentMenu(item,index):beginComment(item,comment.name),'wx-comment-item');c.replaceChildren(el('strong','',comment.name||'朋友'));const value=String(comment.content||'');const reply=value.match(/^回复 ([^：]+)：([\s\S]*)$/);if(reply){c.append(document.createTextNode(' 回复 '),el('strong','',reply[1]),document.createTextNode('：'+reply[2]));}else c.append(document.createTextNode('：'+value));c.oncontextmenu=e=>{e.preventDefault();commentMenu(item,index);};list.append(c);});social.append(list);}main.append(social);}row.append(main);return row;
 }
 function albumRow(item){const row=el('article','wx-album-post');const date=item.localDate?new Date(item.localDate+'T12:00:00'):new Date(Number(item.id));const stamp=el('div','wx-album-date');stamp.append(el('b','',isNaN(date)?'':String(date.getDate())),el('small','',isNaN(date)?'':String(date.getMonth()+1)+'月'));row.append(stamp);if(pictures(item).length)row.append(postPhotos(item));const body=el('div','wx-album-copy');if(item.pinned)body.append(el('small','wx-pinned','置顶'));body.append(document.createTextNode(textOf(item.content)));if(pictures(item).length>1)body.append(el('small','',`共${pictures(item).length}张`));row.append(body);row.onclick=e=>{if(!e.target.closest('button'))openDetail(item);};row.tabIndex=0;row.setAttribute('role','button');row.setAttribute('aria-label','阅读朋友圈 '+textOf(item.content).slice(0,30));row.onkeydown=e=>{if(e.key==='Enter')openDetail(item);};return row;}
 function rows(){return window.PhoneVisit?.feed||MomentPolicy.sorted(momentList,state.target,globalData);}
 function render(preserve=true){const scroll=preserve?host.querySelector('.wx-scroll')?.scrollTop||0:0;folds.disconnect();state.popover=null;host.replaceChildren();if(state.page==='publish'){renderPublish();return;}if(state.page==='detail'){bar(true,'详情');const main=el('main','wx-scroll');if(state.post&&momentList.includes(state.post))main.append(post(state.post));else main.append(el('div','wx-empty','这条动态已删除'));host.append(main);main.scrollTop=scroll;if(state.comment)commentBar();return;}
  const nav=bar();const main=el('main','wx-scroll');main.append(cover());const feed=el('div','wx-feed');feed.id='momentFeedList';const data=rows();if(!data.length)feed.append(el('div','wx-empty','暂无朋友圈'));else data.forEach(item=>feed.append(state.target==='all'?post(item):albumRow(item)));main.append(feed);host.append(main);
  const syncBar=()=>nav.classList.toggle('scrolled',main.scrollTop>=main.firstElementChild.offsetHeight-nav.offsetHeight);
  main.onscroll=()=>{if(state.popover)closeActions();syncBar();};
  main.scrollTop=scroll;syncBar();
  if(state.comment)commentBar();
 }
 function openDetail(item){state.page='detail';state.post=item;state.popover=null;state.comment=null;render(false);}
 async function toggleLike(item){const before={liked:item.isLiked,likes:item.likes,likedBy:item.likedBy};item.isLiked=!item.isLiked;item.likes=Math.max(0,Number(item.likes||0)+(item.isLiked?1:-1));if(Array.isArray(item.likedBy)){item.likedBy=item.likedBy.filter(n=>(typeof n==='string'?n:n?.name)!==own().name);if(item.isLiked)item.likedBy.push(own().name);}closeActions();try{await persist();}catch{item.isLiked=before.liked;item.likes=before.likes;item.likedBy=before.likedBy;toast('保存失败，请重试');}refreshPost(item);}
 function removePost(item){dialog('删除这条朋友圈？','删除后无法恢复。','删除',async()=>{const index=momentList.indexOf(item);if(index<0)throw Error('这条动态已删除');momentList.splice(index,1);try{await persist();}catch(e){momentList.splice(index,0,item);throw e;}if(state.page==='detail'){state.page='feed';state.post=null;}render();},{danger:true});}
 function morePost(item){if(!item)return;const options=[['复制内容',async()=>{try{await navigator.clipboard.writeText(textOf(item.content));toast('已复制');}catch{toast('复制失败，请长按正文复制');}}]];if(item.userId==='me')options.push([item.pinned?'取消置顶':'置顶',()=>togglePin(item)],['修改可见范围',()=>editAudience(item)],['删除',()=>removePost(item)]);sheet('',options);}
 function viewImages(photos,index){const viewer=el('div','wx-viewer');const img=image(photos[index]);img.alt='朋友圈大图';const count=el('span','wx-viewer-count',`${index+1} / ${photos.length}`);const show=delta=>{index=(index+delta+photos.length)%photos.length;img.src=safe(photos[index]);count.textContent=`${index+1} / ${photos.length}`;};viewer.append(img,count);if(photos.length>1)viewer.append(btn('上一张','back',()=>show(-1),'prev'),btn('下一张','chevron',()=>show(1),'next'));viewer.onclick=e=>{if(!e.target.closest('button'))hideModal();};let x,suppressUntil=0;const originalClick=viewer.onclick;viewer.onclick=e=>{if(Date.now()<suppressUntil)return;originalClick(e);};viewer.onpointerdown=e=>x=e.clientX;viewer.onpointerup=e=>{if(x!=null&&Math.abs(e.clientX-x)>45){show(e.clientX<x?1:-1);suppressUntil=Date.now()+350;e.stopPropagation();}x=null;};showModal(viewer);}
 function publishMenu(){sheet('',[['拍摄',()=>{openPublish();$('wxMomentFiles').setAttribute('capture','environment');$('wxMomentFiles').click();}],['从相册选择',()=>{openPublish();$('wxMomentFiles').removeAttribute('capture');$('wxMomentFiles').click();}],['发表文字',openPublish],['角色发布设置',()=>{
  const roles=chatList.filter(c=>!c.isGroup);
  if(!roles.length)return toast('请先添加角色');
  sheet('选择角色',roles.map(c=>[c.name,()=>window.MoodLife.open(c)]));
 }]]);}
 function openPublish(){state.page='publish';state.text='';state.photos=[];state.location='';state.audience='all';state.audienceIds=[];state.pending=0;++state.session;state.comment=null;state.popover=null;render(false);}
 function leavePublish(){const leave=()=>{++state.session;state.page='feed';render(false);};if(state.text.trim()||state.photos.length)dialog('保留此次编辑？','退出后可放弃本次编辑。','不保留',leave,{cancel:'继续编辑'});else leave();}
 function renderPublish(){const page=el('section','wx-compose');page.id='momentPublishModal';const bar=el('header','wx-compose-header');bar.append(btn('取消',null,leavePublish));const publish=btn('发表',null,publishPost,'wx-publish-button');publish.id='wxPublishButton';publish.disabled=state.pending>0||(!state.text.trim()&&!state.photos.length);bar.append(publish);page.append(bar);const main=el('main','wx-compose-scroll');const input=el('textarea');input.id='mpInputText';input.placeholder='这一刻的想法…';input.setAttribute('aria-label','朋友圈正文');input.value=state.text;input.oninput=()=>{state.text=input.value;publish.disabled=state.pending>0||(!state.text.trim()&&!state.photos.length);};main.append(input);const grid=el('div','wx-compose-grid');grid.id='wxComposePhotos';main.append(grid);
  const location=btn('所在位置','pin',()=>dialog('所在位置','','完成',value=>{state.location=value.trim();render();},{input:true,value:state.location}),'wx-compose-row');location.append(el('span','','所在位置'),el('small','',state.location),el('span','', '›'));main.append(location);
  const visibility=btn('谁可以看','person',()=>audiencePicker({visibility:state.audience,audienceIds:state.audienceIds},async value=>{state.audience=value.visibility;state.audienceIds=value.audienceIds;render();}),'wx-compose-row');visibility.append(el('span','','谁可以看'),el('small','',audienceLabel({visibility:state.audience})),el('span','','›'));main.append(visibility);page.append(main);host.append(page);renderPhotos();}
 function renderPhotos(){const grid=$('wxComposePhotos');if(!grid)return;grid.replaceChildren();state.photos.forEach((src,index)=>{const node=el('div','wx-compose-photo');node.append(image(src),btn('移除第'+(index+1)+'张照片',null,()=>{state.photos.splice(index,1);renderPhotos();updatePublish();}));node.lastChild.textContent='×';grid.append(node);});if(state.photos.length<9)grid.append(btn('添加图片','plus',()=>{$('wxMomentFiles').removeAttribute('capture');$('wxMomentFiles').click();},'wx-compose-add'));}
 function updatePublish(){const button=$('wxPublishButton');if(button)button.disabled=state.pending>0||(!state.text.trim()&&!state.photos.length);}
 $('wxMomentFiles').addEventListener('change',async event=>{const files=[...event.target.files],session=state.session;event.target.value='';state.pending++;updatePublish();if(files.length>9-state.photos.length)toast('最多选择 9 张图片');for(const file of files.slice(0,9-state.photos.length)){try{const src=await fileData(file);if(state.page==='publish'&&state.session===session&&state.photos.length<9)state.photos.push(src);}catch(e){toast(e.message);}}if(state.session===session){state.pending=Math.max(0,state.pending-1);renderPhotos();updatePublish();}});
 let publishing=false;
 async function publishPost(){if(publishing||state.pending)return;if(!state.text.trim()&&!state.photos.length)return;publishing=true;$('wxPublishButton').disabled=true;const p=own(),item={id:Date.now(),userId:'me',userName:p.name,userAvatar:p.avatar,handle:globalData.momentHandle||globalData.handle||'@me',time:'刚刚',content:state.text.trim(),images:[...state.photos],location:state.location,visibility:state.audience,audienceIds:[...state.audienceIds],likes:0,isLiked:false,comments:[]};momentList.unshift(item);try{await persist();++state.session;state.page='feed';state.target='all';render(false);if(item.visibility!=='private'&&typeof triggerAllAiCommentsOnUserPost==='function')triggerAllAiCommentsOnUserPost(item);}catch{momentList.splice(momentList.indexOf(item),1);toast('发表失败，内容仍保留，请重试');updatePublish();}finally{publishing=false;}}
 function beginComment(item,name=null){
  closeActions();
  const draft=state.comment?.item===item?state.comment.text:'';
  state.comment={item,name,text:draft};
  host.querySelector('.wx-comment-bar')?.remove();commentBar();
  $('wxCommentText').focus({preventScroll:true});
  const row=[...host.querySelectorAll('.wx-post')].find(n=>n.dataset.momentId===String(item.id));
  if(row)row.querySelector('.wx-post-meta').scrollIntoView({block:'nearest'});
 }
 function commentBar(){const box=el('form','wx-comment-bar');const input=el('textarea');input.id='wxCommentText';input.rows=1;input.placeholder=state.comment.name?'回复 '+state.comment.name+'：':'评论';input.setAttribute('aria-label','朋友圈评论');input.value=state.comment.text;input.oninput=()=>{state.comment.text=input.value;input.style.height='auto';input.style.height=input.scrollHeight+2+'px';send.disabled=!input.value.trim();};box.append(input);const emoji=btn('表情','smile',()=>sheet('表情',['😊','❤️','🥰','👍','🌹','🎉'].map(symbol=>[symbol,()=>{input.value+=symbol;state.comment.text=input.value;send.disabled=false;input.focus();}])));box.append(emoji);const send=btn('发送',null,null,'wx-comment-send');send.type='submit';send.disabled=!input.value.trim();box.append(send);box.onsubmit=async e=>{e.preventDefault();const current=state.comment,text=input.value.trim();if(!text)return;send.disabled=true;await sendComment(current.item,current.name,text);};host.append(box);}
 async function sendComment(item,name,text){if(!momentList.includes(item)){toast('这条动态已删除');state.comment=null;render();return;}const comment={name:own().name,content:name?'回复 '+name+'：'+text:text,userId:'me'};if(!item.comments)item.comments=[];item.comments.push(comment);try{const editing=state.comment;await persist();if(state.comment===editing){state.comment=null;host.querySelector('.wx-comment-bar')?.remove();}refreshPost(item);if(item.visibility!=='private'){const target=name?chatList.find(c=>c.name===name||c.realName===name):item.userId!=='me'?chatList.find(c=>String(c.id)===String(item.userId)||c.name===item.userName):null;if(target&&Math.random()<.75)setTimeout(()=>triggerAiCommentReply(target,item,text).catch(console.error),3000+Math.random()*4000);}}catch{item.comments.splice(item.comments.indexOf(comment),1);toast('评论保存失败，请重试');const button=host.querySelector('.wx-comment-send');if(button)button.disabled=false;}}
 function commentMenu(item,index){const comment=item.comments?.[index];if(!comment)return;const ownComment=comment.userId==='me'||(!comment.userId&&comment.name===own().name);const options=[['复制',async()=>{try{await navigator.clipboard.writeText(comment.content);toast('已复制');}catch{toast('复制失败');}}]];if(!ownComment)options.push(['回复',()=>beginComment(item,comment.name)]);if(ownComment||item.userId==='me')options.push(['删除',()=>dialog('删除这条评论？','','删除',async()=>{const removed=item.comments.splice(index,1);try{await persist();}catch(e){item.comments.splice(index,0,...removed);throw e;}render();},{danger:true})]);sheet('',options);}

 function audienceLabel(item){return ({all:'公开',private:'私密',include:'部分可见',exclude:'不给谁看'})[item.visibility]||'公开';}
 function contacts(){return chatList.filter(c=>c.id!=null&&!c.isGroup);}
 function pickerPage(title){const panel=el('section','wx-picker');const head=el('header','wx-picker-head');head.append(btn('取消',null,hideModal),el('h2','',title));const done=btn('完成',null,null,'wx-green-button');head.append(done);const body=el('main','wx-picker-body');panel.append(head,body);return{panel,body,done};}
 function contactPicker(title,initial,onSave){
  const {panel,body,done}=pickerPage(title),selected=new Set((initial||[]).map(String));
  const search=el('input','wx-contact-search');search.placeholder='搜索';search.setAttribute('aria-label','搜索联系人');body.append(search);
  const groups=el('div','wx-group-shortcuts');(globalData.momentGroups||[]).forEach(group=>groups.append(btn(group.name,null,()=>{const members=(group.ids||[]).map(String),all=members.every(id=>selected.has(id));members.forEach(id=>all?selected.delete(id):selected.add(id));draw();})));body.append(groups);
  const list=el('div');body.append(list);
  function draw(){list.replaceChildren();const data=contacts().filter(c=>(c.name||'').toLowerCase().includes(search.value.toLowerCase()));if(!data.length)list.append(el('p','wx-picker-note','暂无联系人'));data.forEach(c=>{const row=el('label','wx-contact-row'),check=el('input');check.type='checkbox';check.checked=selected.has(String(c.id));check.setAttribute('aria-label',c.name||'朋友');check.onchange=()=>check.checked?selected.add(String(c.id)):selected.delete(String(c.id));row.append(image(c.avatar,'wx-avatar'),el('span','',c.name||'朋友'),check);list.append(row);});}
  search.oninput=draw;done.onclick=async()=>{done.disabled=true;try{await onSave([...selected]);}catch(e){toast(e.message||'保存失败');}finally{done.disabled=false;}};draw();showModal(panel,'wx-picker-modal');
 }
 function audiencePicker(initial,onSave){
  const {panel,body,done}=pickerPage('谁可以看');let mode=initial.visibility||'all',selected=[...(initial.audienceIds||[])];
  const modes=[['all','公开','所有朋友可见'],['private','私密','仅自己可见'],['include','部分可见','选中的朋友可见'],['exclude','不给谁看','选中的朋友不可见']];
  const draw=()=>{body.replaceChildren();modes.forEach(([key,name,note])=>{const row=btn(name,null,()=>{mode=key;if(key==='include'||key==='exclude')contactPicker(name,selected,async ids=>{selected=ids;draw();showModal(panel,'wx-picker-modal');});else draw();},'wx-audience-option');row.setAttribute('aria-pressed',String(mode===key));const text=el('span');text.append(el('b','',name),el('small','',note));row.replaceChildren(text,el('span','wx-selected',mode===key?'✓':''));body.append(row);});if(selected.length&&(mode==='include'||mode==='exclude'))body.append(el('p','wx-picker-note','已选择 '+selected.length+' 位朋友'));};
  done.onclick=async()=>{if((mode==='include'||mode==='exclude')&&!selected.length){toast('请选择至少一位朋友');return;}done.disabled=true;try{await onSave({visibility:mode,audienceIds:mode==='include'||mode==='exclude'?selected:[]});hideModal();}catch(e){toast('保存失败，请重试');}finally{done.disabled=false;}};draw();showModal(panel,'wx-picker-modal');
 }
 function editAudience(item){audiencePicker(item,async value=>{const old={visibility:item.visibility,audienceIds:item.audienceIds};Object.assign(item,value);try{await persist();render();}catch(e){Object.assign(item,old);throw e;}});}
 async function togglePin(item){const old={pinned:item.pinned,pinnedAt:item.pinnedAt};item.pinned=!item.pinned;item.pinnedAt=item.pinned?Date.now():0;try{await persist();render();toast(item.pinned?'已在个人相册中置顶':'已取消置顶');}catch{Object.assign(item,old);toast('保存失败，请重试');}}
 async function savePreference(key,value){const old=globalData[key];globalData[key]=value;try{await saveData();}catch(e){globalData[key]=old;throw e;}}
 function manageGroups(){const {panel,body,done}=pickerPage('联系人分组');done.textContent='新建';done.setAttribute('aria-label','新建分组');done.onclick=()=>dialog('新建分组','','下一步',name=>{if(!name?.trim())throw Error('请填写分组名称');contactPicker('选择分组成员',[],async ids=>{const groups=[...(globalData.momentGroups||[]),{id:Date.now().toString(),name:name.trim(),ids}];await savePreference('momentGroups',groups);manageGroups();});},{input:true});const groups=globalData.momentGroups||[];if(!groups.length)body.append(el('p','wx-picker-note','暂无分组，点击右上角新建'));groups.forEach(group=>{const row=el('div','wx-group-row');row.append(btn(group.name+'（'+(group.ids||[]).length+'）',null,()=>contactPicker('编辑分组成员',group.ids,async ids=>{await savePreference('momentGroups',groups.map(g=>g.id===group.id?{...g,ids}:g));manageGroups();})),btn('管理 '+group.name,null,()=>sheet(group.name,[['重命名',()=>dialog('分组名称','','保存',async name=>{if(!name?.trim())throw Error('请填写分组名称');await savePreference('momentGroups',groups.map(g=>g.id===group.id?{...g,name:name.trim()}:g));manageGroups();},{input:true,value:group.name})],['删除分组',()=>dialog('删除分组？','已发表动态的可见范围不会改变。','删除',async()=>{await savePreference('momentGroups',groups.filter(g=>g.id!==group.id));manageGroups();},{danger:true})]])));body.append(row);});showModal(panel,'wx-picker-modal');}
 function permissionSettings(){sheet('朋友圈权限',[
  ['不让他（她）看',()=>contactPicker('不让他（她）看',globalData.momentBlockedIds,async ids=>{await savePreference('momentBlockedIds',ids);hideModal();render();})],
  ['不看他（她）',()=>contactPicker('不看他（她）',globalData.momentMutedIds,async ids=>{await savePreference('momentMutedIds',ids);hideModal();render();})],
  ['允许朋友查看朋友圈的范围',()=>sheet('允许朋友查看朋友圈的范围',[[0,'全部'],[3,'最近三天'],[30,'最近一个月'],[180,'最近半年']].map(([days,label])=>[label+(Number(globalData.momentVisibleDays||0)===days?' ✓':''),async()=>{try{await savePreference('momentVisibleDays',days);toast('已保存');}catch{toast('保存失败');}}]))],
  ['联系人分组',manageGroups]
 ]);}
 function aiPrompt(chat){const posts=momentList.filter(m=>String(m.userId)===String(chat.id)).slice(0,15).map(m=>({id:m.id,content:textOf(m.content).slice(0,100),pinned:!!m.pinned}));return '\n【个人朋友圈置顶决策】\n你可以依据人设和心情自主决定，不必每次操作。只管理你自己的动态。发布 POST 时可添加 "pinned":true 或 false。也可以返回 {"action":"PIN","targetId":自己的动态ID} 或 {"action":"UNPIN","targetId":自己的动态ID}；不操作用 NONE。置顶只影响个人相册，不改变朋友圈时间顺序。你自己的动态：'+JSON.stringify(posts);}
 async function applyAiDecision(chat,result,newItem){
  if(newItem){if(String(newItem.userId)!==String(chat.id))return false;newItem.pinned=result.pinned===true;newItem.pinnedAt=newItem.pinned?Date.now():0;return true;}
  if(!['PIN','UNPIN'].includes(result.action))return false;const item=find(result.targetId);if(!item||String(item.userId)!==String(chat.id))return false;
  const old={pinned:item.pinned,pinnedAt:item.pinnedAt};item.pinned=result.action==='PIN';item.pinnedAt=item.pinned?Date.now():0;try{await persist();render();return true;}catch(e){Object.assign(item,old);throw e;}
 }

 window.initMoments=()=>{momentList=Array.isArray(globalData.moments)?globalData.moments:[];render();};
 window.syncMomentProfile=()=>{if(state.page!=='publish')render();};
 window.renderMomentFeed=()=>{if(state.page!=='publish')render();};
 window.openMomentPublish=openPublish;window.closeMomentPublish=leavePublish;window.confirmPublishMoment=publishPost;
 window.toggleMomentLike=id=>{const item=find(id);if(item)return toggleLike(item);};window.deleteMoment=id=>{const item=find(id);if(item)removePost(item);};
 window.handleUserComment=(id,name,event)=>{event?.stopPropagation();const item=find(id);if(item)beginComment(item,name);};
 window.deleteComment=(id,index,event)=>{event?.stopPropagation();const item=find(id);if(item)commentMenu(item,index);};
 window.changeMomentVisual=type=>setVisual(type==='avatar'?'avatar':'cover');window.editMomentText=editText;
 window.switchMomentTab=type=>openAlbum(type==='me'?'me':'all');
 const switchTab=window.switchAppTab;window.switchAppTab=index=>{switchTab(index);if(Number(index)===2){state.page='feed';state.target='all';state.comment=null;state.popover=null;render(false);}};
 // Every existing character interaction path can consult visibility before including a post.
 window.WechatMoments={canSee:(item,chat)=>canReadMoment(item,chat),refresh:()=>render(),applyAiDecision,aiPrompt};
 modal.addEventListener('click',event=>{event.stopPropagation();if(event.target===modal)hideModal();});
 host.addEventListener('click',event=>{if(state.popover&&!event.target.closest('.wx-like-pop,.wx-dots'))closeActions();
  if(state.comment&&!state.comment.text&&!event.target.closest('.wx-comment-bar')){
   state.comment=null;host.querySelector('.wx-comment-bar')?.remove();
  }});
 document.addEventListener('keydown',event=>{if(!$('view-moments').classList.contains('active'))return;if(event.key==='Escape'){event.stopImmediatePropagation();if(!modal.hidden)hideModal();else if(state.page==='publish')leavePublish();else if(state.popover)closeActions();else if(state.comment){state.comment=null;host.querySelector('.wx-comment-bar')?.remove();}else if(state.page==='detail'){state.page='feed';render();}else if(state.target!=='all')openAlbum('all');else switchAppTab(0);}if(event.key==='Tab'&&!modal.hidden){const nodes=[...modal.querySelectorAll('input,button')].filter(n=>!n.disabled&&n.getClientRects().length);if(event.shiftKey&&document.activeElement===nodes[0]){event.preventDefault();nodes.at(-1)?.focus();}else if(!event.shiftKey&&document.activeElement===nodes.at(-1)){event.preventDefault();nodes[0]?.focus();}}},true);
})();
