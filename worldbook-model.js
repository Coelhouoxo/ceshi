/* Lorebook content and injection order. Legacy entries stay readable until edited. */
(function (root) {
  'use strict';
  const positions = { front: '前', middle: '中', back: '后' };
  const depth = value => value === '' || value == null || !Number.isFinite(Number(value)) ? 100 : Math.max(0, Math.floor(Number(value)));
  function position(value) { const legacy={break:'front',before:'front',after:'middle',chat:'back'}; return Object.hasOwn(positions,value)?value:legacy[value]||'front'; }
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
    delete result.keywords; delete result.isCharBook; delete result.boundCharId;
    if (book.schemaVersion !== 2 && book.entries?.length) result.legacyEntries = book.entries.map(e => ({ ...e }));
    // Existing voice, forum and export integrations read this compatibility projection.
    result.entries = [{ title: '', content: result.content, enabled: result.enabled, depth: result.depth, position: result.position }];
    return result;
  }
  function collect(books, chat, skip) {
    const slots = { front: [], middle: [], back: [] };
    if (!chat) return slots;
    const bound = chat.worldBooks || [];
    for (const book of books || []) {
      if (skip?.(book)) continue;
      const matches = bound.some(ref => String(ref) === String(book.id) || ref === book.name);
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
  function context(slots) { return ['front','middle','back'].map(key => text(slots[key])).join(''); }
  function system(slots, core, persona, rest = '') {
    return [text(slots.front),core,persona,text(slots.middle),rest].filter(Boolean).join('\n\n');
  }
  function payload(slots, systemPrompt, history) {
    const messages = [{ role: 'system', content: systemPrompt }, ...history];
    if (slots.back?.length) messages.push({ role: 'system', content: text(slots.back) });
    return messages;
  }
  function migrateBindings(books,chats) {
    for(const book of books || []) {
      if(book.boundCharId != null) {
        const chat=(chats||[]).find(c=>String(c.id)===String(book.boundCharId));
        if(chat && chat.worldBookBindingVersion!==2) chat.worldBooks=[...new Set([...(chat.worldBooks||[]),book.id])];
      }
      delete book.isCharBook; delete book.boundCharId;
      book.position=position(book.position);
    }
    for(const chat of chats||[])chat.worldBookBindingVersion=2;
  }
  function bindingIds(values, books) {
    return [...new Set((values||[]).map(ref=>(books||[]).find(b=>String(b.id)===String(ref)||b.name===ref)?.id).filter(id=>id!=null))];
  }
  function savePreset(chat,name,ids,books,id) {
    name=String(name||'').trim(); if(!name)throw Error('请填写预设名称');
    const presets=(chat.worldBookPresets||[]).map(p=>({...p,bookIds:[...(p.bookIds||[])]}));
    const index=id?presets.findIndex(p=>p.id===id):-1;
    const value={id:index>=0?id:'wbp-'+Date.now()+'-'+Math.random().toString(36).slice(2,8),name,bookIds:bindingIds(ids,books)};
    if(index>=0)presets[index]=value;else presets.push(value);
    return {...chat,worldBooks:[...value.bookIds],worldBookPresets:presets,activeWorldBookPresetId:value.id};
  }
  function usePreset(chat,id,books) {
    const p=(chat.worldBookPresets||[]).find(p=>p.id===id);if(!p)throw Error('预设不存在');
    return {...chat,worldBooks:bindingIds(p.bookIds,books),activeWorldBookPresetId:id};
  }
  const api = { migrateBindings,bindingIds,savePreset,usePreset,positions, depth, position, entries, draft, save, collect, text, context, system, payload };
  root.MiuWorldBook = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
