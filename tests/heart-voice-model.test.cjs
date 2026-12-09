const assert = require('node:assert/strict');
const store = require('../heart-voice-model.js');
const voice = (mbti,content) => ({mbti,content,quote:'一句话',mutter:'碎碎念',bottomText:'寄语'});
const a={id:1}, b={id:2};
store.record(a,voice('INTP · 慢热','第一次'),1000);
store.record(b,voice('ENFJ','另一个角色'),1001);
assert.equal(a.heartVoiceProfile.mbti,'INTP');assert.equal(b.heartVoiceProfile.mbti,'ENFJ');
store.record(a,voice('ENTJ','第二次'),2000);
assert.equal(a.currentHeartVoice.mbti,'INTP');assert.equal(a.heartVoiceHistory.length,2);assert.equal(a.heartVoiceHistory[0].voice.content,'第一次');
store.record(a,voice('ISFP','第二次'),3000);assert.equal(a.heartVoiceHistory.length,2);
const restored=JSON.parse(JSON.stringify(a));store.record(restored,voice('ESTP','第三次'),4000);assert.equal(restored.currentHeartVoice.mbti,'INTP');assert.equal(restored.heartVoiceHistory.length,3);
const legacy={currentHeartVoice:voice('ISFJ','更新前的心声')};store.record(legacy,voice('ENTP','新的心声'),5000);assert.equal(legacy.heartVoiceHistory.length,2);assert.equal(legacy.heartVoiceHistory[0].createdAt,null);assert.equal(legacy.currentHeartVoice.mbti,'ISFJ');store.ensure(legacy);store.ensure(legacy);assert.equal(legacy.heartVoiceHistory.length,2);
const fresh={};store.current(fresh);assert.equal(fresh.heartVoiceHistory.length,0);assert.equal(fresh.heartVoiceProfile,undefined);store.record(fresh,voice('未知','最初'),6000);assert.equal(fresh.heartVoiceProfile,undefined);store.record(fresh,voice('INTJ-A','类型已生成'),7000);assert.equal(fresh.heartVoiceProfile.mbti,'INTJ');
assert.equal(store.typeOf('MBTI'),'');assert.equal(store.typeOf('未知'),'');
console.log('Passed: per-character generated MBTI pinning, independent characters, archive migration, deduplication and persistence.');
assert.equal(store.current({}).content,'待生成');assert.equal(store.current({}).bottomText,'');assert.equal(store.current({}).quote,'');

const placeholder={quote:'还没开始聊天呢...',content:'（在这个潮湿的雨季，我还在等待与你的第一次对话）'};const oldDefault={currentHeartVoice:placeholder,heartVoiceHistory:[{voice:placeholder}]};assert.equal(store.current(oldDefault).content,'待生成');assert.equal(oldDefault.heartVoiceHistory.length,0);
