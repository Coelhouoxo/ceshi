const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {createHash}=require('node:crypto');
const src=readFileSync('archive.js','utf8');
const archive=new Function('document','window','addEventListener',src.replace('return {ready,attach','return {normalize,validate,merge,split,join,seal,open,ready,attach')+';return Archive;')(
  {createElement:()=>({style:{},showModal(){}}),body:{append(){}}},{},()=>{});
test('X engine including the prompt templates matches reviewed baseline 358acff',()=>{
  assert.equal(createHash('sha256').update(readFileSync('x-forum-engine.js')).digest('hex'),
    'bc0e8ab6591d6c9c928c81a483aceb8900a6e3413381a1064ce86c09c6f64ab6');
});
test('old archive merges without erasing new messages, attachments or intentional repeats',()=>{
  const a={id:1,messages:[{text:'ok'},{text:'ok'},{id:2,text:'new'}],gallery:[{id:4}]};
  const b={id:1,messages:[{text:'ok'},{id:2,text:'old'},{id:3,text:'extra'}]};
  const out=archive.merge(a,b);
  assert.deepEqual(out.messages.map(m=>m.text),['ok','ok','new','extra']);
  assert.deepEqual(out.gallery,a.gallery);
  assert.deepEqual(archive.merge(out,b),out);
});
test('reject invalid tables, duplicate records and writes to archive journal',()=>{
  for(const data of [{foo:[]},{chats:[{}]},{apiConfig:[{id:1},{id:1}]},{globalSettings:[{id:'archive.pending'}]}])
    assert.throws(()=>archive.validate({data,local:{},forum:{}}));
  archive.validate(archive.normalize({type:'forum_split',forum:{posts:[],dms:[{id:'x'}]}}));
});
test('encrypted split export authenticates all parts and round trips binary media',async()=>{
  const orig={file:new Blob(['音乐']),message:'private-sentinel'};
  const enc=await archive.seal(orig,'sample-1');
  assert.ok(!JSON.stringify(enc).includes(orig.message));
  const parts=archive.split(enc,40);
  assert.throws(()=>archive.join(parts.slice(1)));
  assert.throws(()=>archive.join([parts[0],...parts.slice(0,-1)]));
  const file=archive.join(parts.reverse());
  await assert.rejects(archive.open(file,'sample-2'));
  const decoded=await archive.open(file,'sample-1');
  assert.equal(await decoded.file.text(),'音乐');
  assert.equal(decoded.message,orig.message);
});

test('compressed backup checks sizes and rejects missing and unrelated parts',async()=>{
  const orig={body:'消息'.repeat(5000),media:new Blob(['audio'])};
  const enc=await archive.seal(orig,'long-password',true);
  assert.equal(enc.format,'miu5-locked');
  const parts=archive.split(enc,64);
  assert.ok(parts.length>1);
  assert.throws(()=>archive.join(parts.slice(1)));
  assert.throws(()=>archive.join([{...parts[0],salt:'alien'},...parts.slice(1)]));
  for(const size of [enc.size+1,enc.size-1,536870913])await assert.rejects(archive.open({...enc,size},'long-password'));
  const decoded=await archive.open(archive.join(parts.reverse()),'long-password');
  assert.equal(decoded.body,orig.body);
  assert.equal(await decoded.media.text(),'audio');
});

test('selective restore isolates credentials, music, wallet, galleries and forum',()=>{
  const ui=readFileSync('storage-ui.js','utf8').replace('return {open,close,password,','return {partition,pick,open,close,password,');
  const {partition,pick}=new Function('document','window',ui+';return window.StorageUI;')(
    {createElement:()=>({dataset:{}}),body:{append(){}}},{});
  const settings=[{id:'main'},{id:'music-app-v1'}];
  const groups=partition({data:{globalSettings:settings,apiConfig:[{id:1}],playlist:[{id:2}],chats:[{id:3,messages:[]}]},
    local:{miu_wallet_data:'{}'},forum:{forumPosts:[]},galleries:[{chatId:3,gallery:[]}]});
  assert.throws(()=>pick(groups,new Set()));
  const music=pick(groups,new Set([2]));
  archive.validate(music);
  assert.deepEqual(music,{format:'miu4',data:{globalSettings:[settings[1]],playlist:[{id:2}]},local:{},forum:{}});
  assert.deepEqual(pick(groups,new Set([1,2])).data.globalSettings,settings);
  assert.equal(pick(groups,new Set([0])).galleries[0].chatId,3);
  assert.deepEqual(pick(groups,new Set([4])).local,{miu_wallet_data:'{}'});
});
