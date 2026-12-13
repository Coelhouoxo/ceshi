// The main database commits last. Until then the journal can undo external writes.
const Archive = (() => {
  'use strict';
  const tables = ['globalSettings','chats','apiConfig','playlist','posts','userMasks'];
  const keys = ['miu.locale','miu_wallet_data','avatarImg','miu-home-layout-v4','miu-home-todos','miu-home-text-v1',
    'else_library_v2','else_reading_v2','else_creation_v2','else_genres_v1','ai_sim_saves',
    'miu.mcp.v1','miu.mcp.sessions.v1','miu.mcp.api.v1','miu.mcp.activity.v2','miu.mcp.preferences.v2',
    'miu.mcp.credentials.v1','ai_sim_url','ai_sim_model','ai_sim_api_override','ai_sim_key','ai_sim_system_prompt'];
  const isText=k=>k==='miu.locale'||k==='avatarImg'||(k.startsWith('ai_sim_')&&k!=='ai_sim_saves');
  const isLocal=k=>keys.includes(k)||k.startsWith('ceshi.heartVoice.ui.');
  const exclusive=fn=>navigator.locks?navigator.locks.request('miu.storage.recovery',fn):fn();
  // Keep the desktop visible while preventing edits before hydration.
  const desktop=document.getElementById?.('phoneFrame');
  if(desktop) desktop.inert=true;
  const forumKey = k => /^(forum|mono|xForum:)/.test(k);
  const owner = 'miu.save.owner', tab = crypto.randomUUID();
  const journal = 'archive.pending', prefix = 'archive.snapshot.';
  let active = false, failed = false, busy = false, unlock;
  const ready = new Promise(resolve => unlock = resolve);
  const raw = window.localforage;
  const owns = () => !failed && localStorage.getItem(owner) === tab;
  const writable = () => active && owns() && !busy;
  function check(ok, msg='存档暂时不可写，请刷新页面') { if (!ok) throw Error(msg); }
  function warn(msg,e) {
    console.error(msg,e);
    const el = document.createElement('button');
    el.style.cssText='position:fixed;inset:8% 5% auto;z-index:2147483647;background:#99272b;color:white;border:none;border-radius:14px;padding:16px';
    el.textContent=msg+'（点此关闭）';
    el.onclick=()=>el.remove();
    document.body.append(el);
  }
  function block(msg,e) {
    if (failed) return;
    failed=true;
    console.error(msg,e);
    const dialog=document.createElement('dialog');
    dialog.style.cssText='padding:26px;border:0;border-radius:22px;max-width:80vw';
    dialog.textContent=msg;
    const btn=document.createElement('button');
    btn.textContent='重新加载'; btn.onclick=()=>location.reload();
    dialog.append(document.createElement('br'),btn);
    dialog.oncancel=e=>e.preventDefault();
    document.body.append(dialog); dialog.showModal();
  }
  function stale() {
    if (!owns()) block('另一个页面已接管存档。请在新页面继续，或重新加载此页。');
  }
  addEventListener('storage',e=>{if(e.key===owner || e.key===null) stale()});
  addEventListener('pageshow',e=>{if(e.persisted) stale()});
  // Never let a missing vendor script switch X to another database.
  window.localforage = Object.fromEntries(['getItem','setItem','removeItem','keys','clear'].map(method=>[method,async (...args)=>{
    await ready;
    check(writable());
    return raw[method](...args);
  }]));
  function attach(database) {
    database.use({stack:'dbcore',name:'SaveOwner',create:core=>({...core,table(name){
      const t=core.table(name);
      return {...t,mutate(req){
        check(owns() && (writable() || Dexie.currentTransaction?.archiveWrite));
        return t.mutate(req);
      }};
    }})});
  }
  function write(fn) {
    return db.transaction('rw',tables.map(t=>db.table(t)),async ()=>{
      Dexie.currentTransaction.archiveWrite=true;
      return fn();
    });
  }
  async function oldX() {
    return new Promise((resolve,reject)=>{
      const r=indexedDB.open('ForumApp-v1');
      r.onupgradeneeded=()=>{ r.transaction.abort(); resolve({}); };
      r.onerror=()=>reject(r.error);
      r.onsuccess=()=>{
        const d=r.result;
        if(!d.objectStoreNames.contains('kv')) {d.close();resolve({});return}
        const tx=d.transaction('kv'), store=tx.objectStore('kv'), ks=store.getAllKeys(), vs=store.getAll();
        tx.oncomplete=()=>resolve(Object.fromEntries(ks.result.map((k,i)=>[k,vs.result[i]]).filter(([k])=>forumKey(k))));
        tx.onabort=()=>reject(tx.error);
        d.close();
      };
    });
  }
  function start(){return exclusive(initialize)}
  async function initialize() {
    localStorage.setItem(owner,tab);
    check(raw,'缺少本地存储组件');
    await raw.setDriver(raw.INDEXEDDB);
    await raw.ready();
    const pending=await db.globalSettings.get(journal);
    if(pending) {
      await rollback(pending);
      location.reload();
      return new Promise(()=>{});
    }
    if(!await raw.getItem('miuMigratedV1')){
      const old=await oldX();
      for(const [key,value] of Object.entries(old)){
        check(owns());
        const current=await raw.getItem(key);
        if(current==null || (Array.isArray(current)&&!current.length&&Array.isArray(value)))
          await raw.setItem(key,value);
      }
      await raw.setItem('miuMigratedV1',true);
    }
  }
  function loaded(){
    check(owns());active=true;
    if(desktop) desktop.inert=false;
    unlock();
    setTimeout(()=>daily().catch(e=>warn('自动快照未完成，请手动导出备份。',e)),1800);
  }
  async function capture(){
    check(owns());
    const data=await db.transaction('r',tables.map(t=>db.table(t)),async ()=>{
      const result={};
      for(const t of tables) result[t]=t==='globalSettings'
        ? (await db.globalSettings.bulkGet(['main','music-app-v1'])).filter(Boolean)
        : await db.table(t).toArray();
      return result;
    });
    const forum={};
    for(const key of (await raw.keys()).filter(forumKey)) forum[key]=await raw.getItem(key);
    const local=Object.fromEntries(Object.keys(localStorage).filter(isLocal).map(k=>[k,localStorage.getItem(k)]).filter(([,v])=>v!=null));
    return {format:'miu4',data,forum,local};
  }
  async function ids(){
    return db.globalSettings.where('id').startsWith(prefix).reverse().primaryKeys();
  }
  async function snapshot(value,reason){
    const id=prefix+Date.now();
    await db.globalSettings.put({id,value,reason});
    await db.globalSettings.bulkDelete((await ids()).slice(3));
    return id;
  }
  async function daily(){
    if(!writable())return;
    const last=(await ids())[0];
    if(last && Date.now()-Number(last.slice(prefix.length))<86400000)return;
    const estimate=await navigator.storage?.estimate?.();
    if(estimate && estimate.usage*2>estimate.quota*.85)throw Error('空间不足');
    const value=await capture();
    if(writable() && (value.data.chats.length || value.data.globalSettings.some(r=>r.id==='main') || Object.keys(value.forum).length))
      await write(()=>snapshot(value,'每日快照'));
  }
  const plain=v=>v && typeof v==='object' && Object.getPrototypeOf(v)===Object.prototype;
  // Keep existing values and the multiplicity of identical, unkeyed messages.
  function merge(a,b){
    if(a==null)return b;
    if(Array.isArray(a)&&Array.isArray(b)){
      const out=a.slice(), slots=new Map();
      const key=v=>v?.id!=null?'id:'+JSON.stringify(v.id):'v:'+JSON.stringify(v);
      a.forEach((v,i)=>{const k=key(v);if(!slots.has(k))slots.set(k,[]);slots.get(k).push(i)});
      for(const v of b){
        const i=slots.get(key(v))?.shift();
        if(i===undefined)out.push(v);
        else if(v?.id!=null)out[i]=merge(a[i],v);
      }
      return out;
    }
    if(plain(a)&&plain(b)){
      const out={...a};
      for(const [k,v] of Object.entries(b)){
        check(!['__proto__','constructor','prototype'].includes(k),'异常字段');
        out[k]=merge(a[k],v);
      }
      return out;
    }
    return a;
  }
  function normalize(x){
    check(plain(x),'无效备份');
    if(x.format==='miu4')return x;
    check(!x.format,'不支持此备份格式');
    const data={},forum={},local={};
    for(const t of tables)if(t!=='globalSettings'&&x[t]!=null)data[t]=x[t];
    if(plain(x.settings)&&Object.keys(x.settings).length)data.globalSettings=[{...x.settings,id:'main'}];
    for(const [k,name] of Object.entries({settings:'forumSettings',posts:'forumPosts',presets:'forumPresets',dms:'forumDirectMessages'}))
      if(x.forum?.[k]!=null)forum[name]=x.forum[k];
    if(x.wallet)local.miu_wallet_data=JSON.stringify(x.wallet);
    if(x.localAvatar)local.avatarImg=x.localAvatar;
    return {data,forum,local,galleries:x.galleries};
  }
  function validate(x) {
    check(plain(x.data)&&plain(x.forum)&&plain(x.local),'备份结构错误');
    if(x.galleries!=null)check(Array.isArray(x.galleries)&&x.galleries.every(g=>plain(g)&&Array.isArray(g.gallery)&&g.chatId!=null),'相册格式错误');
    for(const [t,rows] of Object.entries(x.data)){
      check(tables.includes(t)&&Array.isArray(rows),'未知数据表');
      const seen=new Set();
      for(const row of rows){
        check(plain(row)&&['number','string'].includes(typeof row.id)&&!seen.has(row.id),'记录缺少编号或重复');
        seen.add(row.id);
        if(t==='globalSettings')check(['main','music-app-v1'].includes(row.id),'未知设置');
        if(t==='chats')check(Array.isArray(row.messages),'聊天记录格式异常');
      }
    }
    for(const k of Object.keys(x.forum))check(forumKey(k),'未知论坛字段');
    for(const k of ['forumPosts','forumPresets','forumDirectMessages'])
      if(k in x.forum)check(Array.isArray(x.forum[k]),'论坛记录格式错误');
    if('forumSettings' in x.forum)check(plain(x.forum.forumSettings),'论坛设置格式错误');
    for(const [k,v] of Object.entries(x.local)){
      check(isLocal(k)&&typeof v==='string','未知本机设置');
      if(!isText(k)) JSON.parse(v);
    }
    check(Object.keys(x.data).length+Object.keys(x.forum).length+Object.keys(x.local).length||x.galleries?.length,'未找到可恢复的内容');
  }
  async function external(x,undo=false){
    for(const [k,v] of Object.entries(x.local)){
      check(owns());
      if(undo && v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);
    }
    for(const [k,v] of Object.entries(x.forum)){
      check(owns());
      if(undo && v===null)await raw.removeItem(k);else await raw.setItem(k,v);
    }
  }
  async function rollback(p){
    await external(p,true);
    await write(()=>db.globalSettings.delete(journal));
  }
  async function restore(input){
    const x=normalize(input);validate(x);
    if(window.StorageUI)return StorageUI.preview(x,(part,mode)=>{validate(part);return exclusive(()=>apply(part,mode))});
    const mode=prompt('仅恢复可信备份，恢复前会保存本机快照。输入 1 合并（保留本机冲突项），2 用备份替换同编号记录和对应设置。取消则退出。','1');
    if(!['1','2'].includes(mode))return;
    return exclusive(()=>apply(x,mode));
  }
  async function apply(x,mode){
    check(writable());busy=true;
    let pending;
    try{
      const before=await capture();
      for(const g of x.galleries||[]){
        check(Array.isArray(g.gallery),'相册格式错误');
        const c=before.data.chats.find(c=>c.id===g.chatId);
        check(c,'缺少对应角色，请先导入聊天分卷');
        const existing=x.data.chats?.find(row=>row.id===c.id);
        if(existing)existing.gallery=g.gallery;
        else (x.data.chats??=[]).push({...c,gallery:g.gallery});
      }
      for(const [t,rows] of Object.entries(x.data)){
        const current=new Map(before.data[t].map(r=>[r.id,r]));
        x.data[t]=rows.map(r=>{
          const old=current.get(r.id);
          if(!old)return r;
          if(mode==='1')return merge(old,r);
          return {...old,...r};
        });
      }
      if(mode==='1'){
        // Balances and their ledger, and layouts with position indices, must stay together.
        const atomic=['miu_wallet_data','miu-home-layout-v4','miu-home-todos'];
        for(const k of atomic)if(before.local[k]!=null)delete x.local[k];
        for(const k of Object.keys(x.forum))x.forum[k]=merge(before.forum[k],x.forum[k]);
        for(const k of Object.keys(x.local)){
          if(before.local[k]==null)continue;
          x.local[k]=isText(k)?before.local[k]:JSON.stringify(merge(JSON.parse(before.local[k]),JSON.parse(x.local[k])));
        }
      }
      const prior=(part)=>Object.fromEntries(Object.keys(x[part]).map(k=>[k,before[part][k]??null]));
      const undo={id:journal,forum:prior('forum'),local:prior('local')};
      await write(async()=>{await snapshot(before,'恢复前');await db.globalSettings.put(undo)});
      pending=undo;
      await external(x);
      await write(async()=>{
        for(const [t,rows] of Object.entries(x.data))if(rows.length)await db.table(t).bulkPut(rows);
        await db.globalSettings.delete(journal);
      });
      pending=null;
      location.reload();
    }catch(e){
      if(pending)try{await rollback(pending)}catch(err){block('恢复中断，请释放设备空间后重新加载，勿清除网站数据。',err)}
      busy=false;throw e;
    }
  }
  const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  function b64(buf){
    const a=new Uint8Array(buf),parts=[];
    for(let i=0;i<a.length;i+=24576)parts.push(btoa(String.fromCharCode(...a.subarray(i,i+24576))));
    return parts.join('');
  }
  async function pack(v){
    if(v instanceof Blob)return {__miuBlob:b64(await v.arrayBuffer()),type:v.type,name:v.name,modified:v.lastModified};
    if(Array.isArray(v)||plain(v)){
      const out=Array.isArray(v)?[]:Object.create(null);
      for(const [k,value] of Object.entries(v))out[k]=await pack(value);
      return out;
    }
    return v;
  }
  function revive(k,v){
    check(!['__proto__','constructor','prototype'].includes(k),'非法备份字段');
    if(typeof v?.__miuBlob==='string'){
      const a=[bytes(v.__miuBlob)];
      return v.name==null?new Blob(a,{type:v.type}):new File(a,v.name,{type:v.type,lastModified:v.modified});
    }
    return v;
  }
  function password(create){
    if(window.StorageUI)return StorageUI.password(create);
    return new Promise((resolve,reject)=>{
      const d=document.createElement('dialog');
      d.style.cssText='width:min(82vw,360px);padding:22px;border:none;border-radius:20px;color:#171719;background:white';
      d.innerHTML='<form method="dialog"><strong></strong><p>包含私信、账号配置和密钥。请保管密码，遗失后无法解密。</p><input type="password" required autocomplete="off" placeholder="备份密码" style="width:100%;padding:10px"><br><br><button formnovalidate value="cancel" type="button">取消</button>　<button value="ok">确定</button></form>';
      d.querySelector('strong').textContent=create?'设置备份密码（至少 8 位）':'解密备份';
      const input=d.querySelector('input');
      if(create){
        input.minLength=8;
        const repeat=input.cloneNode(); repeat.placeholder='再次输入密码'; input.after(repeat);
        d.querySelector('form').onsubmit=e=>{if(input.value!==repeat.value){e.preventDefault();alert('两次密码不一致')}};
      }
      d.querySelector('button').onclick=()=>d.close();
      d.onclose=()=>{d.remove();if(d.returnValue==='ok')resolve(input.value);else reject(Error('已取消备份操作'))};
      document.body.append(d);d.showModal();
    });
  }
  async function derive(pass,salt){
    const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']);
    return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},key,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  }
  async function transform(body,compress,limit=0){
    const stream=new Blob([body]).stream().pipeThrough(compress?new CompressionStream('gzip'):new DecompressionStream('gzip'));
    const reader=stream.getReader(),chunks=[];
    let size=0;
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      size+=value.length;
      if(!compress&&size>limit){await reader.cancel();throw Error('备份解压长度异常')}
      chunks.push(value);
    }
    if(!compress)check(size===limit,'备份长度不匹配');
    return new Blob(chunks).arrayBuffer();
  }
  async function seal(data,pass,compress=false){
    const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
    const body=new TextEncoder().encode(JSON.stringify(await pack(data)));
    const compact=compress&&typeof CompressionStream==='function'&&typeof DecompressionStream==='function';
    if(compact)check(body.length<=536870912,'数据较大，请分项导出');
    const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},await derive(pass,salt),compact?await transform(body,true):body);
    if(compact)return {format:'miu5-locked',size:body.length,salt:b64(salt),iv:b64(iv),payload:b64(cipher)};
    return {format:'miu4-locked',salt:b64(salt),iv:b64(iv),payload:b64(cipher)};
  }
  const locked=x=>['miu4-locked','miu5-locked'].includes(x?.format);
  async function open(x,pass){
    if(!locked(x))return x;
    check(typeof x.payload==='string'&&typeof x.iv==='string'&&typeof x.salt==='string','备份结构错误');
    const key=await derive(pass,bytes(x.salt));
    let body;
    try{body=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(x.iv)},key,bytes(x.payload))}
    catch{throw Error('密码错误或备份损坏，未写入数据')}
    if(x.format==='miu5-locked'){
      check(typeof DecompressionStream==='function','当前浏览器不支持解压');
      check(Number.isSafeInteger(x.size)&&x.size>0&&x.size<=536870912,'备份解压长度异常');
      body=await transform(body,false,x.size);
    }
    return JSON.parse(new TextDecoder().decode(body),revive);
  }
  function split(x,size=24*1024*1024){
    const total=Math.ceil(x.payload.length/size);
    return Array.from({length:total},(_,i)=>({...x,total,index:i,payload:x.payload.slice(i*size,(i+1)*size)}));
  }
  function join(files){
    const first=files[0];
    if(files.length===1 && first.total===undefined)return first;
    files.sort((a,b)=>a.index-b.index);
    check(files.every((f,i)=>locked(f)&&f.format===first.format&&f.size===first.size&&f.total===files.length&&f.index===i&&f.salt===first.salt&&f.iv===first.iv),'请一次选齐同一套分卷，不能缺卷或重复');
    return {...first,payload:files.map(f=>f.payload).join('')};
  }
  async function download(kind='full'){
    if(window.StorageUI)return StorageUI.exportPage(kind);
    try{
      check(writable());
      const pass=await password(true);
      const value=kind==='chats'?{format:'miu4',data:{chats:await db.chats.toArray()},forum:{},local:{}}:await capture();
      const file=await seal(value,pass);
      const parts=kind==='split'?split(file):[file], stamp=Date.now();
      for(const [i,part] of parts.entries()){
        const a=document.createElement('a');
        const url=URL.createObjectURL(new Blob([JSON.stringify(part)],{type:'application/json'}));
        a.download='Miu_'+kind+'_'+stamp+'_'+(i+1)+'-of-'+parts.length+'.json';
        a.href=url;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
        if(i+1<parts.length)await new Promise(r=>setTimeout(r,800));
      }
      if(kind!=='chats'&&confirm('请检查下载目录，确认已保存全部 '+parts.length+' 个文件后，点确定记录备份时间。')){
        localStorage.setItem('miu_last_backup_time',Date.now());checkStorageHealth();
      }
      return true;
    }catch(e){alert(e.message);return false}
  }
  async function cloud(auto){
    check(writable());
    const saved=await db.globalSettings.get('archive.cloud');
    const target=JSON.stringify([globalData.ghUser,globalData.ghRepo,globalData.ghFilename]);
    if(auto)check(saved?.target===target&&saved.pass,'请先手动上传一次，并同意在本机保存自动备份密码');
    const pass=auto?saved.pass:await password(true);
    const copy=await capture();
    for(const row of copy.data.globalSettings)delete row.ghToken;
    const result=await seal(copy,pass);
    if(!auto){
      if(globalData.ghAutoBackup&&confirm('允许本机记住该密码用于自动云备份？密码不会随备份上传。'))
        await db.globalSettings.put({id:'archive.cloud',target,pass});
      else await db.globalSettings.delete('archive.cloud');
    }
    return result;
  }
  async function restoreFile(x){
    if(!locked(x))return restore(x);
    const pass=await password(false);
    const decoded=window.StorageUI?await StorageUI.progress('正在解密…',()=>open(x,pass)):await open(x,pass);
    return restore(decoded);
  }
  async function importFiles(input){
    const list=Array.from(input.files);input.value='';
    if(!list.length)return;
    const read=async()=>{
      const files=[];
      for(const file of list){
        const text=await file.text();
        let json;
        try{json=JSON.parse(text,revive)}catch{throw Error('无法识别该备份文件')}
        check(plain(json),'无效备份');files.push(json);
      }
      return join(files);
    };
    try{
      const value=window.StorageUI?await StorageUI.progress('正在验证文件…',read):await read();
      await restoreFile(value);
    }catch(e){if(e.name!=='AbortError'){if(window.StorageUI)StorageUI.error(e);else alert('未完成恢复：'+e.message)}}
  }
  async function history(){
    if(window.StorageUI)return StorageUI.snapshots();
    try{
      const list=await ids();
      if(!list.length)return alert('暂无本机快照');
      const n=prompt('输入要恢复的快照编号（最多保留三份）\n'+list.map((id,i)=>(i+1)+'  '+new Date(+id.slice(prefix.length)).toLocaleString()).join('\n'),'1');
      if(n)await restore((await db.globalSettings.get(list[+n-1])).value);
    }catch(e){alert(e.message)}
  }
  async function legacy(){
    try{
      const forum=await oldX();
      if(!Object.keys(forum).length)return alert('未找到旧版 X 存档');
      await restore({format:'miu4',data:{},forum,local:{}});
    }catch(e){alert(e.message)}
  }
  async function reset(){
    check(writable());
    await Dexie.delete('ForumApp-v1');
  }
  async function prepare(kind,pass,selection){
    check(writable());
    const value=kind==='chats'?{format:'miu4',data:{chats:await db.chats.toArray()},forum:{},local:{}}:await capture();
    const part=selection?selection(value):value;
    validate(part);
    const file=await seal(part,pass,kind!=='compatible');
    return kind==='split'?split(file,12*1024*1024):[file];
  }
  async function createSnapshot(){
    check(writable());
    const value=await capture();
    check(writable());
    await write(()=>snapshot(value,'手动快照'));
  }
  async function dropOld(idsToRemove){
    check(writable());
    return write(async()=>{
      const removable=(await ids()).slice(1);
      check(idsToRemove.every(k=>removable.includes(k)),'请重新扫描');
      await db.globalSettings.bulkDelete(idsToRemove);
    });
  }
  async function fromSnapshot(id){
    check((await ids()).includes(id),'请重新扫描');
    const entry=await db.globalSettings.get(id);
    return restore(entry.value);
  }
  return {ready,attach,createSnapshot,prepare,dropOld,fromSnapshot,ids,start,loaded,block,warn,writable,download,cloud,restoreFile,importFiles,history,legacy,reset};
})();
