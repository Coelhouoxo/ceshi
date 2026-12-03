const {readFileSync}=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
class El {
 constructor(){this.textContent='';this.hidden=false;this.attrs={};this.tabIndex=0;this.isConnected=true;this.classList={contains:()=>open,add(){},remove(){}};}
 setAttribute(k,v){this.attrs[k]=v;}
 getAttribute(k){return this.attrs[k]??null;}
 removeAttribute(k){delete this.attrs[k];}
 focus(){document.activeElement=this;}
 addEventListener(){}
}
let open=false;
const ids=Object.fromEntries(['hvName','hvTags','hvAvatar','hvThoughts','hvAbout'].map(k=>[k,new El()]));
const tabs=['thoughts','about'].map(tab=>Object.assign(new El(),{dataset:{hvTab:tab}}));
const close=new El(), scroll=new El(), panel=new El(), avatar=new El();avatar.nextElementSibling=new El();
const names=[new El(),new El()],handles=[new El(),new El()];
const overlay=new El();overlay.querySelector=s=>s==='.hv-panel'?panel:s==='.hv-close'?close:scroll;
overlay.querySelectorAll=s=>s==='[data-hv-tab]'?tabs:s==='[data-hv-name]'?names:s==='[data-hv-handle]'?handles:[avatar];
const trigger=new El();
const document={activeElement:trigger,body:new El(),getElementById:id=>id==='heart-voice-overlay'?overlay:ids[id]};
const window={openHeartVoice(){open=true;ids.hvName.textContent='Hi 我是@林屿';ids.hvTags.textContent='◎INFP | 慢热';ids.hvAvatar.setAttribute('src','test-avatar');},closeHeartVoice(){open=false;}};
vm.runInNewContext(readFileSync('heart-voice.js','utf8'),{window,document});
window.openHeartVoice();
assert.equal(ids.hvName.textContent,'林屿');assert.equal(ids.hvTags.textContent,'INFP | 慢热');assert.equal(handles[0].textContent,'@林屿');assert.equal(ids.hvThoughts.hidden,false);assert.equal(overlay.attrs['aria-hidden'],'false');assert.equal(document.activeElement,close);
tabs[1].onclick();assert.equal(ids.hvThoughts.hidden,true);assert.equal(tabs[1].attrs['aria-selected'],'true');assert.equal(ids.hvAbout.attrs.role,'tabpanel');
avatar.onerror();assert.equal(avatar.hidden,true);assert.equal(avatar.nextElementSibling.hidden,false);
window.closeHeartVoice();assert.equal(open,false);assert.equal(document.activeElement,trigger);assert.equal(overlay.attrs['aria-hidden'],'true');
window.openHeartVoice();assert.equal(ids.hvThoughts.hidden,false);assert.equal(tabs[0].attrs['aria-selected'],'true');
const bridge=readFileSync('kiss-bridge.js','utf8');assert.match(bridge,/\.contact-avatar,\.contact \.name\{pointer-events:auto\}/);assert.match(bridge,/\$\('\.contact-avatar'\)\.onclick = \(\) => openHeartVoice\(\)/);assert.match(bridge,/\$\('\.name'\)\.onclick = \(\) => openChatSettings\(\)/);
console.log('Passed: header pointer-event regression, heart voice data, tabs, broken avatars, close and focus restoration.');
