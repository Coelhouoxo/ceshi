const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const MusicModel=require('../music-model.js');
function node(){return {style:{setProperty(){}},dataset:{},children:[],classList:{add(){},remove(){},toggle(){}},append(...children){this.children.push(...children);},setAttribute(){},removeAttribute(){},addEventListener(){},querySelector(){return null;},querySelectorAll(){return [];}};}
test('Music starts in a strict browser global scope and installs every desktop/import/player entry',()=>{
 const document={body:node(),readyState:'complete',createElement:node,createElementNS:node,querySelector(){return null;},getElementById(){return null;},addEventListener(){}};
 const browser={document,MusicModel,MusicIcons:require('../music-icons.js'),MusicGateway:{create:()=>({})},audioPlayer:{addEventListener(){}},db:{globalSettings:{get:()=>new Promise(()=>{})}},URL,structuredClone,AbortController,setTimeout:()=>0,clearTimeout(){},setInterval:()=>0,addEventListener(){}};browser.window=browser;
 assert.doesNotThrow(()=>vm.runInNewContext(fs.readFileSync(require.resolve('../music-app.js'),'utf8'),browser));
 for(const name of ['openMusicImportModal','openMusicSearchModal','toggleMusicPanel','playTrack','nextTrack','prevTrack'])assert.equal(typeof browser[name],'function',name);
 for(const name of ['open','close','play','next','previous','invite','cardAction'])assert.equal(typeof browser.MiuMusic[name],'function',name);
});
