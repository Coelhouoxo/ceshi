/* Helpers intentionally share the original simulator storage namespace. */
(function (root) {
  function read(key, fallback) {
    try { const value = localStorage.getItem(key); return value ? JSON.parse(value) : fallback; }
    catch (_) { return fallback; }
  }
  function theme(value = read('ai_sim_theme', null)) {
    const defaults = {primary:'#10b981', bgImage:'', bgOpacity:0.75, font:'serif'};
    if (!value || typeof value !== 'object' || Array.isArray(value)) return defaults;
    if (value.primary === '#24262b' && value.bgOpacity === 0.96 && value.font === 'sans' && !value.bgImage) return defaults;
    return {...defaults, ...value};
  }
  function validWorld(world) {
    return !!(world && typeof world.title === 'string' && typeof world.description === 'string'
      && typeof world.intro === 'string' && ['attributes','npcs','goals','locations'].every(key =>
        Array.isArray(world[key]) && world[key].every(value => typeof value === 'string')));
  }
  function validSave(save) {
    const state = save?.state;
    return !!(state && state.worldData && typeof state.worldData.title === 'string'
      && Array.isArray(state.worldData.npcs) && Array.isArray(state.storyLog)
      && state.playerStats && typeof state.playerStats === 'object');
  }
  function saves() { const data = read('ai_sim_saves', []); return Array.isArray(data) ? data.filter(validSave) : []; }
  function apiRoot(url) {
    const value = String(url || '').trim().replace(/\/+$/, '').replace(/\/chat\/completions$/i, '');
    const parsed = new URL(value);
    if (!['https:', 'http:'].includes(parsed.protocol)) throw new Error('API 地址需要以 http:// 或 https:// 开头');
    return value;
  }
  async function request(url, options) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 90000);
    try { return await fetch(url, {...options, signal:controller.signal}); }
    catch (error) { if (error.name === 'AbortError') throw new Error('请求超时，请重试或检查 API 设置'); throw error; }
    finally { clearTimeout(timeout); }
  }
  function fieldValue(answer,{type='text',min,max,label=''}={}) {
    const value=answer?.value;
    if(type==='number'){
      if(!['number','string'].includes(typeof value) || String(value).trim()==='' || !Number.isFinite(Number(value)))throw Error('AI没有返回有效数字，原内容已保留');
      const n=Number(value);if((min!=null&&n<min)||(max!=null&&n>max))throw Error('生成数字超出范围，原内容已保留');return String(n);
    }
    if(typeof value!=='string'||!value.trim()||value.length>16000)throw Error('AI返回的内容不可用，原内容已保留');
    return value.trim();
  }
  const api = {fieldValue,read, theme, validWorld, validSave, saves, apiRoot, request};
  if (typeof module !== 'undefined') module.exports = api;
  root.ElseRuntime = api;
})(typeof window !== 'undefined' ? window : globalThis);
