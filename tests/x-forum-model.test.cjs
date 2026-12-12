const {test}=require('node:test'),assert=require('node:assert/strict'),M=require('../x-forum-model.js');
test('X escapes hostile content and rejects executable image sources',()=>{assert.equal(M.esc('<img onerror="x">'),'&lt;img onerror=&quot;x&quot;&gt;');assert.equal(M.image('javascript:alert(1)'),'');assert.equal(M.image('https://user:secret@example.com/a.png'),'');assert.equal(M.image('https://example.com/a.png'),'https://example.com/a.png');});
test('likes remain independent between accounts and zero cannot become negative',()=>{const p={likes:0,liked:false};const a=M.toggleLike(p,'main'),b=M.toggleLike(a,'secondary'),c=M.toggleLike(b,'main');assert.equal(M.likes(c,'main'),false);assert.equal(M.likes(c,'secondary'),true);assert.equal(c.likes,1);assert.equal(p.likes,0);assert.deepEqual(p,{likes:0,liked:false});});
test('private post visibility and immutable ownership do not follow display names',()=>{const accounts=[{id:'main',identity:{userHandle:'one'}},{id:'other',identity:{userHandle:'two'}}];const p={authorType:'user',accountId:'other',authorName:'same',handle:'one',visibility:'self'};assert.equal(M.owner(p,accounts),'other');assert.equal(M.visible(p,'main',accounts,{}),false);assert.equal(M.visible(p,'other',accounts,{}),true);assert.equal(M.owner({authorType:'user',handle:'two'},accounts),'other');});
test('thread rendering terminates cycles and preserves all replies once',()=>{const rows=[{id:1,replyTo:2},{id:2,replyTo:1},{id:3,replyTo:99}];const result=M.threads(rows);assert.equal(result.length,3);assert.equal(new Set(result.map(r=>r.record.id)).size,3);});
test('account restore rejects cross-account post overwrite and validates every owner',()=>{const incoming={format:'x-forum-backup-v1',scope:'account',accountId:'main',identity:{userNickname:'a'},posts:[{id:1,authorType:'user',accountId:'other'}],conversations:[]};assert.throws(()=>M.validateBackup(incoming),/其他账号/);assert.throws(()=>M.mergeAccountPosts([{id:1,authorType:'user',accountId:'other'}],[{id:1,authorType:'user',accountId:'main'}],'main',[],{}),/冲突/);});
test('search filters actual media records and sorts by latest without mutating storage',()=>{const rows=[{id:1,content:'晚风',timestamp:1,likes:10},{id:2,content:'晚风',timestamp:2,likes:1,images:['a']}];assert.equal(M.search(rows,'晚风','latest')[0].id,2);assert.equal(M.search(rows,'晚风','media').length,1);assert.equal(rows[0].id,1);});
test('a memory summary is invalidated when its covered messages change',()=>{const memory=global.XForumMemory,conv={messages:[{content:'one'}],summaries:[{through:1,content:'summary',fingerprint:M.fingerprint([{content:'one'}])}]};assert.equal(memory.current(conv).content,'summary');conv.messages[0].content='changed';assert.equal(memory.current(conv),null);});
test('failed summary persistence rolls back the record',async()=>{const conv={summaries:[]};await assert.rejects(()=>global.XForumMemory.append(conv,{content:'new'},async()=>{throw Error('disk full');}),/disk full/);assert.deepEqual(conv.summaries,[]);});
test('backup rejects object overrides and excessive nesting',()=>{
 assert.throws(()=>M.validateBackup(JSON.parse('{"identity":{"__proto__":{}}}')),/无效字段/);
 assert.throws(()=>M.validateBackup(Array.from({length:52}).reduce(a=>[a],{})),/嵌套/);
});

test('large avatar data URLs survive attribute escaping without weakening escaping',()=>{
 const src='data:image/jpeg;base64,'+'abcd'.repeat(32000)+'/9k=';
 assert.equal(M.esc(M.image(src)),src);
 assert.equal(M.esc(src+'"&'),src+'&quot;&amp;');
 assert.equal(M.esc('x'.repeat(21000)).length,20000);
});
