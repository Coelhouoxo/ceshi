// Only loaded by the isolated interface review fixture.
(() => {
const groups=[
 ['首页与发现','home 首页|explore 探索|search 搜索结果|post 帖子详情|compose 发帖|drafts 草稿|history 历史记录'],
 ['个人主页与账号','profile 个人主页|profile-edit 编辑个人资料|follow 关注与粉丝|find-people 发现用户|accounts 切换账号|new-account 添加账号|lists 名单|list-detail 名单详情'],
 ['通知与私信','notifications 通知|chat 聊天|requests 消息请求|new-chat 新私信|conversation 私信对话|chat-info 对话信息|chat-notifications 聊天通知|chat-appearance 对话外观|chat-history 聊天记录'],
 ['设置与账号资料','settings 设置与隐私|guide 图文教程|account-settings 账号资料|account-identity 账号身份|account-privacy 账号信息保护|identities 身份方案|display 外观与显示|notification-settings 通知设置'],
 ['内容偏好','content-preferences 内容偏好|feed-preferences 推荐与关注|trend-preferences 趋势话题|refresh-preferences 内容刷新|interaction-preferences 互动生成|muted-accounts 已隐藏的账号'],
 ['互动对象与场景','people 互动对象|role-picker 关联角色|person-edit 账号设定编辑|relationships 人物关系|relationship-edit 编辑关系|scene 场景与资料|scene-edit 场景编辑|resources 关联资料|presets 场景方案'],
 ['对话体验与记忆','dialogue-settings 对话体验|reply-preferences 回复偏好|media-preferences 表情与媒体|memory 记忆与总结|memory-detail 记录详情|reply-errors 最近回复问题'],
 ['数据与存储','storage 数据与存储|backup 备份与恢复|media-storage 媒体存储'],
 ['弹层与操作','home.drawer 侧栏菜单|home.post-menu 帖子选项|home.repost 转帖与引用|home.share 分享帖子|home.media 图片查看|home.reply 撰写回复|compose.author-picker 发布身份|compose.compose-more 发布选项|chat.chat-filter 聊天筛选|conversation.chat-attachments 私信附件|conversation.message-menu 消息选项|conversation.chat-stickers 表情选择|storage.clear-generated 清理确认']
];
const entries=groups.flatMap(([name,items])=>items.split('|').map(pair=>pair.split(' ')));
const note=document.getElementById('sampleNote');
const inFrame=new URLSearchParams(location.search).get('view');
if(!inFrame){
 note.querySelector('h1').textContent='X · 全部界面';
 note.querySelector('p').textContent='56 个页面和 13 种操作。点击进入实机界面，浏览器返回键可回到目录。仅使用临时示例，不读取个人数据或调用模型。';
 note.querySelector('button').textContent='打开 X 首页';
 note.querySelector('button').onclick=()=>location.search='view=home';
 const nav=document.createElement('nav');
 nav.innerHTML=groups.map(([label,items])=>'<section><h2>'+label+'</h2>'+items.split('|').map(pair=>{const [id,title]=pair.split(' ');return '<a href="tools/x-forum-check.html?view='+id+'">'+title+'<span>›</span></a>'}).join('')+'</section>').join('');
 note.append(nav);
 return;
}
if(!entries.some(([id])=>id===inFrame))return;
const [name,trigger]=inFrame.split('.');
const args={};
if(['conversation','chat-info','chat-notifications','chat-appearance','chat-history','reply-preferences','memory','memory-detail','reply-errors'].includes(name))args.id='ai_lin';
if(name==='post')args.id=101;
if(name==='list-detail')args.id='coast';
if(name==='search')args.q='晚风';
if(name==='person-edit')args.key='ai:lin';
if(['memory-detail','relationship-edit'].includes(name))args.index=0;
// Reuse the two preview sprite sheets in the isolated fixture only.
async function loadArtwork(){
 const sheet=[...document.styleSheets].find(s=>s.href?.includes('/x-reference.css'));
 const sprite=async selector=>{
  const rule=[...sheet.cssRules].find(r=>r.selectorText?.includes(selector)&&r.style.backgroundImage);
  const image=new Image();
  image.src=rule.style.backgroundImage.slice(5,-2);
  await image.decode();
  return (x,y,w,h)=>{
   const canvas=document.createElement('canvas');
   canvas.width=w;canvas.height=h;
   canvas.getContext('2d').drawImage(image,x,y,w,h,0,0,w,h);
   return canvas.toDataURL('image/webp',.95);
  };
 };
 const [coast,city]=await Promise.all([sprite('.xd-photo'),sprite('.x-scene-cover')]);
 const cfg=sampleData.get('forumSettings'),posts=sampleData.get('forumPosts');
 cfg.userAvatar=coast(572,199,121,121);
 cfg.userBanner=coast(1336,647,301,167);
 posts[0].images=[cfg.userBanner];
 posts[1].images=[city(198,194,190,123)];
 sampleData.get('xForum:drafts:main')[0].images=[cfg.userBanner];
 chatList[0].avatar=city(1292,248,53,53);
 chatList[1].avatar=city(1292,445,53,53);
 cfg.npcs[0].avatar=city(1292,345,53,53);
 const conversations=sampleData.get('forumDirectMessages');
 conversations[0].avatar=chatList[0].avatar;
 conversations[1].avatar=cfg.npcs[0].avatar;
}
loadArtwork().catch(()=>{}).then(()=>window.XForum.open(name,args)).then(()=>{
 if(trigger)document.querySelector('#xForumRoot [data-x="'+trigger+'"]')?.click();
});
new MutationObserver(()=>{if(document.getElementById('forumPage').hidden)location.replace('tools/x-forum-check.html')}).observe(document.getElementById('forumPage'),{attributes:true,attributeFilter:['hidden']});
})();
