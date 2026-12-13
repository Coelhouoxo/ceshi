const test=require('node:test');
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync('visit.js','utf8')
 .replace('return {settings,ask,context,offer,', 'return {decode,context,pages,prefs,mayReply,recent,');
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
