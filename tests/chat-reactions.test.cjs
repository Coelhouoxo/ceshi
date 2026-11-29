const assert=require('node:assert/strict');const R=require('../chat-reactions.js');
const user=text=>({isSelf:true,text});
(async()=>{
 const a=user('old'),b=user('recent'),c=user('latest'),own={isSelf:false,text:'assistant'},hidden={...user('secret'),isHidden:true};
 const chat={aiReactionsEnabled:true,aiReactionMessageCount:2,messages:[a,b,own,hidden,c]};
 const request=R.prepare(chat);assert.deepEqual([...request.targets.values()],[b,c]);assert(!request.prompt.includes('secret'));assert(!request.prompt.includes('"old"'));assert(!request.prompt.includes('"assistant"'));
 let writes=0;const save=async()=>{writes++};
 assert.equal(await R.apply(chat,{reactions:[{messageId:'r1',emoji:'🫶🏽'},{messageId:'r2',emoji:'❤️'},{messageId:'r2',emoji:'😂'},{messageId:'r9',emoji:'👍'}]},request,save),2);
 assert.equal(b.bubbleReactions.assistant.emoji,'🫶🏽');assert.equal(c.bubbleReactions.assistant.emoji,'❤️');assert.equal(writes,1);assert(!own.bubbleReactions);
 chat.aiReactionsEnabled=false;assert.equal(R.prepare(chat).prompt,'');assert.equal(await R.apply(chat,{reactions:[{messageId:'r1',emoji:'😊'}]},request,save),0);
 chat.aiReactionsEnabled=true;chat.messages.splice(chat.messages.indexOf(b),1);c.isRecalled=true;assert.equal(await R.apply(chat,{reactions:[{messageId:'r1',emoji:'👍'},{messageId:'r2',emoji:'👍'}]},request,save),0);
 c.isRecalled=false;chat.aiReactionMessageCount=1;const latest=R.prepare(chat);c.bubbleReactions.user={emoji:'🎉'};const before=c.bubbleReactions.assistant;
 await assert.rejects(R.apply(chat,{reactions:[{messageId:'r1',emoji:'😂'}]},latest,async()=>{throw Error('db failed')}));assert.equal(c.bubbleReactions.assistant,before);assert.equal(c.bubbleReactions.user.emoji,'🎉');
 assert.equal(await R.apply(chat,{reactions:[{messageId:'r1',emoji:'text'}]},latest,save),0);
 const prior=R.prepare(chat);chat.messages.push(user('new message'));assert.equal(await R.apply(chat,{reactions:[{messageId:'r1',emoji:'👍'}]},prior,save),0);
 assert.equal(R.material({bubbleUserColor:'000000'},'user',true,true).paint,'#000000');assert.equal(R.material({bubbleAiColor:'abcdef'},'assistant',false,false).paint,'#ABCDEF');assert.equal(R.material({},'user',true,true).blur,'none');assert(!R.material({},'user',true,true).paint.includes('d9'));
 assert.equal(R.limit({aiReactionMessageCount:999}),100);assert.equal(R.limit({aiReactionMessageCount:0}),1);assert.equal(R.limit({aiReactionMessageCount:'bad'}),10);
 console.log('Passed: bounded reaction window, eligible user-only targets, disabled setting, revoked/deleted/stale targets, valid Unicode, rollback, author palette.');
})().catch(e=>{console.error(e);process.exitCode=1});
