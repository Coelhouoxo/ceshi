/* Shared presentation and keyboard behavior for the remaining chat surfaces. */
(() => {
 'use strict';
 const sheets={
  addCharModal:['新建角色','closeAddCharModal'],wbModal:['选择世界书',()=>{document.getElementById('wbModal').style.display='none';}],
  'voice-overlay':['发送语音','closeVoicePopup'],'photo-overlay':['发送照片','closePhotoModal'],
  'photo-desc-overlay':['照片描述','closePhotoDesc'],'edit-msg-overlay':['编辑消息',()=>document.getElementById('btn-edit-cancel')?.click()],
  glassPopup:['编辑内容','closeGlassPopup'],stickerCategoryOverlay:['表情包分类','closeCategoryPopup'],
  'transfer-input-overlay':['转账','closeTransferModal'],'transfer-action-overlay':['转账详情',null],
  'relative-card-input-overlay':['亲属卡',null],'relative-card-action-overlay':['亲属卡详情',null],
  'friend-request-overlay':['好友验证',null],'quiz-overlay':['安全验证','closeSecurityQuiz'],
  'incoming-call-overlay':['来电',null],'music-search-overlay':['搜索音乐','closeMusicSearchModal'],
  'single-chat-data-modal':['聊天记录管理','closeSingleChatDataModal'],
  wbGroupOverlay:['管理分组','closeGroupManager'],wbCharOverlay:['选择角色','closeCharBinder']
 };
 const fullPages=['offline-chat-overlay','offline-setup-overlay','voice-call-overlay','video-call-overlay','music-panel','listen-together-panel'];
 const cards='.modal-box,.wb-modal-box,.glass-popup-box,.glass-box,.edit-glass-box,.photo-desc-box,.category-popup-box,.wb-mini-box,.quiz-card';
 function decorateAction(n){
  if(!n.matches('[onclick]')||n.matches('button,input,textarea,select,a,label')||n.closest('button'))return;
  n.setAttribute('role','button');n.tabIndex=0;
  n.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target===n){e.preventDefault();n.click();}});
 }
 function decorateActions(scope){for(const n of scope.querySelectorAll('[onclick]'))if(!n.dataset.chat26Key){n.dataset.chat26Key='1';decorateAction(n);}}
 for(const [id,[label]] of Object.entries(sheets)){
  const overlay=document.getElementById(id);if(!overlay)continue;
  overlay.classList.add('chat-sheet26');overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');
  if(!overlay.hasAttribute('aria-labelledby'))overlay.setAttribute('aria-label',label);
  overlay.querySelector(cards)?.classList.add('chat26-card');decorateActions(overlay);
  const observer=new MutationObserver(()=>decorateActions(overlay));observer.observe(overlay,{childList:true,subtree:true});
 }
 for(const id of fullPages){const page=document.getElementById(id);if(page){page.classList.add('chat-page26');decorateActions(page);}}
 for(const id of ['chatToolsPanel','popMenu','plusMenu','msgActionMenu'])document.getElementById(id)?.classList.add('chat-tools26');
 const visible=n=>n&&getComputedStyle(n).display!=='none'&&getComputedStyle(n).visibility!=='hidden'&&n.getBoundingClientRect().height>0;
 document.addEventListener('keydown',event=>{
  if(event.defaultPrevented)return;
  if(['maskSelectorModal','maskAvatarMenu','maskLinkDialog','maskDeleteDialog','addMaskModal'].some(id=>visible(document.getElementById(id))))return;
  const opened=Object.keys(sheets).map(id=>document.getElementById(id)).filter(visible);
  const top=opened.at(-1);if(!top)return;
  if(event.key==='Escape'){
   const close=sheets[top.id][1];if(!close)return;
   event.preventDefault();event.stopImmediatePropagation();if(typeof close==='function')close();else if(typeof window[close]==='function')window[close]();return;
  }
  if(event.key==='Tab'){
   const controls=[...top.querySelectorAll('button,input:not([type=hidden]),textarea,select,a[href],[tabindex="0"]')].filter(n=>!n.disabled&&visible(n));
   if(!controls.length)return;
   const first=controls[0],last=controls.at(-1);
   if(event.shiftKey&&(document.activeElement===first||!top.contains(document.activeElement))){event.preventDefault();last.focus();}
   else if(!event.shiftKey&&(document.activeElement===last||!top.contains(document.activeElement))){event.preventDefault();first.focus();}
  }
 },true);
})();
