/* Shared, deterministic chat appearance and Tapback validation. */
(function(root){
 'use strict';
 function hex(value){const text=String(value??'').trim().replace(/^#/,'');return /^[\da-f]{6}$/i.test(text)?'#'+text.toUpperCase():null;}
 function ink(value){const color=hex(value);if(!color)return '#111111';const rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4);const lum=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];return(lum+.05)/.05>1.05/(lum+.05)?'#111111':'#FFFFFF';}
 function wallpaper(chat,legacy=''){return typeof chat?.chatWallpaper==='string'?chat.chatWallpaper:legacy||'';}
 function emoji(value){const s=String(value??'').trim();if(!s||s.length>32||!/[\p{Extended_Pictographic}\p{Regional_Indicator}\u20e3]/u.test(s))return null;const parts=typeof Intl.Segmenter==='function'?[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(s)].map(p=>p.segment):[s];return parts.length===1?s:null;}
 const api={hex,ink,wallpaper,emoji};if(root)root.ChatOptions=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:null);
