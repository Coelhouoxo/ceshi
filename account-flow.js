(()=>{const overlay=document.createElement('div');overlay.style.cssText='position:fixed;inset:0;z-index:100000;background:#fff';overlay.hidden=true;const frame=document.createElement('iframe');frame.src='account-flow.html?v=3';frame.title='API 接入与账户钱包';frame.style.cssText='border:0;width:100%;height:100%;display:block';const inset=document.createElement('div');inset.style.cssText='position:fixed;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)';document.body.append(inset);function syncInsets(){const css=getComputedStyle(inset),ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;frame.contentWindow.postMessage({type:'jm-insets',top:Math.max(parseFloat(css.paddingTop)||0,ios&&standalone?54:32)+(window.MiuPlatformLayout?.topOffset(navigator.userAgent)||0),bottom:Math.max(parseFloat(css.paddingBottom)||0,24)},location.origin);}
const status=document.createElement('div');
status.style.cssText='position:absolute;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:16px;color:#56565e;font:15px sans-serif;background:white';
const label=document.createElement('span'),retry=document.createElement('button'),back=document.createElement('button');
retry.textContent='重新加载';back.textContent='返回';
for(const button of [retry,back])button.style.cssText='border:0;border-radius:12px;background:#f2f2f6;color:#333;font:inherit;min-width:130px;min-height:44px';
status.append(label,retry,back);
let ready=false,walletRequested=false,timer;
function waiting(failed=false){
    clearTimeout(timer);
    status.style.display='flex';
    label.textContent=failed?'账户页暂时无法加载':'正在打开账户页…';
    retry.hidden=!failed;
    if(!failed)timer=setTimeout(()=>waiting(true),9000);
}
function show(){
    clearTimeout(timer);
    status.style.display='none';
    syncInsets();
    if(walletRequested)frame.contentWindow.postMessage({type:'jm-wallet'},location.origin);
}
retry.onclick=()=>{ready=false;waiting();frame.src='account-flow.html?v=3'};
back.onclick=()=>{overlay.hidden=true;clearTimeout(timer);walletRequested=false};
frame.addEventListener('load',()=>{
    ready=!!frame.contentDocument?.getElementById('intro');
    if(!overlay.hidden){if(ready)show();else waiting(true)}
});
window.addEventListener('resize',()=>{if(ready&&!overlay.hidden)syncInsets()});
overlay.append(frame,status);document.body.append(overlay);
function open(wallet){
    walletRequested=wallet;
    if(ready)show();else waiting();
    overlay.hidden=false;
}
window.openServiceWallet=()=>open(true);window.addEventListener('message',e=>{if(e.source!==frame.contentWindow||e.origin!==location.origin)return;if(['jm-close','jm-custom-api'].includes(e.data?.type)){overlay.hidden=true;localStorage.setItem('miu.account.welcome','done');if(e.data.type==='jm-custom-api')openDesktopSettings('api');}});const host=document.querySelector('#apiSettingsPage .ios-api-group')||document.querySelector('#apiSettingsPage');if(host){const b=document.createElement('button');b.type='button';b.className='ios-api-row';b.textContent='账户钱包';b.onclick=()=>open(true);host.append(b);}if(!localStorage.getItem('miu.account.welcome'))open(false);})();