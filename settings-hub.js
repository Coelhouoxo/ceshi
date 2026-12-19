'use strict';
(() => {
    const navigation = document.querySelectorAll('#wechat-bottom-nav .nav-item');
    const navItems = [
        ['信息', '<path d="M4 3h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H8l-6 4V5a2 2 0 0 1 2-2Z"/>'],
        ['日记', '<rect x="4" y="2" width="16" height="20" rx="3"/><path d="M8 7h8M8 11h8M8 15h5"/>'],
        ['动态', '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>'],
        ['我的', '<circle cx="12" cy="7" r="4"/><path d="M4 22v-3a8 8 0 0 1 16 0v3"/>']
    ];
    navigation.forEach((item,index) => {
        const [label,path] = navItems[index];
        item.setAttribute('role','button');
        item.setAttribute('tabindex','0');
        item.setAttribute('aria-label',label);
        item.querySelector('span').dataset.iosLabel = label;
        item.querySelector('.nav-icon').innerHTML = '<svg class="ios-account-nav-svg" viewBox="0 0 24 24" aria-hidden="true">' + path + '</svg>';
        item.addEventListener('keydown', event => {
            if (event.key === 'Enter' || event.key === ' ') { event.preventDefault();item.click(); }
        });
    });
    const control = document.getElementById('apiKeepAliveToggle');
    const status = document.getElementById('apiKeepAliveStatus');
    // A separate local loop never enters the music library or changes its queue.
    const loop=new Audio();
    loop.loop=true;
    let pending=false;
    function silence(){
        const size=8000*8, bytes=new Uint8Array(44+size),v=new DataView(bytes.buffer);
        const tag=(i,t)=>bytes.set(new TextEncoder().encode(t),i);
        const u32=(i,n)=>v.setUint32(i,n,true);
        tag(0,'RIFF');u32(4,36+size);tag(8,'WAVE');tag(12,'fmt ');u32(16,16);
        v.setUint16(20,1,true);v.setUint16(22,1,true);u32(24,8000);u32(28,8000);
        v.setUint16(32,1,true);v.setUint16(34,8,true);tag(36,'data');u32(40,size);
        bytes.fill(128,44);
        return URL.createObjectURL(new Blob([bytes],{type:'audio/wav'}));
    }
    function sync(){
        const active=!loop.paused&&!loop.error;
        control.setAttribute('aria-checked',String(active));
        status.textContent=pending?'正在开启…':active?'已开启 · 系统仍可能暂停网页':'已关闭';
    }
    control.addEventListener('click',async()=>{
        if(pending)return;
        if(!loop.paused){loop.pause();sync();return}
        pending=true;sync();
        try{
            if(!loop.src||loop.error){
                if(loop.src)URL.revokeObjectURL(loop.src);
                loop.src=silence();
            }
            await loop.play();
            pending=false;sync();
        }catch{
            pending=false;sync();status.textContent='播放失败，请允许媒体播放后重试';
        }
    });
    for(const event of ['playing','pause','ended','error'])loop.addEventListener(event,sync);
    sync();
})();
