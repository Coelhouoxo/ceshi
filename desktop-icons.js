/* Original, optically balanced solid app marks on a neutral rounded-square surface. */
(() => {
  'use strict';
  let gear='';
  for(let i=0;i<12;i++)for(const [offset,r]of [[0,17],[.18,20],[.58,20],[.76,17]]){const a=(i+offset)*Math.PI/6-Math.PI/2;gear+=(gear?'L':'M')+(36+Math.cos(a)*r).toFixed(2)+' '+(36+Math.sin(a)*r).toFixed(2);}
  gear+='Z M47 36a11 11 0 1 0-22 0 11 11 0 0 0 22 0Z';
  const art={
    chat:'<path d="M36 17c-12.2 0-22 7.5-22 17s9.8 17 22 17c2.5 0 4.9-.3 7.1-.9l10.2 5.5-2-10.1c4.2-3.1 6.7-7.1 6.7-11.5 0-9.5-9.8-17-22-17Z" fill="#343436"/>',
    couple:'<path d="M43 20c4.5-7 16-5.5 16 3.6 0 6-8.2 12.5-16 18.4-7.8-5.9-16-12.4-16-18.4 0-9.1 11.5-10.6 16-3.6Z" fill="#bfc0c3"/><path d="M29 29c5.2-8 18.5-6.3 18.5 4.1C47.5 40 38 47.6 29 54.5 20 47.6 10.5 40 10.5 33.1 10.5 22.7 23.8 21 29 29Z" fill="#343436"/><path d="M47.3 34c-1.4 4-4.2 7.7-8.3 11.5" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>',
    wallet:'<rect x="20" y="14" width="32" height="29" rx="5" fill="#c1c2c5" transform="rotate(10 36 29)"/><rect x="14" y="19" width="38" height="31" rx="5" fill="#898a8e"/><path d="M16 26h38a4 4 0 0 1 4 4v22a4 4 0 0 1-4 4H18a5 5 0 0 1-5-5V29a3 3 0 0 1 3-3Z" fill="#343436"/><path d="M58 35H45a5.5 5.5 0 0 0 0 11h13" fill="#fff"/><circle cx="45.5" cy="40.5" r="1.6" fill="#343436"/><path d="M20 23h23" stroke="#f9f9f9" stroke-width="1.5" stroke-linecap="round"/>',
    api:'<g stroke="#727378" stroke-width="3" stroke-linecap="round"><path d="M25 13v8m11-8v8m11-8v8M25 51v8m11-8v8m11-8v8M13 25h8m-8 11h8m-8 11h8m30-22h8m-8 11h8m-8 11h8"/></g><rect x="20" y="20" width="32" height="32" rx="8" fill="#343436"/><g fill="none" stroke="#fff" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"><path d="m30 29-7 7 7 7m12-14 7 7-7 7m-5-14-3 14"/></g>',
    forum:'<path d="M26 15h26a7 7 0 0 1 7 7v20l-9-5H26a7 7 0 0 1-7-7v-8a7 7 0 0 1 7-7Z" fill="#bcbec1"/><path d="M18 26h25a8 8 0 0 1 8 8v10a8 8 0 0 1-8 8H28l-14 7V49a8 8 0 0 1-4-7v-8a8 8 0 0 1 8-8Z" fill="#343436"/><g fill="#fff"><circle cx="23" cy="39" r="2.3"/><circle cx="31" cy="39" r="2.3"/><circle cx="39" cy="39" r="2.3"/></g>',
    books:'<path d="M14 18c8-1.2 15 1 20.5 5.3v32C29 51 22 48.8 14 50V18Zm44 0c-8-1.2-15 1-20.5 5.3v32C43 51 50 48.8 58 50V18Z" fill="#343436"/><g fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round"><path d="M20 26c3 0 6 1 9 2.8M20 32c3 0 6 1 9 2.8M20 38c3 0 6 1 9 2.8m14-12c3-1.8 6-2.8 9-2.8m-9 8.8c3-1.8 6-2.8 9-2.8m-9 8.8c3-1.8 6-2.8 9-2.8"/></g>',
    settings:'<path d="'+gear+'" fill="#7d7f84" fill-rule="evenodd"/><circle cx="36" cy="36" r="8.7" fill="none" stroke="#343436" stroke-width="3"/><circle cx="36" cy="36" r="3.5" fill="#343436"/>',
    phone:'<rect x="19" y="12" width="29" height="47" rx="7" fill="#343436"/><rect x="22" y="15" width="23" height="38" rx="4.5" fill="#fff"/><path d="M29 15v2h9v-2" fill="#343436"/><circle cx="34" cy="56" r="1.4" fill="#fff"/><circle cx="46" cy="39" r="10" fill="#fff" stroke="#343436" stroke-width="3"/><path d="m53.3 46.3 7 7" fill="none" stroke="#343436" stroke-width="4" stroke-linecap="round"/>',
    gallery:Array.from({length:8},(_,i)=>'<ellipse cx="36" cy="24" rx="7.1" ry="12.2" transform="rotate('+i*45+' 36 36)" fill="'+['#353537','#707176','#aaaeb3','#d0d1d4','#b8babf','#85878d','#55575c','#95979c'][i]+'" opacity=".94"/>').join('')+'<circle cx="36" cy="36" r="5.2" fill="#f7f7f7"/>',
    else:'<path d="M25 13h18l12 12v28a6 6 0 0 1-6 6H25a6 6 0 0 1-6-6V19a6 6 0 0 1 6-6Z" fill="#343436"/><path d="M43 13v8a4 4 0 0 0 4 4h8" fill="#bfc0c3"/><path d="M26 23h9m-9 5h5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M37 50v-8m0 2-9-9m9 9 9-9" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><g fill="#fff"><circle cx="28" cy="35" r="3"/><circle cx="46" cy="35" r="3"/><circle cx="37" cy="51" r="3"/></g>',
    music:'<path d="M30 18.5 57 13v34.4c0 5-5.2 8.5-11.3 8.5-5.2 0-8.7-2.8-8.7-6.5 0-4.8 5.3-8.4 11.5-8.4 1.2 0 2.2.1 3.3.4V25L35.4 28v23.4c0 5.1-5.3 8.6-11.4 8.6-5.3 0-8.8-2.7-8.8-6.5 0-4.9 5.4-8.5 11.6-8.5 1.2 0 2.3.1 3.2.3V18.5Z" fill="#343436"/>',
    mcp:'<g fill="none" stroke="#343436" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="m18 36 17-17a9 9 0 0 1 13 0l5 5M18 46 40 24a5 5 0 0 1 7 0l7 7a7 7 0 0 1 0 10L39 56M25 53l-8-8a7 7 0 0 1 0-10l10-10"/></g>'
  };
  const map={'dock-chat':'chat','dock-couple':'couple','dock-wallet':'wallet',api:'api','dock-forum':'forum',books:'books',beautify:'settings','check-phone':'phone',gallery:'gallery',cloud:'else',star:'music',feather:'mcp'};
  for(const cell of document.querySelectorAll('.miu-app[data-home-item]')){
    const key=map[cell.dataset.homeItem],tile=cell.querySelector('.miu-tile');if(!key||!tile)continue;
    const ns='http://www.w3.org/2000/svg',s=document.createElementNS(ns,'svg');s.setAttribute('viewBox','0 0 72 72');s.setAttribute('aria-hidden','true');s.classList.add('desktop-default-icon');
    s.innerHTML='<defs><linearGradient id="app-surface-'+key+'" x2="0" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#f5f5f6"/></linearGradient></defs><rect x=".6" y=".6" width="70.8" height="70.8" rx="17.2" fill="url(#app-surface-'+key+')" stroke="#e8e8ea" stroke-width=".65"/>'+art[key];
    tile.prepend(s);tile.dataset.defaultAppIcon=key;
  }
})();
