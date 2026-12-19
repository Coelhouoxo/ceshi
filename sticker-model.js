/* Format-neutral expression library records. No interface or source-site code is reused. */
(function(root){
 'use strict';
 const text=(s,n=100)=>typeof s==='string'?s.trim().slice(0,n):'';
 function source(value){const v=text(value,24*1024*1024);if(/^data:image\/(?:png|jpe?g|gif|webp|avif|bmp);base64,[a-z0-9+/=\r\n]+$/i.test(v))return v;try{const u=new URL(v);if(!['https:','http:'].includes(u.protocol)||u.username||u.password)return '';return u.href;}catch{return '';}}
 function parse(value){
  const s=String(value||'').replace(/^\uFEFF/,'').trim();if(!s)return [];
  if(/^[\[{]/.test(s)){let data;try{data=JSON.parse(s);}catch{throw Error('文件不是有效的JSON，请检查格式');}const list=Array.isArray(data)?data:data.stickers||data.myStickers||data.modules?.myStickers;if(!Array.isArray(list))throw Error('没有找到表情包列表');return list;}
  return s.split(/\r?\n/).filter(l=>l.trim()).map((line,i)=>{
   const md=line.match(/^!?\[([^\]]*)\]\((https?:\/\/[^)]+)\)$/);if(md)return {name:md[1],src:md[2]};
   const match=line.match(/^(.*?)\s*((?:https?:\/\/|data:image\/).+)$/i);return match?{name:match[1].replace(/[\s:：|,，]+$/,'')||'表情 '+(i+1),src:match[2]}:{name:'',src:''};
  });
 }
 const uid=()=> 'exp-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);
 function normalize(row,category){return {id:row.id??uid(),name:text(row.name||row.title,80)||'未命名表情',src:source(row.src||row.data||row.url),category:text(category||row.category||row.group,40)||'默认',lastUsedAt:Number(row.lastUsedAt||row.lastUsedTime)||0};}
 function merge(existing,rows,category=''){
  const next=existing.map(x=>({...x})), seen=new Map();
  const key=r=>JSON.stringify([r.category||'默认',r.src]);
  const fallback=name=>!name||/^(?:https?:\/\/|data:image\/|未命名表情$|表情 \d+$)/i.test(name);
  for(const row of next)seen.set(key({...row,src:source(row.src)}),row);
  let added=0,duplicate=0,invalid=0;
  for(const raw of rows){
   if(!raw||typeof raw!=='object'){invalid++;continue;}
   const r=normalize(raw,category);
   if(!r.src){invalid++;continue;}
   const k=key(r),prior=seen.get(k);
   if(prior){
    if(fallback(prior.name)&&!fallback(r.name))prior.name=r.name;
    duplicate++;continue;
   }
   if(fallback(r.name))r.name='表情 '+(added+1);
   seen.set(k,r);r.id=uid();next.push(r);added++;
  }
  return {items:next,added,duplicate,invalid};
 }
 function filter(items,group='all',query='') {let list=items.slice();if(group==='recent')list=list.filter(s=>s.lastUsedAt||s.lastUsedTime).sort((a,b)=>(b.lastUsedAt||b.lastUsedTime||0)-(a.lastUsedAt||a.lastUsedTime||0)).slice(0,24);else if(group==='ungrouped')list=list.filter(s=>!s.category||['默认','Default'].includes(s.category));else if(group!=='all')list=list.filter(s=>s.category===group);const q=query.trim().toLocaleLowerCase();return list.filter(s=>!q||(s.name+' '+(s.category||'')).toLocaleLowerCase().includes(q));}
 function enabled(chat){return chat?.stickerMatchingEnabled!==false;}
 function available(chat,items){return enabled(chat)?(Array.isArray(items)?items:[]).filter(s=>source(s.src)&&!(chat.disabledStickerCategories||[]).includes(s.category)):[];}
 function match(chat,items,name){const key=String(name||'').trim();if(!key)return null;const rows=available(chat,items),exact=rows.find(s=>s.name===key);if(exact)return exact;const partial=rows.filter(s=>String(s.name).includes(key));return partial.length===1?partial[0]:null;}
 const api={source,parse,normalize,merge,filter,uid,enabled,available,match};root.ExpressionLibrary=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
