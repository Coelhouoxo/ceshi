'use strict';

document.addEventListener('DOMContentLoaded', () => {
    const room = document.getElementById('chatRoom');
    const source = document.getElementById('roomMessages');
    const nativeInput = document.getElementById('msgInput');
    if (!room || !source || !nativeInput) return;
    const host = document.createElement('ceshi-kiss-view');
    host.dataset.platform = /Android/i.test(navigator.userAgent) ? 'android' : 'other';
    const root = host.attachShadow({mode: 'open'});
    const shapes = {smile:'<circle cx="12" cy="12" r="10"/><path d="M7 13a5 5 0 0 0 10 0Zm2-4h.01M15 9h.01"/>',copy:'<rect x="8" y="8" width="12" height="14" rx="2"/><path d="M16 8V2H3v15h5"/>',translate:'<path d="M3 5h12M9 2v3m4 0C11 11 8 15 3 17m2-9c2 4 5 7 9 9m0 3 4-11 4 11m-7-3h6"/>',select:'<rect x="3" y="3" width="18" height="18" rx="4"/><path d="m7 12 3 3 7-7"/>',edit:'<path d="m4 16 12-12 4 4L8 20H4Zm9-9 4 4"/>',trash:'<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',back:'<path d="m14 4-8 8 8 8"/>',video:'<rect x="1.4" y="5.2" width="15.2" height="13.6" rx="2.8"/><path d="M16.6 9.8 21.2 6.4q1.2-.9 1.2.6v10q0 1.5-1.2.6l-4.6-3.4"/>',plus:'<path d="M12 5v14M5 12h14"/>',wave:'<path d="M4 10v4m4-7v10m4-14v18m4-14v10m4-7v4"/>',up:'<path d="M12 19V5m-6 6 6-6 6 6"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',down:'<path d="m5 9 7 7 7-7"/>',reply:'<path d="m9 5-7 6 7 6v-4h5c4 0 6 2 8 6-1-8-5-10-13-10Z"/>',more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',check:'<path d="m5 12 4 4L19 6"/>'};
    shapes.send = shapes.up;
    shapes.undo = '<circle cx="12" cy="12" r="9"/><path d="m10 8-3 3 3 3m-3-3h6a3 3 0 0 1 0 6"/>';
    const svg = name => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (shapes[name] || shapes.plus) + '</svg>';
    // Stable decorative envelope: rounded syllable clusters, distinct from KISS's dense level bars.
    function voiceWaveHeights(seed, count = 30) {
        let hash = 2166136261;
        for (const letter of String(seed)) hash = Math.imul(hash ^ letter.codePointAt(0), 16777619) >>> 0;
        const random = () => { hash = (Math.imul(hash, 1664525) + 1013904223) >>> 0; return hash / 4294967296; };
        const phase = random() * Math.PI;
        return Array.from({length: count}, (_, i) => {
            const x = i / (count - 1);
            const edge = Math.sin(Math.PI * x) ** .55;
            const phrase = .36 + .64 * Math.abs(Math.sin(x * Math.PI * 3 + phase));
            const articulation = .42 + random() * .58;
            const pause = i > 2 && i < count - 3 && random() < .12;
            return pause ? 4 : Math.round(4 + 26 * edge * phrase * articulation);
        });
    }
    const layout = "<link rel=\"stylesheet\" href=\"${asset}\"><div class=\"surface\"><div class=\"wallpaper\"></div><svg class=\"bubble-outline-defs\" width=\"0\" height=\"0\" aria-hidden=\"true\"><defs><linearGradient id=\"ki-incoming-rim\" x1=\"0%\" y1=\"20%\" x2=\"100%\" y2=\"80%\"><stop offset=\"0%\" stop-color=\"#e8e7ff\" stop-opacity=\".34\"/><stop offset=\"60%\" stop-color=\"#aecbe6\" stop-opacity=\".20\"/><stop offset=\"100%\" stop-color=\"#60b3d5\" stop-opacity=\".07\"/></linearGradient></defs></svg><main class=\"history\" aria-label=\"\u804a\u5929\u4fe1\u606f\" tabindex=\"-1\"></main><div class=\"edge-haze edge-top\"></div><div class=\"edge-haze edge-bottom\"></div><section class=\"reply-focus\" aria-label=\"\u56de\u590d\u4f1a\u8bdd\" hidden><div class=\"reply-feed\"></div></section><header class=\"floating-header\"><button class=\"glass back\" aria-label=\"\u8fd4\u56de\u804a\u5929\u5217\u8868\">${svg('back')}<span class=\"unread-count\" hidden></span></button><div class=\"contact\"><button type=\"button\" class=\"contact-avatar\" aria-label=\"\u67e5\u770b\u89d2\u8272\u5fc3\u58f0\"><img class=\"avatar\" alt=\"\"></button><button type=\"button\" class=\"glass name\" aria-label=\"\u6253\u5f00\u804a\u5929\u8bbe\u7f6e\"><b></b><svg viewBox=\"0 0 6 13\" aria-hidden=\"true\"><path fill=\"currentColor\" d=\"M1.11 1.08a1.22 1.22 0 0 1 1.66.49l2.25 4.42a1.16 1.16 0 0 1 0 1.02l-2.25 4.42a1.22 1.22 0 0 1-2.15-1.16L2.54 6.5.62 2.73a1.22 1.22 0 0 1 .49-1.65Z\"/></svg></button></div><button class=\"glass video\" aria-label=\"\u901a\u8bdd\">${svg('video')}</button><button class=\"glass reply-close\" aria-label=\"\u5173\u95ed\u56de\u590d\u4f1a\u8bdd\" hidden>${svg('close')}</button></header><div class=\"typing\" role=\"status\" hidden>\u2022\u2022\u2022</div><button class=\"glass jump\" aria-label=\"\u8df3\u5230\u6700\u65b0\u6d88\u606f\" hidden>${svg('down')}<span></span></button><footer class=\"composer\"><div class=\"compose-row\"><button class=\"glass add\" aria-label=\"\u804a\u5929\u529f\u80fd\" aria-expanded=\"false\">${svg('plus')}</button><div class=\"glass input-capsule\"><textarea rows=\"1\" aria-label=\"iMessage\u4fe1\u606f\" placeholder=\"iMessage\u4fe1\u606f\" enterkeyhint=\"send\"></textarea><button class=\"submit\" aria-label=\"\u83b7\u53d6\u56de\u590d\">${svg('wave')}</button></div></div></footer><button class=\"tools-dismiss\" aria-label=\"\u6536\u8d77\u529f\u80fd\" hidden></button><section class=\"tools glass\" aria-label=\"\u804a\u5929\u529f\u80fd\" hidden><div class=\"tools-scroll\"></div></section><section class=\"selection glass\" hidden><button data-original=\"cancel-multi-select-btn\">\u53d6\u6d88</button><b></b><button data-original=\"delete-selected-btn\">\u5220\u9664</button><button data-original=\"collect-selected-btn\">\u6536\u85cf</button></section><div class=\"menu-layer\" hidden></div></div>";
    root.innerHTML = layout.replace('${asset}', 'kiss-view.css?v=voice-wave-4&layout=1').replace(/\$\{svg\('([^']+)'\)\}/g, (_, name) => svg(name));
    const referenceStyle = document.createElement('link');
    referenceStyle.rel = 'stylesheet';
    referenceStyle.href = 'ios26-messages.css?v=5';
    root.append(referenceStyle);
    const interactions=document.createElement('link');interactions.rel='stylesheet';interactions.href='chat-interactions.css?v=3';root.append(interactions);
    const commerceStyle=document.createElement('link');commerceStyle.rel='stylesheet';commerceStyle.href='commerce.css?v=3&layout=1';root.append(commerceStyle);
    const richStyle=document.createElement('link');richStyle.rel='stylesheet';richStyle.href='chat-cards.css?v=2';root.append(richStyle);
    const whiteStyle=document.createElement('link');whiteStyle.rel='stylesheet';whiteStyle.href='white-theme.css?v=2';root.append(whiteStyle);
    const mcpStyle=document.createElement('link');mcpStyle.rel='stylesheet';mcpStyle.href='mcp/ios.css?v=4&layout=1';root.append(mcpStyle);const contactsStyle=document.createElement('link');contactsStyle.rel='stylesheet';contactsStyle.href='contacts.css?v=3';root.append(contactsStyle);
    const extra = document.createElement('style');
    extra.textContent = `
        .contact-avatar,.contact .name{pointer-events:auto}
        .contact-avatar{display:grid;place-items:center;width:60px;height:60px;flex:none;padding:0;border:0;border-radius:50%;background:none;cursor:pointer;touch-action:manipulation}
        .contact-avatar .avatar[hidden]{display:none}
        .contact-avatar:focus-visible,.name:focus-visible{outline:2px solid currentColor;outline-offset:3px}
        .avatar-initial{display:grid;place-items:center;font-size:29px;color:white;background:linear-gradient(145deg,#b1cde6,#7d8bb7)}
        .back,.video,.add{flex-shrink:0}
        .photo-description{position:absolute;inset:0;background:white;color:#222;padding:15px;overflow:auto;font-size:14px;line-height:1.5;white-space:pre-wrap}
        .tool-icon svg{color:inherit}
        .tool-icon svg[fill="none"]{fill:none}
        .voice-transcript.active{display:block}
        .native-rich{padding:12px;border-radius:18px;background:var(--incoming);max-width:79%;overflow:hidden}
        .native-rich img{max-width:100%}
        .reply-compose{display:flex;align-items:center;gap:8px;padding:8px 14px;margin-bottom:7px;border-radius:18px;pointer-events:auto}
        .reply-compose span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px}
        .reply-compose button{font-size:20px}
    `;
    root.append(extra);
    room.append(host);
    const $ = selector => root.querySelector(selector);
    const history = $('.history');
    const visitStyles=document.createElement('style');
    visitStyles.textContent=':host([visiting]) .composer,:host([visiting]) .tools,:host([visiting]) .tools-dismiss{display:none!important}:host([visiting]) .history{padding-bottom:165px!important}';
    root.append(visitStyles);
    host.dismissTools=()=>toolsOpen(false);
    const input = $('textarea');
    const submit = $('.submit');
    const albumStates = new Map();
    let pending = 0;
    let previousId;
    let frameMap = new WeakMap();
    let holdTimer;
    let suppressClickUntil = 0;

    const optics = window.KissIMessageLiquid.create({host, root});
    $('link').addEventListener('load', () => { room.classList.add('kiss-connected'); sync(); }, {once: true});
    $('.back').onclick = () => exitChatRoom();
    $('.contact-avatar').onclick = () => openHeartVoice();
    $('.name').onclick = () => openChatSettings();
    $('.video').onclick = () => startVideoCallUI();
    $('.jump').onclick = () => { history.scrollTop = history.scrollHeight; };
    function updateInput() {
        nativeInput.value = input.value;
        nativeInput.dispatchEvent(new Event('input', {bubbles: true}));
        const sending = !!input.value.trim();
        submit.classList.toggle('send', sending);
        submit.setAttribute('aria-label', sending ? '发送信息' : '获取回复');
        submit.innerHTML = svg(sending ? 'send' : 'wave');
        input.style.height = '40px';
        input.style.height = Math.min(122, input.scrollHeight) + 'px';
        optics.schedule();
    }
    input.addEventListener('input', updateInput);
    input.addEventListener('keydown', event => {
        if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
            event.preventDefault();
            submit.click();
        }
    });
    submit.onclick = async () => {
        nativeInput.value = input.value;
        if(!activeReplyContext&&input.value.trim())activeReplyContext=replies.composeContext();
        await sendMsg();
        input.value = nativeInput.value;
        updateInput();
        schedule();
    };
    function toolsOpen(open) {
        $('.tools').hidden = !open;
        $('.tools-dismiss').hidden = !open;
        $('.add').setAttribute('aria-expanded', String(open));
        if (open) buildTools();
        optics.schedule();
    }
    $('.add').onclick = () => toolsOpen($('.tools').hidden);
    $('.tools-dismiss').onclick = () => toolsOpen(false);
    function buildTools() {
        const list = $('.tools-scroll');
        list.replaceChildren();
        const colors = ['#2acb65','#2396ee','#a578f6','#ff563f','#ffad14','#00bce7','#6388ef'];
        const entries = [...document.querySelectorAll('#toolsMainMenu > .tool-item')].sort((a,b) => Number(getComputedStyle(a).order) - Number(getComputedStyle(b).order));
        entries.forEach((entry, index) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'tool';
            const icon = document.createElement('span');
            icon.className = 'tool-icon';
            icon.style.background = colors[index % colors.length];
            const glyph = entry.querySelector('.tool-icon-box');
            // Source icons are kept as text-independent shapes in the isolated theme.
            const key = entry.dataset.chatTool;
            const glyphs = {"album": "<svg viewBox=\"0 0 24 24\" fill=\"currentColor\"><path d=\"M4,4H7L9,2H15L17,4H20A2,2 0 0,1 22,6V18A2,2 0 0,1 20,20H4A2,2 0 0,1 2,18V6A2,2 0 0,1 4,4M12,7A5,5 0 0,0 7,12A5,5 0 0,0 12,17A5,5 0 0,0 17,12A5,5 0 0,0 12,7M12,9A3,3 0 0,1 15,12A3,3 0 0,1 12,15A3,3 0 0,1 9,12A3,3 0 0,1 12,9Z\"/></svg>", "photo": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><g fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"2\"><path d=\"M15 8h.01M11.5 21H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v5.5\"/><path d=\"M15 18a3 3 0 1 0 6 0a3 3 0 1 0-6 0m5.2 2.2L22 22M3 16l5-5c.928-.893 2.072-.893 3 0l2 2\"/></g></svg>", "payment": "<svg viewBox=\"0 0 24 24\" fill=\"currentColor\"><path d=\"M20 4H4C2.9 4 2 4.9 2 6V18C2 19.1 2.9 20 4 20H20C21.1 20 22 19.1 22 18V6C22 4.9 21.1 4 20 4ZM20 18H4V8H20V18ZM4 6H20V6H4Z\"/></svg>", "call": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" fill=\"currentColor\" class=\"bi bi-telephone-outbound\" viewBox=\"0 0 16 16\">                                 <path d=\"M3.654 1.328a.678.678 0 0 0-1.015-.063L1.605 2.3c-.483.484-.661 1.169-.45 1.77a17.568 17.568 0 0 0 4.168 6.608 17.569 17.569 0 0 0 6.608 4.168c.601.211 1.286.033 1.77-.45l1.034-1.034a.678.678 0 0 0-.063-1.015l-2.307-1.794a.678.678 0 0 0-.58-.122l-2.19.547a1.745 1.745 0 0 1-1.657-.459L5.482 8.062a1.745 1.745 0 0 1-.46-1.657l.548-2.19a.678.678 0 0 0-.122-.58L3.654 1.328zM1.884.511a1.745 1.745 0 0 1 2.612.163L6.29 2.98c.329.423.445.974.315 1.494l-.547 2.19a.678.678 0 0 0 .178.643l2.457 2.457a.678.678 0 0 0 .644.178l2.189-.547a1.745 1.745 0 0 1 1.494.315l2.306 1.794c.829.645.905 1.87.163 2.611l-1.034 1.034c-.74.74-1.846 1.065-2.877.702a18.634 18.634 0 0 1-7.01-4.42 18.634 18.634 0 0 1-4.42-7.009c-.362-1.03-.037-2.137.703-2.877L1.885.511zM11 .5a.5.5 0 0 1 .5-.5h4a.5.5 0 0 1 .5.5v4a.5.5 0 0 1-1 0V1.707l-4.146 4.147a.5.5 0 0 1-.708-.708L14.293 1H11.5a.5.5 0 0 1-.5-.5z\"/>                             </svg>", "video": "<svg viewBox=\"0 0 24 24\" fill=\"currentColor\"><path d=\"M4 5a3 3 0 0 0-3 3v8a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-1.7l4.2 2.8c.8.5 1.8 0 1.8-1V7.9c0-1-1-1.5-1.8-1L17 9.7V8a3 3 0 0 0-3-3Z\"/></svg>", "heart": "<svg viewBox=\"0 0 24 24\" fill=\"currentColor\"><path d=\"M12 21 3.2 12.6C-3 6.2 5.6-1 12 5.2 18.4-1 27 6.2 20.8 12.6Z\"/></svg>", "family": "<svg viewBox=\"0 0 24 24\" fill=\"currentColor\"><path d=\"M3 4h18a2 2 0 0 1 2 2v3H1V6a2 2 0 0 1 2-2ZM1 11h22v7a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2Zm11 7 4.1-3.8c2.1-2.1-.9-4.5-2.6-2.4L12 12.2l-1.5-.4c-1.7-2.1-4.7.3-2.6 2.4Z\"/></svg>", "quiz": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 2 3 6v6c0 5 6 9 9 10 3-1 9-5 9-10V6Z\"/><path d=\"M9.5 9a2.5 2.5 0 1 1 4.4 1.6c-1.4 1-1.9 1.2-1.9 2.9m0 3h.01\"/></svg>", "offline": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m2 3 12 2-1.4 8C11.8 18 4.4 19 3.2 12ZM5 7l1 .2m3 .5 1 .2M5.3 11c1.2 1.5 2.5 1.8 4 .5M15 5l7-1-1 9c-.6 5-6 7.6-9 4m4-9 1-.2m2.5-.4 1-.2m-5.8 5.5c1.5-1 2.8-1.1 4-.1\"/></svg>"};
            if(key==='music'){icon.innerHTML='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M9 5.5v11.2c-.6-.3-1.4-.3-2.2-.1-1.8.5-2.9 1.9-2.5 3.1.3 1.2 2 1.7 3.7 1.2 1.5-.4 2.5-1.5 2.5-2.6V9.1l8-1.8v7.5c-.6-.3-1.4-.3-2.2-.1-1.8.5-2.9 1.9-2.5 3.1.3 1.2 2 1.7 3.7 1.2 1.5-.4 2.5-1.5 2.5-2.6V3L9 5.5Z"/></svg>';icon.style.background='linear-gradient(155deg,#ff637c,#fa234c)';button.dataset.tool='music';}
            else if (key === 'offline' && glyph) {
                icon.innerHTML = glyph.innerHTML;
                icon.style.background = glyph.style.background;
            }
            else if (key === 'visit') icon.innerHTML=glyph.innerHTML;
            else if (key === 'voice') icon.innerHTML = svg('wave');
            else if (key === 'food' || key === 'shop') { icon.innerHTML = glyph?.innerHTML || svg('plus'); icon.style.background = key === 'food' ? '#2a9a65' : '#d9a431'; }
            else if(key==='quiz')icon.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M14 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM3 21v-2a7 7 0 0 1 10-6.3M16 16l2 2 4-5"/></svg>';
            else if(key==='mcp') icon.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="m12 2-7 12h6l-1 8 9-13h-7z"/></svg>';
            else if (key === 'emoji') icon.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#f4f1ff" d="M20 13A9 9 0 1 1 9 3c1.4 5.1 5.9 9.6 11 10Z"/><path fill="#ccb8f7" d="M9 3c.7 4.9 5.7 9.9 11 10-4.3.2-7.7-.9-9.4-2.7C8.8 8.4 8.6 5.6 9 3Z"/></svg>';
            else icon.innerHTML = glyphs[key] || svg('more');
            const label = document.createElement('span');
            label.textContent = key === 'emoji' ? '表情包' : entry.querySelector('.tool-name')?.textContent || glyph?.textContent || '更多';
            button.append(icon,label);
            button.onclick = event => {
                event.stopPropagation();
                toolsOpen(false);
                entry.click();
                // Native actions expect to toggle the original tray closed.
                if(key === 'emoji' && !window.MiuStickers) {
                    document.getElementById('chatToolsPanel').classList.add('active');
                    document.getElementById('newRoomFooter').classList.add('tools-active');
                } else document.getElementById('chatToolsPanel').classList.remove('active');
                if(key !== 'emoji' || window.MiuStickers) document.getElementById('newRoomFooter').classList.remove('tools-active');
                schedule();
            };
            list.append(button);
        });
    }

    const musicCardStyle=document.createElement('link');musicCardStyle.rel='stylesheet';musicCardStyle.setAttribute('data-keep-color','');musicCardStyle.href='music-chat.css?v=5';root.append(musicCardStyle);
    function cleanClone(node) {
        const clone = node.cloneNode(true);
        for (const el of [clone, ...clone.querySelectorAll('*')]) {
            el.removeAttribute('style');
            el.removeAttribute('id');
            for (const attr of [...el.attributes]) if (attr.name.startsWith('on')) el.removeAttribute(attr.name);
        }
        clone.querySelectorAll('script,style,iframe,video,object,embed,.conversation-contour').forEach(el => el.remove());
        return clone;
    }
    function attachPhotos(content, row, key) {
        const original = content.querySelector('.conversation-photo');
        const photos = [...original.querySelectorAll('.photo-frame')];
        const description = original.querySelector('.photo-description');
        const state = albumStates.get(key) || {index: 0, expanded: false};
        albumStates.set(key, state);
        const album = document.createElement('div');
        const stacked = original.classList.contains('photo-stack');
        album.className = stacked ? 'image-bubble im-album' : 'image-bubble im-single-photo';
        if (description) album.classList.add('im-text-photo');
        if (state.expanded) album.classList.add('im-album-expanded');
        const deck = document.createElement('div');
        deck.className = stacked ? 'im-album-deck' : '';
        photos.forEach((sourceFrame, index) => {
            const card = document.createElement('button');
            card.type = 'button';
            card.className = stacked ? 'im-photo' : '';
            card.setAttribute('aria-label', description ? '查看照片文字' : '查看第 ' + (index + 1) + ' 张照片');
            const image = sourceFrame.querySelector('img').cloneNode();
            image.draggable = false;
            image.alt = '';
            card.append(image);
            const size = () => {
                if (!image.naturalWidth) return;
                const ratio = image.naturalWidth / image.naturalHeight;
                if (!stacked) album.style.setProperty('--photo-width', ratio > 1 ? '164px' : '176px');
                if (state.expanded) card.style.aspectRatio = String(ratio);
                else if (index === state.index) {
                    deck.style.setProperty('--photo-aspect', Math.max(.6, Math.min(1.6, ratio)));
                    album.style.setProperty('--photo-front-width', ratio > 1 ? '166px' : '184px');
                }
                optics.schedule();
            };
            image.onload = size;
            if (image.complete) size();
            if (stacked && !state.expanded) {
                const depth = (index - state.index + photos.length) % photos.length;
                card.style.setProperty('--depth', Math.min(depth,2));
                card.style.zIndex = String(10-depth);
                card.hidden = depth > 2;
            }
            if (state.expanded) card.style.setProperty('--photo-stagger', (index % 2 === 0) === row.classList.contains('sent') ? '35px' : '0px');
            card.onclick = event => {
                event.stopPropagation();
                if (Date.now() < suppressClickUntil) return;
                if (description) {
                    let copy = card.querySelector('.photo-description');
                    if (copy) copy.remove();
                    else {
                        copy = cleanClone(description);
                        copy.hidden = false;
                        card.append(copy);
                    }
                    card.setAttribute('aria-expanded', String(!!card.querySelector('.photo-description')));
                    optics.invalidate(row);
                } else {
                    sourceFrame.dispatchEvent(new MouseEvent('click', {bubbles:true}));
                }
            };
            deck.append(card);
        });
        if (stacked) {
            const label = document.createElement('button');
            label.className = 'im-photo-count';
            label.innerHTML = '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M1 1h6v6H1zm8 0h6v6H9zM1 9h6v6H1zm8 0h6v6H9z"/></svg>';
            label.append(document.createTextNode(photos.length + ' 张照片'));
            label.setAttribute('aria-expanded', String(state.expanded));
            label.onclick = () => { if (description) { deck.querySelector('button')?.click(); return; } state.expanded = !state.expanded; schedule(); };
            album.append(label);
            let gesture;
            deck.addEventListener('pointerdown', event => { gesture = [event.clientX,event.clientY]; });
            deck.addEventListener('pointerup', event => {
                if (!gesture || state.expanded) return;
                const dx = event.clientX - gesture[0], dy = event.clientY - gesture[1];
                gesture = null;
                if (Math.abs(dx) < 28 || Math.abs(dx) < Math.abs(dy)) return;
                clearTimeout(holdTimer);
                suppressClickUntil = Date.now() + 350;
                state.index = (state.index + (dx < 0 ? 1 : photos.length - 1)) % photos.length;
                schedule();
            });
        }
        if (row.classList.contains('received') && !description) {
            const download = document.createElement('button');
            download.className = 'im-photo-download';
            download.setAttribute('aria-label', '下载照片');
            download.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 2v13m-4-4 4 4 4-4M4 15v6h16v-6"/></svg>';
            download.onclick = event => {
                event.stopPropagation();
                const link = document.createElement('a');
                link.href = photos[state.index]?.querySelector('img').src || photos[0].querySelector('img').src;
                link.download = '照片.jpg';
                link.target = '_blank';
                link.rel = 'noopener';
                link.click();
            };
            album.classList.add('im-downloadable');
            album.append(download);
        }
        if (stacked) album.append(deck);
        else {
            const card = deck.firstChild;
            const image = card.querySelector('img');
            album.append(image);
            album.tabIndex = 0;
            album.setAttribute('role','button');
            album.setAttribute('aria-label','查看照片');
            album.onclick = card.onclick;
            album.addEventListener('keydown', event => {
                if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); album.click(); }
            });
        }
        return album;
    }
    function makeRow(nativeRow) {
        const sent = nativeRow.classList.contains('user');
        const row = document.createElement('div');
        row.className = 'message-wrapper ' + (sent ? 'sent' : 'received');
        const content = nativeRow.querySelector('.content');
        if (!content) return null;
        const key = String(window.PhoneVisit?.peer?.id ?? currentChatId) + ':' + content.dataset.index;
        row.dataset.id = key;
        row.dataset.index = content.dataset.index;
        const line = document.createElement('div');
        line.className = 'message-bubble-row';
        const messageChat=(window.PhoneVisit?.peer || chatList.find(c=>String(c.id)===String(currentChatId)));
        const sourceMessage=messageChat?.messages?.[Number(content.dataset.index)];
        if(sourceMessage?.type==='family_notice'){
            row.classList.add('family-notice-row');const notice=document.createElement('span');notice.className='family-notice';notice.textContent=sourceMessage.text;line.append(notice);row.append(line);frameMap.set(row,content);return row;
        }
        const musicSource=content.querySelector('[data-music-card]');
        const coupleSource=content.querySelector('.couple-card');
        const orderSource=content.querySelector('[data-commerce-order]');
        if(musicSource && sourceMessage?.music && window.MiuMusic){
            row.classList.add('music-message');
            line.append(window.MiuMusic.cardNode(sourceMessage,document,messageChat.id));
        } else if(orderSource && window.MiuCommerce){
            const chat=(window.PhoneVisit?.peer || chatList.find(c=>String(c.id)===String(currentChatId)));
            const message=chat?.messages?.[Number(content.dataset.index)];
            if(message)line.append(window.MiuCommerce.cardNode(message));
        } else if(coupleSource){
            const chat=(window.PhoneVisit?.peer || chatList.find(c=>String(c.id)===String(currentChatId)));
            const card=document.createElement('button');card.type='button';card.className='cp-chat-invite';
            const accepted=coupleSource.classList.contains('accepted'),rejected=coupleSource.classList.contains('rejected');
            card.dataset.state=accepted?'accepted':rejected?'rejected':'pending';
            const header=document.createElement('span');header.className='cp-card-head';
            const eyebrow=document.createElement('span');eyebrow.className='cp-eyebrow';eyebrow.innerHTML=window.MiuPay.icon('heart')+'<span>情侣空间</span>';
            const state=document.createElement('span');state.className='cp-state';state.textContent=accepted?'已连接':rejected?'已结束':'待回应';header.append(eyebrow,state);
            const main=document.createElement('span');main.className='cp-card-main';
            const pair=document.createElement('span');pair.className='cp-pair';
            const userAvatar=chat?.userAvatar||document.getElementById('meAvatarImg')?.getAttribute('src')||'';
            for(const [src,label] of [[userAvatar,chat?.userRemark||'我'],[chat?.avatar,chat?.name||'TA']]){
                const avatar=document.createElement('span');avatar.className='cp-person';
                const fallback=document.createElement('span');fallback.textContent=Array.from(label)[0];avatar.append(fallback);
                if(src){const photo=document.createElement('img');photo.src=src;photo.alt='';photo.onerror=()=>photo.remove();avatar.append(photo);}pair.append(avatar);
            }
            const seal=document.createElement('span');seal.className='cp-heart';seal.innerHTML=window.MiuPay.icon('heart');pair.append(seal);
            const copy=document.createElement('span');copy.className='cp-card-copy';
            const title=document.createElement('strong');title.textContent=accepted?'我们的情侣空间':rejected?'情侣邀请已结束':'情侣空间邀请';
            const names=document.createElement('span');names.className='cp-names';names.textContent=(chat?.userRemark||'我')+'  /  '+(chat?.name||'TA');copy.append(title,names);main.append(pair,copy);
            const foot=document.createElement('span');foot.className='cp-footer';foot.innerHTML='<span>'+(accepted?'进入空间':rejected?'查看详情':'查看邀请')+'</span><span class="cp-open">'+window.MiuPay.icon('chevron')+'</span>';
            card.append(header,main,foot);card.onclick=()=>window.MiuCouplePages?.openInvite(currentChatId);line.append(card);
        } else if(content.querySelector('[data-family-message]') && window.MiuFamily){
            const chat=(window.PhoneVisit?.peer || chatList.find(c=>String(c.id)===String(currentChatId)));
            const message=chat?.messages?.[Number(content.dataset.index)];
            if(message)line.append(window.MiuFamily.node(message,chat));
        } else if (content.classList.contains('conversation-text')) {
            const bubble = document.createElement('div');
            bubble.className = 'message-bubble';
            const copy = cleanClone(content);
            while (copy.firstChild) bubble.append(copy.firstChild);
            if (Array.from(bubble.textContent.trim()).length === 1) bubble.classList.add('single-glyph');
            line.append(bubble);
        } else if (content.querySelector('.conversation-photo')) {
            line.append(attachPhotos(content,row,key));
        } else if (content.querySelector('.chat-sticker-img')) {
            const image = cleanClone(content.querySelector('.chat-sticker-img'));
            image.alt = '表情包';
            const holder = document.createElement('div');
            holder.className = 'image-bubble';
            holder.append(image);
            line.append(holder);
        } else if (content.classList.contains('voice-bubble')) {
            const voice = document.createElement('div');
            voice.className = 'voice-bubble';
            const play = document.createElement('button');
            play.className = 'voice-play';
            play.setAttribute('aria-label','播放语音');
            play.type = 'button';
            play.innerHTML = '<svg class="play-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
            const wave = document.createElement('span');
            wave.className = 'voice-wave';
            wave.setAttribute('aria-hidden', 'true');
            const waveformSeed = key + ':' + (content.querySelector('.voice-trans-result')?.textContent || content.textContent);
            for (const height of voiceWaveHeights(waveformSeed)) {
                const bar = document.createElement('i');
                bar.style.height = height + 'px';
                wave.append(bar);
            }
            const duration = document.createElement('span');
            duration.className = 'duration';
            const seconds = parseInt(content.querySelector('.voice-duration')?.textContent,10) || 0;
            duration.textContent = String(Math.floor(seconds/60)).padStart(2,'0') + ':' + String(seconds%60).padStart(2,'0');
            play.onclick = event => {
                event.stopPropagation();
                toggleVoiceText(content.querySelector('.voice-inner-container'), event);
                let transcript = row.querySelector('.voice-transcript');
                if (!transcript) {
                    transcript = document.createElement('div');
                    transcript.className = 'voice-transcript active';
                    transcript.textContent = content.querySelector('.voice-trans-result')?.textContent || '';
                    row.append(transcript);
                } else transcript.remove();
                optics.invalidate(row);
            };
            voice.append(play,wave,duration);
            line.append(voice);
        } else if (content.querySelector('.conversation-payment')) {
            const sourcePayment = content.querySelector('.conversation-payment');
            const payment = document.createElement('button');
            payment.type = 'button';
            payment.className = 'transfer-card ios26-transfer';
            payment.innerHTML = '<span class="payment-card-header"><span class="payment-card-symbol" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14m-4-4 4 4-4 4M19 16H5m4-4-4 4 4 4"/></svg></span><span class="payment-card-title"></span></span><strong class="payment-card-amount"></strong><span class="payment-card-note" hidden></span><span class="payment-card-footer"><span class="payment-card-state"></span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></span>';
            const amount = sourcePayment.querySelector('.payment-amount')?.textContent || '¥0.00';
            payment.querySelector('.payment-card-amount').textContent = amount;
            const note = sourcePayment.querySelector('.payment-note')?.textContent;
            if (note) {
                const remark = payment.querySelector('.payment-card-note');
                remark.hidden = false;
                remark.textContent = note;
            }
            const status = sourcePayment.querySelector('.payment-status')?.textContent.trim() || '';
            payment.querySelector('.payment-card-title').textContent = row.classList.contains('sent') ? '转账' : '给你转账';
            payment.querySelector('.payment-card-state').textContent = status;
            payment.dataset.state = /退还/.test(status) ? 'refunded' : /已收款/.test(status) ? 'received' : 'pending';
            payment.setAttribute('aria-label', `转账 ${amount} ${status}${note ? '，' + note : ''}`);
            payment.onclick = () => sourcePayment.click();
            line.append(payment);
        } else {
            const rich = cleanClone(content);
            rich.className = 'native-rich';
            rich.onclick = () => content.click();
            line.append(rich);
        }
        row.prepend(line);
        const chat=(window.PhoneVisit?.peer || chatList.find(c=>String(c.id)===String(currentChatId)));
        const message=chat?.messages?.[Number(content.dataset.index)];
        if(message){decorateReactions(row,message,chat);window.MiuContacts?.decorateFailure(row,line,message,chat);}
        const show=sent?chat?.showUserAvatar===true:chat?.showAiAvatar===true;
        if(show){const av=document.createElement('img');av.className='cs-message-avatar';av.alt=sent?'我的头像':'对方头像';av.src=(sent?chat.userAvatar||document.getElementById('meAvatarImg')?.src:chat.avatar)||'';av.onerror=()=>av.hidden=true;row.append(av);row.classList.add('cs-has-avatar');}
        frameMap.set(row, content);
        return row;
    }
    function closeMenu() {
        $('.menu-layer').hidden = true;
        $('.menu-layer').replaceChildren();
    }
    const reactionPending=new WeakSet();
    function paintReaction(node,emoji){node.textContent=emoji;if(emoji==='🤣')node.innerHTML='<span class="reaction-laugh" aria-hidden="true">哈<i>哈</i></span>';if(emoji==='❔')node.innerHTML='<span class="reaction-symbol" aria-hidden="true">?</span>';}
    function decorateReactions(row,message,chat){
        const entries=Object.entries(message.bubbleReactions||{}).filter(([,r])=>ChatOptions.emoji(r?.emoji));if(!entries.length)return;
        const anchor=row.querySelector('.message-bubble,.voice-bubble,.image-bubble,.im-photo-album,.transfer-card,.native-rich')||row;
        const dock=document.createElement('div');dock.className='tapbacks';
        for(const [author,reaction]of entries){const badge=MessageReactions.badge(author,reaction.emoji,chat,host.hasAttribute('wallpaper'),host.hasAttribute('dark-backdrop'),e=>{e.stopPropagation();if(author==='user')react(chat,message,reaction.emoji);else openMenu(row);});dock.append(badge);}anchor.append(dock);row.classList.add('reacted');
    }
    async function react(chat,message,emoji){
        emoji=ChatOptions.emoji(emoji);if(!emoji||!chat.messages.includes(message)||message.isRecalled||reactionPending.has(message))return;
        const before=message.bubbleReactions;message.bubbleReactions={...before};if(before?.user?.emoji===emoji)delete message.bubbleReactions.user;else message.bubbleReactions.user={emoji,at:Date.now()};reactionPending.add(message);
        try{await db.chats.put(chat);closeMenu();schedule();}catch{message.bubbleReactions=before;const info=$('.emoji-error');if(info)info.textContent='保存失败，请重试';else alert('表情保存失败，请重试');}finally{reactionPending.delete(message);}
    }
    function emojiPicker(chat,message){
        const layer=$('.menu-layer');layer.replaceChildren();const scrim=document.createElement('button');scrim.className='scrim';scrim.setAttribute('aria-label','关闭表情选择');scrim.onclick=closeMenu;
        const panel=document.createElement('section');panel.className='cs-emoji-picker';panel.setAttribute('role','dialog');panel.setAttribute('aria-label','添加表情反应');const head=document.createElement('header');head.textContent='添加表情';const close=document.createElement('button');close.innerHTML=svg('close');close.setAttribute('aria-label','关闭');close.onclick=closeMenu;head.append(close);panel.append(head);
        const form=document.createElement('form'),input=document.createElement('input'),apply=document.createElement('button');input.type='text';input.placeholder='输入或粘贴任意 emoji';input.setAttribute('aria-label','任意 emoji');input.maxLength=32;apply.textContent='添加';apply.type='submit';form.append(input,apply);const error=document.createElement('p');error.className='emoji-error';error.setAttribute('role','status');form.onsubmit=e=>{e.preventDefault();if(!ChatOptions.emoji(input.value)){error.textContent='请输入一个 emoji，可使用系统表情键盘';return;}react(chat,message,input.value);};panel.append(form,error);
        const categories={'常用':'❤️ 🩷 👍 👎 🤣 ‼️ ❔ 😂 🥰 😊 😭 😘 🥺 🙄 😏 🫠 🫶 🎉','表情':'😀 😃 😄 😆 😅 🙂 🙃 😉 😌 😍 🤩 🥳 😎 🤓 🤔 🤭 🤫 🫢 🥹 🥲 😔 😢 😡 🤬 😱 😴 🤤 🤮 🤧 🤒 🥶 🥵 🤯 😇 🤡 💀 👻','手势':'👋 🤚 ✋ 🖖 👌 🤌 ✌️ 🤞 🫰 🤟 🤘 🤙 👈 👉 👆 👇 ☝️ 👍🏻 👍🏽 👍🏿 👏 🙌 👐 🤲 🤝 🙏 💪','动物与自然':'🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🦋 🐥 🦄 🌸 🌹 🌷 🌻 🌱 🍀 🌿 🍃 🌙 ☀️ ⭐ 🌈 ❄️ 🌊','食物与物品':'🍎 🍓 🍒 🍑 🍇 🍉 🍔 🍕 🍟 🍜 🍰 🍪 🍫 🍬 ☕ 🧋 🍵 🥂 🎁 🎀 🎈 💌 💎 🧸 🎧 🎵 📷 📚 🪄 🕯️','符号':'💙 💚 💛 🧡 💜 🤎 🖤 🤍 🩶 💔 ❣️ 💕 💞 💓 💗 💖 💘 💝 💯 ✅ ❌ ❗ ❓ ♻️ 🔥 ✨ 💫 💥 🇨🇳 🇯🇵 🇰🇷 🇺🇸'};
        for(const [name,list]of Object.entries(categories)){const title=document.createElement('h3');title.textContent=name;panel.append(title);const grid=document.createElement('div');grid.className='cs-emoji-grid';for(const value of list.split(' ')){const b=document.createElement('button');b.type='button';b.textContent=value;b.setAttribute('aria-label','贴 '+value);b.onclick=()=>react(chat,message,value);grid.append(b);}panel.append(grid);}layer.append(scrim,panel);layer.hidden=false;
    }
    function openMenu(row) {
        const sourceContent=frameMap.get(row),chat=(window.PhoneVisit?.peer || chatList.find(c=>String(c.id)===String(currentChatId))),message=chat?.messages?.[Number(row.dataset.index)];
        if(!sourceContent||!message||message.isRecalled)return;toolsOpen(false);
        const index=Number(row.dataset.index),sent=row.classList.contains('sent');
        const layer=$('.menu-layer');layer.replaceChildren();
        const selected=row.querySelector('.message-bubble,.voice-bubble,.image-bubble,.im-photo-album,.transfer-card,.native-rich')||row;
        const bounds=$('.surface').getBoundingClientRect(),box=selected.getBoundingClientRect();
        const scrim=document.createElement('button');scrim.className='scrim';scrim.setAttribute('aria-label','关闭消息菜单');scrim.onclick=closeMenu;
        const menu=document.createElement('div');menu.className='message-actions';menu.setAttribute('role','menu');menu.setAttribute('aria-label','消息操作');const list=document.createElement('div');list.className='message-actions-scroll';menu.append(list);
        const strip=document.createElement('div');strip.className='quick-reactions';strip.setAttribute('aria-label','表情反应');const reactions=document.createElement('div');reactions.className='reaction-items';
        for(const emoji of ['🩷','👍','👎','🤣','‼️','❔','😂','❤️']){const b=document.createElement('button');b.type='button';paintReaction(b,emoji);b.setAttribute('aria-label','贴 '+emoji);b.setAttribute('aria-pressed',String(message.bubbleReactions?.user?.emoji===emoji));b.onclick=e=>{e.stopPropagation();react(chat,message,emoji);};reactions.append(b);}strip.append(reactions);
        const all=document.createElement('button');all.className='all-reactions';all.innerHTML='<svg class="reaction-drop" viewBox="0 0 48 52" aria-hidden="true"><path stroke="none" d="M5 0h38l-4 12H9Z"/><path d="M5 1c4 0-.7 6-.7 13.3 0 5.3 2 9.8 5.2 13.3-2.9 3-2.2 7.9 1.1 10.3 3.9 2.8 8.6.7 12.2-3.3 1.2.2 1.7.3 2.9.3A21 21 0 0 0 44 14.3C44 7 39.5 1 43 1"/><circle cx="4.6" cy="45" r="3.3"/></svg>'+svg('smile');all.setAttribute('aria-label','全部表情');all.onclick=()=>emojiPicker(chat,message);strip.append(all);
        const preview=document.createElement('div');preview.className='message-wrapper menu-preview '+(sent?'sent':'received')+(row.classList.contains('tail')?' tail':'');
        let picked;if(box.height>bounds.height*.28){picked=document.createElement('div');picked.className='message-bubble';picked.textContent=selected.textContent;preview.classList.add('cs-menu-excerpt');}else picked=selected.cloneNode(true);
        picked.querySelectorAll('.tapbacks,iframe,video,object,embed,.cs-message-avatar').forEach(n=>n.remove());preview.append(picked);preview.style.width=Math.min(box.width,bounds.width-30)+'px';
        const actions=[['reply','回复'],['copy','拷贝'],['edit','编辑'],[sent?'recall':'regen',sent?'撤回':'重新生成'],['multi','选择信息']];
        for(const [action,label]of actions){if(action==='recall'&&message.timestamp&&Date.now()-message.timestamp>120000)continue;const b=document.createElement('button');b.className='message-action';b.setAttribute('role','menuitem');b.innerHTML=svg(action==='multi'?'select':['recall','regen'].includes(action)?'undo':action);const text=document.createElement('span');text.textContent=label;b.append(text);if(action==='reply'||action==='copy')b.classList.add('menu-group-end');b.onclick=()=>{if(!chat.messages.includes(message)||String(currentChatId)!==String(chat.id)){closeMenu();return;}activeMsgIndex=chat.messages.indexOf(message);activeMsgElement=sourceContent;closeMenu();handleMenuAction(action);if(action==='reply'&&activeReplyContext){activeReplyContext=ChatReplies.context(message,activeReplyContext);input.focus();}schedule();};list.append(b);}
        layer.append(scrim,strip,preview,menu);layer.hidden=false;
        const clamp=(n,min,max)=>Math.max(min,Math.min(n,max));
        const layout=()=>{const topInset=Math.max(12,parseFloat(getComputedStyle($('.floating-header')).paddingTop)||0),bottom=bounds.height-16,stripSpace=72,previewHeight=Math.min(preview.offsetHeight,bounds.height*.29);menu.style.maxHeight=Math.max(64,Math.min(310,bottom-topInset-stripSpace-previewHeight-12))+'px';const h=menu.offsetHeight,w=menu.offsetWidth;const top=clamp(box.top-bounds.top-stripSpace,topInset,bottom-stripSpace-previewHeight-h-12);const left=clamp(box.left-bounds.left,12,bounds.width-preview.offsetWidth-12);preview.style.left=left+'px';preview.style.top=top+stripSpace+'px';menu.style.top=top+stripSpace+previewHeight+12+'px';menu.style.left=clamp(sent?box.right-bounds.left-w:box.left-bounds.left,12,bounds.width-w-12)+'px';const sw=strip.offsetWidth,sl=clamp(sent?box.right-bounds.left-sw:box.left-bounds.left,12,bounds.width-sw-12);strip.style.top=top+'px';strip.style.left=sl+'px';strip.style.setProperty('--picker-left',clamp((sent?left:box.right-bounds.left)-sl,18,sw-65)+'px');};layout();menu.tabIndex=-1;menu.focus({preventScroll:true});
    }
    history.addEventListener('contextmenu', event => {
        const row = event.target.closest('.message-wrapper');
        if (row) { event.preventDefault(); openMenu(row); }
    });
    let holdStart=null;
    history.addEventListener('pointerdown',event=>{clearTimeout(holdTimer);if(event.button!==0||event.target.closest('.tapback,.voice-play,.play-icon,.im-photo-count,.im-photo-download,.contact-failed-mark,input,textarea'))return;const row=event.target.closest('.message-wrapper');if(!row)return;holdStart=[event.clientX,event.clientY];holdTimer=setTimeout(()=>{holdStart=null;suppressClickUntil=Date.now()+500;openMenu(row);},450);});
    history.addEventListener('pointermove',event=>{if(holdStart&&Math.hypot(event.clientX-holdStart[0],event.clientY-holdStart[1])>8){clearTimeout(holdTimer);holdStart=null;}});
    for(const event of ['pointerup','pointercancel','pointerleave'])history.addEventListener(event,()=>{clearTimeout(holdTimer);holdStart=null;});
    history.addEventListener('click',event=>{if(Date.now()<suppressClickUntil){event.preventDefault();event.stopImmediatePropagation();}},true);
    root.addEventListener('keydown',event=>{if(event.key==='Escape'&&!$('.menu-layer').hidden){event.preventDefault();closeMenu();input.focus();}});
    history.addEventListener('scroll',()=>{ $('.jump').hidden = history.scrollHeight-history.scrollTop-history.clientHeight<180; optics.schedule(); },{passive:true});
    const rimObserver = new ResizeObserver(entries=>{for(const {target}of entries){traceIncomingBubble(target);optics.invalidate(target.closest('.message-wrapper'));}});
    function traceIncomingBubble(bubble) {
        const outline = bubble.querySelector('.incoming-rim path');
        if (!outline) return;
        const w = bubble.offsetWidth, h = bubble.offsetHeight;
        if (!w || !h) return;
        const tail = bubble.closest('.message-wrapper').classList.contains('tail');
        const bottomLeft = tail
            ? `H20 C17 ${h} 11 ${h+6} 8.4 ${h+6} C7.6 ${h+6} 7.6 ${h+5} 8.3 ${h+4} C10.7 ${h+.5} 10.7 ${h-2} 8 ${h-4.5} C4 ${h-8} .4 ${h-12} .4 ${h-18.5}`
            : `H18.5 C8.5 ${h-.4} .4 ${h-8.5} .4 ${h-18.5}`;
        outline.setAttribute('d', `M18.5 .4 H${w-18.5} C${w-8.5} .4 ${w-.4} 8.5 ${w-.4} 18.5 V${h-18.5} C${w-.4} ${h-8.5} ${w-8.5} ${h-.4} ${w-18.5} ${h-.4} ${bottomLeft} V18.5 C.4 8.5 8.5 .4 18.5 .4Z`);
    }
    function mountIncomingRims() {
        rimObserver.disconnect();
        if (!host.hasAttribute('wallpaper')) return;
        for (const bubble of root.querySelectorAll('.received :is(.message-bubble:not(.html-bubble), .voice-bubble)')) {
            const ns = 'http://www.w3.org/2000/svg';
            const rim = document.createElementNS(ns, 'svg');
            rim.setAttribute('class', 'incoming-rim');
            rim.setAttribute('aria-hidden', 'true');
            const path = document.createElementNS(ns, 'path');
            path.setAttribute('stroke', 'url(#ki-incoming-rim)');
            rim.append(path);
            bubble.append(rim);
            traceIncomingBubble(bubble);
            rimObserver.observe(bubble);
        }
    }
    function syncContact(){
        const title=document.getElementById('roomTitle').textContent;if($('.name b').textContent!==title)$('.name b').textContent=title;
        const avatar = document.getElementById('conversation-avatar');
        const image = $('.contact img.avatar');
        const src=avatar?.getAttribute('src')||'';if(image.getAttribute('src')!==src)image.setAttribute('src',src);
        image.hidden = !avatar?.getAttribute('src');
        let initial = $('.avatar-initial');
        if (!initial) { initial=document.createElement('span');initial.className='avatar avatar-initial';$('.contact-avatar').prepend(initial); }
        initial.textContent = document.getElementById('conversation-initial').textContent;
        initial.hidden = !image.hidden;
        image.onerror = () => { image.hidden = true; initial.hidden = false; };
    }
    const replies=ChatReplies.create({host,root,chat:()=>(window.PhoneVisit?.peer || chatList.find(c=>String(c.id)===String(currentChatId))),source,makeRow,cancel:()=>cancelReply(),schedule});
    let historyAnchor=null;
    function sync() {
        pending = 0;
        if(!room.classList.contains('active')||document.hidden)return;
        const shownId=window.PhoneVisit?.peer?.id ?? currentChatId;
        const changed = previousId !== shownId;
        const stick = changed || history.scrollHeight-history.scrollTop-history.clientHeight<180;
        const scroll = history.scrollTop;
        previousId = shownId;
        if(changed)closeMenu();
        const appearanceChat=(window.PhoneVisit?.peer || chatList.find(c=>String(c.id)===String(currentChatId)));
        for(const [side,key]of [['user','bubbleUserColor'],['ai','bubbleAiColor']]){const color=ChatOptions.hex(appearanceChat?.[key]);host.toggleAttribute('custom-'+side,!!color);if(color){host.style.setProperty('--cs-'+side,color);host.style.setProperty('--cs-'+side+'-ink',ChatOptions.ink(color));}else{host.style.removeProperty('--cs-'+side);host.style.removeProperty('--cs-'+side+'-ink');}}
        document.getElementById('appOverlay').scrollTop = 0;
        if (changed && room.classList.contains('active')) {
            window.scrollTo(0,0);
            document.getElementById('appOverlay').scrollTop = 0;
        }
        syncContact();
        const background = getComputedStyle(room).backgroundImage;
        const url = background.match(/^url\(["']?(.*?)["']?\)$/)?.[1] || '';
        host.toggleAttribute('wallpaper',!!url);
        $('.wallpaper').style.backgroundImage = background;
        // The masked scroll layer must own its backdrop, just as in KISS.
        history.style.backgroundImage = background;
        optics.setBackground(url);
        for (const row of history.children) optics.invalidate(row);
        frameMap = new WeakMap();
        const rows = [];
        for (const native of source.children) {
            if(native.classList.contains('contact-notice')){rows.push(native.cloneNode(true));}else if(native.classList.contains('miu-mcp-chat-row')){
                const row=native.cloneNode(true);const original=native.querySelector('button');row.querySelector('button').onclick=()=>original.click();rows.push(row);
            }else if (native.classList.contains('Miu-miu')) {
                const row = makeRow(native);
                if (row) rows.push(row);
            } else {
                const note = document.createElement('div');
                note.className = 'system-notification time-divider';
                note.textContent = native.textContent;
                if (native.classList.contains('conversation-delivery')) {
                    note.className = 'delivery';
                    note.style.textAlign = 'right';
                }
                if (native.querySelector('.fa-history')) {
                    note.className = 'load-more-btn';
                    note.onclick = () => {
                        historyAnchor={height:history.scrollHeight,top:history.scrollTop};
                        native.click();
                    };
                }
                rows.push(note);
            }
        }
        replies.sync(rows,typeof activeReplyContext!=='undefined'?activeReplyContext:null);
        rows.forEach((row,index)=>{
            if (!row.classList.contains('message-wrapper')) return;
            const next = rows[index+1];
            const same = next?.classList.contains('message-wrapper') &&
                row.classList.contains('sent') === next.classList.contains('sent') &&
                row.querySelector('.message-bubble') && next.querySelector('.message-bubble') &&
                !next.classList.contains('has-reply');
            row.classList.toggle('tail',!same);
            if (same) next.classList.add('grouped-text');
            const prev=rows[index-1];
            if (row.querySelector('.im-single-photo') && prev?.querySelector('.im-single-photo') &&
                row.classList.contains('sent')===prev.classList.contains('sent')) {
                row.classList.add('staggered-photo');
                row.classList.toggle('staggered-inset',!prev.classList.contains('staggered-inset'));
            }
        });
        history.replaceChildren(...rows);
        mountIncomingRims();
        const composer=$('.composer');
        if (document.activeElement !== nativeInput && root.activeElement !== input) {
            input.value = nativeInput.value;
            updateInput();
        }
        $('.surface').style.setProperty('--composer-height',composer.offsetHeight+'px');
        history.scrollTop = historyAnchor&&!changed
            ? historyAnchor.top+history.scrollHeight-historyAnchor.height
            : stick ? history.scrollHeight : scroll;
        historyAnchor=null;
        optics.schedule();
    }
    function schedule() { if (!pending) pending=requestAnimationFrame(sync); }
    new MutationObserver(schedule).observe(source,{childList:true,subtree:true,characterData:true});
    new MutationObserver(()=>{if(room.classList.contains('active')){syncContact();optics.schedule();}}).observe(document.getElementById('roomTitle'),{childList:true,characterData:true,subtree:true});
    new MutationObserver(schedule).observe(room,{attributes:true,attributeFilter:['class','style']});
    nativeInput.addEventListener('input',()=>{if(root.activeElement!==input){input.value=nativeInput.value;submit.classList.toggle('send',!!input.value.trim());}});
    window.addEventListener('resize',()=>{closeMenu();schedule();},{passive:true});
    room.addEventListener('chat-appearance-change',schedule);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule();});
    new MutationObserver(()=>{const c=(window.PhoneVisit?.peer || chatList.find(c=>String(c.id)===String(currentChatId)));root.querySelectorAll('.tapback').forEach(b=>MessageReactions.paintBadge(b,c,host.hasAttribute('wallpaper'),host.hasAttribute('dark-backdrop')));}).observe(host,{attributes:true,attributeFilter:['dark-backdrop','wallpaper']});
    schedule();
});

