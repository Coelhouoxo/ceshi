/* Restore launcher artwork without touching wallpapers, labels or saved presets. */
(()=>{
 const page=document.querySelector('#beautifyPage'),editor=page.querySelector('#personalEditor');
 const dialog=page.querySelector('#iconReset'),list=dialog.querySelector('.ir-list');
 const one=editor.querySelector('#ir-one'),apply=dialog.querySelector('#ir-apply'),all=dialog.querySelector('#ir-all');
 const tiles=()=>[...document.querySelectorAll('.miu-home .miu-app .miu-tile>img[id]')];
 const custom=()=>tiles().filter(img=>img.getAttribute('src'));
 const label=img=>img.closest('.miu-app').querySelector('.miu-app-name')?.textContent.trim()||img.parentNode.getAttribute('aria-label');
 const selected=()=>[...list.querySelectorAll('input:checked')].map(el=>el.value);
 let single='',pending=null;
 function update(){
   const n=selected().length;
   all.disabled=!list.querySelector('input');
   apply.disabled=!n;
   apply.textContent=n?'清除所选（'+n+'）':'清除所选';
 }
 function draw(ids){
   list.replaceChildren();
   const icons=custom().filter(img=>!ids||ids.includes(img.id));
   for(const img of icons){
     const row=document.createElement('label'),box=document.createElement('input'),name=document.createElement('span'),preview=new Image();
     box.type='checkbox';box.value=img.id;box.checked=!!ids;
     preview.src=img.src;preview.alt='';name.textContent=label(img);
     row.append(preview,name,box);list.append(row);
   }
   if(!icons.length)list.textContent='所有图标都已使用默认样式';
   update();
 }
 function show(ids){
   pending=null;dialog.querySelector('.ir-actions').hidden=false;dialog.querySelector('.ir-confirm').hidden=true;
   draw(ids);dialog.showModal();
 }
 function confirmReset(ids){
   if(!ids.length)return;
   pending=ids;dialog.querySelector('.ir-actions').hidden=true;
   dialog.querySelector('.ir-confirm').hidden=false;
   dialog.querySelector('.ir-confirm p').textContent='将'+ids.length+' 个图标恢复为默认样式？自定义图片将被移除。';
   list.querySelectorAll('input').forEach(box=>{box.checked=ids.includes(box.value);box.disabled=true;});
 }
 list.onchange=update;
 all.onclick=()=>confirmReset([...list.querySelectorAll('input')].map(el=>el.value));
 apply.onclick=()=>confirmReset(selected());
 dialog.querySelector('.ir-cancel').onclick=()=>{if(single)dialog.close();else{const previous=pending;draw();list.querySelectorAll('input').forEach(box=>box.checked=previous.includes(box.value));pending=null;dialog.querySelector('.ir-actions').hidden=false;dialog.querySelector('.ir-confirm').hidden=true;update();}};
 dialog.querySelector('.ir-close').onclick=()=>dialog.close();
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
 page.querySelector('#ir-open').onclick=()=>{single='';show()};
 page.addEventListener('click',e=>{
   const entry=e.target.closest('[data-personal-open]');if(!entry)return;
   const key=entry.dataset.personalOpen;
   single=/^dock[1-4]$/.test(key)?'dockIcon'+key.slice(-1):/^app[56]$/.test(key)?key+'Img':'';
   one.hidden=!single||!document.getElementById(single)?.getAttribute('src');
 },true);
 one.onclick=()=>{if(single){editor.close();show([single]);confirmReset([single])}};
 dialog.querySelector('.ir-ok').onclick=async e=>{
   if(!pending)return;
   const button=e.currentTarget;button.disabled=true;
   const ids=new Set(pending),changes={};
   const legacy={app5Img:'app5Icon',app6Img:'app6Icon'};
   for(const img of tiles())if(ids.has(img.id)&&!img.hasAttribute('data-home-image'))changes[legacy[img.id]||img.id]='';
   try{
     await db.transaction('rw',db.globalSettings,async()=>{
       const record=await db.globalSettings.get('main')||{id:'main'};
       const images={...record.homeImages};
       for(const id of ids)delete images[id];
       await db.globalSettings.put({...record,...changes,homeImages:images});
     });
     Object.assign(globalData,changes);
     for(const img of tiles())if(ids.has(img.id)){
       if(globalData.homeImages)delete globalData.homeImages[img.id];
       img.removeAttribute('src');img.classList.remove('miu-image-failed');
       if(legacy[img.id]){img.style.display='none';document.getElementById(img.id.replace('Img','Default')).style.display='';}
     }
     refreshBeautifyPage();dialog.close();pending=null;
   }catch(err){dialog.querySelector('.ir-confirm p').textContent='清除失败，请重试。';}
   finally{button.disabled=false;}
 };
})();
