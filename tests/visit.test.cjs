const test=require('node:test');
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync('visit.js','utf8')
 .replace('return {settings,ask,context,offer,', 'return {thread,identity,stepsOf,memory,decode,context,pages,prefs,mayReply,recent,');
function setup(){
 const win={},doc={addEventListener(){},body:{append(){}},createElement:()=>({}),getElementById:()=>({classList:{contains:()=>true}})};
 const list=[{id:1,messages:[{text:'看下手机'}]},{id:2,name:'A'},{id:3,name:'B',isBlocked:true},{id:4,name:'C'}];
 new Function('window','document','addEventListener','chatList','currentChatId',source)(win,doc,()=>{},list,1);
 return {api:win.PhoneVisit,c:list[0]};
}
test('manual by default, independent allowlist and exclusions',()=>{
 const {api,c}=setup();
 assert.equal(api.context(c),'');
 assert.deepEqual(api.pages(c,api.prefs(c)),[]);
 const p={...api.prefs(c),people:[1,2,3],reply:'except',except:[2]};
 assert.deepEqual(api.pages(c,p).map(x=>x.peer.id),[2]);
 assert.equal(api.mayReply(p,2),false);
 assert.equal(api.mayReply({...p,reply:'off'},2),false);
});
test('no hidden, recalled, failed or excluded messages in inspection',()=>{
 const {api,c}=setup();
 for(const field of ['isRecalled','isFailed','isHidden','isContextDisabled','isLoading'])c.messages.push({text:'hidden',[field]:true});
 assert.deepEqual(api.recent(c,1),[{text:'看下手机',self:false}]);
 c.phoneVisit={mode:'topic'};
 assert.match(api.context(c),/phoneVisit/);
 c.visitAsked=Date.now();assert.equal(api.context(c),'');
 c.visitLog=[{note:'past'}];c.phoneVisit.memory=false;
 assert.equal(api.context(c),'');
});
test('visit accepts fenced, streaming and plain model replies without inventing sends',()=>{
 const {api:{decode}}=setup();
 const frame=content=>JSON.stringify({choices:[{message:{content}}]});
 assert.deepEqual(decode(frame('先看看\n```json\n{"index":"2","say":"嗯"}\n```')),{index:2,say:'嗯'});
 const stream=['{"say":','"你好"}'].map(content=>'data: '+JSON.stringify({choices:[{delta:{content}}]})).join('\n');
 assert.equal(decode(stream+"\ndata: [DONE]").say,"你好");
 assert.deepEqual(decode(frame('就看看。')),{say:'就看看。'});
 assert.throws(()=>decode(frame('{"say":')),/不完整/);
 assert.throws(()=>decode(frame('')),/空内容/);
});
test('same display name cannot change authorship of a conversation or proxy reply',()=>{
 const {api,c}=setup();
 c.realName='访客';
 const peer={id:2,name:c.name,realName:'联系人',messages:[
   {text:'机主消息',isSelf:true},{text:'联系人消息',isSelf:false},
   {text:'访客代回',isSelf:true,sentByCharacter:1,visitAuthor:'访客'},
   {text:'其他人代回',isSelf:true,sentByCharacter:4},{text:'不显示',isHidden:true}
 ]};
 const viewed=api.thread(peer,c,10);
 assert.deepEqual(viewed.消息.map(m=>m.发言人.身份),['机主','当前联系人','你本人代回','其他角色代回']);
 assert.equal(viewed.消息[1].发言人.编号,2);
 assert.equal(viewed.消息[2].发言人.编号,1);
 assert.equal(api.thread(peer,peer,10).消息[1].发言人.身份,'你本人');
 assert.equal(api.thread(peer,peer,10).消息[2].发言人.身份,'其他角色代回');
 assert.ok(!JSON.stringify(viewed).includes('看下手机'));
});
test('legacy visit log preserves semicolons within a reaction and separates contacts',()=>{
 const {api,c}=setup();
 const old={pages:['聊天 · 甲','聊天 · 乙'],note:'聊天 · 甲：先说；再说；聊天 · 乙：另一个人'};
 assert.deepEqual(api.stepsOf(old).map(x=>x.events[0].text),['先说；再说','另一个人']);
 c.visitLog=[old,{actorId:4,steps:[{page:'私密',events:[{kind:'say',text:'他人记录'}]}]}];
 assert.equal(api.memory(c,{memory:true}).length,1);
 assert.equal(api.memory(c,{memory:true})[0].浏览.length,2);
 assert.deepEqual(api.memory(c,{memory:false}),[]);
});
