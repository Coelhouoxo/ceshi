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
test('binding, switches and ascending depth govern injection without keyword gating',()=>{
 const book=(id,p,d,extra={})=>m.save({id},{name:'书'+id,content:'正文'+id,position:p,depth:d,enabled:true,...extra});
 const books=[book(1,'before',100),book(2,'before',0),book(3,'before',10,{enabled:false}),book(4,'after',5,{boundCharId:9}),book(5,'chat',100),book(6,'break',100),book(7,'after',1)];
 const slots=m.collect(books,{id:9,worldBooks:['1',2,3,5,6]});
 assert.deepEqual(slots.before.map(e=>e.depth),[0,100]);assert.equal(slots.after.length,1);assert.ok(!m.context(slots).includes('正文3'));assert.ok(!m.context(slots).includes('正文7'));
 const sys=m.system(slots,'CORE','PERSONA','REST');
 assert.ok(sys.indexOf('正文6')<sys.indexOf('CORE'));assert.ok(sys.indexOf('CORE')<sys.indexOf('正文2'));assert.ok(sys.indexOf('正文1')<sys.indexOf('PERSONA'));assert.ok(sys.indexOf('PERSONA')<sys.indexOf('正文4'));
 const payload=m.payload(slots,sys,[{role:'user',content:'HELLO'}]);assert.equal(payload[1].content,'HELLO');assert.ok(payload[2].content.includes('正文5'));
 assert.equal(m.collect(books,{id:9,worldBooks:[1]},b=>b.id===1).before.length,0);
});
test('legacy disabled sections remain excluded during generation, zero survives and invalid depth defaults',()=>{
 const slots=m.collect([{id:1,name:'legacy',triggerType:'keyword',entries:[{content:'YES',enabled:true,depth:0},{content:'NO',enabled:false,depth:10}]}],{id:9,worldBooks:[1]});
 assert.ok(m.context(slots).includes('YES'));assert.ok(!m.context(slots).includes('NO'));assert.equal(m.depth(''),100);assert.equal(m.depth(0),0);assert.equal(m.depth(-3),0);assert.equal(m.depth(900),900);
});
