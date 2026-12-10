const {test}=require('node:test'),assert=require('node:assert/strict'),M=require('../sticker-model.js');
test('format-neutral imports handle links, markdown and JSON aliases without unsafe image sources',()=>{
 const rows=M.parse('开心：https://example.com/a.gif\n![疑问](https://example.com/b.png)\nhttps://example.com/c.webp\n无效');
 const result=M.merge([],rows);assert.equal(result.added,3);assert.equal(result.invalid,1);assert.equal(result.items[0].name,'开心');
 assert.equal(M.source('javascript:alert(1)'),'');assert.equal(M.source('https://user:secret@example.com/a.png'),'');assert.equal(M.source('data:text/html;base64,AA=='),'');assert.equal(M.source('data:image/gif;base64,R0lGODlh'),'data:image/gif;base64,R0lGODlh');
 assert.equal(M.merge([],M.parse(JSON.stringify({myStickers:[{name:'一',data:'https://example.com/a',group:'日常'}]}))).items[0].category,'日常');
 assert.throws(()=>M.parse('{bad'));assert.throws(()=>M.parse('{"other":[]}'));
});
test('reimports skip duplicates, preserve existing metadata, and use the chosen target group',()=>{
 const old=[{id:1,name:'开心',src:'https://example.com/a.gif',category:'常用',lastUsedAt:7}],original=JSON.stringify(old);
 const result=M.merge(old,[{name:'开心',src:'https://example.com/a.gif'},{name:'新',url:'https://example.com/b.png'}],'常用');assert.equal(result.added,1);assert.equal(result.duplicate,1);assert.equal(JSON.stringify(old),original);assert.equal(result.items[0].lastUsedAt,7);assert.equal(result.items[1].category,'常用');
 const exported={format:'ceshi-expressions',stickers:result.items};assert.equal(M.merge([],M.parse(JSON.stringify(exported))).added,2);
});
test('recent, ungrouped and text filters retain stable original data',()=>{
 const rows=[{id:1,name:'笑',category:'默认',lastUsedAt:0},{id:2,name:'哭',category:'心情',lastUsedAt:20},{id:3,name:'开心',category:'心情',lastUsedAt:50}];assert.deepEqual(M.filter(rows,'recent').map(s=>s.id),[3,2]);assert.deepEqual(M.filter(rows,'ungrouped').map(s=>s.id),[1]);assert.deepEqual(M.filter(rows,'心情','开心').map(s=>s.id),[3]);assert.equal(rows[0].id,1);
});
test('matching defaults on, is isolated per contact, respects allowed groups and never chooses an unrelated fallback',()=>{
 const rows=[{name:'开心',src:'https://example.com/a.gif',category:'日常'},{name:'开心大笑',src:'https://example.com/b.gif',category:'日常'},{name:'委屈',src:'https://example.com/c.gif',category:'情绪'}];
 assert.equal(M.enabled({}),true);assert.equal(M.match({},rows,'开心').name,'开心');assert.equal(M.match({stickerMatchingEnabled:false},rows,'开心'),null);assert.equal(M.match({disabledStickerCategories:['日常']},rows,'开心'),null);assert.equal(M.match({},rows,'不存在'),null);assert.equal(M.match({},rows,'开'),null);assert.equal(M.match({},rows,'委').name,'委屈');assert.equal(rows.length,3);
});
