const assert=require('node:assert/strict');
const L=require('../home-layout.js');
const ids=[...new Set([...L.active,'cloud','feather','star'])];
const pages=L.arrange(null,ids);
assert.deepEqual(pages[0],L.active);assert.deepEqual(pages[1],['feather',null,null,null,null,null,null,null]);
const repaired=L.arrange([[...ids,'invalid','chat'],['api']],ids);
assert(repaired.every(p=>p.length<=8));assert.deepEqual(new Set(repaired.flat().filter(Boolean)),new Set(ids));
assert.equal(L.canPlace(8,false),false);assert.equal(L.canPlace(8,false,true),true);assert.equal(L.canPlace(8,true),true);assert.equal(L.canPlace(7,false),true);
const reordered=L.arrange([['gallery','api'],['api'],['star']],ids);assert.deepEqual(reordered[0].slice(0,2),['gallery','api']);assert(reordered[2].includes('star'));
console.log('Passed: active apps first, eight-cell capacity, overflow/duplicate repair, saved placement, full-page swap rules.');

// A move into an empty second-row cell leaves the source empty, including after reload.
const free=L.move(pages,1,0,1,7);
assert.equal(free[1][0],null);assert.equal(free[1][7],'feather');assert.deepEqual(L.arrange(free,ids),free);
const cross=L.move(free,0,0,2,3);assert.equal(cross[0][0],null);assert.equal(cross[2][3],'api');
const swap=L.move(cross,0,1,2,3);assert.equal(swap[0][1],'api');assert.equal(swap[2][3],'dock-forum');
assert.deepEqual(L.move(swap,0,1,2,4),swap);assert.equal(swap[2].length,4);
const oldThird=L.arrange([[],[],ids.slice(0,7)],ids);assert.equal(oldThird[2].length,4);assert.equal(new Set(oldThird.flat().filter(Boolean)).size,ids.length);
console.log('Passed: empty slots, second-row placement, persistence, cross-page swaps, four-slot widget companion.');

const migrated=L.arrange([['chat','couple','api','books'],['star']],ids);assert(!migrated.flat().includes('chat'));assert(!migrated.flat().includes('couple'));assert(migrated.flat().includes('api'));assert(migrated.flat().includes('star'));
const packed=L.arrange([[null,null,...L.active.slice(0,6)],['cloud','feather','star']],ids,3,true);assert.deepEqual(packed[0],L.active);assert.equal(packed[1][0],'feather');
