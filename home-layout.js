(function(root){
 'use strict';
 const capacity=8,active=['chat','couple','api','dock-forum','books','beautify','check-phone','gallery'];
 function arrange(saved,ids,count=3){
  const known=new Set(ids),used=new Set(),pages=Array.from({length:count},()=>[]),overflow=[];
  function add(id,page){if(!known.has(id)||used.has(id))return;used.add(id);if(pages[page].length<capacity)pages[page].push(id);else overflow.push(id);}
  if(Array.isArray(saved))saved.slice(0,count).forEach((list,i)=>{if(Array.isArray(list))for(const id of list)add(id,i);});
  else active.forEach(id=>add(id,0));
  for(const id of ids)if(!used.has(id)){used.add(id);overflow.push(id);}
  for(const id of overflow){const page=pages.find(p=>p.length<capacity);if(page)page.push(id);}
  return pages;
 }
 function canPlace(count,samePage,swap=false){return samePage||swap||count<capacity;}
 const api={capacity,active,arrange,canPlace};if(root)root.HomeLayout=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:null);
