const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const source=read('x-forum.js');
const window={XForumBridge:{},XForumModel:{},ForumApp:{}};
vm.runInNewContext(source.replace('const X=window.XForum=', 'window.handlers=handlers;const X=window.XForum='),{window, document:{addEventListener(){}}});
test('X directory includes each public route once and uses known overlay actions',()=>{
 const context={};
 vm.runInNewContext(read('tools/x-directory.js').split('const note=')[0]+'this.names=entries.map(([id])=>id);})();',context);
 const pages=Array.from(context.names).filter(key=>!key.includes('.'));
 assert.deepEqual(pages.sort(),Array.from(window.XForum.routes).sort());
 for(const key of context.names.filter(x=>x.includes('.'))){
   const [page,action]=key.split('.');
   assert.ok(pages.includes(page),key);
   assert.equal(typeof window.handlers[action],'function',key);
 }
});
test('X static button actions have handlers',()=>{
 const actions=new Set([...source.matchAll(/\b(?:action|actRow|ib|button)\('([a-z-]+)'/g)].map(m=>m[1]));
 assert.ok(actions.size>80);
 assert.deepEqual([...actions].filter(a=>typeof window.handlers[a]!=='function'),[]);
});
test('X host and isolated review use matching UI versions',()=>{
 const assets=html=>read(html).match(/x-(?:forum(?:-engine|-model)?|controls|reference)\.(?:js|css)\?v=\d+/g);
 assert.deepEqual(assets('index.html'),assets('tools/x-forum-check.html'));
 assert.ok(!read('index.html').includes('x-directory.js'));
});
