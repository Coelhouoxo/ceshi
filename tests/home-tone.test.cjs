const assert=require('node:assert/strict');const T=require('../home-tone.js');
assert.equal(T.classify(new Uint8ClampedArray([0,0,0,255])),'dark');
assert.equal(T.classify(new Uint8ClampedArray([255,255,255,255])),'light');
assert.equal(T.classify(new Uint8ClampedArray([12,12,12,0])),'light');
assert.equal(T.classify(new Uint8ClampedArray([20,35,55,255,70,50,45,255])),'dark');
assert.equal(T.classify(new Uint8ClampedArray([230,215,225,255])),'light');
assert.equal(T.classify(new Uint8ClampedArray()),'light');
assert(T.brightness(new Uint8ClampedArray([0,255,0,255]))>T.brightness(new Uint8ClampedArray([255,0,0,255])));
console.log('Passed: dark/light wallpapers, transparent pixels, empty images, luminance weighting.');
