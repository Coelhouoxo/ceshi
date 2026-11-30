(function(root){
 'use strict';
 const capacity=8,capacities=[8,8,4],active=['chat','couple','api','dock-forum','books','beautify','check-phone','gallery'];
 function arrange(saved,ids,count=3){
  const known=new Set(ids),used=new Set(),pages=Array.from({length:count},(_,i)=>Array(capacities[i]||capacity).fill(null)),overflow=[];
  function add(id,page,slot){if(!known.has(id)||used.has(id))return;used.add(id);if(slot<pages[page].length)pages[page][slot]=id;else overflow.push(id);}
  if(Array.isArray(saved))saved.slice(0,count).forEach((list,i)=>{if(Array.isArray(list))list.forEach((id,slot)=>add(id,i,slot));});
  else active.forEach((id,slot)=>add(id,0,slot));
  for(const id of ids)if(!used.has(id)){used.add(id);overflow.push(id);}
  for(const id of overflow){const page=pages.find(p=>p.includes(null));if(page)page[page.indexOf(null)]=id;}
  return pages;
 }
 function canPlace(count,samePage,swap=false,limit=capacity){return samePage||swap||count<limit;}
 function move(pages,fromPage,fromSlot,toPage,toSlot){
  const next=pages.map(p=>p.slice()),from=next[fromPage],to=next[toPage];
  if(!from||!to||!Number.isInteger(fromSlot)||!Number.isInteger(toSlot)||fromSlot<0||fromSlot>=from.length||toSlot<0||toSlot>=to.length||!from[fromSlot])return next;
  [from[fromSlot],to[toSlot]]=[to[toSlot],from[fromSlot]];return next;
 }
 const api={capacity,capacities,active,arrange,canPlace,move};if(root)root.HomeLayout=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:null);
