/* Character-phone records: compatible schema, plain-text rendering and grounded prompts. */
(function(root){
 'use strict';
 const modules=['messages','memos','shopping','tiktok','search','calls','alarms','drafts','recentlyPlayed','album','reminders','passes'];
 const moduleLabels={messages:'微信消息',memos:'备忘录',shopping:'购物',tiktok:'抖音',search:'浏览器',calls:'通话记录',alarms:'闹钟',drafts:'邮件草稿',recentlyPlayed:'最近播放',album:'私人相册',reminders:'提醒事项',passes:'票夹'};
 const text=value=>value==null?'':String(value);
 function normalize(input){const data=input&&typeof input==='object'&&!Array.isArray(input)?input:{};const result=Object.fromEntries(modules.map(key=>[key,Array.isArray(data[key])?data[key].filter(x=>x&&typeof x==='object'&&!Array.isArray(x)):[]]));result.phoneThreads=data.phoneThreads&&typeof data.phoneThreads==='object'&&!Array.isArray(data.phoneThreads)?data.phoneThreads:{};result.appState=data.appState&&typeof data.appState==='object'&&!Array.isArray(data.appState)?data.appState:{};return result;}

 function escape(value){return text(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
 function html(value){if(typeof value==='string')return escape(value);if(Array.isArray(value))return value.map(html);if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,html(v)]));return value;}
 function scopes(value){if(value==null)return [];const keys=[...new Set(Array.isArray(value)?value:[value])];if(!keys.length||keys.some(k=>!modules.includes(k)))throw Error('请选择有效的手机功能');return keys;}
 function parse(content,previous,scope){
  const selected=scopes(scope);
  const raw=text(content).trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');
  const start=raw.indexOf('{'),end=raw.lastIndexOf('}');if(start<0||end<start)throw Error('没有收到完整的手机记录，请重试');
  let data=JSON.parse(raw.slice(start,end+1));
  if(selected.length){for(const key of selected)if(!data||!Array.isArray(data[key])||!data[key].length||data[key].some(r=>!r||typeof r!=='object'||Array.isArray(r)))throw Error('没有收到'+moduleLabels[key]+'的有效记录，原内容已保留');data=Object.fromEntries(selected.map(k=>[k,data[k]]));}
  if(!data||Array.isArray(data)||!modules.some(k=>Array.isArray(data[k])))throw Error('手机记录格式不完整，原内容已保留');
  for(const key of modules)if(key in data&&!Array.isArray(data[key]))throw Error('手机记录格式不正确，原内容已保留');
  const before=normalize(previous),next=normalize({...before,...data,phoneThreads:before.phoneThreads,appState:before.appState});
  for(const key of modules){const keep=before[key].filter(r=>r.local||key==='album'&&(r.src||r.videoUrl));for(const item of keep){const same=next[key].findIndex(r=>item.id&&r.id===item.id||key==='album'&&r.title===item.title||key==='messages'&&r.name===item.name);if(same<0)next[key].push(item);else next[key][same]=item;}}
  return next;
 }
 function prompt({name,persona,world,online,offline,recent,time,previous,music,scope}){
  const selected=scopes(scope);
  const full=`你在续写一个角色的私人手机档案。界面是复古 iOS 6，但内容所处年代、职业、关系和语言只遵循角色世界观，不强行设成2012年。这里只生成故事里的记录，不声称读取任何现实设备。
【角色】${name}\n${persona}
【世界观】${world||'遵循角色现有设定'}
【角色当前时间】${time}
【已发生的线上记忆】${online||'暂无'}
【已发生的线下记忆】${offline||'暂无'}
【最近对话】${recent||'暂无'}
【上一次记录摘要，保持人物关系连续，避免原句重抄】${previous||'首次查看'}
【可关联的现有曲库】${music||'暂无；可以写歌曲名称作为记录，不编造播放链接'}

【写作基调】
像这个人确实把手机随手放在桌上，而非在给玩家交作业。私人、细碎、自然、有自己的日程和社交圈。先根据职业、作息、金钱观、说话习惯确定记录，再写细节。
1. 约六成是角色自己的生活、工作、亲友或兴趣；与用户有关的部分从真实发生的细节生长，不把每一个页面都写成情书。允许很短、很平常、没答复、打错字又补一句、搁置的待办。不要每条都故意口语化或塞省略号。
2. 角色可以内敛、冷淡、忙碌或嘴硬，不自动变成温柔恋爱模板。关系到哪一步就写到哪一步；没确立关系不擅自叫老公老婆，不平白编造同居、亲密经历、吵架或背叛。不制造讨好玩家的假证据。
3. 最近对话和已有记忆是已知事实。新增片段属于合理的幕后日常，不能把未发生的用户行为当事实。联系人保持世界观和身份一致，不为刺激强塞新恋情、病痛、危险或狗血反转。
4. 跨模块可用2—3条自然关联（如通话后留一个备忘、购物与周末安排），其余保持独立。只表达角色会记录下来的内容，不解释“为了体现人设”“活人感”“AI生成”，不输出分析、标签或读心旁白。
5. 时间符合角色当前时间，过去记录不能写成未来已完成；闹钟可以是未来的安排。金额、消费、音乐、平台使用习惯符合身份。不同刷新有新细节，延续旧联系人，不机械替换名字和日期。
6. 输出只包含 JSON，字符串是纯文本，禁止 HTML/脚本/Markdown围栏/外部媒体链接。

【保留的五个模块】
messages：3—5个其他联系人，排除用户本人（真实用户对话由系统保留展示）。每人6—15条短消息，sender只能other/self。自然分句，不强行拉长；1—2个话题可与近期记忆有联系。支持原incoming/reply记录继续展示。
memos：2—4条，title/date/text，既有实用随记也可有私人心事，不全是恋爱观察日记。
shopping：1—3条，title/price，日用品与兴趣消费贴合经济能力。
tiktok：2—4条，creator/desc/script/comments，script为可以阅读的画面描述，comments为3—5条{name,text}，保持原视频详情功能。
search：5—10条，text/time，其中5—8条有forumBody及8—15条forumReplies，每条{name,text}，路人name用“网友”，楼主用“${name}”，回复用“回复X楼：”。帖子有正常不同意见和简短闲聊，不一窝蜂夸赞或提供相同情绪价值。

【新增四个模块：好玩但克制】
calls：3—6条{name,time,type,duration,note}。type只能incoming/outgoing/missed；duration用“03:12”或“未接通”。有工作联系、熟人随口确认、忘回的未接来电；note是简短的现实话题，不是旁白。未接来电没有已聊内容。
alarms：2—4条{time,label,days,enabled}。time为24小时HH:mm，days是“工作日/每天/周六/仅一次”等，enabled为布尔值。标签可以很普通、略带角色口气，不每个都甜腻；允许关闭的早起闹钟。这里只是角色档案里的闹钟，不发送设备提醒。
drafts：1—3条{recipient,subject,text,updatedAt}。是真正没发出的消息、邮件或半段话。可以是没整理好的工作回复、删了又写的开头、想问却没问的一句，不都写重大告白或套路悬念。text允许留白式未完成句，但要有具体语境，不输出“此处省略”。
recentlyPlayed：3—5条{title,artist,playedAt,progress,note}。用真实存在或世界观内有依据的曲名，不捏造艺人作品归属；不确定可用器乐/白噪音标题与“未知演奏者”。优先适当使用现有曲库。progress为0—100的整数；有听完也有听一半的，note为极短场景，如“晚班回去的路上”，不整段歌词，不要求用户实际有这些经历。

【角色私有相册与新增玩法】
album：6—10条属于手机主人自己的照片或视频记录，不复制与用户的聊天图片。内容涵盖随手拍的工作台、路上、吃过的饭、朋友合照、收藏的风景等，符合角色身份与记忆。每条{id,kind:"photo或video",title,date,location,album,scene,duration,frames}；scene为具体可用于生图的画面描述，保留镜头视角、光线、环境和小细节，不凭空断言用户在场。视频附3—5个短分镜frames，duration如"00:12"。不编造图片/视频URL。
reminders：3—5条{title,due,list,done}，done布尔值，生活/工作的小事，可有已完成和拖延，不全部恋爱。
passes：2—4条{title,kind,date,place,seat,code,note,used}，角色故事里的电影票、车票、取件单、预约凭证等，used布尔值；地点票种符合世界观和经济能力，细节平常而具体，不强行每张票都与用户相关。
微信chatHistory中的每条可以有type:"text/voice/image/transfer/call"；默认文字，语音text是转写并附duration秒数，image的text是画面描述；用少量自然的媒体记录，不每个联系人强行凑齐各种类型。
【输出结构，所有12个模块键都要有；条目内容根据人设重写，示例值不可照搬】
{"messages":[{"name":"联系人","time":"HH:mm","chatHistory":[{"sender":"other","text":"短消息"},{"sender":"self","text":"简短回复"}]}],"memos":[{"title":"标题","date":"日期时间","text":"正文"}],"shopping":[{"title":"物品","price":"金额"}],"tiktok":[{"creator":"博主","desc":"文案","script":"画面描述","comments":[{"name":"网友","text":"评论"}]}],"search":[{"text":"搜索词或帖子标题","time":"时间","forumBody":"正文","forumReplies":[{"name":"网友","text":"评论"}]}],"calls":[{"name":"联系人","time":"日期时间","type":"incoming","duration":"03:12","note":"事项"}],"alarms":[{"time":"07:30","label":"具体安排","days":"工作日","enabled":true}],"drafts":[{"recipient":"收件人","subject":"主题","text":"没发出的文字","updatedAt":"日期时间"}],"album":[{"kind":"photo","title":"照片标题","scene":"画面描述","date":"日期","album":"相机胶卷"}],"reminders":[{"title":"小事","due":"日期","list":"生活","done":false}],"passes":[{"title":"电影票","date":"日期","place":"影院","seat":"座位","code":"凭证号","used":false}],"recentlyPlayed":[{"title":"曲名","artist":"歌手","playedAt":"日期时间","progress":65,"note":"场景"}]}`;
  if(!selected.length)return full;
  return full.slice(0,full.indexOf('【输出结构'))+`\n\n【本次仅重新生成：${selected.map(k=>moduleLabels[k]).join('、')}】\n只输出这些顶层键：${selected.map(k=>'"'+k+'"').join('、')}。每个键的值是该功能新生成的非空记录数组，严格沿用上文对应字段与数量要求。不要生成其他功能，不要输出所有12个键。其他记录仅用于保持人物关系和时间连续，本次不会修改它们。产生新的合理细节，不照抄旧条目。必须一次完整返回所有选中功能。`;

 }
 const api={scopes,modules,moduleLabels,normalize,escape,html,parse,prompt,text};if(root)root.PhoneArchive=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:null);
