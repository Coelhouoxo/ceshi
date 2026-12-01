/* Precisely aligned 24-unit artwork, shared by the springboard and native toolbars. */
(function(root){
 const svg=body=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+body+'</svg>';
 function gear(cx,cy,outer,inner,teeth=12){const points=[];for(let i=0;i<teeth;i++)for(const [offset,r]of [[0,outer*.84],[.18,outer],[.52,outer],[.7,outer*.84]]){const a=((i+offset)/teeth*2*Math.PI)-Math.PI/2;points.push((cx+Math.cos(a)*r).toFixed(3)+','+(cy+Math.sin(a)*r).toFixed(3));}return '<path fill="currentColor" stroke-width=".65" fill-rule="evenodd" d="M'+points.join('L')+'Z M'+(cx+inner)+','+cy+'a'+inner+','+inner+' 0 1 0 -'+(inner*2)+',0a'+inner+','+inner+' 0 1 0 '+(inner*2)+',0Z"/>';}
 const paths={
  msg:'<path fill="currentColor" stroke="none" d="M10 3C4.9 3 1.8 5.8 1.8 9.2c0 2.2 1.3 4.1 3.5 5.2l-.9 3.1 3.4-2.1c.7.1 1.5.2 2.2.2 5.1 0 8.3-2.7 8.3-6.4S15.1 3 10 3Z"/><path d="M13.8 9c5.1-1 8.5 1.3 8.5 4.5 0 1.9-1.1 3.4-2.7 4.4l.6 2.3-2.9-1.6c-1.1.2-2.7.1-3.7-.3"/><circle cx="7" cy="8.4" r=".75" fill="#538c35" stroke="none"/><circle cx="12.5" cy="8.4" r=".75" fill="#538c35" stroke="none"/>',
  memo:'<rect x="3" y="2" width="18" height="20" rx="1.5"/><path d="M3 7h18M7 11h10M7 15h10M7 19h8" stroke-width="1.15"/>',
  shop:'<path d="M2 4h3l2.4 11.5h12.2L22 7H6" stroke-width="1.9"/><path d="M9 10h9m-8-5v6m6-6v6" stroke-width="1.2"/><circle cx="9" cy="20" r="1.6" fill="currentColor" stroke="none"/><circle cx="18" cy="20" r="1.6" fill="currentColor" stroke="none"/>',
  tiktok:'<path d="M14.5 3v12.7a4.2 4.2 0 1 1-3.8-4.2M14.5 3c.6 3.4 2.8 5.6 6.2 5.8" stroke-width="2.7"/>',
  search:'<circle cx="12" cy="12" r="9.7" stroke-width="1.1"/><circle cx="12" cy="12" r="8.3" stroke-width=".45"/><path d="M12 3v2m0 14v2M3 12h2m14 0h2" stroke-width="1"/><path d="m16.8 6.6-3 7.2-6.6 3.6 2.7-7.2Z" fill="#f7f4dd" stroke="#e8f1f9" stroke-width=".6"/><path d="m16.8 6.6-4.7 5.5 1.7 1.7Z" fill="#cd635b" stroke="none"/>',
  calls:'<path fill="currentColor" stroke="none" d="M5 2.7c-2.3 0-3.8 1.3-3.5 4.3.6 6.2 9.4 15 15.5 15 2.5 0 4.3-1.2 4.3-3.4l-4.9-3.9-2.6 2.1c-3.2-1.4-5.9-4-7.3-7.3l2-2.6Z"/>',
  alarms:'<circle cx="12" cy="12.4" r="9.1" fill="#fff9e5" stroke="#4a4338" stroke-width="1"/><path d="M12 5v1m0 13v1M4.5 12.4h1m13 0h1M7 6.9l.7.7m8.6 8.6.7.7M7 17.8l.7-.7m8.6-8.6.7-.7" stroke="#6a6255" stroke-width=".8"/><path d="M12 7.5v5l3.6 2.3" stroke="#393b38" stroke-width="1.5"/><circle cx="12" cy="12.4" r="1" fill="#393b38" stroke="none"/>',
  drafts:'<rect x="2" y="4.5" width="20" height="15" rx="1.5" fill="#fff9e8" stroke="#937048" stroke-width="1"/><path d="m2.8 5.4 9.2 7.5 9.2-7.5M3 18.5l6.3-6m5.4 0 6.3 6" stroke="#c3a77a" stroke-width="1.2"/>',
  music:'<path fill="currentColor" stroke="none" d="m10 4 11-2v15.2c0 2-2.1 3.2-4.4 3.2-2 0-3.2-1-3.2-2.3 0-1.7 2-3.1 4.3-3.1.6 0 1.2.1 1.6.3V6.4L12 7.7v11.4c0 2-2.1 3.3-4.4 3.3-2.1 0-3.4-1-3.4-2.4 0-1.7 2-3.1 4.4-3.1.5 0 1 .1 1.4.2Z"/>',
  reminders:'<rect x="3" y="2" width="18" height="20" rx="1.4" fill="#fff9e8" stroke="#a39377" stroke-width=".9"/><path d="M8 7h10M8 12h10M8 17h10" stroke="#ac9b7f" stroke-width=".8"/><path d="m4.5 6.8 1 1 1.5-2m-2.5 6 1 1 1.5-2" stroke="#957449" stroke-width=".9"/><circle cx="5.8" cy="17" r=".7" fill="#ac9b7f" stroke="none"/>',
  passes:'<path d="M2 5h20v4.4a2.6 2.6 0 0 0 0 5.2V19H2v-4.4a2.6 2.6 0 0 0 0-5.2Z" fill="#fff2cd" stroke="#687b77" stroke-width="1"/><path d="M8 5v2m0 2v2m0 2v2m0 2v2M11 9h8m-8 4h6m-6 3h8" stroke="#8a967e" stroke-width="1"/>',
  settings:gear(12,12,10,5.9)+'<circle cx="12" cy="12" r="4.8" stroke-width="1.1"/><circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none"/><path d="M12 7.4v2.6m0 4v2.6M7.4 12H10m4 0h2.6M8.7 8.7l1.8 1.8m3 3 1.8 1.8m-6.6 0 1.8-1.8m3-3 1.8-1.8" stroke-width="1"/>',
  list:'<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1" fill="currentColor"/><circle cx="3.5" cy="12" r="1" fill="currentColor"/><circle cx="3.5" cy="18" r="1" fill="currentColor"/>',
  edit:'<path d="m4 16 11-11 4 4L8 20H4Z"/><path d="m13.5 6.5 4 4M13 21h8"/>',
  copy:'<rect x="7" y="7" width="13" height="14" rx="1.5"/><path d="M16 7V3H3v14h4"/>',
  plus:'<path d="M12 4v16M4 12h16" stroke-width="2.4"/>',
  find:'<circle cx="10" cy="10" r="6.6"/><path d="m15 15 6 6" stroke-width="2.5"/>',
  bookmark:'<path d="M6 3h12v18l-6-4-6 4Z"/>',
  heart:'<path d="M12 21 3.4 12.5C-2 6.5 6 0 12 6c6-6 14 0 8.6 6.5Z"/>',
  person:'<circle cx="12" cy="7" r="4"/><path d="M4 22v-3a8 8 0 0 1 16 0v3"/>',
  photo:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8" cy="8" r="1.5"/><path d="m3 17 6-6 4 4 3-4 5 6"/>',
  video:'<rect x="2" y="5" width="14" height="14" rx="2"/><path d="m16 10 6-4v12l-6-4"/>',
  check:'<circle cx="12" cy="12" r="9"/><path d="m7 12 3 3 7-7"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  star:'<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21 7 14.2 2 9.3l6.9-1Z"/>',
  play:'<path d="m8 4 12 8-12 8Z" fill="currentColor" stroke="none"/>',
  back:'<path d="m15 4-8 8 8 8"/>',
  send:'<path d="m2 3 20 9-20 9 4-9Zm4 9h16"/>'
 };
 let petals='';for(let i=0;i<14;i++)petals+='<ellipse cx="12" cy="6.5" rx="2.1" ry="4.3" transform="rotate('+(i*360/14)+' 12 12)" fill="'+(i%2?'#f4bc24':'#ffe36a')+'" stroke="#b5820d" stroke-width=".35"/>';
 paths.photos=petals+'<circle cx="12" cy="12" r="4.1" fill="#66502e" stroke="#a77828" stroke-width=".8"/><circle cx="10.9" cy="10.8" r="1.1" fill="#ac874a" stroke="none"/>';
 function tool(label){let kind=/复制/.test(label)?'copy':/编辑|新建草稿|留一句/.test(label)?'edit':/新建|添加|联系人/.test(label)?'plus':/搜索/.test(label)?'find':/通讯录/.test(label)?'person':/日期|历史|最近|所有通话/.test(label)?'clock':/标题|列表|聊天|清单|未发送/.test(label)?'list':/相簿|照片|导入|显影|封面/.test(label)?'photo':/视频|分镜/.test(label)?'video':/收藏|书签/.test(label)?'star':/已购|完成|使用|发送/.test(label)?'check':/喜欢/.test(label)?'heart':'list';return svg(paths[kind]);}
 root.PhoneIcons={app:key=>svg(paths[key]||paths.list),tool,gear};
})(window);
