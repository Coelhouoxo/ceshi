const {test}=require('node:test'),assert=require('node:assert/strict');
const {geometry,slot}=require('../liquid-glass.js');
test('rounded lens normals preserve a flat center and symmetric edge refraction',()=>{
 for(const [w,h,r]of [[44,44,22],[310,59,29],[342,140,25]]){
  assert(geometry(w/2,h/2,w,h,r)[0]<0);
  for(const y of [h/4,h/2,3*h/4]){const l=geometry(1,y,w,h,r),right=geometry(w-1,y,w,h,r);assert(Math.abs(l[0]-right[0])<1e-9);assert(Math.abs(l[1]+right[1])<1e-9);assert.equal(l[2],right[2]);}
 }
});
test('drag destinations clamp at both bar ends and map each quarter to its actual tab',()=>{
 for(const [x,want]of [[-20,0],[0,0],[70,0],[80,1],[160,2],[240,3],[320,3],[900,3]])assert.equal(slot(x,320,4),want);
});
