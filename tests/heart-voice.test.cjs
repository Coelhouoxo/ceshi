const {readFileSync}=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
let open=false,document;
class El {
 constructor(){this.textContent='';this.hidden=false;this.attrs={};this.tabIndex=0;this.isConnected=true;this.children=[];this.map={};this.handlers={};this.classList={contains:()=>open,add(){},remove(){}};}
 setAttribute(k,v){this.attrs[k]=v;}
 getAttribute(k){return this.attrs[k]??null;}
 removeAttribute(k){delete this.attrs[k];}
 focus(){document.activeElement=this;}
 addEventListener(k,fn){this.handlers[k]=fn;}
 querySelector(s){return this.map[s];}
 querySelectorAll(){return [];}
 replaceChildren(){this.children=[];}
 append(el){this.children.push(el);}
 scrollIntoView(){}
 remove(){}
 cloneNode(){const el=new El();el.map['.hv-actions']=new El();return el;}
}
const ids=Object.fromEntries(['hvName','hvTags','hvAvatar','hvQuote','hvMainContent','hvMutter','hvBottomText','hvSign'].map(k=>[k,new El()]));
const tabs=['threads','replies','media','reposts'].map(tab=>Object.assign(new El(),{dataset:{hvTab:tab}}));
const views=tabs.map(t=>Object.assign(new El(),{id:'hvView-'+t.dataset.hvTab}));
const posts=['main','reflection','mutter'].map(key=>{
 const p=Object.assign(new El(),{dataset:{hvPost:key}});
 for(const action of ['like','repost'])p.map['[data-hv-action="'+action+'"]']=new El();
 return p;
});
const overlay=new El(),panel=new El(),close=new El(),avatar=new El();avatar.nextElementSibling=new El();
const single=['.hv-panel','.hv-close','.hv-scroll','[data-hv-follow]','[data-hv-options]','[data-hv-menu]','[data-hv-reposts]','[data-hv-reposts-empty]','[data-hv-message]','[data-hv-copy-profile]','[data-hv-copy-label]','.hv-toast','[data-hv-reply-preview]','.hv-tabs'];
single.forEach(s=>{overlay.map[s]=new El();});overlay.map['.hv-panel']=panel;overlay.map['.hv-close']=close;overlay.map['[data-hv-post="reflection"]']=posts[1];
const names=[new El(),new El()],handles=[new El()];
overlay.querySelectorAll=s=>({'[data-hv-tab]':tabs,'[role="tabpanel"]':views,'[data-hv-post]':posts,'[data-hv-name]':names,'[data-hv-handle]':handles,'.hv-portrait img':[avatar]}[s]||[]);
const trigger=new El();document={activeElement:trigger,body:new El(),getElementById:id=>id==='heart-voice-overlay'?overlay:ids[id]};
let content='一段真实的角色心声';
const window={openHeartVoice(){open=true;ids.hvName.textContent='Hi 我是@林屿';ids.hvTags.textContent='◎INFP | 慢热';ids.hvQuote.textContent='「没有说出口的话」';ids.hvMainContent.textContent=content;ids.hvMutter.textContent='碎碎念';ids.hvBottomText.textContent='底部寄语';ids.hvAvatar.setAttribute('src','test-avatar');},closeHeartVoice(){open=false;}};
const saved=new Map(),localStorage={getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v)};
vm.runInNewContext(readFileSync('heart-voice.js','utf8'),{window,document,localStorage,currentChatId:'test',setTimeout,clearTimeout});
window.openHeartVoice();
assert.equal(ids.hvName.textContent,'林屿');assert.equal(ids.hvTags.textContent,'INFP · 慢热');assert.equal(ids.hvQuote.textContent,'没有说出口的话');assert.equal(handles[0].textContent,'林屿');assert.equal(views[0].hidden,false);assert.equal(views[1].hidden,true);assert.equal(document.activeElement,close);
tabs[1].onclick();assert.equal(views[0].hidden,true);assert.equal(views[1].hidden,false);assert.equal(tabs[1].attrs['aria-selected'],'true');
overlay.map['[data-hv-follow]'].onclick();assert.equal(JSON.parse(saved.values().next().value).followed,true);
const actionButton=Object.assign(new El(),{dataset:{hvAction:'like'},closest:()=>posts[0]});
panel.handlers.click({target:{closest:()=>actionButton}});assert.equal(posts[0].map['[data-hv-action="like"]'].attrs['aria-pressed'],'true');
actionButton.dataset.hvAction='repost';panel.handlers.click({target:{closest:()=>actionButton}});assert.equal(overlay.map['[data-hv-reposts]'].children.length,1);assert.equal(overlay.map['[data-hv-reposts-empty]'].hidden,true);
avatar.onerror();assert.equal(avatar.hidden,true);assert.equal(avatar.nextElementSibling.hidden,false);
window.closeHeartVoice();assert.equal(open,false);assert.equal(document.activeElement,trigger);assert.equal(overlay.attrs['aria-hidden'],'true');
window.openHeartVoice();assert.equal(views[0].hidden,false);assert.equal(posts[0].map['[data-hv-action="like"]'].attrs['aria-pressed'],'true');
content='新生成的另一段心声';window.openHeartVoice();assert.equal(posts[0].map['[data-hv-action="like"]'].attrs['aria-pressed'],'false');assert.equal(overlay.map['[data-hv-follow]'].attrs['aria-pressed'],'true');
const bridge=readFileSync('kiss-bridge.js','utf8');assert.match(bridge,/\.contact-avatar,\.contact \.name\{pointer-events:auto\}/);
console.log('Passed: private profile data, four tabs, follow/like/repost persistence, new-content reset, broken avatars, close/focus and header hit targets.');
