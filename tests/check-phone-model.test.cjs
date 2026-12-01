const assert=require('node:assert/strict'),A=require('../check-phone-model.js');
const old={messages:[{name:'朋友',incoming:'旧格式消息',reply:'收到'}],memos:[{title:'旧日记',text:'仍保留'}],shopping:[],tiktok:[],search:[]};
assert.equal(A.normalize(old).messages[0].incoming,'旧格式消息');assert.deepEqual(A.normalize(old).calls,[]);
assert.equal(A.normalize({calls:[null,7,{},['bad']]}).calls.length,1);
const next=A.parse('```json\n{"calls":[{"name":"同事"}]}\n```',old);assert.equal(next.memos[0].text,'仍保留');assert.equal(next.calls[0].name,'同事');
for(const invalid of ['{}','{"calls":null}','{"calls":{}}','{"memos":[','[]'])assert.throws(()=>A.parse(invalid,old));
const raw={messages:[{name:'<img src=x onerror=alert(1)>',chatHistory:[{text:'<script>alert(1)</script>'}]}]};
const safe=A.html(raw);assert(!safe.messages[0].name.includes('<'));assert(safe.messages[0].chatHistory[0].text.includes('&lt;script&gt;'));assert(raw.messages[0].name.includes('<img'));
const prompt=A.prompt({name:'角色',persona:'夜班的修复师',recent:'刚谈到修钟表',time:'角色时间22:30',previous:'已有联系人小陈'});
for(const key of A.modules)assert(prompt.includes(key));assert(prompt.includes('已有联系人小陈'));assert(prompt.includes('夜班的修复师'));assert(prompt.includes('刚谈到修钟表'));assert(prompt.includes('不平白编造'));assert(prompt.includes('禁止 HTML'));
console.log('Passed: old-record compatibility, partial response preservation, invalid response rejection, escaped display, nine grounded prompt modules.');

// A scoped response must never alter an unselected app, even if the model returns extra keys.
const baseline=A.normalize(Object.fromEntries(A.modules.map(k=>[k,[{id:k,title:'旧'+k}]])));
baseline.phoneThreads={user:[{text:'手动回复'}]};baseline.appState={albumStars:['保留']};
for(const scope of A.modules){
 const response=Object.fromEntries(A.modules.map(k=>[k,[{id:'new-'+k,title:'新'+k}]]));
 const scoped=A.parse(JSON.stringify(response),baseline,scope);
 for(const k of A.modules)assert.deepEqual(scoped[k],k===scope?response[k]:baseline[k]);
 assert.deepEqual(scoped.phoneThreads,baseline.phoneThreads);assert.deepEqual(scoped.appState,baseline.appState);
 assert(A.prompt({name:'角色',scope}).includes('只输出这些顶层键："'+scope+'"'));
}
for(const value of [null,[],[null],[1],{},'bad'])assert.throws(()=>A.parse(JSON.stringify({memos:value}),baseline,'memos'));
assert.throws(()=>A.parse('{"calls":[]}',baseline,'memos'));
assert.throws(()=>A.parse('{"memos":[{}]}',baseline,'unknown'));
assert.deepEqual(A.parse('{"memos":[{"title":"新的"}],"calls":null}',baseline,'memos').calls,baseline.calls);
const preserved=A.parse('{"memos":[{"title":"新备忘"}]}',{memos:[{id:'local',title:'自己写的',local:true}]},'memos');
assert(preserved.memos.some(r=>r.id==='local'));
console.log('Passed: every scoped module isolated, invalid target rejected, extra modules ignored, local records retained.');

const multi=A.parse('{"memos":[{"title":"新日记"}],"calls":[{"name":"新通话"}],"shopping":[{"title":"不应修改"}]}',baseline,['memos','calls']);
assert.equal(multi.memos[0].title,'新日记');assert.equal(multi.calls[0].name,'新通话');assert.deepEqual(multi.shopping,baseline.shopping);
assert.throws(()=>A.parse('{"memos":[{}]}',baseline,['memos','calls']));assert.throws(()=>A.parse('{}',baseline,[]));
assert.deepEqual(A.scopes(['memos','memos','calls']),['memos','calls']);
