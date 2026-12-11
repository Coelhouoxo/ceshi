/* Web adaptation of MetalTabbar's TabThumb.msl optical kernels.
 * Copyright (c) 2026 SHTM. MIT license: third-party/metaltabbar-LICENSE.
 * Geometry / circular shoulder / key-and-fill profiles are adapted here;
 * DOM scene capture and browser filter composition are ceshi's implementation.
 */
(function(root){
'use strict';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
function shape(x,y,w,h,r){
 const px=x-w/2,py=y-h/2,sx=Math.abs(px)-w/2,sy=Math.abs(py)-h/2,signX=px>=0?1:-1,signY=py>=0?1:-1,ax=sx>sy?1:0,ay=1-ax,k=1.528665,extent=r*k;
 if(r<=0||Math.min(sx,sy)<=-extent)return {depth:-Math.max(sx,sy),nx:ax*signX,ny:ay*signY};
 const qx=Math.max(1+sx/extent,0),qy=Math.max(1+sy/extent,0),length=Math.hypot(qx,qy),ratio=Math.min(qx,qy)/Math.max(qx,qy,.0001);
 const correction=((((-.926054*ratio+3.156010)*ratio-3.641220)*ratio+1.268030)*ratio+.268531),inset=ratio*ratio*clamp(length)*correction,continuous=length-inset/(1-inset),circular=Math.hypot(Math.max(qx*k-(k-1),0),Math.max(qy*k-(k-1),0))/k+(1-1/k),blendX=clamp((k-w/2/r)/(k-1)),blendY=clamp((k-h/2/r)/(k-1)),blend=mix(blendX,blendY,clamp(qy>qx?ratio-.5:1.5-ratio)),normalExtent=mix(extent,r,Math.max(blendX,blendY)),rx=Math.max(sx+normalExtent,0),ry=Math.max(sy+normalExtent,0),normalLength=Math.hypot(rx,ry),distance=(mix(continuous,circular,blend)-1)*extent+Math.min(Math.max(sx,sy)+normalExtent,0);
 return {depth:-distance,nx:(normalLength>.01?rx/normalLength:ax)*signX,ny:(normalLength>.01?ry/normalLength:ay)*signY};
}
// Native circular shoulder: a strong displacement at the rim, a flat center.
function shoulder(depth,height){const t=clamp(depth/Math.max(.001,height));return 1-Math.sqrt(t*(2-t));}
function profile(kind,r){if(kind==='lens')return {gain:1.5*clamp(r*.2,5.4,7),height:clamp(r*.2,5.4,7),blur:0};if(kind==='control')return {gain:Math.min(22,r*1.05),height:Math.min(12,r*.72),blur:.25};if(kind==='panel')return {gain:25,height:16,blur:1.6};return {gain:31,height:15.5,blur:.35};}
function sample(x,y,w,h,r,kind='platter'){
 const s=shape(x,y,w,h,r),p=profile(kind,r),d=Math.max(s.depth,.5);if(s.depth>Math.max(p.height,10))return {...s,dx:0,dy:0,light:[0,0,0,0]};if(s.depth<0)return {...s,dx:0,dy:0,light:[0,0,0,0]};const edge=clamp(s.depth/1.25),coverage=edge*edge*(3-2*edge),bend=Math.min(p.gain,r*.18)*shoulder(d,p.height)*coverage,vertical=Math.abs(s.ny),core=.168*Math.pow(2,-1.874*d)*(1-clamp((d-.75)/.325)),fill=.11*Math.pow(vertical,10.5)*(.5+.5*vertical)*Math.pow(2,-1.25*d),key=vertical*vertical*(1+1.64*(1-vertical)),bright=core*key+fill,dark=.11*(1-vertical*vertical)*Math.exp(-d/1.4),high=bright>=dark;
 return {...s,dx:-s.nx*bend,dy:-s.ny*bend,light:[high?255:20,high?255:30,high?255:48,Math.round(255*Math.max(bright,dark))]};
}
const api={shape,shoulder,profile,sample,scale:32,bias:32*(128/255-.5)};
root.MiuGlassOptics=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
