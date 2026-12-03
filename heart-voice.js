/* Keep the existing heart-voice data and generator; only adapt its presentation. */
(() => {
    'use strict';
    const overlay = document.getElementById('heart-voice-overlay');
    if (!overlay) return;
    const originalOpen = window.openHeartVoice;
    const originalClose = window.closeHeartVoice;
    const panel = overlay.querySelector('.hv-panel');
    const tabs = [...overlay.querySelectorAll('[data-hv-tab]')];
    let returnFocus;
    function selectTab(tab) {
        tabs.forEach(button => {
            const active = button.dataset.hvTab === tab;
            button.setAttribute('aria-selected', String(active));
            button.tabIndex = active ? 0 : -1;
        });
        document.getElementById('hvThoughts').hidden = tab !== 'thoughts';
        // The reflection also acts as the footer below the thought thread.
        document.getElementById('hvAbout').setAttribute('role', tab === 'about' ? 'tabpanel' : 'region');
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
    window.openHeartVoice = function () {
        returnFocus = document.activeElement?.shadowRoot?.activeElement || document.activeElement;
        originalOpen();
        if (!overlay.classList.contains('show')) return;
        const nameEl = document.getElementById('hvName');
        const name = nameEl.textContent.replace(/^Hi 我是@/, '');
        nameEl.textContent = name;
        const tags = document.getElementById('hvTags');
        tags.textContent = tags.textContent.replace(/^◎/, '');
        overlay.querySelectorAll('[data-hv-name]').forEach(el => { el.textContent = name; });
        overlay.querySelectorAll('[data-hv-handle]').forEach(el => { el.textContent = '@' + name; });
        const src = document.getElementById('hvAvatar').getAttribute('src');
        overlay.querySelectorAll('.hv-portrait img,[data-hv-avatar]').forEach(img => {
            const initial = img.nextElementSibling;
            initial.textContent = Array.from(name)[0] || '·';
            img.hidden = !src;
            initial.hidden = !!src;
            img.onerror = () => { img.hidden = true; initial.hidden = false; };
            if (src) img.src = src;
            else img.removeAttribute('src');
        });
        selectTab('thoughts');
        overlay.querySelector('.hv-scroll').scrollTop = 0;
        overlay.setAttribute('aria-hidden', 'false');
        document.body.classList.add('hv-open');
        overlay.querySelector('.hv-close').focus({preventScroll:true});
    };
    window.closeHeartVoice = function () {
        const wasOpen = overlay.classList.contains('show');
        originalClose();
        overlay.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('hv-open');
        if (wasOpen && returnFocus?.isConnected) returnFocus.focus({preventScroll:true});
    };
    overlay.addEventListener('keydown', event => {
        if (event.key === 'Escape') { event.preventDefault(); window.closeHeartVoice(); }
        if (event.key !== 'Tab') return;
        const focusable = [...panel.querySelectorAll('button:not([disabled])')].filter(el => el.tabIndex >= 0 && !el.hidden);
        const first = focusable[0], last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    });
})();
