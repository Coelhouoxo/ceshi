const {test}=require('node:test');
const assert=require('node:assert/strict');
const m=require('../worldbook-model.js');
test('legacy editor retains every text; saving keeps an untouched entry archive and a flat compatibility projection',()=>{
 const entries=[{title:'one',content:'正文一',enabled:true,depth:7},{title:'two',content:'正文二',enabled:false,depth:10}];
 const old={id:1,name:'旧世界书',keywords:'雨',triggerType:'keyword',entries};
 const d=m.draft(old); assert.ok(d.content.includes('正文一'));assert.ok(d.content.includes('正文二'));assert.equal(d.depth,7);
 const saved=m.save(old,{...d,name:old.name,position:'after',depth:0});
 assert.equal(saved.entries.length,1);assert.equal(saved.entries[0].content,d.content);assert.deepEqual(saved.legacyEntries,entries);assert.equal(saved.triggerType,'always');assert.equal(saved.keywords,undefined);assert.equal(saved.depth,0);
 assert.deepEqual(old.entries,entries); assert.equal(old.keywords,'雨');
});
test('three positions and ascending depth govern injection without keyword gating',()=>{
 const book=(id,p,d,extra={})=>m.save({id},{name:'书'+id,content:'正文'+id,position:p,depth:d,enabled:true,...extra});
 const books=[book(1,'front',100),book(2,'front',0),book(3,'front',10,{enabled:false}),book(4,'middle',5),book(5,'back',100),book(7,'middle',1)];
 const slots=m.collect(books,{id:9,worldBooks:['1',2,3,4,5]});
 assert.deepEqual(slots.front.map(e=>e.depth),[0,100]);assert.equal(slots.middle.length,1);assert.ok(!m.context(slots).includes('正文3'));assert.ok(!m.context(slots).includes('正文7'));
 const sys=m.system(slots,'CORE','PERSONA','REST');
 assert.ok(sys.indexOf('正文2')<sys.indexOf('CORE'));assert.ok(sys.indexOf('CORE')<sys.indexOf('PERSONA'));assert.ok(sys.indexOf('PERSONA')<sys.indexOf('正文4'));
 const payload=m.payload(slots,sys,[{role:'user',content:'HELLO'}]);assert.equal(payload[1].content,'HELLO');assert.ok(payload[2].content.includes('正文5'));
 assert.equal(m.collect(books,{id:9,worldBooks:[1]},b=>b.id===1).front.length,0);
 assert.deepEqual(['break','before','after','chat'].map(m.position),['front','front','middle','back']);
});
test('legacy disabled sections remain excluded during generation, zero survives and invalid depth defaults',()=>{
 const slots=m.collect([{id:1,name:'legacy',triggerType:'keyword',entries:[{content:'YES',enabled:true,depth:0},{content:'NO',enabled:false,depth:10}]}],{id:9,worldBooks:[1]});
 assert.ok(m.context(slots).includes('YES'));assert.ok(!m.context(slots).includes('NO'));assert.equal(m.depth(''),100);assert.equal(m.depth(0),0);assert.equal(m.depth(-3),0);assert.equal(m.depth(900),900);
});

test('legacy automatic binding migrates once, then per-character selection is authoritative',()=>{
 const books=[{id:1,boundCharId:'9',isCharBook:true,position:'chat'}],chats=[{id:9,worldBooks:[2]},{id:10,worldBooks:[]}];
 m.migrateBindings(books,chats);assert.deepEqual(chats[0].worldBooks,[2,1]);assert.deepEqual(chats[1].worldBooks,[]);assert.equal(books[0].position,'back');assert.equal(books[0].boundCharId,undefined);
 chats[0].worldBooks=[];m.migrateBindings(books,chats);assert.deepEqual(chats[0].worldBooks,[]);
});
test('presets round-trip per character, filter removed books, preserve zero selection and do not mutate other presets',()=>{
 const books=[{id:1,name:'一'},{id:2,name:'二'}],a={worldBooks:[1]},b={worldBooks:[2]};
 const one=m.savePreset(a,'日常',[1],books);const id=one.activeWorldBookPresetId;
 const two=m.savePreset(one,'冒险',[2],books);assert.deepEqual(two.worldBooks,[2]);
 const restored=JSON.parse(JSON.stringify(two));const next=m.usePreset(restored,id,books);
 assert.deepEqual(next.worldBooks,[1]);assert.deepEqual(b.worldBooks,[2]);assert.deepEqual(a.worldBooks,[1]);assert.equal(a.worldBookPresets,undefined);
 const updated=m.savePreset(next,'日常',[],books,id);assert.equal(updated.worldBookPresets.length,2);assert.deepEqual(updated.worldBookPresets.find(p=>p.id===id).bookIds,[]);assert.deepEqual(one.worldBookPresets[0].bookIds,[1]);
 assert.deepEqual(m.usePreset(two,id,[books[1]]).worldBooks,[]);
});

test('explicitly cleared bindings are not restored by an older global backup',()=>{
 const chat={id:9,worldBooks:[],worldBookBindingVersion:2};const books=[{id:1,boundCharId:9,isCharBook:true}];m.migrateBindings(books,[chat]);assert.deepEqual(chat.worldBooks,[]);
});
