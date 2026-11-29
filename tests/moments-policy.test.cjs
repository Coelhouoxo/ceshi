const assert=require('node:assert/strict');
const fs=require('node:fs');const vm=require('node:vm');
const {canSee,sorted}=require('../moment-policy.js');
const now=Date.now(),a={id:1},b={id:'2'},base={id:now,userId:'me'};
assert(canSee(base,a));assert(!canSee({...base,visibility:'private'},a));
assert(canSee({...base,visibility:'private'},'me'));
assert(canSee({...base,visibility:'include',audienceIds:['1']},a));
assert(!canSee({...base,visibility:'include',audienceIds:['1']},b));
assert(!canSee({...base,visibility:'include'},a));
assert(!canSee({...base,visibility:'exclude',audienceIds:[1]},a));
assert(canSee({...base,visibility:'exclude',audienceIds:[1]},b));
assert(!canSee(base,a,{momentBlockedIds:['1']}));
assert(!canSee({...base,id:now-4*86400000},a,{momentVisibleDays:3},now));
assert(canSee({...base,id:now-4*86400000,pinned:true},a,{momentVisibleDays:3},now));
const posts=[{id:10,userId:1},{id:2,userId:1,pinned:true,pinnedAt:100},{id:11,userId:2}];
assert.deepEqual(sorted(posts,'1').map(m=>m.id),[2,10]);
assert.deepEqual(sorted(posts).map(m=>m.id),[11,10,2]);
assert.deepEqual(sorted(posts,'all',{momentMutedIds:['1']}).map(m=>m.id),[11]);
const source=fs.readFileSync(require.resolve('../moments.js'),'utf8');
const start=source.indexOf(' function aiPrompt('),end=source.indexOf(' window.initMoments=',start);
const mine={id:42,userId:1,content:'纪念日'},other={id:43,userId:2},user={id:44,userId:'me'};
let writes=0;
const ctx={momentList:[mine,other,user],Date,JSON,find:id=>ctx.momentList.find(m=>m.id==id),textOf:String,persist:async()=>{writes++},render:()=>{}};
vm.createContext(ctx);vm.runInContext(source.slice(start,end),ctx);
(async()=>{
 assert.equal(await ctx.applyAiDecision(a,{action:'PIN',targetId:43}),false);
 assert.equal(await ctx.applyAiDecision(a,{action:'PIN',targetId:44}),false);
 assert.equal(writes,0);
 assert.equal(await ctx.applyAiDecision(a,{action:'PIN',targetId:42}),true);assert(mine.pinned);
 await ctx.applyAiDecision(a,{action:'UNPIN',targetId:42});assert.equal(mine.pinned,false);
 const fresh={userId:1};await ctx.applyAiDecision(a,{pinned:true},fresh);assert(fresh.pinned);
 await ctx.applyAiDecision(a,{pinned:'true'},fresh);assert.equal(fresh.pinned,false);
 assert(ctx.aiPrompt(a).includes('纪念日'));assert(!ctx.aiPrompt(a).includes('"id":43'));
 // Existing native AI path must not send invisible content or write after permission changes mid-request.
 const native=fs.readFileSync(require.resolve('../script.js'),'utf8');
 const from=native.indexOf('async function evaluateSingleAiCommentOnUserPost(');
 const until=native.indexOf('\n/**',from);
 let requests=0,change=false;const item={...base,visibility:'private',content:'PRIVATE',comments:[]};
 const settings={};
 const ai={console:{log(){},error(){}},globalData:settings,momentList:[item],window:{getApiCredentials:()=>({endpoint:'https://test.invalid',key:'test',model:'test'})},
 canReadMoment:(m,c)=>canSee(m,c,settings),getFullPersona:()=>'',db:{chats:{put:async()=>{}}},saveMomentsToDB:()=>{},renderMomentFeed:()=>{},
 fetch:async()=>{requests++;if(change)item.visibility='private';return{json:async()=>({choices:[{message:{content:'{"action":"COMMENT","content":"hello"}'}}]})}}};
 vm.createContext(ai);vm.runInContext(native.slice(from,until),ai);
 const chat={id:1,name:'A',messages:[]};await ai.evaluateSingleAiCommentOnUserPost(chat,item);assert.equal(requests,0);
 item.visibility='include';item.audienceIds=['2'];await ai.evaluateSingleAiCommentOnUserPost(chat,item);assert.equal(requests,0);
 item.audienceIds=['1'];change=true;await ai.evaluateSingleAiCommentOnUserPost(chat,item);assert.equal(requests,1);assert.equal(item.comments.length,0);
 console.log('Passed: visibility, exclusions, time range, album-only pins, AI ownership, request filtering and in-flight permission changes.');
})().catch(e=>{console.error(e);process.exitCode=1});
