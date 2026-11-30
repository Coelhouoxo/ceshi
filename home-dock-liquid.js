/* Desktop liquid/frosted Dock. Geometry is rebuilt only when its size changes. */
(() => {
 'use strict';
 const dock=document.querySelector('.miu-dock');if(!dock)return;
 const ns='http://www.w3.org/2000/svg',element=(tag,attrs={})=>{const n=document.createElementNS(ns,tag);for(const [k,v]of Object.entries(attrs))n.setAttribute(k,String(v));return n;};
 const svg=element('svg',{width:0,height:0,'aria-hidden':'true'});svg.style.cssText='position:absolute;pointer-events:none';
 const defs=element('defs'),filter=element('filter',{id:'desktop-dock-lens',filterUnits:'userSpaceOnUse',x:-18,y:-18,'color-interpolation-filters':'sRGB'});
 const field=element('feImage',{result:'rimField',preserveAspectRatio:'none'}),blur=element('feGaussianBlur',{in:'SourceGraphic',stdDeviation:2.4,result:'frost'});
 filter.append(field,blur,element('feDisplacementMap',{in:'frost',in2:'rimField',scale:24,xChannelSelector:'R',yChannelSelector:'G',result:'refracted'}),element('feColorMatrix',{in:'refracted',type:'saturate',values:1.12}));defs.append(filter);svg.append(defs);document.querySelector('.miu-home').append(svg);
 const optics=document.createElement('span');optics.className='dock-liquid-optics';optics.setAttribute('aria-hidden','true');optics.inert=true;
 const lens=document.createElement('span'),wall=document.createElement('span'),glint=document.createElement('span'),tint=document.createElement('span');lens.className='dock-liquid-lens';wall.className='dock-liquid-wallpaper';glint.className='dock-liquid-glint';tint.className='dock-liquid-tint';lens.style.filter='url(#desktop-dock-lens)';lens.append(wall);optics.append(lens,tint,glint);dock.prepend(optics);
 let frame=0,lastGeometry='';
 function update(){
  frame=0;if(document.hidden||!dock.isConnected)return;
  const rect=dock.getBoundingClientRect(),w=dock.clientWidth,h=dock.clientHeight;if(!w||!h)return;
  const bodyStyle=getComputedStyle(document.body),homeStyle=getComputedStyle(document.querySelector('.miu-home'));
  wall.style.cssText=`width:${innerWidth}px;height:${innerHeight}px;left:${-rect.left-dock.clientLeft}px;top:${-rect.top-dock.clientTop}px;`;
  wall.style.backgroundImage=bodyStyle.backgroundImage;wall.style.backgroundBlendMode=bodyStyle.backgroundBlendMode;wall.style.backgroundColor=document.body.classList.contains('has-wallpaper')?bodyStyle.backgroundColor:homeStyle.backgroundColor;
  const radius=Math.min(parseFloat(getComputedStyle(dock).borderTopLeftRadius)||30,h/2,w/2),key=[w,h,radius].join(':');if(lastGeometry===key)return;lastGeometry=key;
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d');if(!ctx)return;
  const vectors=ctx.createImageData(w,h),shine=ctx.createImageData(w,h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const px=x+.5-w/2,py=y+.5-h/2,qx=Math.abs(px)-(w/2-radius),qy=Math.abs(py)-(h/2-radius),ox=Math.max(qx,0),oy=Math.max(qy,0),length=Math.hypot(ox,oy);
   const distance=length+Math.min(Math.max(qx,qy),0)-radius,nx=length?ox/length*Math.sign(px):qx>qy?Math.sign(px):0,ny=length?oy/length*Math.sign(py):qx>qy?0:Math.sign(py);
   const t=Math.max(0,Math.min(1,1+distance/15)),bend=t*t*(3-2*t),i=(y*w+x)*4;
   vectors.data[i]=128-nx*bend*120;vectors.data[i+1]=128-ny*bend*120;vectors.data[i+2]=128;vectors.data[i+3]=255;
   if(distance>0||distance<-10)continue;
   const depth=-distance,direction=-nx*.45-ny*.89,bright=Math.exp(-((depth-.7)**2)/.7)*(.08+.68*Math.max(0,direction)**3+.32*Math.max(0,-direction)**4),shade=Math.exp(-((depth-2.4)**2)/2)*.12*Math.max(0,-direction)**2;
   const high=bright>=shade;shine.data[i]=high?255:24;shine.data[i+1]=high?255:36;shine.data[i+2]=high?255:55;shine.data[i+3]=Math.round(255*Math.max(bright,shade));
  }
  ctx.putImageData(vectors,0,0);field.setAttribute('href',canvas.toDataURL());field.setAttribute('width',w);field.setAttribute('height',h);filter.setAttribute('width',w+36);filter.setAttribute('height',h+36);
  ctx.putImageData(shine,0,0);optics.style.setProperty('--dock-rim','url('+canvas.toDataURL()+')');
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(update);}
 new ResizeObserver(schedule).observe(dock);
 new MutationObserver(schedule).observe(document.body,{attributes:true,attributeFilter:['class','style']});
 window.addEventListener('resize',schedule,{passive:true});document.addEventListener('visibilitychange',schedule);schedule();
})();
