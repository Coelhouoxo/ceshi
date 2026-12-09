const {test}=require('node:test'),assert=require('node:assert/strict'),E=require('../else/engine.js');
const w={title:'故事',description:'背景',intro:'开场',attributes:['精力'],npcs:['林予'],goals:['目标'],locations:['旧街']};
const role={id:'chat1',name:'林予',avatar:'https://example.com/a.png',persona:'完整原人设',age:25};
test('a chat character becomes the existing player draft rather than an additional NPC',()=>{
 const form={world:E.copy(w),roles:[{name:'林予',sourceId:'chat1',leadRole:'男主'}],player:{name:'原主角',stats:{精力:80},goal:'寻找旧信',conditions:{洞察:80}}},original=JSON.stringify(form);
 const out=E.castPlayer(form,role,'女主');assert.equal(out.player.name,'林予');assert.equal(out.player.gender,'女');assert.equal(out.player.sourceId,'chat1');assert.equal(out.player.personality,'完整原人设');assert.deepEqual(out.player.stats,{精力:80});assert.deepEqual(out.roles,[]);assert.ok(!out.world.npcs.includes('林予'));assert.equal(JSON.stringify(form),original);assert.equal(role.gender,undefined);
 const saved=E.create(out.world,out.player,out.roles);assert.equal(saved.playerSourceId,'chat1');assert.equal(saved.playerLeadRole,'女主');assert.ok(!saved.worldData.npcs.includes(saved.playerName));
});
test('male and female leads remain distinct roles through saving and normalization',()=>{
 const g=E.create({...w,npcs:[]},{name:'旅人',gender:'女'},[{name:'甲',sourceId:'a',leadRole:'男主'},{name:'乙',sourceId:'b',leadRole:'女主'}]);const saved=E.normalize(JSON.parse(JSON.stringify(g)));assert.equal(saved.npcRelationships.甲.leadRole,'男主');assert.equal(saved.npcRelationships.乙.leadRole,'女主');
});
test('replacing an in-game protagonist retains progress and removes duplicate cast membership',()=>{
 const g=E.create({...w,npcs:[]},{name:'旅人',stats:{精力:60}},[{name:role.name,sourceId:role.id}]);g.playerInventory=[{id:'a',name:'信',count:1}];g.storyLog.push({type:'user',text:'既有剧情'});const before=JSON.stringify(g),out=E.replacePlayer(g,role,'男主');assert.equal(out.playerName,role.name);assert.equal(out.playerGender,'男');assert.equal(out.playerLeadRole,'男主');assert.deepEqual(out.playerStats,g.playerStats);assert.deepEqual(out.playerInventory.map(({id,name,count})=>({id,name,count})),g.playerInventory);assert.deepEqual(out.storyLog,g.storyLog);assert.ok(!out.worldData.npcs.includes(role.name));assert.equal(JSON.stringify(g),before);
});
