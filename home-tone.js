/* Wallpaper tone is measured on changes, never on the animation/clock loop. */
(function(root){
 'use strict';
 function brightness(data){let sum=0,weight=0;for(let i=0;i<data.length;i+=4){const a=data[i+3]/255;sum+=(.2126*data[i]+.7152*data[i+1]+.0722*data[i+2])*a+255*(1-a);weight++;}return weight?sum/(weight*255):1;}
 function classify(data){return brightness(data)<.48?'dark':'light';}
 const api={brightness,classify};if(typeof module!=='undefined')module.exports=api;if(!root)return;root.HomeTone=api;
 const home=document.querySelector('.miu-home');if(!home)return;
 let source='',revision=0,picture=null,frame=0;
 function apply(tone){if(home.dataset.tone===tone)return;home.dataset.tone=tone;home.dispatchEvent(new CustomEvent('home-tone-change'));}
 function measure(){
  frame=0;if(!picture?.complete||!picture.naturalWidth)return;
  const canvas=document.createElement('canvas');canvas.width=32;canvas.height=Math.max(24,Math.min(96,Math.round(32*innerHeight/innerWidth)));
  const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx){apply('auto');return;}
  const scale=Math.max(innerWidth/picture.naturalWidth,innerHeight/picture.naturalHeight),sw=innerWidth/scale,sh=innerHeight/scale;
  try{ctx.drawImage(picture,(picture.naturalWidth-sw)/2,(picture.naturalHeight-sh)/2,sw,sh,0,0,canvas.width,canvas.height);apply(classify(ctx.getImageData(0,0,canvas.width,canvas.height).data));}catch{apply('auto');}
 }
 function refresh(){
  const next=document.body.classList.contains('has-wallpaper')?getComputedStyle(document.body).backgroundImage:'none';if(next===source)return;source=next;const token=++revision;
  if(picture){picture.onload=picture.onerror=null;picture=null;}
  if(!next||next==='none'){apply('light');return;}
  const match=next.match(/^url\(["']?([\s\S]*?)["']?\)$/);if(!match){apply('auto');return;}
  const image=picture=new Image();if(/^https?:/i.test(match[1]))image.crossOrigin='anonymous';
  image.onload=()=>{if(token===revision)measure();};image.onerror=()=>{if(token===revision)apply('auto');};image.src=match[1];
 }
 new MutationObserver(refresh).observe(document.body,{attributes:true,attributeFilter:['class','style']});
 root.addEventListener('resize',()=>{if(!frame)frame=requestAnimationFrame(measure);},{passive:true});refresh();
})(typeof window!=='undefined'?window:null);
