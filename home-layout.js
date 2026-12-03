(function(root){
 'use strict';
 const capacity=8,capacities=[8,8,4],active=['api','dock-forum','books','beautify','check-phone','gallery','cloud','star'];
 function arrange(saved,ids,count=3,compact=false){
  // Compact only layouts that still contain the two Dock duplicates; normal saved gaps remain editable.
  if(Array.isArray(saved)&&(compact||saved.some(page=>Array.isArray(page)&&page.some(id=>id==='chat'||id==='couple')))){
   const flat=[...new Set(saved.flat().filter(id=>ids.includes(id)))];
   for(const id of ids)if(!flat.includes(id))flat.push(id);
   const ordered=flat.filter(id=>id!=='feather').concat(flat.filter(id=>id==='feather'));
   let offset=0;saved=Array.from({length:count},(_,i)=>{const page=ordered.slice(offset,offset+(capacities[i]||capacity));offset+=capacities[i]||capacity;return page;});
  }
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
