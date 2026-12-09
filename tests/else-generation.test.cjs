const {test}=require('node:test'),assert=require('node:assert/strict'),R=require('../else/runtime.js');
test('generated fields reject incomplete or unsafe responses before replacing user content',()=>{
 assert.equal(R.fieldValue({value:' 新正文 '}),'新正文');
 for(const answer of [{},{value:null},{value:[]},{value:''},{value:'x'.repeat(16001)}])assert.throws(()=>R.fieldValue(answer));
 assert.equal(R.fieldValue({value:23},{type:'number',min:18,max:120}),'23');
 for(const value of [null,{},true,[],130,'',17])assert.throws(()=>R.fieldValue({value},{type:'number',min:18,max:120}));
});
