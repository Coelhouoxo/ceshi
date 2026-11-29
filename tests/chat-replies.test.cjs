const assert=require('node:assert/strict');
const R=require('../chat-replies.js');
const first={isSelf:true,text:'同一句',timestamp:1},second={isSelf:true,text:'同一句',timestamp:2},other={isSelf:false,text:'同一句'};
const chat={userRemark:'我自己',messages:[first,other,second]};
const context=R.context(first,{name:'我自己',content:'同一句'});
assert.equal(R.resolve(chat,context),first);
first.text='编辑后的内容';assert.equal(R.resolve(chat,context),first);
assert.equal(R.resolve(chat,context,0),null);
chat.messages.shift();assert.equal(R.resolve(chat,context),null);
assert.equal(R.resolve(chat,{name:'我自己',content:'同一句'}),second);
assert.equal(R.resolve(chat,{name:'角色',content:'同一句'}),other);
other.isHidden=true;assert.equal(R.resolve(chat,{name:'角色',content:'同一句'}),null);
other.isHidden=false;other.isRecalled=true;assert.equal(R.resolve(chat,{name:'角色',content:'同一句'}),null);
assert.equal(R.resolve(chat,{name:'我自己',content:''}),null);
assert.equal(R.plain('<b>你好</b>\n 世界'),'你好 世界');
console.log('Passed: stable reply identity, edits, duplicate text, deletion, sender matching, hidden/recalled originals.');
const messages=[];for(let i=0;i<10000;i++){const original={isSelf:i%2===0,text:'原文 '+i,replyKey:'key-'+i};messages.push(original,{isSelf:false,text:'回复',replyCtx:{messageKey:original.replyKey,content:original.text}});}
const started=performance.now(),indexed=R.index({messages});assert.equal(indexed.targets.size,10000);assert.equal(indexed.threads.get(messages[0])[0],messages[1]);assert.equal(indexed.positions.get(messages[19999]),19999);
console.log('Indexed 20,000 messages in '+Math.round(performance.now()-started)+' ms.');
