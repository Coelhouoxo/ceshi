const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const R=require('../else/runtime.js');
const valid={id:1,state:{worldData:{title:'世界',npcs:[]},storyLog:[],playerStats:{}}};
test('Else normalizes both API roots and completion URLs without duplicating paths',()=>{
 for(const url of ['https://example.com/v1','https://example.com/v1/','https://example.com/v1/chat/completions/'])assert.equal(R.apiRoot(url),'https://example.com/v1');
 assert.throws(()=>R.apiRoot('javascript:bad'));assert.throws(()=>R.apiRoot(''));
});
test('simulator saves are validated before loading or importing',()=>{
 assert(R.validSave(valid));for(const bad of [null,{},[],{state:{}},{state:{worldData:{title:'bad'},storyLog:[],playerStats:{}}}])assert(!R.validSave(bad));
});
test('corrupt storage falls back without erasing original saved bytes',()=>{
 const data=new Map([['ai_sim_saves','not JSON']]),storage={getItem:k=>data.get(k)};
 const ctx=vm.createContext({localStorage:storage});vm.runInContext(fs.readFileSync(require.resolve('../else/runtime.js'),'utf8'),ctx);
 assert.equal(ctx.ElseRuntime.saves().length,0);assert.equal(data.get('ai_sim_saves'),'not JSON');
 data.set('ai_sim_saves',JSON.stringify([valid,{}]));assert.equal(ctx.ElseRuntime.saves().length,1);
});
test('desktop icon and label launch Else while Music remains a placeholder',()=>{
 const html=fs.readFileSync(require.resolve('../index.html'),'utf8');
 const elseTile=html.slice(html.indexOf('data-home-item="cloud"'),html.indexOf('data-home-item="beautify"',html.indexOf('data-home-item="cloud"')));
 assert.equal((elseTile.match(/MiuElse.open\(\)/g)||[]).length,2);assert(!elseTile.includes('data-home-pick-image'));
 assert(html.includes('src="else-app.js?v=1"'));assert(html.includes('更换 Music 图标'));
});
test('parent bridge accepts messages only from the simulator frame on the same origin',()=>{
 const s=fs.readFileSync(require.resolve('../else-app.js'),'utf8');assert(s.includes('event.origin !== location.origin'));assert(s.includes('event.source !== frame?.contentWindow'));assert(s.includes('if (page) return'));assert(s.includes('page.hidden = true'));
 const child=fs.readFileSync(require.resolve('../else/source.jsx'),'utf8');assert(child.includes('event.source !== window.parent'));assert(child.includes('event.origin !== location.origin'));assert(child.includes("'ai_sim_draft'"));
});
test('runtime ships local compiled assets and no CDN/Babel execution dependencies',()=>{
 const html=fs.readFileSync(require.resolve('../else/index.html'),'utf8');assert(!/https?:|text\/babel/.test(html));
 for(const file of ['app.js','app.css','base.css','runtime.js','vendor/react.production.min.js','vendor/react-dom.production.min.js'])assert(fs.statSync(require.resolve('../else/'+file)).size>100);
});
test('generated worlds must contain usable typed lists before entering character creation',()=>{
 const world={title:'书店',description:'街角书店',intro:'开门营业',attributes:['经营'],npcs:['邻居'],goals:['盈利'],locations:['店内']};assert(R.validWorld(world));assert(!R.validWorld({...world,npcs:null}));assert(!R.validWorld({...world,attributes:[{}]}));
});
