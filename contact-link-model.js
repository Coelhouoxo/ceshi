/* Per-contact delivery and verification state. */
(function(root){
 'use strict';
 const copy=x=>JSON.parse(JSON.stringify(x)),uid=()=> 'contact-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);
 const blocked=c=>!!(c?.isBlocked||c?.isUserBlocked);
 const eligible=m=>!!m&&!m.isFailed&&!m.isContextDisabled&&m.type!=='contact_notice';
 const requests=c=>Array.isArray(c?.contactRequests)?c.contactRequests:[];
 const revision=c=>Number(c?.contactRevision)||0;
 function outgoing(c,m){if(c?.isUserBlocked){m.isFailed=true;m.isContextDisabled=true;m.deliveryReason='blocked';}return m;}
 function create({find,persist,requestAI,changed=()=>{},now=Date.now}){
  const queues=new Map(),pending=new Set();
  function change(id,fn){const key=String(id),previous=queues.get(key)||Promise.resolve();const work=previous.catch(()=>{}).then(async()=>{const live=find(id);if(!live)throw Error('联系人不存在');const base=copy(live),next=copy(live),value=fn(next),delta={};for(const key of Object.keys(next))if(key!=='messages'&&JSON.stringify(next[key])!==JSON.stringify(base[key]))delta[key]=next[key];const previousIds=new Set((base.messages||[]).map(m=>m.id)),notices=(next.messages||[]).filter(m=>m.type==='contact_notice'&&!previousIds.has(m.id));let committed;for(;;){const fingerprint=JSON.stringify(live);committed={...copy(live),...copy(delta)};if(notices.length)committed.messages=[...(committed.messages||[]),...notices];await persist(committed);if(JSON.stringify(live)===fingerprint)break;}Object.assign(live,committed);try{changed(live);}catch(e){console.error(e);}return value;});queues.set(key,work);work.finally(()=>{if(queues.get(key)===work)queues.delete(key);}).catch(()=>{});return work;}
  const get=(c,rid)=>{const r=requests(c).find(r=>r.id===rid);if(!r)throw Error('没有找到这条好友验证');return r;};
  function entry(from,text){return {id:uid(),from,text:String(text).trim().slice(0,500),at:now()};}
  function notice(c,text){(c.messages||=[]).push({id:uid(),type:'contact_notice',text,isSelf:false,isContextDisabled:true,timestamp:now()});}
  function assertOpen(c,r){if(r.status==='accepted'||r.status==='closed')throw Error('这条验证已经结束');if(!(r.direction==='outgoing'?c.isUserBlocked:c.isBlocked))throw Error('拉黑状态已改变，请重新打开好友验证');}
  async function setBlock(id,side,on){if(!['user','role'].includes(side))throw Error('联系人状态无效');return change(id,c=>{const key=side==='user'?'isBlocked':'isUserBlocked';if(!!c[key]===!!on)return;c[key]=!!on;c.contactRevision=revision(c)+1;for(const r of requests(c))if(r.direction===(side==='user'?'incoming':'outgoing')&&r.status==='pending'){r.status='closed';r.updatedAt=now();}notice(c,side==='user'?(on?'你已将此联系人加入黑名单':'你已将此联系人移出黑名单'):(on?'对方暂时拒收你的消息':'对方已恢复接收你的消息'));});}
  async function newRequest(id,direction,text=''){
   if(!['incoming','outgoing'].includes(direction))throw Error('验证方向无效');text=String(text).trim().slice(0,500);if(direction==='outgoing'&&!text)throw Error('请填写验证留言');
   return change(id,c=>{const required=direction==='incoming'?c.isBlocked:c.isUserBlocked;if(!required)throw Error('当前无需发送好友验证');c.contactRequests=requests(c);let r=c.contactRequests.findLast(r=>r.direction===direction&&r.status==='pending');if(!r){r={id:uid(),direction,status:'pending',createdAt:now(),updatedAt:now(),entries:[]};c.contactRequests.push(r);}if(text){r.entries=[...(r.entries||[]),entry(direction==='outgoing'?'user':'role',text)];r.updatedAt=now();}return r.id;});
  }
  async function respond(id,rid,text){
   const key=String(id)+':'+rid;if(pending.has(key))throw Error('正在处理这条验证，请稍候');pending.add(key);let saved=false;
   try{
    if(text!==undefined){text=String(text).trim().slice(0,500);if(!text)throw Error('请填写验证留言');await change(id,c=>{const r=get(c,rid);assertOpen(c,r);r.status='pending';r.entries=[...(r.entries||[]),entry('user',text)];r.updatedAt=now();});saved=true;}
    const c=find(id),r=get(c,rid);assertOpen(c,r);const stamp=revision(c),status=r.status;
    const response=await requestAI(copy(c),copy(r));
    if(!response||typeof response.text!=='string'||!response.text.trim()||(r.direction==='outgoing'&&typeof response.accept!=='boolean'))throw Error('验证回复格式不完整，请重试');
    return await change(id,next=>{const request=get(next,rid);if(revision(next)!==stamp||request.status!==status||!(request.direction==='outgoing'?next.isUserBlocked:next.isBlocked))return false;request.entries=[...(request.entries||[]),entry('role',response.text)];request.updatedAt=now();if(request.direction==='outgoing'){request.status=response.accept?'accepted':'declined';if(response.accept){next.isUserBlocked=false;next.contactRevision=revision(next)+1;notice(next,next.isBlocked?'对方已通过好友验证；你仍将TA列在黑名单中':'对方已通过好友验证，可以重新发送消息了');}}return true;});
   }catch(e){if(saved)e.verificationSaved=true;throw e;}finally{pending.delete(key);}
  }
  async function review(id,rid,accept){return change(id,c=>{const r=get(c,rid);if(r.direction!=='incoming')throw Error('发出的验证由对方处理');assertOpen(c,r);r.status=accept?'accepted':'declined';r.updatedAt=now();if(accept){c.isBlocked=false;c.contactRevision=revision(c)+1;notice(c,c.isUserBlocked?'你已接受申请；对方仍在拒收你的消息':'你已通过好友验证，可以继续聊天了');}});}
  return {setBlock,newRequest,respond,review,busy:(id,rid)=>pending.has(String(id)+':'+rid)};
 }
 const api={blocked,eligible,outgoing,requests,revision,create};root.ContactLink=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
