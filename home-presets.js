/* Named desktop snapshots, stored with the existing settings and backups. */
(() => {
 'use strict';
 const dialog=document.getElementById('homePresetsDialog'),list=document.getElementById('homePresetList'),form=document.getElementById('homePresetForm'),name=document.getElementById('homePresetName'),status=document.getElementById('homePresetsStatus');
 if(!dialog)return;
 let presets=[],busy=false,loaded=false;
 const tell=text=>status.textContent=text;
 function controls(){dialog.querySelectorAll('button,input').forEach(n=>n.disabled=busy||(!loaded&&n.id!=='homePresetsClose'));}
 async function write(next,patch={}){
  await db.transaction('rw',db.globalSettings,async()=>{
   const main=await db.globalSettings.get('main')||{id:'main'};
   await db.globalSettings.put({...main,...patch,homePresets:next});
  });
  globalData.homePresets=next;Object.assign(globalData,patch);presets=next;
 }
 async function run(action){if(busy||!loaded)return;busy=true;controls();try{await action();}catch(error){console.error('主页预设保存失败',error);tell('操作失败，当前配置未覆盖，请重试。');}finally{busy=false;controls();}}
 function button(label,action){const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',()=>run(action));return b;}
 function confirmation(card,message,label,action){
  card.querySelector('.home-preset-confirm')?.remove();
  const box=document.createElement('div');box.className='home-preset-confirm';
  const p=document.createElement('p');p.textContent=message;box.append(p,button(label,action),button('取消',()=>box.remove()));card.append(box);controls();
 }
 function render(){
  list.replaceChildren();
  if(!presets.length){const p=document.createElement('p');p.className='home-preset-empty';p.textContent='还没有预设，保存现在的主页吧。';list.append(p);return;}
  for(const preset of presets){
   const card=document.createElement('section');card.className='home-preset-card personal-group';
   const title=document.createElement('h3');title.textContent=preset.name;
   const meta=document.createElement('p');meta.className='home-preset-meta';meta.textContent='三页主页 · '+new Date(preset.updatedAt).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
   const actions=document.createElement('div');actions.className='home-preset-actions';
   actions.append(button('应用',async()=>{
    const before=HomeDesktop.capture();
    try{HomeDesktop.apply(preset.state);await write(presets,HomeDesktop.settings());}
    catch(e){HomeDesktop.apply(before);throw e;}
    if(typeof refreshBeautifyPage==='function')refreshBeautifyPage();
    if(typeof queuePersonalPreview==='function')queuePersonalPreview('home');
    tell('已应用「'+preset.name+'」，返回主页即可查看。');
   }),button('覆盖保存',()=>confirmation(card,'用当前主页覆盖「'+preset.name+'」？','确认覆盖',async()=>{
    await write(presets.map(p=>p.id===preset.id?{...p,state:HomeDesktop.capture(),updatedAt:Date.now()}:p));render();tell('已覆盖保存「'+preset.name+'」。');
   })),button('改名',()=>{
    card.querySelector('.home-preset-confirm')?.remove();
    const box=document.createElement('div');box.className='home-preset-confirm';const input=document.createElement('input');input.value=preset.name;input.maxLength=30;input.setAttribute('aria-label','预设新名称');
    box.append(input,button('保存名称',async()=>{const value=input.value.trim();if(!value){tell('请输入预设名称。');return;}if(presets.some(p=>p.id!==preset.id&&p.name===value)){tell('已有同名预设，请换一个名称。');return;}await write(presets.map(p=>p.id===preset.id?{...p,name:value}:p));render();tell('预设已改名。');}),button('取消',()=>box.remove()));card.append(box);input.focus();
   }),button('删除',()=>confirmation(card,'删除「'+preset.name+'」？当前主页会保留。','确认删除',async()=>{await write(presets.filter(p=>p.id!==preset.id));render();tell('预设已删除。');})));
   card.append(title,meta,actions);list.append(card);
  }
 }
 document.getElementById('homePresetsOpen').addEventListener('click',async()=>{
  if(!dialog.open)dialog.showModal();busy=true;loaded=false;controls();tell('正在读取预设…');
  try{const main=await db.globalSettings.get('main');presets=Array.isArray(main?.homePresets)?main.homePresets:[];globalData.homePresets=presets;loaded=true;render();tell('');}catch(e){tell('预设读取失败，请关闭后重试。');}finally{busy=false;controls();}
 });
 document.getElementById('homePresetsClose').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('cancel',event=>{if(busy)event.preventDefault();});
 form.addEventListener('submit',event=>{event.preventDefault();run(async()=>{
  const value=name.value.trim();if(!value){tell('请输入预设名称。');return;}
  if(presets.some(p=>p.name===value)){tell('已有同名预设，可使用下方的“覆盖保存”。');return;}
  await write([...presets,{id:crypto.randomUUID(),name:value,updatedAt:Date.now(),state:HomeDesktop.capture()}]);name.value='';render();tell('已保存「'+value+'」。');
 });});
})();
