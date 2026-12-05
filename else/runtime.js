/* Helpers intentionally share the original simulator storage namespace. */
(function (root) {
  function read(key, fallback) {
    try { const value = localStorage.getItem(key); return value ? JSON.parse(value) : fallback; }
    catch (_) { return fallback; }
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
  const api = {read, validWorld, validSave, saves, apiRoot, request};
  if (typeof module !== 'undefined') module.exports = api;
  root.ElseRuntime = api;
})(typeof window !== 'undefined' ? window : globalThis);
