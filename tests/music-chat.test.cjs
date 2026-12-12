const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../music-app.js'),'utf8'),MusicModel=require('../music-model.js');
function node(tag){return {tag,attributes:{},dataset:{},children:[],setAttribute(k,v){this.attributes[k]=v},append(...n){this.children.push(...n)}};}
const document={createElement:node,importNode:n=>n};
function extract(prefix){return source.split('\n').find(l=>l.startsWith(' '+prefix));}
test('song, lyric and invitation cards retain compact structure and chat identity',()=>{
 const browser={M:MusicModel,document,COVER:'cover.svg',icon:()=>node('svg')};vm.createContext(browser);vm.runInContext(extract('function cardNode')+';this.make=cardNode',browser);
 for(const kind of ['song','lyric','invite']){const card=browser.make({id:123,music:{kind,lyrics:'歌词',track:{id:1,name:'夜航',artist:'林屿'}}},document,'chat-A');assert.equal(card.dataset.musicCard,'123');assert.equal(card.dataset.musicChat,'chat-A');assert.equal(card.attributes.role,'button');if(kind==='lyric'){assert.equal(card.children[0].textContent,'“歌词”');}else{assert.equal(card.children.length,3);assert.equal(card.children[0].className,'mu-art');assert.equal(card.children[1].children[1].textContent,kind==='invite'?'查看邀请':'林屿');}}
});
test('a click crossing the chat shadow boundary resolves the actual card',()=>{
 const card={matches:s=>s==='[data-music-card]'},host={matches:()=>false},browser={};vm.createContext(browser);vm.runInContext(extract('function eventCard')+';this.find=eventCard',browser);assert.equal(browser.find({target:host,composedPath:()=>[{},card,host]}),card);
});
test('invitation opens in its originating chat even when current chat changes',()=>{
 let opened;const message={id:33,music:{kind:'invite'}},browser={chatBy:id=>id==='chat-A'?{id,messages:[message]}:null,currentContact:()=>null,invitationSheet:(...args)=>opened=args,window:{}};vm.createContext(browser);vm.runInContext(extract('function cardAction')+';this.open=cardAction',browser);browser.open('33','chat-A');assert.deepEqual(opened,['chat-A',33]);
});
