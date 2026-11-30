(function(root){
 'use strict';
 const str=v=>v==null?'':String(v);
 function kind(message,meta={}){
  const text=str(message?.text),type=str(message?.type).toLowerCase();
  if(['transfer','relative_card'].includes(type)||/^\[(?:转账|TRANSFER)\]/i.test(text))return 'transfer';
  if(['voice','audio'].includes(type)||meta.voice||/^\[(?:语音|VOICE)[:：\]]/i.test(text))return 'voice';
  if(['call','video_call','voice_call'].includes(type)||/^\[(?:视频通话|语音通话|通话记录|未接来电)\]/.test(text))return 'call';
  if(type==='video'||meta.video)return 'video';
  if(['image','photo','sticker'].includes(type)||meta.image)return type==='sticker'||meta.sticker?'sticker':'image';
  if(['video'].includes(type)||meta.video)return 'video';
  return 'text';
 }
 function parseNPC(content){
  let value=JSON.parse(str(content).replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,''));
  const rows=Array.isArray(value)?value:value?.messages;
  if(!Array.isArray(rows)||!rows.length)throw Error('NPC 没有返回新消息，请重试');
  return rows.slice(0,6).filter(x=>x&&typeof x==='object'&&typeof x.text==='string'&&x.text.trim()).map(x=>({sender:'other',type:['text','voice','image','transfer','call'].includes(x.type)?x.type:'text',text:x.text.slice(0,6000),duration:Math.max(1,Math.min(180,Number(x.duration)||5)),amount:str(x.amount).slice(0,20),time:new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false})}));
 }
 function npcPrompt({character,persona,contact,history,time,world}){return `续写角色手机里的一段对话。用户正在代替手机主人 ${character} 发消息，你只扮演联系人 ${contact}，绝不能代写手机主人的回复。\n【手机主人设定】${persona}\n【世界观】${world||''}\n【当前时间】${time}\n【对话（self=手机主人；other=联系人）】${JSON.stringify(history).slice(-18000)}\n根据联系人之前的口吻、关系、聊天上下文接下去，1—4条自然短消息。对方可以继续手头的事，有自己的情绪和日程，不必每次关心、追问、表白或讨好。承接已发生的事，不凭空制造用户经历、亲密关系或狗血事件。短句可以连发但不刻意碎裂，不复读上一条。只输出JSON：{"messages":[{"type":"text或voice或image或transfer或call","text":"正文；语音为转写，图片为画面描述","duration":5,"amount":"仅转账时填写"}]}。默认文字，只有情境自然需要才用其他类型。不要输出HTML、脚本、Markdown或外部链接。`;}
 const api={kind,parseNPC,npcPrompt};if(root)root.PhoneRecords=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:null);
