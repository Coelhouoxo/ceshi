/* Else runs in a same-origin frame so simulator CSS cannot affect the phone. */
(function () {
  let page, frame, previousFocus, imageBusy=false;
  function sendApi() {
    if (!frame?.contentWindow) return;
    const value = id => document.getElementById(id)?.value?.trim() || '';
    const roles=typeof chatList!=='undefined'&&Array.isArray(chatList)?chatList.map(c=>({id:String(c.id),name:c.name||'未命名角色',avatar:c.avatar||'',persona:c.charPersona||'',gender:c.gender||c.charGender||'',age:c.age||c.charAge||'',appearance:c.appearance||'',background:c.background||''})):[];
    frame.contentWindow.postMessage({type:'else:roles',roles},location.origin);
    frame.contentWindow.postMessage({type:'else:api', settings:{url:value('apiEndpoint'), key:value('apiKey'), model:value('apiModel')}}, location.origin);
  }
  function init() {
    if (page) return;
    page = document.createElement('section');
    page.id = 'elseAppPage';
    page.setAttribute('aria-label', 'Else 剧情模拟器');
    page.hidden = true;
    page.innerHTML = '<header class="else-shell-header"><button type="button" id="elseBack" aria-label="返回桌面"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg><span>桌面</span></button><span id="elseBrand" role="button" tabindex="0" aria-label="返回桌面">Else</span><span class="else-shell-space" aria-hidden="true"></span></header><iframe title="Else 剧情模拟器" src="else/index.html?v=8" allow="clipboard-write" referrerpolicy="same-origin"></iframe>';
    document.querySelector('.phone-frame').appendChild(page);
    frame = page.querySelector('iframe');
    frame.addEventListener('load', sendApi);
    page.querySelector('#elseBack').addEventListener('click', close);
    page.querySelector('#elseBrand').addEventListener('click',close);
    page.querySelector('#elseBrand').addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();close();}});
  }
  function open() {
    previousFocus = document.activeElement;
    init(); page.hidden = false;
    if (!history.state?.miuElse) history.pushState({...history.state,miuElse:true},'');
    sendApi(); page.querySelector('#elseBack').focus();
  }
  function hide() { if (page) page.hidden = true; previousFocus?.focus?.(); }
  function close() { hide(); if (history.state?.miuElse) history.back(); }
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== frame?.contentWindow) return;
    if (event.data?.type === 'else:ready') sendApi();
    if (event.data?.type === 'else:image') {
      const {id,prompt}=event.data;
      if(typeof id!=='string'||typeof prompt!=='string'||!prompt.trim()||prompt.length>4000)return;
      if(imageBusy){frame.contentWindow.postMessage({type:'else:image-result',id,error:'已有图片正在生成，请稍后再试'},location.origin);return;}
      imageBusy=true;
      (async()=>{
        try{
          if(typeof MiuApi==='undefined'||!MiuApi.imageReady())throw Error('请先在小手机API设置里配置并启用生图接口');
          const url=await MiuApi.generateImage(null,prompt);
          if(!url)throw Error('生图失败，请检查接口配置后重试');
          frame.contentWindow.postMessage({type:'else:image-result',id,url},location.origin);
        }catch(error){frame.contentWindow.postMessage({type:'else:image-result',id,error:error.message||'生图失败，原图片已保留'},location.origin);}
        finally{imageBusy=false;}
      })();
    }
    if (event.data?.type === 'else:close') close();
  });
  window.addEventListener('popstate', () => { if (!page) return; if (history.state?.miuElse) page.hidden = false; else hide(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && page && !page.hidden) close(); });
  if (history.state?.miuElse) { const state = {...history.state}; delete state.miuElse; history.replaceState(state,''); }
  window.MiuElse = {open, close};
})();
