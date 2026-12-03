const {readFileSync}=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
let open=false,document;
class El {
 constructor(){this.textContent='';this.hidden=false;this.attrs={};this.tabIndex=0;this.isConnected=true;this.children=[];this.map={};this.handlers={};const classes=new Set();this.classList={contains:k=>classes.has(k),add:k=>{classes.add(k);if(this===overlay&&k==='show')open=true;},remove:k=>{classes.delete(k);if(this===overlay&&k==='show')open=false;}};}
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
const ids=Object.fromEntries(['hvName','hvTags','hvAvatar','hvQuote','hvMainContent','hvMutter','hvBottomText','hvSign','hvDialogTitle'].map(k=>[k,new El()]));
const tabs=['threads','replies','media','reposts'].map(tab=>Object.assign(new El(),{dataset:{hvTab:tab}}));
const views=tabs.map(t=>Object.assign(new El(),{id:'hvView-'+t.dataset.hvTab}));
const posts=['main','reflection','mutter'].map(key=>{
 const p=Object.assign(new El(),{dataset:{hvPost:key}});
 for(const action of ['like','repost'])p.map['[data-hv-action="'+action+'"]']=new El();
 return p;
});
const overlay=new El(),panel=new El(),close=new El(),avatar=new El();avatar.nextElementSibling=new El();
const single=['.hv-panel','.hv-close','.hv-scroll','[data-hv-follow]','[data-hv-options]','[data-hv-menu]','[data-hv-reposts]','[data-hv-reposts-empty]','[data-hv-message]','[data-hv-copy-profile]','[data-hv-copy-label]','.hv-toast','[data-hv-reply-preview]','.hv-tabs','.hv-profile','[data-hv-history-view]','[data-hv-history-list]','[data-hv-history-detail]','[data-hv-history]','.hv-history-heading','[data-hv-history-count]','.hv-profile > .hv-portrait'];
single.forEach(s=>{overlay.map[s]=new El();});overlay.map['.hv-panel']=panel;overlay.map['.hv-close']=close;overlay.map['[data-hv-post="reflection"]']=posts[1];
const names=[new El(),new El()],handles=[new El()];
overlay.querySelectorAll=s=>({'[data-hv-tab]':tabs,'[role="tabpanel"]':views,'[data-hv-post]':posts,'[data-hv-name]':names,'[data-hv-handle]':handles,'.hv-portrait img':[avatar]}[s]||[]);
const trigger=new El();document={activeElement:trigger,body:new El(),documentElement:new El(),createElement:()=>new El(),getElementById:id=>id==='heart-voice-overlay'?overlay:ids[id]};
const chat={id:'test',name:'林屿',avatar:'test-avatar',currentHeartVoice:{mbti:'INFP | 慢热',quote:'「没有说出口的话」',content:'一段真实的角色心声',mutter:'碎碎念',bottomText:'底部寄语'}};
const window={HeartVoiceStore:require('../heart-voice-model.js')};
const saved=new Map(),localStorage={getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v)};
vm.runInNewContext(readFileSync('heart-voice.js','utf8'),{window,document,localStorage,currentChatId:'test',chatList:[chat],setTimeout,clearTimeout});
window.openHeartVoice();
assert.equal(ids.hvName.textContent,'林屿');assert.equal(ids.hvTags.textContent,'INFP');assert.equal(ids.hvQuote.textContent,'没有说出口的话');assert.equal(handles[0].textContent,'林屿');assert.equal(views[0].hidden,false);assert.equal(views[1].hidden,true);assert.equal(document.activeElement,close);
tabs[1].onclick();assert.equal(views[0].hidden,true);assert.equal(views[1].hidden,false);assert.equal(tabs[1].attrs['aria-selected'],'true');
overlay.map['[data-hv-follow]'].onclick();assert.equal(JSON.parse(saved.values().next().value).followed,true);
const actionButton=Object.assign(new El(),{dataset:{hvAction:'like'},closest:()=>posts[0]});
panel.handlers.click({target:{closest:()=>actionButton}});assert.equal(posts[0].map['[data-hv-action="like"]'].attrs['aria-pressed'],'true');
actionButton.dataset.hvAction='repost';panel.handlers.click({target:{closest:()=>actionButton}});assert.equal(overlay.map['[data-hv-reposts]'].children.length,1);assert.equal(overlay.map['[data-hv-reposts-empty]'].hidden,true);
avatar.onerror();assert.equal(avatar.hidden,true);assert.equal(avatar.nextElementSibling.hidden,false);
window.closeHeartVoice();assert.equal(open,false);assert.equal(document.activeElement,trigger);assert.equal(overlay.attrs['aria-hidden'],'true');
window.openHeartVoice();assert.equal(views[0].hidden,false);assert.equal(posts[0].map['[data-hv-action="like"]'].attrs['aria-pressed'],'true');
window.closeHeartVoice();window.HeartVoiceStore.record(chat,{...chat.currentHeartVoice,mbti:'ENTJ',content:'新生成的另一段心声'});window.openHeartVoice();assert.equal(posts[0].map['[data-hv-action="like"]'].attrs['aria-pressed'],'false');assert.equal(overlay.map['[data-hv-follow]'].attrs['aria-pressed'],'true');
assert.equal(ids.hvTags.textContent,'INFP');
overlay.map['[data-hv-history]'].onclick();assert.equal(overlay.map['.hv-profile'].hidden,true);assert.equal(overlay.map['[data-hv-history-list]'].children.filter(el=>el.className==='hv-history-entry').length,2);
overlay.map['[data-hv-history-list]'].children.find(el=>el.className==='hv-history-entry').onclick();assert.equal(overlay.map['[data-hv-history-detail]'].hidden,false);const descendants=el=>[el,...el.children.flatMap(descendants)];assert.ok(descendants(overlay.map['[data-hv-history-detail]']).some(el=>el.textContent==='新生成的另一段心声'));
close.onclick();assert.equal(overlay.map['[data-hv-history-detail]'].hidden,true);close.onclick();assert.equal(overlay.map['.hv-profile'].hidden,false);assert.equal(chat.currentHeartVoice.content,'新生成的另一段心声');
const source=readFileSync('heart-voice.js','utf8');assert.ok(!source.includes('document.body.classList'));assert.ok(!source.includes('originalOpen()'));
const bridge=readFileSync('kiss-bridge.js','utf8');assert.match(bridge,/\.contact-avatar,\.contact \.name\{pointer-events:auto\}/);
console.log('Passed: private profile data, four tabs, follow/like/repost persistence, new-content reset, broken avatars, close/focus and header hit targets.');
