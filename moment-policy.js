/* Shared by rendering, prompts and asynchronous AI writes. */
(function(root){
 'use strict';
 const ids=value=>Array.isArray(value)?value.map(String):[];
 function canSee(item,viewer,settings={},now=Date.now()){
  if(!item)return false;
  const id=String(viewer?.id??viewer??'');
  if(id==='me'||id===String(item.userId))return true;
  if(item.userId!=='me')return item.visibility!=='private';
  if(ids(settings.momentBlockedIds).includes(id))return false;
  if(item.visibility==='private')return false;
  const selected=ids(item.audienceIds);
  if(item.visibility==='include'&&!selected.includes(id))return false;
  if(item.visibility==='exclude'&&selected.includes(id))return false;
  const days=Number(settings.momentVisibleDays)||0;
  if(days>0&&!item.pinned&&now-Number(item.id)>days*86400000)return false;
  return true;
 }
 function sorted(items,target='all',settings={}){
  return items.filter(m=>(target==='all'||String(m.userId)===String(target))&&(target!=='all'||!ids(settings.momentMutedIds).includes(String(m.userId))))
   .slice().sort((a,b)=>(target==='all'?0:Number(Boolean(b.pinned))-Number(Boolean(a.pinned)))||(target==='all'?0:Number(b.pinnedAt||0)-Number(a.pinnedAt||0))||Number(b.id)-Number(a.id));
 }
 const policy={canSee,sorted};
 if(typeof module!=='undefined')module.exports=policy;
 if(root){root.MomentPolicy=policy;root.canReadMoment=(item,chat)=>canSee(item,chat,globalData);}
})(typeof window!=='undefined'?window:null);
