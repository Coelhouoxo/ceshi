/* Neutral chrome, including dynamic cards and shadow-root styles. Images are untouched. */
(function(root){
  'use strict';
  function grey(r,g,b){
    if(!(r>g+2&&b>g+1))return null;
    const y=.2126*r+.7152*g+.0722*b;
    return y>213?255:y>180?238:Math.max(48,Math.min(132,Math.round(y)));
  }
  function neutralize(value){
    if(!/#|rgba?\(|hsla?\(|pink|fuchsia|magenta|blush|mistyrose|violetred|thistle|plum/i.test(String(value)))return String(value);
    const urls=[];const source=String(value).replace(/url\([^)]*\)/gi,url=>{urls.push(url);return '__CHROME_URL_'+(urls.length-1)+'__';});
    return source.replace(/#[\da-f]{3,8}\b/gi,hex=>{
      const raw=hex.slice(1);if(![3,4,6,8].includes(raw.length))return hex;
      const v=raw.length<5?[...raw].map(c=>c+c).join(''):raw;
      const n=grey(parseInt(v.slice(0,2),16),parseInt(v.slice(2,4),16),parseInt(v.slice(4,6),16));
      if(n===null)return hex;return '#'+n.toString(16).padStart(2,'0').repeat(3)+v.slice(6);
    }).replace(/rgba?\(([^()]*)\)/gi,(all,body)=>{
      const parts=body.trim().split(/\s*[,/]\s*|\s+/).filter(Boolean);if(parts.length<3||parts.some(p=>!/^\d*\.?\d+%?$/.test(p)))return all;
      const rgb=parts.slice(0,3).map(p=>parseFloat(p)*(p.endsWith('%')?2.55:1)),n=grey(...rgb);if(n===null)return all;
      return parts.length>3?'rgba('+[n,n,n,parts[3]].join(',')+')':'rgb('+[n,n,n].join(',')+')';
    }).replace(/hsla?\(([^()]*)\)/gi,(all,body)=>{
      const parts=body.trim().split(/\s*[,/]\s*|\s+/).filter(Boolean);if(parts.length<3||!parts[1].endsWith('%')||!parts[2].endsWith('%'))return all;
      const h=(parseFloat(parts[0])%360+360)%360,s=parseFloat(parts[1])/100,l=parseFloat(parts[2])/100;if(![h,s,l].every(Number.isFinite))return all;
      const a=s*Math.min(l,1-l),f=n=>{const k=(n+h/30)%12;return 255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)));},n=grey(f(0),f(8),f(4));if(n===null)return all;
      return parts.length>3?'rgba('+[n,n,n,parts[3]].join(',')+')':'rgb('+[n,n,n].join(',')+')';
    }).replace(/\b(?:lightpink|hotpink|deeppink|pink|fuchsia|magenta|lavenderblush|mistyrose|palevioletred|mediumvioletred|thistle|plum)\b/gi,name=>/blush|rose|lightpink|thistle/i.test(name)?'#ffffff':'#777777').replace(/__CHROME_URL_(\d+)__/g,(_,i)=>urls[Number(i)]);
  }
  if(typeof module!=='undefined')module.exports={grey,neutralize};if(!root?.document)return;
  const observed=new WeakSet(),pending=new Map();let frame=0;
  function rules(list){for(const r of list||[]){if(r.style)for(const prop of [...r.style]){const old=r.style.getPropertyValue(prop),next=neutralize(old);if(next!==old)r.style.setProperty(prop,next,r.style.getPropertyPriority(prop));}if(r.cssRules)rules(r.cssRules);}}
  function sheet(node){if(node.hasAttribute('data-keep-color'))return;try{if(node.sheet)rules(node.sheet.cssRules);}catch{/* Cross-origin font sheets contain no app chrome. */}}
  function element(n){
    if(n.nodeType!==1)return;
    for(const name of ['style','fill','stroke','bgcolor','color','stop-color','flood-color']){const old=n.getAttribute(name);if(old){const next=neutralize(old);if(next!==old)n.setAttribute(name,next);}}
    if(n.tagName==='IMG'&&/^https:\/\/placehold\.co\/\d+x\d+\/pink\/white\?text=Me$/i.test(n.getAttribute('src')||''))n.setAttribute('src','assets/default-avatar.svg');
    if(n.matches('style,link[rel=stylesheet]')){sheet(n);if(n.tagName==='LINK'&&!n.dataset.whiteThemeWatched){n.dataset.whiteThemeWatched='1';n.addEventListener('load',()=>sheet(n));}}
    if(n.shadowRoot)watch(n.shadowRoot);
    if(n.tagName==='IFRAME'&&n.id.startsWith('personalLive-')){const scan=()=>{try{if(n.contentDocument)watch(n.contentDocument);}catch{}};scan();if(!n.dataset.whiteFrameWatched){n.dataset.whiteFrameWatched='1';n.addEventListener('load',scan);}}
  }
  function walk(n){element(n);if(n.querySelectorAll)for(const e of n.querySelectorAll('*'))element(e);}
  function flush(){frame=0;const nodes=[...pending];pending.clear();for(const [n,deep] of nodes)deep?walk(n):element(n);}
  function queue(n,deep=false){pending.set(n,deep||pending.get(n)||false);if(!frame)frame=requestAnimationFrame(flush);}
  function watch(scope){if(observed.has(scope))return;observed.add(scope);walk(scope);new MutationObserver(records=>{for(const r of records){if(r.type==='attributes')queue(r.target);else{if(r.target.nodeName==='STYLE')queue(r.target);for(const n of r.addedNodes)if(n.nodeType===1)queue(n,true);}}}).observe(scope,{subtree:true,childList:true,attributes:true,attributeFilter:['style','fill','stroke','bgcolor','color','stop-color','flood-color','src']});}
  root.MiuWhiteTheme={neutralize};
  function start(){watch(document);for(const host of document.querySelectorAll('*'))if(host.shadowRoot)watch(host.shadowRoot);}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})(typeof window!=='undefined'?window:null);
