/* Lorebook content and injection order. Legacy entries stay readable until edited. */
(function (root) {
  'use strict';
  const positions = { break: '破限', before: '前', after: '后', chat: '聊天规范' };
  const depth = value => value === '' || value == null || !Number.isFinite(Number(value)) ? 100 : Math.max(0, Math.floor(Number(value)));
  function position(value) { return Object.hasOwn(positions, value) ? value : 'before'; }
  function entries(book) {
    if (book.schemaVersion === 2) return [{ title: book.name, content: book.content || '', enabled: book.enabled !== false, depth: depth(book.depth), position: position(book.position) }];
    return (book.entries || []).map(entry => ({ ...entry, depth: depth(entry.depth), position: position(entry.position || book.position) }));
  }
  function draft(book = {}) {
    const old = entries(book);
    return {
      content: book.schemaVersion === 2 ? book.content || '' : old.map(e => (e.title ? e.title + '\n' : '') + (e.content || '')).join('\n\n'),
      depth: depth(book.depth ?? old[0]?.depth), position: position(book.position),
      enabled: book.schemaVersion === 2 ? book.enabled !== false : !old.length || old.some(e => e.enabled !== false)
    };
  }
  function save(book, fields) {
    const result = { ...book, ...fields, schemaVersion: 2, depth: depth(fields.depth), position: position(fields.position), triggerType: 'always' };
    delete result.keywords;
    if (book.schemaVersion !== 2 && book.entries?.length) result.legacyEntries = book.entries.map(e => ({ ...e }));
    // Existing voice, forum and export integrations read this compatibility projection.
    result.entries = [{ title: '', content: result.content, enabled: result.enabled, depth: result.depth, position: result.position }];
    return result;
  }
  function collect(books, chat, skip) {
    const slots = { break: [], before: [], after: [], chat: [] };
    if (!chat) return slots;
    const bound = chat.worldBooks || [];
    for (const book of books || []) {
      if (skip?.(book)) continue;
      const matches = bound.some(ref => String(ref) === String(book.id) || ref === book.name) || (book.boundCharId != null && String(book.boundCharId) === String(chat.id));
      if (!matches) continue;
      for (const entry of entries(book)) {
        if (entry.enabled === false || !String(entry.content || '').trim()) continue;
        slots[entry.position].push({ depth: entry.depth, text: `【设定 - ${entry.title || book.name || '世界书'}】：${entry.content}\n` });
      }
    }
    for (const group of Object.values(slots)) group.sort((a, b) => a.depth - b.depth);
    return slots;
  }
  const text = group => (group || []).map(e => e.text).join('');
  function context(slots) { return ['break', 'before', 'after', 'chat'].map(key => text(slots[key])).join(''); }
  function system(slots, core, persona, rest = '') {
    return [text(slots.break), core, text(slots.before), persona, text(slots.after), rest].filter(Boolean).join('\n\n');
  }
  function payload(slots, systemPrompt, history) {
    const messages = [{ role: 'system', content: systemPrompt }, ...history];
    if (slots.chat?.length) messages.push({ role: 'system', content: text(slots.chat) });
    return messages;
  }
  const api = { positions, depth, position, entries, draft, save, collect, text, context, system, payload };
  root.MiuWorldBook = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
