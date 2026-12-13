(function() {
    const root = document.getElementById('check-phone-root');
    if (!root) {
        console.error("❌ 找不到 #check-phone-root");
        return;
    }

    // 1. 注入 HTML 结构
    const htmlTemplate = `
    <input type="file" id="cp-wallpaper-input" accept="image/*" hidden>
    <div id="cp-selector-overlay"><div class="cp-blue-glass"><div class="cp-blue-header">选择要检查的设备</div><div class="couple-scroll-area" id="phone-char-list"></div><button type="button" class="cp-selector-cancel" onclick="closeCheckPhoneSelector()">取消</button></div></div>
    <div id="phone-system-overlay" onclick="handleOverlayClick(event)"><div class="phone-bezel" onclick="event.stopPropagation()">
      <div class="phone-screen-layer" id="phoneScreenBg"></div>
      <div class="cp-status-bar"><button type="button" class="cp-carrier-home" onclick="cpReturnPhoneHome()" aria-label="中国移动，返回小手机桌面">▂▄▆ 中国移动 ◉</button><time id="cpStatusTime">09:41</time><span>100% ▰</span></div>
      <section id="cpHomeScreen" class="cp-springboard" aria-label="角色手机桌面">
        <header class="cp-home-header"><span id="cpDeviceName">手机</span></header>
        <div id="cpHomeApps" class="cp-home-apps"></div>
        <p id="cpHomeHint" class="cp-home-hint"></p><div class="cp-home-dots" aria-hidden="true">● <span>●</span></div><nav id="cpHomeDock" class="cp-home-dock" aria-label="手机常用应用"></nav>
      </section>
      <section class="lock-screen-panel" id="phoneLockScreen" aria-label="手机锁屏">
        <div class="ls-clock-container"><time class="ls-time-huge" id="lsTimeHuge">09:41</time><div class="ls-date-header" id="lsDateHeader"></div></div>
        <button type="button" id="cpLockNotice" class="cp-lock-notice" onclick="cpUnlockNotice()" hidden><span class="cp-lock-notice-icon">●●</span><span><strong>微信</strong><small id="cpLockNoticeText"></small></span><time>现在</time></button>
        <div class="lock-screen-loading" id="lsLoading" role="status"><div class="cp-spinner"></div><span class="loading-text">正在解锁…</span></div>
        <div class="cp-lock-bottom"><div class="slider-container" id="unlockSlider"><span class="slider-text">滑动来解锁</span><button type="button" class="slider-knob" id="unlockKnob" aria-label="滑动解锁，或按回车解锁">➜</button></div></div>
      </section>
      <section class="app-main-container" id="appMainContainer" hidden>
        <header class="cp-app-header"><button type="button" class="cp-icon-btn cp-back-button" onclick="handleHeaderBack()">手机</button><h1 class="cp-header-title" id="cpHeaderTitle">手机</h1><button type="button" class="cp-icon-btn" onclick="refreshPhoneData()" id="headerRefreshBtn" aria-label="刷新手机记录"><i class="fas fa-sync-alt" id="refreshIcon"></i><span>刷新</span></button></header>
        <div class="cp-content-area" id="cpContentArea">
          <div class="cp-page-view" id="view-msg"><div id="msgListContainer"></div></div>
          <div class="cp-page-view" id="view-memo"><div id="memoListContainer"></div></div>
          <div class="cp-page-view" id="view-shop"><div id="shopListContainer"></div></div>
          <div class="cp-page-view" id="view-tiktok"><div id="tiktokListContainer"></div></div>
          <div class="cp-page-view" id="view-search"><div class="cp-safari-address"><span>http://</span><span>⌕ 搜索</span></div><h2 class="cp-history-title">浏览历史</h2><div id="searchListContainer"></div></div>
          <div class="cp-page-view" id="view-calls"><div id="cpCallsList"></div></div>
          <div class="cp-page-view" id="view-alarms"><div id="cpAlarmsList"></div></div>
          <div class="cp-page-view" id="view-drafts"><div id="cpDraftsList"></div></div>
          <div class="cp-page-view" id="view-music"><div id="cpMusicList"></div></div>
          <div class="cp-page-view" id="view-photos"><div id="cpPhotosList"></div></div>
          <div class="cp-page-view" id="view-reminders"><div id="cpRemindersList"></div></div><div class="cp-page-view" id="view-passes"><div id="cpPassesList"></div></div><div class="cp-page-view" id="view-settings"><div id="cpPhoneSettings"></div></div>
        </div>
        <nav class="cp-tab-bar cp-app-toolbar" id="cpTabBar" aria-label="应用工具栏"></nav>
        <section class="cp-detail-view" id="cpDetailView" aria-label="记录详情"><header class="cp-app-header"><button type="button" class="cp-icon-btn cp-back-button" onclick="closeDetailView()">返回</button><h2 class="cp-header-title" id="cpDetailTitle">详情</h2><span class="cp-header-spacer"></span></header><div class="cp-detail-content" id="cpDetailContent"></div><div id="cpDetailBottom"></div></section>
      </section><div id="cpRetroToast" role="status" hidden></div><div id="cpRefreshStatus" role="status" hidden></div>
    </div></div>`;

    root.innerHTML = htmlTemplate;

    // --- 变量 ---
    let currentCheckCharId = null;
    let isLocked = true;
    let isGenerating = false;
    let g_phoneData = null;
    let isDetailOpen = false;
    let session=0,refreshController=null,unlockTimer=0,clockTimer=0,currentPhoneTab='home',noticeApp=null,detailPageToken=0;
    const archive=window.PhoneArchive;let suite=null,saveSerial=Promise.resolve();
    window.cp_data_cache = window.cp_data_cache || {};

    // --- 1. 选人逻辑 ---
    window.openCheckPhoneSelector = function() {
        const overlay = document.getElementById('cp-selector-overlay');
        const list = document.getElementById('phone-char-list');
        list.innerHTML = '';

        if (typeof chatList !== 'undefined' && chatList.length > 0) {
            const grid = document.createElement('div');
            grid.className = 'couple-grid';
            chatList.forEach(chat => {
                const item = document.createElement('button');item.type='button';
                item.className = 'couple-item';
                item.onclick = () => enterPhoneSystem(chat.id);
                const avatarBox=document.createElement('div');avatarBox.className='couple-avatar-box';
                const avatar=document.createElement('img');avatar.className='couple-avatar';avatar.alt='';if(safeImage(charImage(chat)))avatar.src=charImage(chat);avatarBox.append(avatar);
                const name=document.createElement('div');name.className='couple-name';name.textContent=chat.name||'联系人';item.append(avatarBox,name);
                grid.appendChild(item);
            });
            list.appendChild(grid);
        } else {
            list.innerHTML = '<div style="text-align:center;color:#999;margin-top:20px;">暂无角色</div>';
        }
        overlay.style.display = 'flex';
        setTimeout(() => overlay.classList.add('active'), 10);
    };

    window.closeCheckPhoneSelector = function() {
        const overlay = document.getElementById('cp-selector-overlay');
        overlay.classList.remove('active');
        setTimeout(() => overlay.style.display = 'none', 300);
    };

    window.cp_wallpapers_cache = window.cp_wallpapers_cache || {};

        window.enterPhoneSystem = function(charId) {
        suite?.stop();session++;clearTimeout(unlockTimer);refreshController?.abort();refreshController=null;isDragging=false;dragDiff=0;cancelAnimationFrame(dragFrame);dragFrame=0;
        currentCheckCharId = charId;
        closeCheckPhoneSelector();

        const char = chatList.find(c => c.id === charId);
        if(char) {
            document.getElementById('cpDeviceName').textContent=char.name+'的手机';
        }
        window.cp_data_cache = window.cp_data_cache || {};
        window.cp_wallpapers_cache = window.cp_wallpapers_cache || {};

        // 1. 初始化变量
        isLocked = true;
        isGenerating = false;
        isDetailOpen = false;

        // ★★★ 修复 1：优先从本地数据库恢复数据 ★★★
        if (char && char.checkPhoneData) {
            g_phoneData = archive.normalize(char.checkPhoneData);
            window.cp_data_cache[charId] = g_phoneData; // 同步回内存
            console.log("已从数据库恢复手机数据");
        } else if (window.cp_data_cache[charId]) {
            g_phoneData = archive.normalize(window.cp_data_cache[charId]);
        } else {
            g_phoneData = null;
        }

        const lockScreen = document.getElementById('phoneLockScreen');
        const homeBg = document.getElementById('phoneScreenBg');

        // ★★★ 修复 2：优先从本地数据库恢复壁纸 ★★★
        let savedWallpaper = null;
        if (char && char.checkPhoneWallpaper) {
            savedWallpaper = char.checkPhoneWallpaper;
            window.cp_wallpapers_cache[charId] = savedWallpaper;
        } else if (window.cp_wallpapers_cache[charId]) {
            savedWallpaper = window.cp_wallpapers_cache[charId];
        }

        if (savedWallpaper) {
            const styleString = `url(${savedWallpaper})`;
            if(lockScreen) {
                lockScreen.style.backgroundImage = styleString;
                lockScreen.style.backgroundSize = 'cover';
            }
            if(homeBg) {
                homeBg.style.backgroundImage = styleString;
                homeBg.style.backgroundSize = 'cover';
            }
        } else {
            if(lockScreen) lockScreen.style.backgroundImage = '';
            if(homeBg) homeBg.style.backgroundImage = '';
        }
        lockScreen.style.transform = 'translateY(0)';

        document.getElementById('lsLoading').classList.remove('show');
        document.getElementById('unlockSlider').style.opacity = 1;
        document.getElementById('unlockSlider').style.pointerEvents = 'auto';
        document.getElementById('cpDetailView').classList.remove('active');
        document.getElementById('cpTabBar').style.display = 'flex';

        resetUnlockSlider();
        updateLockScreenTime();
        noticeApp=null;showHome();renderAllTabs(g_phoneData||{});updateLockNotice();setRefreshBusy(false);
        clearInterval(clockTimer);clockTimer=setInterval(()=>{if(!document.hidden)updateLockScreenTime();},15000);
        document.getElementById('cpRefreshStatus').hidden=true;

        const overlay = document.getElementById('phone-system-overlay');
        overlay.style.display = 'flex';
        setTimeout(() => overlay.classList.add('active'), 10);
    };


    // 头部返回按钮逻辑
    window.handleHeaderBack = function() {
        showHome();
    };

    window.exitPhoneSystem = function() {
        const overlay = document.getElementById('phone-system-overlay');
        suite?.stop();session++;clearTimeout(unlockTimer);clearInterval(clockTimer);refreshController?.abort();refreshController=null;isGenerating=false;
        overlay.classList.remove('active');
        setTimeout(() => {if(!overlay.classList.contains('active'))overlay.style.display='none';},220);
    };

    window.handleOverlayClick = function(e) {
        if(e.target.id === 'phone-system-overlay') {
            exitPhoneSystem();
        }
    };



    // --- 4. 渲染列表 ---
    function renderAllTabs(data) {
        g_phoneData=archive.normalize(data);
        data=archive.html(g_phoneData); // Escape generated text at the HTML boundary; keep stored records intact.

        // A. 消息
        const msgContainer = document.getElementById('msgListContainer');
        msgContainer.innerHTML = '';

        const char = chatList.find(c => c.id === currentCheckCharId);

        // --- 1. 渲染【我】(置顶卡片) ---
        // 获取真实的最后一条消息
        let myPreview = "暂无消息";
        let myTime = "刚刚";
        if (char && Array.isArray(char.messages) && char.messages.length > 0) {
            const lastMsg = char.messages[char.messages.length - 1];
            // 简单过滤 HTML 标签
            myPreview = plain(lastMsg.text).slice(0, 40);
            if(archive.text(lastMsg.text).includes('<img')) myPreview = '[图片]';
        }

        // 获取我的头像
        const userImage=document.getElementById('meAvatarImg')?.getAttribute('src');
        const myAvatar=safeImage(userImage)?archive.escape(userImage):avatarData('我');

        // ★★★ 修复点 1：尝试获取角色对我的备注 ★★★
        // 优先读取 char.user_name (如果插件支持)，否则读取 char.name 的对话对象，最后兜底 "我"
        let myName = "我";
        if (char?.user_name) {
            myName = archive.escape(char.user_name); // 部分系统会有这个字段
        } else {
             // 这里可以根据你的需求自定义，比如写死 "亲爱的" 或者保持 "我"
             myName = "我";
        }

        myPreview=archive.escape(myPreview);
        // 构造置顶卡片 (这是真实的聊天入口)
        const pinnedGroup = document.createElement('div');
        pinnedGroup.className = 'cp-list-group';
        pinnedGroup.innerHTML = `
            <div class="cp-chat-card" onclick="window.openDetail('me', -1)">
                <img src="${myAvatar}" class="cp-card-avatar">
                <div class="cp-card-info">
                    <div class="cp-card-row1">
                        <span class="cp-card-name">${myName}</span>
                        <span class="cp-card-time">${myTime}</span>
                    </div>
                    <div class="cp-card-preview">${myPreview}</div>
                </div>
            </div>`;
        msgContainer.appendChild(pinnedGroup);

                // --- 2. 渲染【其他联系人】 (AI 生成) ---
        if(data.messages && data.messages.length > 0) {
            const otherGroup = document.createElement('div');
            otherGroup.className = 'cp-list-group';

            // ★★★ 修复点 2：过滤掉 AI 可能生成的“我/User/宝宝”等重复项 ★★★
            const filterKeywords=['我','me','user','玩家',archive.text(char?.userRemark).toLowerCase()].filter(Boolean);

            data.messages.forEach((item, index) => {
                // 如果 AI 生成的名字包含上面的关键词，直接跳过，防止重复
                if (filterKeywords.some(k => archive.text(item.name).toLowerCase()===k)) return;

                const ava=avatarData(archive.text(item.name).slice(0,1)||'友');

                // ★★★ 兼容多回合聊天格式 ★★★
                let displayPreview = "查看消息";
                if (Array.isArray(item.chatHistory) && item.chatHistory.length > 0) {
                    // 如果有历史记录，取最后一条作为列表页的预览
                    displayPreview = item.chatHistory[item.chatHistory.length - 1].text;
                } else {
                    // 兼容以前旧的 incoming / reply 格式
                    const incomingMsg = item.incoming || item.msg || "查看消息";
                    displayPreview = item.reply ? item.reply : incomingMsg;
                }

                otherGroup.innerHTML += `
                    <div class="cp-chat-card" onclick="window.openDetail('msg', ${index})">
                        <img src="${ava}" class="cp-card-avatar">
                        <div class="cp-card-info">
                            <div class="cp-card-row1">
                                <span class="cp-card-name">${item.name}</span>
                                <span class="cp-card-time">${item.time}</span>
                            </div>
                            <div class="cp-card-preview">${displayPreview}</div>
                        </div>
                    </div>`;
            });
            msgContainer.appendChild(otherGroup);
        }

                // B. 备忘录 (时间轴日记风格)
        const memoContainer = document.getElementById('memoListContainer');
        memoContainer.innerHTML = '';
        if(data.memos && data.memos.length) {
            data.memos.forEach((item,index) => {
                // ★★★ 修复：清理 AI 生成的首行缩进空格，并替换换行符 ★★★
                const cleanText = archive.text(item.text).replace(/^[ \t]+/gm, '');
                const textContent = cleanText.replace(/\n/g, '<br>');
                const titleText = item.title || "记录";

                // 去掉了多余的 dateText 时间戳
                memoContainer.innerHTML += `
                    <div class="cp-memo-item">
                        <button type="button" class="cp-memo-header" onclick="openDetail('memo', ${index})">
                            <span class="cp-memo-title">${titleText}</span>
                        </button>
                        <div class="cp-memo-box">
                            ${textContent}
                        </div>
                    </div>`;
            });
        } else {
            memoContainer.innerHTML = '<div style="text-align:center;color:#999;margin-top:50px;">暂无备忘录</div>';
        }


        // C. 购物
        const shopContainer = document.getElementById('shopListContainer');
        shopContainer.innerHTML = '';
        if(data.shopping && data.shopping.length) {
            data.shopping.forEach(item => {
                shopContainer.innerHTML += `
                    <div class="cp-shop-card">
                        <div class="cp-shop-icon"><i class="fas fa-shopping-bag"></i></div>
                        <div class="cp-shop-details">
                            <div class="cp-shop-title">${item.title}</div>
                            <div class="cp-shop-price">${item.price}</div>
                        </div>
                    </div>`;
            });
        } else { shopContainer.innerHTML = '<div style="text-align:center;color:#999;margin-top:50px;">购物车为空</div>'; }

        // D. 抖音
        const tiktokContainer = document.getElementById('tiktokListContainer');
        tiktokContainer.innerHTML = '';
        if(data.tiktok && data.tiktok.length) {
            data.tiktok.forEach((item, index) => {
                tiktokContainer.innerHTML += `
                    <div class="cp-tiktok-card" onclick="window.openDetail('tiktok', ${index})">
                        <div class="cp-tiktok-cover"><i class="fas fa-play"></i></div>
                        <div class="cp-tiktok-info">
                            <div class="cp-tiktok-desc">${item.desc}</div>
                        </div>
                        <div class="cp-tiktok-like"><i class="fas fa-heart" style="color:#FE2C55"></i></div>
                    </div>`;
            });
        } else { tiktokContainer.innerHTML = '<div style="text-align:center;color:#999;margin-top:50px;">暂无喜欢的内容</div>'; }

        // E. 搜索
        const searchContainer = document.getElementById('searchListContainer');
        searchContainer.innerHTML = '';
        if(data.search && data.search.length) {
            data.search.forEach((item, index) => {
                searchContainer.innerHTML += `
                    <div class="cp-search-card" onclick="window.openDetail('search', ${index})">
                        <div class="cp-search-left">
                            <i class="fas fa-clock" style="color:#999;font-size:12px;"></i>
                            <span class="cp-search-text">${item.text}</span>
                        </div>
                    </div>`;
            });
        } else { searchContainer.innerHTML = '<div style="text-align:center;color:#999;margin-top:50px;">搜索记录为空</div>'; }
        renderExtras();updateHomeState();suite?.render();
    }

        window.openDetail = function(type, index) {
        const view = document.getElementById('cpDetailView');
        const content = document.getElementById('cpDetailContent');
        const detailTitle = document.getElementById('cpDetailTitle');
        const char = chatList.find(c => c.id === currentCheckCharId);

        suite?.closeDetail();document.getElementById('cpDetailBottom').replaceChildren();isDetailOpen = true;detailPageToken++;view.dataset.kind=type;view.dataset.app=currentPhoneTab;

        if (type === 'me') {
            detailTitle.innerText = char?.userRemark||'我';
            renderRealChatDetail(content, char);
            view.style.background = '#F2F3F5';
        } else if (type === 'msg') {
            const msgData = archive.html(g_phoneData.messages[index]||{});
            detailTitle.innerText = msgData.name;
            renderSimulatedChatDetail(content, msgData);
            view.style.background = '#F2F3F5';
        } else if (type === 'memo') {
            const memoData = archive.html(g_phoneData.memos[index]||{});
            detailTitle.innerText = "备忘录";
            renderMemoDetail(content, memoData);
            view.style.background = '#fff';
        } else if (type === 'tiktok') {
            const ttData = archive.html(g_phoneData.tiktok[index]||{});
            detailTitle.innerText = "视频详情";
            renderTiktokDetail(content, ttData);
            view.style.background = '#000';
        } else if (type === 'search') {
            const searchData = archive.html(g_phoneData.search[index]||{});
            detailTitle.innerText = "浏览器";
            renderSearchDetail(content, searchData);
            view.style.background = '#fff';
        }

        view.classList.add('active');suite?.decorateDetail(type,index);
    };

    window.closeDetailView = function() {
        suite?.closeDetail();document.getElementById('cpDetailBottom').replaceChildren();
        const view = document.getElementById('cpDetailView');
        view.classList.remove('active');
        isDetailOpen = false;const token=++detailPageToken;

        setTimeout(() => {
            if(token!==detailPageToken||isDetailOpen)return;
            view.style.background = '#F2F3F5';
            document.getElementById('cpDetailContent').innerHTML = '';
        }, 300);
    };

    // 新增：渲染备忘录详情页
    function renderMemoDetail(container, data) {
        const titleHtml = data.title ? `<div class="md-title">${data.title}</div>` : '';
        container.innerHTML = `
            <div class="memo-detail-container">
                <div class="md-date">${data.date}</div>
                ${titleHtml}
                <div class="md-text">${data.text}</div>
            </div>
        `;
    }

    // 替换：渲染多回合聊天详情
    function renderSimulatedChatDetail(container, data) {
        const npcAvatar=avatarData(archive.text(data.name).slice(0,1)||'?');
        let charAvatar=avatarData('我');
        if(currentCheckCharId && typeof chatList !== 'undefined') {
            const charObj = chatList.find(c => c.id === currentCheckCharId);
            if(charObj&&safeImage(charObj.avatar))charAvatar=archive.escape(charObj.avatar);
        }

        let html = `<div class="chat-detail-container"><div class="chat-time-center">${data.time}</div>`;

        if (Array.isArray(data.chatHistory) && data.chatHistory.length > 0) {
            // 新版：遍历多条聊天记录
            data.chatHistory.forEach(msg => {
                const isSelf = msg.sender === 'self';
                const rowClass = isSelf ? 'right' : 'left';
                const bubbleClass = isSelf ? 'chat-msg-right-bubble' : 'chat-msg-left-bubble';
                const avatarSrc = isSelf ? charAvatar : npcAvatar;

                html += `
                <div class="chat-msg-row ${rowClass}">
                    <img src="${avatarSrc}" class="chat-avatar-img">
                    <div class="chat-bubble-box">
                        <div class="chat-msg-bubble ${bubbleClass}">${archive.text(msg.text).replace(/\n/g, '<br>')}</div>
                    </div>
                </div>`;
            });
        } else {
            // 兼容旧版
            const incomingText = data.incoming || data.msg || "Wait...";
            const replyText = data.reply || "";
            html += `
                <div class="chat-msg-row left">
                    <img src="${npcAvatar}" class="chat-avatar-img">
                    <div class="chat-bubble-box">
                        <div class="chat-msg-bubble chat-msg-left-bubble">${incomingText}</div>
                    </div>
                </div>`;
            if(replyText && replyText.trim() !== "") {
                html += `
                    <div class="chat-msg-row right">
                        <img src="${charAvatar}" class="chat-avatar-img">
                        <div class="chat-bubble-box">
                            <div class="chat-msg-bubble chat-msg-right-bubble">${replyText}</div>
                        </div>
                    </div>`;
            }
        }

        html += `</div>`;
        container.innerHTML = html;

        setTimeout(() => {
            const detailContent = document.getElementById('cpDetailContent');
            if(detailContent) detailContent.scrollTop = detailContent.scrollHeight;
        }, 50);
    }


    function renderTiktokDetail(container, data) {
        // 1. 博主名字
        const randomCreators = ['生活大爆炸', '电影解说君', '每日萌宠', '旅行日记', '美食探店', '搞笑集合'];
        const creatorName = data.creator || randomCreators[Math.floor(Math.random() * randomCreators.length)];

        // 2. 视频画面描述
        const videoScript = data.script || data.desc || "视频正在缓冲...";

        // 3. 评论处理 (加入随机名字兜底)
        const fallbackNames = ["Momo", "熬夜冠军", "纯路人", "用户8859", "快乐小狗", "芝士雪豹", "AAA建材老王", "也就是个小号", "卡比巴拉"];

        let commentsHtml = '';
        if (data.comments && data.comments.length > 0) {
            data.comments.forEach(c => {
                // 如果名字是“网友”，或者为空，就随机取一个
                let finalName = c.name;
                if (!finalName || finalName === '网友' || finalName === 'User') {
                    finalName = '网友';
                }

                const ava = `https://placehold.co/100/333/fff?text=${finalName[0]}`;
                commentsHtml += `
                <div class="tt-comment-item">
                    <img src="${ava}" class="tt-cmt-avatar">
                    <div class="tt-cmt-content">
                        <div class="tt-cmt-name">${finalName}</div>
                        <div class="tt-cmt-text">${c.text}</div>
                    </div>
                    <div class="tt-cmt-like"><i class="far fa-heart"></i></div>
                </div>`;
            });
        } else {
            commentsHtml = '<div style="text-align:center;color:#666;padding:20px;font-size:12px;">暂无评论</div>';
        }

        // 4. 渲染 (结构微调，更符合原版样式)
        container.innerHTML = `
            <div class="tiktok-detail-container">
                <!-- 视频区域 -->
                <div class="tt-video-placeholder" onclick="playTiktokDescription(this)">
                    <i class="fas fa-play" id="ttPlayIcon"></i>
                    <div id="ttHiddenScript" style="display:none;">${videoScript}</div>
                    <div class="tt-video-text-overlay" id="ttTextOverlay"></div>
                </div>

                <!-- 滚动区域：包含信息和评论 -->
                <div class="tt-scroll-content">
                    <!-- 视频信息 -->
                    <div class="tt-text-content">
                        <div class="tt-title">@${creatorName}</div>
                        <div class="tt-desc">${data.desc}</div>
                        <div class="tt-tags">#${data.tag || '推荐'} #热门</div>
                        <div class="tt-stats">
                            <span><i class="fas fa-heart"></i> ${Math.floor(Math.random()*50)}w</span>
                            <span><i class="fas fa-comment"></i> ${data.comments ? data.comments.length * 99 : 20}</span>
                            <span><i class="fas fa-share"></i> ${Math.floor(Math.random()*800)}</span>
                        </div>
                    </div>

                    <!-- 评论区分割线 -->
                    <div style="height:1px; background:#222; margin: 0 15px;"></div>

                    <!-- 评论列表 -->
                    <div class="tt-comment-section">
                        <div class="tt-cmt-header">评论 (${data.comments ? data.comments.length : 0})</div>
                        <div class="tt-cmt-list">
                            ${commentsHtml}
                        </div>
                    </div>
                </div>
            </div>`;
    }

    // --- 新增：处理点击播放文字描述的函数 ---
    window.playTiktokDescription=function(el){
        const icon=el.querySelector('#ttPlayIcon'),overlay=el.querySelector('#ttTextOverlay'),script=el.querySelector('#ttHiddenScript')?.textContent||'';
        if(overlay.textContent)return;if(icon)icon.style.opacity=0;
        const started=performance.now(),token=session,detail=detailPageToken;
        function tick(now){if(token!==session||detail!==detailPageToken||!el.isConnected)return;const count=Math.min(script.length,Math.floor((now-started)/18)+1);overlay.textContent=script.slice(0,count);if(count<script.length)requestAnimationFrame(tick);}
        requestAnimationFrame(tick);
    };

    // --- 3. 生成内容 (API) - 修复版：加入世界书读取 ---
    async function realGeneratePhoneContent(charId,signal,scope) {
        const char = chatList.find(c => c.id === charId);
        if (!char) throw new Error("角色不存在");

        // 使用主程序的中央分流路由器
    const apiConfig = window.getApiCredentials('check_phone');
    const endpoint = apiConfig.endpoint;
    const key = apiConfig.key;
    const model = apiConfig.model;

    if (!key) throw new Error("请先在副 API 配置中填写 Key 并勾选对应功能");

        // 1. 获取人设
        let persona = typeof getFullPersona === 'function' ? getFullPersona(char) : `角色：${char.name}\n设定：${char.charPersona}`;

        // 2. 获取最近聊天 (作为上下文)
        const recentChat = (char.messages||[]).filter(m=>!m.isHidden).slice(-20).map(m => `${m.isSelf ? '用户' : char.name}: ${plain(m.text).slice(0,1800)}`).join('\n');

                let wbContext = "";
        // 检查主程序里有没有这个函数 (script.js 里的)
        if (typeof getWorldBookContext === 'function') {
            // 传入 char 和 recentChat (用于检测关键词触发的条目)
            wbContext = getWorldBookContext(char, recentChat);
            console.log("查手机已注入世界书长度:", wbContext.length);
        } else {
            console.warn("未找到 getWorldBookContext 函数，无法读取世界书");
        }

                // ★★★ 新增：读取线上与线下记忆总结 ★★★
        let onlineMemText = "";
        if (char.summaries && char.summaries.length > 0) {
            onlineMemText = char.summaries.slice(-2).map(s => `[记录于 ${s.date}]: ${s.content}`).join('\n');
        }

        let offlineMemText = "";
        if (char.offlineSettings?.shareMemory!==false && char.offlineSummaries && char.offlineSummaries.length > 0) {
            offlineMemText = char.offlineSummaries.filter(m=>m.enabled!==false).slice(-2).map((s, i) => `[线下记忆片段${i+1}]: ${s.content}`).join('\n');
        } else if (char.offlineSettings?.shareMemory!==false && char.offlineSummary) {
            offlineMemText = char.offlineSummary;
        }


        const previous=archive.normalize(char.checkPhoneData);
        const previousSummary=JSON.stringify(Object.fromEntries(archive.modules.map(key=>[key,previous[key].slice(0,3).map(item=>({name:item.name,title:item.title||item.text||item.label||item.subject,time:item.time||item.date}))]))).slice(0,4500);
        const time=typeof getVirtualTimePrompt==='function'?getVirtualTimePrompt(char):new Date().toLocaleString('zh-CN');
        const music=typeof musicPlaylist!=='undefined'?musicPlaylist.filter(t=>!t.isKeepAlive).slice(0,30).map(t=>t.name+' / '+(t.artist||'')).join('、'):'';
        const systemPrompt=archive.prompt({name:char.name,persona,world:wbContext,online:onlineMemText,offline:offlineMemText,recent:recentChat,time,previous:previousSummary,music,scope});

        const response = await fetch(`${endpoint}/chat/completions`, {
            method: 'POST',signal,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${key}`
            },
            body: JSON.stringify({
                model: model,
                messages: [{ role: "user", content: systemPrompt }],
                temperature: 0.8
            })
        });

        if (!response.ok) {
            throw new Error(`API请求失败: ${response.status} (请检查Key或模型)`);
        }

        const data = await response.json();

        // 1. 拦截“假成功”
        if (
            (data.usage && data.usage.completion_tokens === 0) ||
            (data.choices && data.choices.length > 0 && data.choices[0].finish_reason === "content_filter")
        ) {
            throw new Error("生成失败：内容被AI模型拦截或为空，请修改提示词后重试。");
        }

        // 2. 拦截“结构错误”
        if (!data.choices || data.choices.length === 0) {
            if (data.error && data.error.message) {
                const cleanError = data.error.message.length > 50 ? data.error.message.slice(0, 50) + "..." : data.error.message;
                throw new Error(`API报错: ${cleanError}`);
            }
            throw new Error("生成失败：内容被AI模型拦截或为空，请修改提示词后重试。");
        }

        return archive.parse(data.choices[0]?.message?.content,char.checkPhoneData,scope);
    }

    // --- 6. 交互：滑动解锁 (修改版：仅解锁，不刷新) ---
    function triggerUnlockProcess(){
        if(!isLocked)return;
        isLocked=false;const token=session;
        knob.style.transition='transform .18s';knob.style.transform='translateX('+Math.max(0,slider.clientWidth-knob.offsetWidth-8)+'px)';slider.style.pointerEvents='none';
        document.querySelector('.slider-text').style.opacity=0;
        unlockTimer=setTimeout(()=>{if(token!==session)return;document.getElementById('phoneLockScreen').style.transform='translate3d(0,-100%,0)';if(noticeApp){openPhoneApp(noticeApp);noticeApp=null;}},120);
    }
    window.refreshPhoneData=async function(scope){
        try{if(scope!=null)scope=archive.scopes(scope);}catch(e){retroToast(e.message);return;}
        if(!currentCheckCharId||isGenerating)return;
        const id=currentCheckCharId,token=session,controller=new AbortController();refreshController=controller;isGenerating=true;
        const status=document.getElementById('cpRefreshStatus');status.replaceChildren();const copy=document.createElement('span');copy.textContent=scope?'正在重新生成'+scope.map(k=>archive.moduleLabels[k]).join('、')+'…':'正在整理新的手机记录…';const cancel=document.createElement('button');cancel.type='button';cancel.textContent='取消';cancel.onclick=()=>controller.abort();status.append(copy,cancel);status.hidden=false;
        setRefreshBusy(true);const timeout=setTimeout(()=>controller.abort('timeout'),180000);
        try{
            const data=await realGeneratePhoneContent(id,controller.signal,scope);
            if(token!==session||controller.signal.aborted)return;
            const char=chatList.find(c=>c.id===id);if(!char)return;
            const saved={...char,checkPhoneData:data};await db.chats.put(saved);
            char.checkPhoneData=data;window.cp_data_cache[id]=data;
            if(token!==session)return;
            renderAllTabs(data);updateLockNotice();if(scope)closeDetailView();retroToast(scope?scope.map(k=>archive.moduleLabels[k]).join('、')+'已更新，其他功能保持不变':'手机记录已更新');
        }catch(e){if(token!==session)return;if(controller.signal.aborted)retroToast(controller.signal.reason==='timeout'?'整理超时，旧记录已保留':'已取消，旧记录已保留');else retroToast('刷新失败：'+e.message);}
        finally{clearTimeout(timeout);if(token===session){isGenerating=false;refreshController=null;setRefreshBusy(false);status.hidden=true;}}
    };
    window.switchPhoneTab=function(tabName){openPhoneApp(tabName);};

    const wallpaperInput = document.getElementById('cp-wallpaper-input');
    if (wallpaperInput) {
        // 1. 克隆节点：移除旧的监听器，防止重复绑定导致代码运行多次
        const newWallpaperInput = wallpaperInput.cloneNode(true);
        wallpaperInput.parentNode.replaceChild(newWallpaperInput, wallpaperInput);

        // 2. 添加新的监听器
        newWallpaperInput.addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (!file) return;

            // 必须要有当前角色ID才能保存，否则不知道存给谁
            if (!currentCheckCharId) {
                console.error("未找到当前角色ID，无法保存壁纸");
                return;
            }

                        const wallpaperCharId=currentCheckCharId;
            if(!file.type.startsWith('image/')||file.size>20*1024*1024){retroToast('请选择小于20MB的图片');return;}
            const reader = new FileReader();
            reader.onload = async function(evt){
                const resultSrc=evt.target.result,char=chatList.find(c=>c.id===wallpaperCharId);if(!char)return;
                try{
                    await db.chats.put({...char,checkPhoneWallpaper:resultSrc});char.checkPhoneWallpaper=resultSrc;window.cp_wallpapers_cache[wallpaperCharId]=resultSrc;
                    if(wallpaperCharId!==currentCheckCharId)return;
                    for(const id of ['phoneLockScreen','phoneScreenBg'])document.getElementById(id).style.backgroundImage='url('+JSON.stringify(resultSrc)+')';
                    retroToast('壁纸已保存');
                }catch{retroToast('壁纸保存失败，请重试');}
            };
            reader.onerror=()=>retroToast('图片读取失败，请重试');
            reader.readAsDataURL(file);

            // 清空 value 以便下次还能选同一张图
            e.target.value = '';
        });
    }

    // 滑动条
    const slider = document.getElementById('unlockSlider');
    const knob = document.getElementById('unlockKnob');
    let isDragging = false, startX = 0;

    function resetUnlockSlider() {
        knob.style.transition='transform .18s ease';knob.style.transform = 'translateX(0px)';
        document.querySelector('.slider-text').style.opacity = 1;
        document.getElementById('unlockSlider').style.pointerEvents = 'auto';
    }

    let dragFrame=0,dragDiff=0;
    function onDragStart(e){if(!isLocked)return;isDragging=true;startX=e.clientX;knob.style.transition='none';try{knob.setPointerCapture?.(e.pointerId);}catch{}}
    function onDragMove(e){if(!isDragging||!isLocked)return;const max=Math.max(1,slider.clientWidth-knob.offsetWidth-8);dragDiff=Math.max(0,Math.min(max,e.clientX-startX));if(!dragFrame)dragFrame=requestAnimationFrame(()=>{dragFrame=0;knob.style.transform='translate3d('+dragDiff+'px,0,0)';document.querySelector('.slider-text').style.opacity=1-dragDiff/max;});}
    function onDragEnd(e){if(!isDragging)return;isDragging=false;cancelAnimationFrame(dragFrame);dragFrame=0;const max=Math.max(1,slider.clientWidth-knob.offsetWidth-8);if(e.type!=='pointercancel'&&dragDiff>=max*.84)triggerUnlockProcess();else resetUnlockSlider();dragDiff=0;}
    knob.addEventListener('pointerdown',onDragStart);knob.addEventListener('pointermove',onDragMove);knob.addEventListener('pointerup',onDragEnd);knob.addEventListener('pointercancel',onDragEnd);
    knob.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();triggerUnlockProcess();}});

    // --- 极简时间更新 (日期在上，时间在下) ---
    function updateLockScreenTime() {
        const char=chatList.find(c=>c.id===currentCheckCharId);let vt;
        try{vt=char&&typeof getVirtualTimeData==='function'?getVirtualTimeData(char,false):null;}catch{}
        const now=new Date(vt?.ms||Date.now());let dateStr;
        try{dateStr=new Intl.DateTimeFormat('zh-CN',{timeZone:char?.charTimezone||'Asia/Shanghai',month:'long',day:'numeric',weekday:'long'}).format(now);}catch{dateStr=now.toLocaleDateString('zh-CN');}
        const timeStr=vt?.timeStr||now.toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false});
        document.getElementById('lsTimeHuge').textContent=timeStr;document.getElementById('lsDateHeader').textContent=dateStr;document.getElementById('cpStatusTime').textContent=timeStr;
    }
    window.handleWallpaperClick=()=>{};

    const labels={msg:'微信',memo:'备忘录',shop:'购物',tiktok:'抖音',search:'浏览器',calls:'通话记录',alarms:'闹钟',drafts:'草稿箱',music:'最近播放',photos:'照片',settings:'设置',reminders:'提醒事项',passes:'票夹'};

    function cpNode(tag,cls,value){const node=document.createElement(tag);if(cls)node.className=cls;if(value!=null)node.textContent=value;return node;}
    function cpButton(label,fn,cls){const b=cpNode('button',cls,label);b.type='button';b.onclick=fn;return b;}
    function plain(text){const doc=new DOMParser().parseFromString(archive.text(text),'text/html');return doc.body.textContent||'';}
    function safeImage(src){return typeof src==='string'&&/^(https?:\/\/|data:image\/(?:png|jpe?g|gif|webp|svg\+xml)[;,]|blob:)/i.test(src);}
    function charImage(c){return c.avatar||avatarData(archive.text(c.name).slice(0,1));}
    function avatarData(letter){return 'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#c5ccd3"/><stop offset="1" stop-color="#788595"/></linearGradient></defs><rect width="80" height="80" rx="8" fill="url(#g)"/><text x="40" y="53" font-size="36" text-anchor="middle" fill="white">'+archive.escape(letter||'友')+'</text></svg>');}
    let retroToastTimer;
    function retroToast(text){const n=document.getElementById('cpRetroToast');n.textContent=text;n.hidden=false;clearTimeout(retroToastTimer);retroToastTimer=setTimeout(()=>n.hidden=true,3600);}
    function setRefreshBusy(busy){document.querySelectorAll('#phone-system-overlay [data-cp-refresh],#headerRefreshBtn,#phone-system-overlay .cp-alarm-switch').forEach(b=>b.disabled=busy||b.hasAttribute('data-cp-requires-selection')&&!document.querySelector('.cp-regenerate-choices input:checked'));document.getElementById('refreshIcon')?.classList.toggle('fa-spin',busy);}
    function buildHome(){
        const makeIcon=(key,label)=>{const button=cpButton('',()=>openPhoneApp(key),'cp-app-shortcut');button.setAttribute('aria-label',label||labels[key]);const art=cpNode('span','cp-retro-icon cp-icon-'+key);art.innerHTML=PhoneIcons.app(key);button.append(art,cpNode('span','cp-app-caption',label||labels[key]));return button;};
        for(const key of ['msg','memo','shop','tiktok','search','alarms','music','reminders','passes'])document.getElementById('cpHomeApps').append(makeIcon(key));
        for(const [key,label]of [['calls','电话'],['drafts','邮件'],['photos','照片'],['settings','设置']])document.getElementById('cpHomeDock').append(makeIcon(key,label));
    }
    function updateHomeState(){
        const hint=document.getElementById('cpHomeHint');hint.replaceChildren();
        if(!archive.modules.some(key=>g_phoneData?.[key]?.length))hint.textContent='在设置中整理这部手机的记录。';
        const old= document.querySelector('#cpHomeApps .cp-record-badge');old?.remove();
        const count=g_phoneData?.drafts?.filter(r=>!r.sent).length||0;if(count){const host=document.querySelector('#phone-system-overlay .cp-icon-drafts');host?.append(cpNode('span','cp-record-badge',count));}
    }
    function updateLockNotice(){
        const notice=document.getElementById('cpLockNotice'),record=g_phoneData?.messages?.[0];notice.hidden=!record;
        if(record){const history=Array.isArray(record.chatHistory)?record.chatHistory:[];const last=history[history.length-1];document.getElementById('cpLockNoticeText').textContent=archive.text(record.name)+'：'+archive.text(last?.text||record.incoming||record.msg||'查看最近对话').slice(0,64);}
    }
    window.cpReturnPhoneHome=function(){exitPhoneSystem();closeCheckPhoneSelector();if(typeof closeApp==='function')closeApp();};
    function showHome(){suite?.stop();document.getElementById('cpDetailBottom').replaceChildren();currentPhoneTab='home';document.getElementById('appMainContainer').hidden=true;document.getElementById('cpHomeScreen').hidden=false;const view=document.getElementById('cpDetailView');view.classList.remove('active');isDetailOpen=false;detailPageToken++;document.getElementById('cpDetailContent').replaceChildren();}
    function openPhoneApp(key){
        if(!labels[key])return;
        suite?.stop();document.getElementById('cpDetailBottom').replaceChildren();currentPhoneTab=key;detailPageToken++;isDetailOpen=false;document.getElementById('cpDetailView').classList.remove('active');document.getElementById('cpDetailContent').replaceChildren();
        document.getElementById('cpHomeScreen').hidden=true;document.getElementById('appMainContainer').hidden=false;
        document.getElementById('appMainContainer').dataset.app=key;document.getElementById('cpHeaderTitle').textContent=labels[key];
        root.querySelectorAll('.cp-page-view').forEach(n=>n.classList.toggle('active',n.id==='view-'+key));
        const legacy=[];document.getElementById('cpTabBar').hidden=false;
        root.querySelectorAll('.cp-tab-item').forEach((n,i)=>n.classList.toggle('active',legacy[i]===key));
        document.getElementById('cpContentArea').scrollTop=0;
        if(suite)suite.open(key);else if(key==='photos')renderPhonePhotos();
    }
    window.cpOpenPhoneApp=openPhoneApp;
    window.cpLockPhone=function(){showHome();isLocked=true;noticeApp=null;document.getElementById('phoneLockScreen').style.transform='translate3d(0,0,0)';resetUnlockSlider();updateLockScreenTime();updateLockNotice();};
    window.cpUnlockNotice=function(){noticeApp='msg';triggerUnlockProcess();};
    function emptyRecords(parent,label){parent.append(cpNode('div','cp-retro-empty',label));}

    function detail(title,node,kind='record'){const view=document.getElementById('cpDetailView');detailPageToken++;isDetailOpen=true;view.dataset.kind=kind;view.dataset.app=currentPhoneTab;document.getElementById('cpDetailTitle').textContent=title;document.getElementById('cpDetailContent').replaceChildren(node);view.style.background='';view.classList.add('active');}
    function recordPaper(title,text,meta){const paper=cpNode('article','cp-record-paper');if(meta)paper.append(cpNode('p','cp-record-meta',meta));paper.append(cpNode('h2','',title),cpNode('p','cp-record-body',text));return paper;}
    function simpleRecord(parent,title,subtitle,fn,extraClass=''){const row=cpButton('',fn,'cp-archive-row '+extraClass);const copy=cpNode('span','cp-archive-copy');copy.append(cpNode('strong','',title),cpNode('small','',subtitle));row.append(copy,cpNode('span','cp-archive-chevron','›'));parent.append(row);return row;}
    async function changeAlarm(index,enabled){
        if(isGenerating)return;const char=chatList.find(c=>c.id===currentCheckCharId),token=session;if(!char)return;
        const data=archive.normalize(char.checkPhoneData||g_phoneData);if(!data.alarms[index])return;
        data.alarms=data.alarms.map((item,i)=>i===index?{...item,enabled}:item);
        try{await db.chats.put({...char,checkPhoneData:data});char.checkPhoneData=data;window.cp_data_cache[char.id]=data;if(token===session){g_phoneData=data;renderExtras();}}
        catch{retroToast('保存失败，闹钟未修改');}
    }
    function chooseRegeneration(){
        const page=cpNode('section','cp-edit-sheet');page.append(cpNode('h3','','单独重新生成'),cpNode('p','cp-regenerate-help','可多选，只更新选中的功能。手动添加或编辑的记录、已保存的媒体和对话补充会保留。'));
        const choices=cpNode('div','cp-regenerate-choices');const counter=cpNode('p','cp-regenerate-help','已选择 0 项');
        for(const key of archive.modules){const label=cpNode('label','cp-regenerate-choice'),input=cpNode('input');input.type='checkbox';input.value=key;input.setAttribute('aria-label',archive.moduleLabels[key]);label.append(cpNode('span','',archive.moduleLabels[key]),input);choices.append(label);}page.append(choices,counter);
        const actions=cpNode('div','cp-sheet-actions');actions.append(cpButton('取消',()=>closeDetailView()));const generate=cpButton('重新生成',()=>{const selected=[...choices.querySelectorAll('input:checked')].map(n=>n.value);if(selected.length)refreshPhoneData(selected);});generate.dataset.cpRefresh='';generate.dataset.cpRequiresSelection='';generate.disabled=true;choices.onchange=()=>{const count=choices.querySelectorAll('input:checked').length;counter.textContent='已选择 '+count+' 项';generate.disabled=isGenerating||!count;};actions.append(generate);page.append(actions);
        document.getElementById('cpDetailBottom').replaceChildren();detail('单独重新生成',page,'edit');
    }
    function renderExtras(){
        const data=g_phoneData||archive.normalize({});
        const calls=document.getElementById('cpCallsList');calls.replaceChildren();
        for(const record of data.calls){const type=({incoming:'呼入',outgoing:'呼出',missed:'未接来电'})[record.type]||'通话';simpleRecord(calls,archive.text(record.name)||'未知联系人',[type,record.time,record.duration].filter(Boolean).join(' · '),()=>detail('通话记录',recordPaper(record.name||'未知联系人',record.note||'未填写备注',[type,record.time,record.duration].filter(Boolean).join(' · '))),record.type==='missed'?'cp-missed':'');}
        if(!data.calls.length)emptyRecords(calls,'还没有通话记录');
        const alarms=document.getElementById('cpAlarmsList');alarms.replaceChildren();
        for(const [i,record]of data.alarms.entries()){
            const row=cpNode('div','cp-alarm-row'),copy=cpNode('span');copy.append(cpNode('strong','cp-alarm-time',record.time||'--:--'),cpNode('small','',[record.label,record.days].filter(Boolean).join('，')));
            const sw=cpButton('',()=>changeAlarm(i,record.enabled!==true),'cp-alarm-switch');sw.setAttribute('role','switch');sw.setAttribute('aria-label',archive.text(record.time)+' '+archive.text(record.label));sw.setAttribute('aria-checked',String(record.enabled===true));sw.append(cpNode('span','',record.enabled===true?'ON':'OFF'));sw.disabled=isGenerating;row.append(copy,sw);alarms.append(row);
        }
        if(!data.alarms.length)emptyRecords(alarms,'这部手机还没有闹钟记录');else alarms.append(cpNode('p','cp-archive-footnote','只保存这部角色手机里的开关状态。'));
        const drafts=document.getElementById('cpDraftsList');drafts.replaceChildren();
        for(const record of data.drafts)simpleRecord(drafts,record.subject||('致 '+(record.recipient||'未填写收件人')),archive.text(record.text).slice(0,64),()=>detail('草稿箱',recordPaper(record.subject||'未发送',record.text||'',('收件人：'+(record.recipient||'未填写')+'　'+(record.updatedAt||''))),'drafts'));
        if(!data.drafts.length)emptyRecords(drafts,'草稿箱是空的');
        const music=document.getElementById('cpMusicList');music.replaceChildren();
        for(const record of data.recentlyPlayed){
            const card=cpNode('article','cp-music-record'),cover=cpNode('span','cp-album-placeholder','♫'),copy=cpNode('div');copy.append(cpNode('strong','',record.title||'未命名曲目'),cpNode('p','',record.artist||'未知演奏者'),cpNode('small','',[record.playedAt,record.note].filter(Boolean).join(' · ')));
            const progress=cpNode('progress');progress.max=100;progress.value=Math.max(0,Math.min(100,Number(record.progress)||0));progress.setAttribute('aria-label','这次记录的播放进度');copy.append(progress);
            let index=-1;if(typeof musicPlaylist!=='undefined')index=musicPlaylist.findIndex(t=>!t.isKeepAlive&&t.name===record.title&&(!record.artist||!t.artist||t.artist===record.artist));
            const play=cpButton('▶',()=>{if(index<0)return;try{Promise.resolve(playTrack(index)).catch(()=>retroToast('暂时无法播放这首歌'));}catch{retroToast('暂时无法播放这首歌');}},'cp-retro-play');play.setAttribute('aria-label','播放 '+archive.text(record.title));play.disabled=index<0;if(index<0)copy.append(cpNode('small','cp-music-unavailable','播放记录，暂无音源'));
            card.append(cover,copy,play);music.append(card);
        }
        if(!data.recentlyPlayed.length)emptyRecords(music,'还没有最近播放记录');
        const char=chatList.find(c=>c.id===currentCheckCharId);
        const settings=document.getElementById('cpPhoneSettings');settings.replaceChildren();
        simpleRecord(settings,'更换壁纸','用于锁屏和手机桌面',()=>document.getElementById('cp-wallpaper-input').click());
        simpleRecord(settings,'恢复默认壁纸','复古水滴壁纸',async()=>{const c=chatList.find(c=>c.id===currentCheckCharId),token=session;if(!c)return;try{await db.chats.put({...c,checkPhoneWallpaper:''});c.checkPhoneWallpaper='';delete window.cp_wallpapers_cache[c.id];if(token===session){document.getElementById('phoneLockScreen').style.backgroundImage='';document.getElementById('phoneScreenBg').style.backgroundImage='';retroToast('已恢复默认壁纸');}}catch{retroToast('壁纸保存失败');}});
        const refresh=simpleRecord(settings,'整理手机记录','结合当前人设与最近聊天更新',()=>refreshPhoneData());refresh.dataset.cpRefresh='';refresh.disabled=isGenerating;
        const single=simpleRecord(settings,'单独重新生成','可多选功能，其他内容保持不变',()=>chooseRegeneration());single.dataset.cpRefresh='';single.disabled=isGenerating;
        simpleRecord(settings,'锁定手机','回到滑动解锁画面',()=>cpLockPhone());
        simpleRecord(settings,'离开这部手机',char?.name||'',()=>exitPhoneSystem());
    }
    let photoScanToken=0;
    function renderPhonePhotos(){
        const holder=document.getElementById('cpPhotosList'),char=chatList.find(c=>c.id===currentCheckCharId),token=session,scan=++photoScanToken;
        holder.replaceChildren();const rows=char?.messages||[],seen=new Set();let cursor=rows.length-1,working=false;
        const more=cpButton('继续查看更早的照片',load,'cp-history-more');more.style.gridColumn='1/-1';
        async function load(){
            if(working)return;working=true;more.disabled=true;let added=0,count=0;
            while(cursor>=0&&added<60){
                if(token!==session||scan!==photoScanToken||currentPhoneTab!=='photos')return;
                const message=rows[cursor--];if(!message.isHidden&&archive.text(message.text).includes('<img')){
                    const doc=new DOMParser().parseFromString(archive.text(message.text),'text/html');
                    for(const source of doc.querySelectorAll('img:not(.chat-sticker-img)')){
                        const src=source.getAttribute('src');if(!safeImage(src)||seen.has(src))continue;seen.add(src);added++;
                        const button=cpButton('',()=>{const image=cpNode('img','cp-photo-full');image.src=src;image.alt='聊天中分享的照片';detail('照片',image,'photos');},'cp-photo-thumb'),image=cpNode('img');image.src=src;image.alt='聊天中分享的照片';image.loading='lazy';button.append(image);holder.append(button);
                    }
                }
                if(++count%50===0)await new Promise(requestAnimationFrame);
            }
            if(cursor>=0){holder.append(more);more.disabled=false;}else more.remove();
            if(!seen.size)holder.append(cpNode('p','cp-retro-empty','还没有在这段聊天中分享照片。'));working=false;
        }
        load();
    }
    // Preserve the original real-conversation entry without an unbounded DOM render.
    function renderRealChatDetail(container,char){
        const records=(char?.messages||[]).filter(m=>!m.isHidden),fragment=document.createDocumentFragment(),wrap=cpNode('div','chat-detail-container');let start=Math.max(0,records.length-100);
        function appendRows(from,to,before){const block=cpNode('div');for(const message of records.slice(from,to)){const row=cpNode('div','chat-msg-row '+(message.isSelf?'left':'right')),bubble=cpNode('div','chat-msg-bubble '+(message.isSelf?'chat-msg-left-bubble':'chat-msg-right-bubble'));const doc=new DOMParser().parseFromString(archive.text(message.text),'text/html');const text=doc.body.textContent||'';if(text)bubble.append(cpNode('span','',text));for(const source of doc.querySelectorAll('img')){const src=source.getAttribute('src');if(safeImage(src)){const image=cpNode('img','cp-chat-photo');image.src=src;image.alt='图片';image.loading='lazy';bubble.append(image);}}row.append(bubble);block.append(row);}if(before)wrap.prepend(block);else wrap.append(block);}
        appendRows(start,records.length);if(start){const more=cpButton('显示更早的消息',()=>{const previous=start;start=Math.max(0,start-100);appendRows(start,previous,true);if(!start)more.remove();},'cp-history-more');fragment.append(more);}if(!records.length)wrap.append(cpNode('p','cp-retro-empty','还没有聊天记录'));fragment.append(wrap);container.replaceChildren(fragment);
    }
    document.addEventListener('visibilitychange',()=>{if(!document.hidden&&document.getElementById('phone-system-overlay').classList.contains('active'))updateLockScreenTime();});
    function savePhone(mutator){
        const id=currentCheckCharId,token=session;
        const work=async()=>{if(token!==session)throw Error('已切换手机');if(isGenerating)throw Error('正在整理记录，请稍候');const char=chatList.find(c=>c.id===id);if(!char)throw Error('联系人不存在');const data=structuredClone(archive.normalize(char.checkPhoneData||g_phoneData));await mutator(data);await db.chats.put({...char,checkPhoneData:data});char.checkPhoneData=data;window.cp_data_cache[id]=data;if(token===session){g_phoneData=data;updateHomeState();}return data;};
        const task=saveSerial.then(work,work);saveSerial=task.catch(()=>{});return task;
    }
    suite=window.PhoneSuite?.create({root,context:()=>({char:chatList.find(c=>c.id===currentCheckCharId),data:g_phoneData||archive.normalize({}),session,currentPhoneTab,busy:isGenerating}),save:savePhone,toast:retroToast,navigate:openPhoneApp,detail,close:()=>closeDetailView(),legacyDetail:(type,i)=>openDetail(type,i),escape:archive.escape,plain,safeImage,avatar:avatarData});

    buildHome();

    console.log("✅ 查手机 · iOS 6 已加载");

    // Browser detail retains the current character identity after the new home navigation.
    function renderSearchDetail(container, data) {
        const character=chatList.find(c=>c.id===currentCheckCharId);
        const charName=archive.escape(character?.name||'匿名用户');
        const charAvatar=character&&safeImage(character.avatar)?archive.escape(character.avatar):avatarData('友');

        const postTitle = data.text || "无标题";
        const postBody = data.forumBody || data.text;
        const replies = data.forumReplies || [];

        let repliesHtml = '';
        if (replies.length > 0) {
            replies.forEach((rep, idx) => {
                const repName = archive.text(rep.name);
                const isLZ = (repName === charName || repName === '楼主' || repName.includes(charName));
                const badgeHtml = isLZ ? `<span class="fc-lz-badge" style="margin-left:6px;">楼主</span>` : '';
                const floorNum = idx + 1;

                let displayText = archive.text(rep.text);
                displayText = displayText.replace(/@[\w\u4e00-\u9fa5]+\s?[:：]?/g, '');
                displayText = displayText.replace(/(回复\d+楼[:：]?)/g, '<span style="color:#999;font-size:0.9em;margin-right:4px;">$1</span>');
                displayText = displayText.replace(/^(回复[:：])/g, '<span style="color:#999;font-size:0.9em;margin-right:4px;">$1</span>');

                repliesHtml += `
                <div class="forum-comment-item">
                    <div class="fc-meta-row">
                        <span class="fc-floor-label">${floorNum}楼</span>
                        ${badgeHtml}
                    </div>
                    <div class="fc-content" style="margin-top:4px;">${displayText}</div>
                </div>`;
            });
        } else {
            repliesHtml = '<div style="padding:40px;text-align:center;color:#ccc;font-size:13px;">- 暂无回复 -</div>';
        }

        container.innerHTML = `
            <div class="cp-forum-container">
                <div class="forum-main-area">
                    <div class="forum-header-row">
                        <img src="${charAvatar}" class="forum-avatar">
                        <div class="forum-user-name">${charName}</div>
                    </div>
                    <div class="forum-post-title">${postTitle}</div>
                    <div class="forum-post-body">${postBody}</div>
                </div>
                <div class="forum-reply-divider"></div>
                <div class="forum-reply-title">全部回复 (${replies.length})</div>
                <div class="forum-comment-list">${repliesHtml}</div>
            </div>`;
    }

})();
