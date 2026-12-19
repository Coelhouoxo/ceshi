/* Presentation only: the existing heart-voice generator and prompts stay intact. */
(() => {
    'use strict';
    const overlay = document.getElementById('heart-voice-overlay');
    if (!overlay) return;
    const panel = overlay.querySelector('.hv-panel');
    const tabs = [...overlay.querySelectorAll('[data-hv-tab]')];
    const views = [...overlay.querySelectorAll('[role="tabpanel"]')];
    const posts = [...overlay.querySelectorAll('[data-hv-post]')];
    const follow = overlay.querySelector('[data-hv-follow]');
    const menu = overlay.querySelector('[data-hv-options]');
    const menuButton = overlay.querySelector('[data-hv-menu]');
    let returnFocus, storageKey, state = {}, toastTimer, copyPost, activeChat, selectedTab = 'threads';
    const historyView = overlay.querySelector('[data-hv-history-view]');
    const historyList = overlay.querySelector('[data-hv-history-list]');
    const historyDetail = overlay.querySelector('[data-hv-history-detail]');
    const read = id => document.getElementById(id).textContent;
    function selectTab(tab) {
        selectedTab = tab;
        tabs.forEach(button => {
            const active = button.dataset.hvTab === tab;
            button.setAttribute('aria-selected', String(active));
            button.tabIndex = active ? 0 : -1;
        });
        views.forEach(view => { view.hidden = view.id !== 'hvView-' + tab; });
        setMenu(false);
    }
    function setMenu(open) {
        menu.hidden = !open;
        menuButton.setAttribute('aria-expanded', String(open));
    }
    function notify(text) {
        const toast = overlay.querySelector('.hv-toast');
        clearTimeout(toastTimer);
        toast.textContent = text;
        toast.hidden = false;
        toastTimer = setTimeout(() => { toast.hidden = true; }, 1800);
    }
    function save() {
        try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch (_) { /* Viewing remains available if storage is full. */ }
    }
    function updateActions() {
        follow.textContent = state.followed ? '已关注' : '关注';
        follow.setAttribute('aria-pressed', String(!!state.followed));
        posts.forEach(post => {
            const item = state[post.dataset.hvPost] || {};
            for (const action of ['like','repost']) {
                const button = post.querySelector('[data-hv-action="' + action + '"]');
                const active = !!item[action];
                button.setAttribute('aria-pressed', String(active));
                button.setAttribute('aria-label', action === 'like' ? (active ? '取消赞' : '赞') : (active ? '取消转发' : '转发'));
            }
        });
        const target = overlay.querySelector('[data-hv-reposts]');
        target.replaceChildren();
        posts.forEach(post => {
            if (!state[post.dataset.hvPost]?.repost) return;
            const clone = post.cloneNode(true);
            clone.removeAttribute('data-hv-post');
            clone.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
            clone.querySelector('.hv-actions').remove();
            clone.querySelector('.hv-post-more')?.remove();
            target.append(clone);
        });
        overlay.querySelector('[data-hv-reposts-empty]').hidden = !!target.children.length;
    }
    async function copy(text) {
        try {
            await navigator.clipboard.writeText(text);
            notify('已复制');
        } catch (_) { notify('暂时无法复制，请长按文字复制'); }
    }
    tabs.forEach((button, index) => {
        button.onclick = () => selectTab(button.dataset.hvTab);
        button.onkeydown = event => {
            if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
            event.preventDefault();
            const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
            selectTab(tabs[next].dataset.hvTab);
            tabs[next].focus();
        };
    });
    follow.onclick = () => { state.followed = !state.followed; save(); updateActions(); };
    overlay.querySelector('[data-hv-message]').onclick = () => {
        window.closeHeartVoice();
        const input = document.querySelector('ceshi-kiss-view')?.shadowRoot?.querySelector('textarea') || document.getElementById('msgInput');
        input?.focus();
    };
    menuButton.onclick = () => {
        copyPost = null;
        overlay.querySelector('[data-hv-copy-label]').textContent = '复制个人简介';
        setMenu(menu.hidden);
    };
    overlay.querySelector('[data-hv-copy-profile]').onclick = () => {
        setMenu(false);
        copy(copyPost ? read('hvName') + '\n' + copyPost.querySelector('.hv-post-text').textContent : [read('hvName'),read('hvTags'),read('hvQuote')].join('\n'));
    };
    panel.addEventListener('click', event => {
        const button = event.target.closest('[data-hv-action]');
        if (!button) return;
        const post = button.closest('[data-hv-post]');
        const key = post.dataset.hvPost;
        const action = button.dataset.hvAction;
        if (action === 'more') {
            copyPost = post;
            overlay.querySelector('[data-hv-copy-label]').textContent = '复制串文';
            setMenu(true);
        } else if (action === 'reply') {
            selectTab('replies');
            overlay.querySelector('.hv-tabs').scrollIntoView({block:'nearest'});
        } else if (action === 'share') {
            copy(read('hvName') + '\n' + post.querySelector('.hv-post-text').textContent);
        } else {
            state[key] ||= {};
            state[key][action] = !state[key][action];
            save(); updateActions();
        }
    });
    function historyDate(timestamp) {
        return timestamp ? new Date(timestamp).toLocaleString('zh-CN', {year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}) : '首次保存的心声';
    }
    function addText(parent, tag, className, text) {
        const el = document.createElement(tag);
        el.className = className;
        el.textContent = text || '';
        parent.append(el);
        return el;
    }
    let historyEntries = [], historyIndex = 0, listScroll = 0;
    const archiveHeading = overlay.querySelector('.hv-history-heading');
    function archivePortrait(parent) {
        const portrait = overlay.querySelector('.hv-profile > .hv-portrait').cloneNode(true);
        portrait.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
        parent.append(portrait);
    }
    let deleting=false;
    async function removeVoice(entry){
        const c=activeChat;
        if(deleting||!c||!confirm('删除这篇历史心声？当前心声和聊天记录会保留。'))return;
        const index=c.heartVoiceHistory.indexOf(entry);
        if(index<0||!chatList.includes(c))return;
        deleting=true;
        c.heartVoiceHistory.splice(index,1);
        try{
            if(!Archive.writable())throw Error();
            await db.chats.put(c);
            if(c===activeChat&&overlay.classList.contains('show')){showHistory(true);notify('已删除')}
        }catch{
            c.heartVoiceHistory.splice(index,0,entry);
            notify('删除未保存，请重试');
        }finally{deleting=false}
    }
    function showHistoryDetail(entry, index) {
        if (historyDetail.hidden) listScroll = overlay.querySelector('.hv-scroll').scrollTop;
        historyIndex = index;
        historyList.hidden = true;
        archiveHeading.hidden = true;
        historyDetail.hidden = false;
        historyDetail.replaceChildren();
        document.getElementById('hvDialogTitle').textContent = '那时的心声';
        overlay.querySelector('.hv-close').setAttribute('aria-label', '返回历史心声列表');
        const voice = entry.voice || {};
        const meta = addText(historyDetail, 'div', 'hv-snapshot-meta', '');
        addText(meta, 'span', 'hv-archive-kicker', 'SAVED MOMENT');
        addText(meta, 'time', 'hv-history-date', historyDate(entry.createdAt));
        const profile = addText(historyDetail, 'section', 'hv-snapshot-profile', '');
        archivePortrait(profile);
        const identity = addText(profile, 'div', 'hv-snapshot-identity', '');
        addText(identity, 'h3', '', activeChat.name || '角色');
        addText(identity, 'p', 'hv-snapshot-tags', voice.mbti);
        if (voice.quote) addText(historyDetail, 'p', 'hv-history-quote', voice.quote);
        const sections = [['心声', voice.content], ['碎碎念', voice.mutter], ['那时的寄语', voice.bottomText]];
        sections.forEach(([label, text], i) => {
            if (!text || (i === 2 && text === voice.content)) return;
            const article = addText(historyDetail, 'section', 'hv-snapshot-section', '');
            addText(article, 'h4', 'hv-history-label', label);
            addText(article, 'p', 'hv-history-text', text);
        });
        const pager = addText(historyDetail, 'nav', 'hv-history-pager', '');
        pager.setAttribute('aria-label', '翻阅历史心声');
        const newer = addText(pager, 'button', '', '较新一篇');
        newer.type = 'button'; newer.disabled = index === 0;
        newer.onclick = () => showHistoryDetail(historyEntries[index - 1], index - 1);
        addText(pager, 'span', '', (index + 1) + ' / ' + historyEntries.length);
        const older = addText(pager, 'button', '', '较早一篇');
        older.type = 'button'; older.disabled = index === historyEntries.length - 1;
        older.onclick = () => showHistoryDetail(historyEntries[index + 1], index + 1);
        overlay.querySelector('.hv-scroll').scrollTop = 0;
        const del=addText(historyDetail,'button','hv-delete','删除这篇心声');
        del.type='button';del.onclick=()=>removeVoice(entry);
        historyDetail.tabIndex = -1;
        historyDetail.focus({preventScroll:true});
    }
    function showHistory(restore = false) {
        setMenu(false);
        overlay.querySelector('.hv-profile').hidden = true;
        overlay.querySelector('.hv-tabs').hidden = true;
        views.forEach(view => { view.hidden = true; });
        historyView.hidden = false;
        historyList.hidden = false;
        historyDetail.hidden = true;
        archiveHeading.hidden = false;
        document.getElementById('hvDialogTitle').textContent = '历史心声';
        overlay.querySelector('.hv-close').setAttribute('aria-label', '返回心声主页');
        historyList.replaceChildren();
        historyEntries = [...(activeChat?.heartVoiceHistory || [])].reverse();
        overlay.querySelector('[data-hv-history-count]').textContent = historyEntries.length + ' 篇';
        if (!historyEntries.length) {
            const empty = addText(historyList, 'div', 'hv-archive-empty', '');
            addText(empty, 'span', 'hv-archive-empty-mark', '♡');
            addText(empty, 'h3', '', '故事，慢慢收藏');
            addText(empty, 'p', '', '新的心声生成后，会自动收进这里。');
        }
        let lastMonth = '';
        historyEntries.forEach((entry, index) => {
            const date = entry.createdAt ? new Date(entry.createdAt) : null;
            const validDate = date && !Number.isNaN(date.getTime());
            const month = validDate ? date.toLocaleDateString('zh-CN', {year:'numeric',month:'long'}) : '最初的心声';
            if (month !== lastMonth) { addText(historyList, 'h4', 'hv-archive-month', month); lastMonth = month; }
            const button = document.createElement('button');
            button.type = 'button'; button.className = 'hv-history-entry';
            const rail = addText(button, 'span', 'hv-history-day', '');
            addText(rail, 'strong', '', validDate ? String(date.getDate()).padStart(2, '0') : '♡');
            addText(rail, 'span', '', validDate ? date.toLocaleTimeString('zh-CN', {hour:'2-digit',minute:'2-digit'}) : '初见');
            const card = addText(button, 'span', 'hv-history-card', '');
            addText(card, 'strong', 'hv-history-entry-title', entry.voice?.quote || '那时的心声');
            addText(card, 'span', 'hv-history-excerpt', entry.voice?.content);
            addText(card, 'span', 'hv-history-read', '阅读这篇心声');
            button.onclick = () => showHistoryDetail(entry, index);
            const item=addText(historyList,'div','hv-record','');
            item.append(button);
            const del=addText(item,'button','hv-delete','删除');
            del.type='button';del.onclick=()=>removeVoice(entry);
        });
        overlay.querySelector('.hv-scroll').scrollTop = restore ? listScroll : 0;
        if (restore) historyList.querySelectorAll('.hv-history-entry')[historyIndex]?.focus({preventScroll:true});
    }
    function showProfile() {
        historyView.hidden = true;
        overlay.querySelector('.hv-profile').hidden = false;
        overlay.querySelector('.hv-tabs').hidden = false;
        selectTab(selectedTab);
        document.getElementById('hvDialogTitle').textContent = '心声';
        overlay.querySelector('.hv-close').setAttribute('aria-label', '关闭心声');
    }
    overlay.querySelector('[data-hv-history]').onclick = () => showHistory();
    overlay.querySelector('.hv-close').onclick = () => {
        if (!historyView.hidden && !historyDetail.hidden) showHistory(true);
        else if (!historyView.hidden) showProfile();
        else window.closeHeartVoice();
    };
    document.addEventListener('mood-life-change',event=>{
        if(activeChat===event.detail&&overlay.classList.contains('show'))window.MoodLife?.draw(activeChat);
    });
    window.openHeartVoice = function () {
        if (overlay.classList.contains('show')) return;
        activeChat = typeof chatList !== 'undefined' ? chatList.find(chat => String(chat.id) === String(currentChatId)) : null;
        if (!activeChat) return;
        returnFocus = document.activeElement?.shadowRoot?.activeElement || document.activeElement;
        const before = JSON.stringify([activeChat.heartVoiceProfile,activeChat.heartVoiceHistory?.length,activeChat.currentHeartVoice?.mbti]);
        const data = window.HeartVoiceStore.current(activeChat);
        const after = JSON.stringify([activeChat.heartVoiceProfile,activeChat.heartVoiceHistory?.length,activeChat.currentHeartVoice?.mbti]);
        if (before !== after && typeof db !== 'undefined') Promise.resolve(db.chats.put(activeChat)).catch(error => console.error('心声保存失败', error));
        const nameEl = document.getElementById('hvName');
        const name = activeChat.name || '角色';
        nameEl.textContent = name;
        for (const [id,key] of [['hvTags','mbti'],['hvQuote','quote'],['hvMainContent','content'],['hvMutter','mutter'],['hvBottomText','bottomText']]) document.getElementById(id).textContent = data[key];
        const avatarSrc = activeChat.avatar || '';
        const handle = name.replace(/^@/, '').replace(/\s+/g, '_');
        const tags = document.getElementById('hvTags');
        tags.textContent = tags.textContent.replace(/^◎/, '').replace(/\s*\|\s*/g, ' · ');
        const quote = document.getElementById('hvQuote');
        quote.textContent = quote.textContent.replace(/^「([\s\S]*)」$/, '$1');
        document.getElementById('hvSign').textContent = '仅与你分享';
        overlay.querySelectorAll('[data-hv-name]').forEach(el => { el.textContent = handle; });
        overlay.querySelectorAll('[data-hv-handle]').forEach(el => { el.textContent = handle; });
        const src = avatarSrc;
        overlay.querySelectorAll('.hv-portrait img').forEach(img => {
            const initial = img.nextElementSibling;
            initial.textContent = Array.from(name)[0] || '·';
            img.onload = () => { img.hidden = false; initial.hidden = true; };
            img.onerror = () => { img.hidden = true; initial.hidden = false; };
            if (src) {
                if (img.getAttribute('src') !== src) { img.hidden = true; initial.hidden = false; img.src = src; }
                if (img.complete && img.naturalWidth > 0) { img.hidden = false; initial.hidden = true; }
            } else { img.hidden = true; initial.hidden = false; img.removeAttribute('src'); }
        });
        // Keep UI interactions local and independent of model input and heart-voice content.
        storageKey = 'ceshi.heartVoice.ui.' + (typeof currentChatId === 'undefined' ? name : currentChatId);
        try { state = JSON.parse(localStorage.getItem(storageKey) || '{}') || {}; } catch (_) { state = {}; }
        if (typeof state !== 'object' || Array.isArray(state)) state = {};
        const contentKey = [read('hvMainContent'),read('hvMutter'),read('hvBottomText')].join('\n');
        if (state.contentKey !== contentKey) state = {followed:!!state.followed,contentKey};
        overlay.querySelector('[data-hv-reply-preview]').textContent = read('hvMainContent');
        const reflection = overlay.querySelector('[data-hv-post="reflection"]');
        reflection.hidden = !read('hvBottomText').trim() || read('hvBottomText').trim() === read('hvMainContent').trim();
        updateActions();
        window.MoodLife?.draw(activeChat);
        selectedTab = 'threads';
        showProfile();
        overlay.querySelector('.hv-scroll').scrollTop = 0;
        overlay.querySelector('.hv-toast').hidden = true;
        overlay.setAttribute('aria-hidden', 'false');
        document.documentElement.classList.add('hv-open');
        overlay.classList.add('show');
        overlay.querySelector('.hv-close').focus({preventScroll:true});
    };
    window.closeHeartVoice = function () {
        const wasOpen = overlay.classList.contains('show');
        overlay.classList.remove('show');
        overlay.setAttribute('aria-hidden', 'true');
        document.documentElement.classList.remove('hv-open');
        setMenu(false);
        clearTimeout(toastTimer);
        if (wasOpen && returnFocus?.isConnected) returnFocus.focus({preventScroll:true});
    };
    overlay.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
            event.preventDefault();
            if (!menu.hidden) { setMenu(false); menuButton.focus(); }
            else overlay.querySelector('.hv-close').click();
        }
        if (event.key !== 'Tab') return;
        const focusable = [...panel.querySelectorAll('button:not([disabled])')].filter(el => el.tabIndex >= 0 && !el.closest('[hidden]'));
        const first = focusable[0], last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    });
})();

