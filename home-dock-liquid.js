/* Desktop liquid/frosted Dock. Geometry is rebuilt only when its size changes. */
(() => {
 'use strict';
 const optical=window.MiuGlassOptics;const dock=document.querySelector('.miu-dock');if(!dock)return;
 const ns='http://www.w3.org/2000/svg',element=(tag,attrs={})=>{const n=document.createElementNS(ns,tag);for(const [k,v]of Object.entries(attrs))n.setAttribute(k,String(v));return n;};
 const svg=element('svg',{width:0,height:0,'aria-hidden':'true'});svg.style.cssText='position:absolute;pointer-events:none';
 const defs=element('defs'),filter=element('filter',{id:'desktop-dock-lens',filterUnits:'userSpaceOnUse',x:-18,y:-18,'color-interpolation-filters':'sRGB'});
 const field=element('feImage',{result:'rimField',preserveAspectRatio:'none'}),blur=element('feGaussianBlur',{in:'SourceGraphic',stdDeviation:.35,result:'frost'});
 filter.append(field,element('feGaussianBlur',{in:'rimField',edgeMode:'duplicate',stdDeviation:.5,result:'smoothField'}),blur,element('feDisplacementMap',{in:'frost',in2:'smoothField',scale:72,xChannelSelector:'R',yChannelSelector:'G',result:'bent'}),element('feOffset',{in:'bent',dx:-optical.bias,dy:-optical.bias,result:'refracted'}),element('feColorMatrix',{in:'refracted',type:'saturate',values:1.12}));defs.append(filter);svg.append(defs);document.querySelector('.miu-home').append(svg);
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
   const point=optical.sample(x+.5,y+.5,w,h,radius,'platter'),i=(y*w+x)*4;vectors.data[i]=128+point.dx/72*255;vectors.data[i+1]=128+point.dy/72*255;vectors.data[i+2]=128;vectors.data[i+3]=255;shine.data.set(point.light,i);
  }
  ctx.putImageData(vectors,0,0);field.setAttribute('href',canvas.toDataURL());field.setAttribute('width',w);field.setAttribute('height',h);filter.setAttribute('width',w+36);filter.setAttribute('height',h+36);
  ctx.putImageData(shine,0,0);optics.style.setProperty('--dock-rim','url('+canvas.toDataURL()+')');
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(update);}
 new ResizeObserver(schedule).observe(dock);
 new MutationObserver(schedule).observe(document.body,{attributes:true,attributeFilter:['class','style']});
 window.addEventListener('resize',schedule,{passive:true});document.addEventListener('visibilitychange',schedule);schedule();
})();
