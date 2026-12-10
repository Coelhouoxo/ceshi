/* Independent adapter for the configured music source. */
(function(root){
 'use strict';
 const BASE='https://netease-music-gateway.petrusoclarnon.workers.dev';
 function create(fetcher=root.fetch.bind(root)){
  let cookie='';
  const setCookie=value=>{cookie=String(value||'');};
  async function call(path,params={},signal){
   const controller=new AbortController(),abort=()=>controller.abort();signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)controller.abort();
   const timer=setTimeout(abort,18000);
   try{const body=new URLSearchParams({...params,timestamp:Date.now(),...(cookie?{cookie}:{})});const res=await fetcher(BASE+path,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body,signal:controller.signal,credentials:'omit',cache:'no-store'});if(!res.ok)throw Error('音乐服务暂时无法连接');const data=await res.json();if(data.code&&Number(data.code)!==200&&![800,801,802,803].includes(Number(data.code)))throw Error(data.msg||data.message||'音乐源没有返回可用数据');return data;}finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
  }
  async function search(q,signal){let data;try{data=await call('/cloudsearch',{keywords:q,type:1,limit:40},signal);}catch(e){if(signal?.aborted)throw e;data=await call('/search',{keywords:q,type:1,limit:40},signal);}return (data.result?.songs||[]).map(root.MusicModel.track);}
  async function url(track,quality='standard'){
   if(track.source!=='netease'&&root.MusicModel.safeURL(track.url))return track.url;
   let data;try{data=await call('/song/url/v1',{id:track.id,level:quality});}catch{data=await call('/song/url',{id:track.id,br:quality==='lossless'?999000:320000});}
   let result=data.data?.find(x=>String(x.id)===String(track.id))||data.data?.[0];if(!result?.url){data=await call('/song/url',{id:track.id,br:320000});result=data.data?.find(x=>String(x.id)===String(track.id))||data.data?.[0];}
   if(!result?.url||result.freeTrialInfo)throw Error(result?.freeTrialInfo?'这首歌仅提供试听，请更换歌曲':'当前歌曲暂不可播放，请切换歌曲');
   const value=root.MusicModel.safeURL(result.url);if(!value)throw Error('播放地址不可用');return value.replace(/^http:/,'https:');
  }
  const lyric=async id=>(await call('/lyric',{id})).lrc?.lyric||'';
  async function playlist(id){const d=await call('/playlist/detail',{id}),p=d.playlist;if(!p)throw Error('没有找到这个歌单');let songs=p.tracks||[];const ids=(p.trackIds||[]).map(t=>t.id);if(ids.length>songs.length){songs=[];for(let i=0;i<ids.length;i+=200){const batch=await call('/song/detail',{ids:ids.slice(i,i+200).join(',')});songs.push(...(batch.songs||[]));}}return {id:String(p.id),name:p.name,cover:p.coverImgUrl,description:p.description||'',tracks:songs.map(root.MusicModel.track)};}
  async function discover(){const settled=await Promise.allSettled([call('/personalized',{limit:12}),call('/album/newest')]);return {playlists:settled[0].status==='fulfilled'?settled[0].value.result||[]:[],albums:settled[1].status==='fulfilled'?settled[1].value.albums||[]:[],failed:settled.every(x=>x.status==='rejected')};}
  return {BASE,call,search,url,lyric,playlist,discover,setCookie,async fm(){return ((await call('/personal_fm')).data||[]).map(root.MusicModel.track);},async album(id){const d=await call('/album',{id});return {name:d.album?.name,cover:d.album?.picUrl,tracks:(d.songs||[]).map(root.MusicModel.track)};},async artist(id){const d=await call('/artists',{id});return {name:d.artist?.name,cover:d.artist?.picUrl,tracks:(d.hotSongs||[]).map(root.MusicModel.track)};}};
 }
 root.MusicGateway={create,BASE};if(typeof module!=='undefined')module.exports=root.MusicGateway;
})(typeof window==='undefined'?globalThis:window);
