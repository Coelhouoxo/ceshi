/* Independent floating controls; the scroll canvas extends behind their gaps. */
(()=>{
'use strict';
const layouts=[
 ['#csRoot','.cs-nav','.cs-scroll'],
 ['#worldBookSettingsPage','.wb26-nav','.wb26-scroll'],
 ['#beautifyPage','.personal-header','.personal-scroll'],
 ['#apiSettingsPage','.ios-api-bar','.ios-api-scroll'],
 ['#contactLayer .cl-card','.cl-nav','.cl-content'],
 ['#addCharModal .chat26-character-card','.chat26-character-nav','.chat26-character-scroll'],
 ['#addMaskModal .mask-editor-page','.mask-editor-header','.mask-editor-scroll'],
 ['#userMaskPage','.mask-library-header','.mask-library-content'],
 ['#native-wallet',':scope > header',':scope > main'],
 ['#galMain','.gal-topline','.gal-scroll-view'],
 ['#offline-setup-overlay','.api-header','.api-content'],
 ['#offline-chat-overlay','.offline-header','.offline-scroll-area']
];
const records=new WeakMap(),active=new Set(),shadowStyles=new WeakSet();let frame=0;
function set(node,name,value){if(node.style.getPropertyValue(name)!==value)node.style.setProperty(name,value);}
function measure(record){const {parent,header,scroll,base}=record;if(!parent.isConnected){active.delete(record);return;}if(!parent.getClientRects().length||!header.getClientRects().length)return;const h=header.getBoundingClientRect().height;set(scroll,'--fc-initial-clearance',h+'px');set(scroll,'--fc-base-padding',base+'px');}
function scan(){frame=0;for(const record of active)if(!record.parent.isConnected||!record.header.isConnected){observer.unobserve(record.header);active.delete(record);}for(const host of document.querySelectorAll('ceshi-kiss-view')){const scope=host.shadowRoot;if(scope&&!shadowStyles.has(scope)){shadowStyles.add(scope);const link=document.createElement('link');link.rel='stylesheet';link.href='floating-controls.css?v=3&layout=1';link.setAttribute('data-keep-color','');scope.append(link);}}for(const [parentSelector,headerSelector,scrollSelector]of layouts)for(const parent of document.querySelectorAll(parentSelector)){const header=parent.querySelector(headerSelector),scroll=parent.querySelector(scrollSelector);if(!header||!scroll||!parent.getClientRects().length||!header.getBoundingClientRect().height)continue;let record=records.get(header);if(!record){const ph=getComputedStyle(parent),hs=getComputedStyle(header),base=parseFloat(getComputedStyle(scroll).paddingTop)||0,top=Math.max(0,header.getBoundingClientRect().top-parent.getBoundingClientRect().top-(parent.clientTop||0));
 const large=parent.id==='userMaskPage'?header.querySelector('h1'):null;if(large){large.classList.add('fc-large-title');scroll.prepend(large);}
 if(ph.position==='static')parent.classList.add('fc-host');
 if(scroll.contains(header))parent.append(header);
 set(header,'--fc-top',top+'px');header.classList.add('fc-header');scroll.classList.add('fc-scroll');
 for(const title of header.querySelectorAll('h1,h2,.api-title'))if(!title.classList.contains('fc-large-title')&&title.textContent.trim())title.classList.add('fc-title');
 for(const button of header.querySelectorAll('button,[onclick]'))if(!button.closest('.fc-title'))button.classList.add('fc-button');
 record={parent,header,scroll,base};records.set(header,record);active.add(record);observer.observe(header);
 }measure(record);}}
function schedule(){if(!frame&&!document.hidden)frame=requestAnimationFrame(scan);}
const observer=new ResizeObserver(schedule);
function start(){scan();new MutationObserver(records=>{if(records.some(r=>!r.target.closest?.('#offline-messages-container')&&(r.type!=='childList'||[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1))))schedule();}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','hidden']});window.addEventListener('resize',schedule,{passive:true});document.addEventListener('visibilitychange',schedule);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
