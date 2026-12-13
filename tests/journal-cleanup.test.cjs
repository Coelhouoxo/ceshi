const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const storage=readFileSync('storage-ui.js','utf8');
const script=readFileSync('script.js','utf8');
function fixture(){
 const chat={id:2,name:'C',messages:[{text:'keep'},{text:'<img src="data:image/png;base64,AB" class="album-msg-img">'},{text:'<img src="https://example.com/x" class="album-msg-img">'}],gallery:[{id:1}],offlineMessages:[{text:'scene'}],offlineSummaries:[{content:'note'}],offlineLastSummarizedIndex:1};
 const api=new Function('chatList','saveData','t',storage.slice(storage.indexOf(' const encoder='),storage.indexOf(' async function scan('))+';return {collectContent,removeContent}');
 let ok=true;
 const {collectContent,removeContent}=api([chat],async()=>ok,x=>x);
 const list=[];collectContent(structuredClone(chat),'chats',list);
 return {chat,removeContent,field:(key,plain=false)=>list.find(x=>x.key===key&&!!x.month===plain),fail:()=>ok=false};
}
test('cleaning local pictures keeps text, linked images and memories',async()=>{
 const {chat,removeContent,field}=fixture();
 await removeContent([field('messages')]);
 assert.deepEqual(chat.messages.map(m=>m.text),['keep','[图片已清理]','<img src="https://example.com/x" class="album-msg-img">']);
 assert.equal(chat.offlineSummaries.length,1);
});
test('cleanup refuses a changed album before clearing any selected data',async()=>{
 const {chat,removeContent,field}=fixture();
 chat.gallery.push({id:3});
 await assert.rejects(removeContent([field('offlineMessages'),field('gallery')]));
 assert.equal(chat.gallery.length,2);assert.equal(chat.offlineMessages.length,1);
});
test('cleanup restores original values on failed write',async()=>{
 const {chat,removeContent,field,fail}=fixture(),old=structuredClone(chat);
 fail();await assert.rejects(removeContent([field('offlineMessages'),field('gallery')]));
 assert.deepEqual(chat,old);
});
test('hidden, failed, system and unfinished turns do not enter summaries or recent context',()=>{
 const valid=new Function(script.match(/function offlineValid.*$/m)[0]+';return offlineValid')();
 for(const flag of ['isLoading','isHidden','isSystem','isError'])assert.equal(valid({[flag]:true}),false);
 assert.equal(valid({text:'visible'}),true);
});
test('automatic summary hides only archived turns and rolls back failed writes',async()=>{
 const make=new Function('executeOfflineSummaryApi','saveData','Journal','currentOfflineChatId','summaryJobs',
  script.match(/function offlineValid.*$/m)[0]+'\n'+script.slice(script.indexOf('async function archiveStory('),script.indexOf('async function executeOfflineSummaryApi('))+';return archiveStory');
 const c={id:1,offlineSettings:{hideAfter:true},offlineMessages:[{text:'first'},{isHidden:true},{text:'next'}],offlineSummaries:[]};
 let success=false;
 const archive=make(async(c,rows)=>{assert.equal(rows.length,1);return 'ok'},async()=>success,{sync(){}},null,new WeakSet());
 await assert.rejects(archive(c,0,2,'',true));assert.equal(c.offlineSummaries.length,0);assert.ok(!c.offlineMessages[0].isHidden);
 success=true;await archive(c,0,2,'',true);
 assert.equal(c.offlineLastSummarizedIndex,2);assert.equal(c.offlineSummaries.length,1);
 assert.deepEqual(c.offlineMessages.map(m=>!!m.isHidden),[true,true,false]);
});

test('selected text clears in place without removing local photos or linked images',async()=>{
 const {chat,removeContent,field}=fixture();
 await removeContent([field('messages',true)]);
 assert.equal(chat.messages[0].isContextDisabled,true);
 assert.equal(chat.messages[0].text,'[已清理]');
 assert.match(chat.messages[1].text,/data:image/);
 assert.match(chat.messages[2].text,/https:/);
});
