/* Per-character heart voice archive. No changes to the model's generation prompt. */
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.HeartVoiceStore = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
    'use strict';
    const keys = ['mbti','quote','content','mutter','bottomText'];
    const defaults = {mbti:'',quote:'',content:'待生成',mutter:'',bottomText:''};
    const normalize = voice => Object.fromEntries(keys.map(k => [k, typeof voice?.[k] === 'string' ? voice[k] : '']));
    const typeOf = value => String(value || '').toUpperCase().match(/\b[IE][NS][TF][JP]\b/)?.[0] || '';
    const fingerprint = voice => JSON.stringify(normalize(voice));
    function pin(chat, voice) {
        if (typeOf(chat.heartVoiceProfile?.mbti)) return;
        const type = typeOf(voice?.mbti);
        if (type) chat.heartVoiceProfile = {mbti:type};
    }
    function snapshot(chat, voice, createdAt) {
        const data = normalize(voice);
        if (!data.content.trim() || data.content.trim() === '...' || data.content.trim() === '待生成') return false;
        const history = chat.heartVoiceHistory;
        if (history.length && fingerprint(history[history.length - 1].voice) === fingerprint(data)) return false;
        history.push({id:'hv-' + (createdAt || 'legacy') + '-' + history.length,createdAt,voice:data});
        return true;
    }
    function oldPlaceholder(voice) {
        return voice?.quote==='还没开始聊天呢...' && voice?.content==='（在这个潮湿的雨季，我还在等待与你的第一次对话）';
    }
    function ensure(chat) {
        if(oldPlaceholder(chat.currentHeartVoice))delete chat.currentHeartVoice;
        if(Array.isArray(chat.heartVoiceHistory))chat.heartVoiceHistory=chat.heartVoiceHistory.filter(item=>!oldPlaceholder(item.voice));
        const legacy=!Array.isArray(chat.heartVoiceHistory);
        if (legacy) chat.heartVoiceHistory = [];
        if (chat.currentHeartVoice) {
            pin(chat, chat.currentHeartVoice);
            if (chat.heartVoiceProfile?.mbti) chat.currentHeartVoice.mbti = chat.heartVoiceProfile.mbti;
            if (legacy) snapshot(chat, chat.currentHeartVoice, null);
        }
        return chat;
    }
    function record(chat, incoming, now = Date.now()) {
        ensure(chat);
        pin(chat, incoming);
        const data = normalize(incoming);
        data.mbti = chat.heartVoiceProfile?.mbti || data.mbti || '未知';
        chat.currentHeartVoice = data;
        snapshot(chat, data, now);
        return data;
    }
    function current(chat) {
        ensure(chat);
        const data = {...defaults,...normalize(chat.currentHeartVoice || defaults)};
        if (chat.heartVoiceProfile?.mbti) data.mbti = chat.heartVoiceProfile.mbti;
        return data;
    }
    return {ensure,record,current,typeOf};
});
