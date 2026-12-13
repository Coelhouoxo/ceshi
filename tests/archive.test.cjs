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
