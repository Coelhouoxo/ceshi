/* Music data and timing helpers. No page or service dependencies. */
(function(root){
 'use strict';
 const uid=()=> 'music-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);
 const safeURL=value=>{try{const u=new URL(String(value));return ['https:','http:','blob:'].includes(u.protocol)?u.href:'';}catch{return '';}};
 const imageURL=value=>/^data:image\/(?:png|jpeg|webp|gif);base64,[a-z0-9+/=\r\n]+$/i.test(String(value))?String(value):safeURL(value);
 function track(raw={}){
  const artists=raw.ar||raw.artists||[];
  return {id:String(raw.id??uid()),name:String(raw.name||raw.title||'未命名歌曲'),artist:String(raw.artist||artists.map(a=>a.name).join(' / ')||'未知歌手'),artistId:String(raw.artistId||artists[0]?.id||''),album:String(raw.album?.name||raw.al?.name||raw.album||''),albumId:String(raw.albumId||raw.al?.id||raw.album?.id||''),cover:imageURL(raw.cover||raw.pic||raw.al?.picUrl||raw.album?.picUrl),url:safeURL(raw.url),source:raw.source||(raw.file?'local':'netease'),file:raw.file||null,lrc:typeof raw.lrc==='string'?raw.lrc:'',duration:Number(raw.duration||raw.dt/1000||raw.durationMs/1000)||0};
 }
 function parseLRC(value){
  if(typeof value!=='string')return [];
  const offset=Number(value.match(/\[offset:([+-]?\d+)\]/i)?.[1]||0)/1000,rows=[];
  for(const line of value.split(/\r?\n/)){const tags=[...line.matchAll(/\[(\d+):(\d{2}(?:\.\d+)?)\]/g)],text=line.replace(/\[[^\]]*\]/g,'').trim();for(const m of tags)rows.push({time:Math.max(0,Number(m[1])*60+Number(m[2])+offset),text});}
  return rows.sort((a,b)=>a.time-b.time);
 }
 function lyricIndex(rows,seconds){let low=0,high=rows.length-1,answer=-1;while(low<=high){const mid=(low+high)>>1;if(rows[mid].time<=seconds){answer=mid;low=mid+1;}else high=mid-1;}return answer;}
 const lyricAt=(rows,seconds)=>rows[lyricIndex(rows,seconds)]?.text||'';
 const time=seconds=>{seconds=Math.max(0,Math.floor(Number(seconds)||0));return `${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;};
 function clampPosition(x,y,width,height,view,horizontalInset=8){const left=view.left||0,top=view.top||0;return {x:Math.max(left+horizontalInset,Math.min(Number(x)||0,left+view.width-width-horizontalInset)),y:Math.max(top+8,Math.min(Number(y)||0,top+view.height-height-8))};}
 const isPlayerRoute=name=>['player','lyrics','queue'].includes(name);
 function collapsePlayerHistory(entries=[]){for(let i=entries.length-1;i>=0;i--)if(entries[i]?.name&&!isPlayerRoute(entries[i].name))return {route:{...entries[i]},history:entries.slice(0,i)};return {route:{name:'home'},history:[]};}
 function normalize(raw={}){return {version:1,tracks:(raw.tracks||[]).filter(t=>t&&!t.isKeepAlive&&t.id!=='keep-alive-track').map(track),playlists:(raw.playlists||[]).map(p=>({id:String(p.id||uid()),name:String(p.name||'新建歌单'),description:String(p.description||''),cover:imageURL(p.cover),ids:Array.isArray(p.ids)?p.ids.map(String):[]})),recent:Array.isArray(raw.recent)?raw.recent.map(String).slice(0,40):[],settings:{continuous:true,quality:'standard',lyrics:true,...raw.settings},position:raw.position||null,session:raw.session?.status==='active'?raw.session:null,currentId:raw.currentId?String(raw.currentId):null};}
 const canDeliver=c=>!!c&&!c.isBlocked&&!c.isUserBlocked;
 function invitation(raw,now=Date.now()){
  if(!raw||raw.kind!=='invite')return 'invalid';
  if(raw.status!=='pending')return raw.status;
  return now-(Number(raw.createdAt)||0)>15*60*1000?'expired':'pending';
 }
 function transitionInvite(raw,action,now=Date.now()){
  const status=invitation(raw,now);
  const map={accept:'joined',decline:'declined',cancel:'cancelled'};
  if(status!=='pending'||!map[action])throw Error('这条邀请已失效，请重新邀请');
  return {...raw,status:map[action],updatedAt:now};
 }
 function playlistId(value){const s=String(value||'').trim();if(/^\d+$/.test(s))return s;try{const u=new URL(s);if(!/(^|\.)music\.163\.com$/.test(u.hostname)&&u.hostname!=='163cn.tv')return '';return s.match(/[?&]id=(\d+)/)?.[1]||s.match(/playlist\/(\d+)/)?.[1]||'';}catch{return '';}}
 const api={isPlayerRoute,collapsePlayerHistory,uid,safeURL,imageURL,track,parseLRC,lyricIndex,lyricAt,time,clampPosition,normalize,canDeliver,invitation,transitionInvite,playlistId};root.MusicModel=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
