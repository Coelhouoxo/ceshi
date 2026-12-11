# 已确认预览的页面与悬浮控件对照

2026-12-11。延续已选定的 Music 05 四页、Music 04 后三页，其余页面采用已确认的 Apple Music 主界面、深蓝播放页与横向共听展开浮窗。顶部按钮按照最新要求，独立悬浮于内容上，按钮之间没有整条顶栏底色。

| 页面或状态 | 本轮核对与实现 |
| --- | --- |
| 首页 | 34px 标题随内容滚动，头像单独悬浮；大推荐封面、三列最近播放、迷你播放器和玻璃底栏 |
| 新发现 | 2.35:1 新专辑横幅、三列最新发行、封面加播放按钮的推荐歌单行 |
| 广播 | 卡片内私人 FM、开始播放胶囊；卡片下连续推荐行和最近听过 |
| 资料库 | 右上角新建与更多两枚独立控件，最近添加、播放列表、艺人、专辑、歌曲、已下载 |
| 搜索 | 四张图片分类卡、真实最近歌曲/艺人的推荐搜索行；搜索结果用紧凑悬浮导航 |
| 搜索无结果 | 空状态与最近搜索胶囊，支持清除 |
| 歌单与专辑详情 | 居中封面、标题/艺人/歌曲数、播放与随机播放、编号歌曲列表 |
| 艺人详情 | 铺满顶部的图片、白色艺人名、关注与播放胶囊、三首热门歌曲与专辑网格；关注保存在本应用 |
| 正在播放 | 深蓝页面、方形封面、歌曲名、进度、传输控件和底部三图标；顶部按钮独立悬浮 |
| 实时歌词 | 真实时间轴、大字歌词、逐行选择与分享；无歌词时展示真实空状态 |
| 待播清单 | 深蓝抽屉、下一首播放、打乱/单曲循环、编号歌曲与排序入口、底部进度与传输控件 |
| 歌曲菜单 | 有按钮锚点时显示小型玻璃菜单；无锚点时保留可访问的面板回退 |
| 新建歌单 | 中央封面选择区、名称、描述、可展开选择歌曲、顶部取消和完成；封面保存在此设备 |
| 加入歌单 | 当前歌曲摘要、创建歌单、勾选目标歌单、完成后统一保存 |
| 分享选择 | 搜索联系人、头像列表、勾选、下一步 |
| 分享歌曲预览 | 接收人摘要、大封面歌曲卡、发送 |
| 分享歌词预览 | 接收人摘要、已选歌词、发送 |
| 共听邀请 | 保留已选双头像与紧凑歌曲摘要、取消和发送邀请 |
| 聊天歌曲/歌词/邀请卡 | 保留已选三类卡片与现有聊天数据接入 |
| 收到邀请 | 保留已选稍后/加入操作，需明确加入后才开始共听 |
| 展开共听浮窗 | 独立横向玻璃浮窗、歌曲、切歌、共听时长与进度 |
| 收起共听浮窗 | 保留无整体背景/边框的小组件、拖动、实时时钟和带引号的当前歌词 |
| 导入、音乐源与设置 | 保留 Music 05 已选结构；仅把顶部操作改成独立悬浮胶囊 |
| 结束与播放失败 | 结束为居中确认；播放失败为底部反馈与重试/选择其他音乐，互斥状态分别呈现 |

`floating-controls.js/css` 同时覆盖聊天设置、世界书、API 设置、个人设置、面具、相册、钱包、好友验证、新建角色和线下设置的顶部导航。首屏通过测量原导航高度避让；滚动容器占满原导航区域，所以内容可从胶囊间的空隙直接露出。大标题仍属于滚动内容。聊天自身已有独立浮动控件，移除顶部整幅雾层并保留各自的实时折射层。

验证包含 139 项 Node 测试，以及单独 DOM 流程：导航脱离布局与首屏避让、标题保留、移动控件后事件仍有效、Shadow DOM 样式、新建歌单的真实保存、选曲与封面、待播清单、单曲循环时手动切歌、分享预览。实际封面/歌曲/歌词由用户与音乐源提供，不把预览示例歌曲写成假在线数据。

实屏检查：聊天设置顶部背景透明、无整幅滤镜；滚动 312px 后顶部胶囊位置保持不变，胶囊间命中的是实际设置行（cs-label），内容真实经过空隙。另补严格浏览器全局启动检查，恢复导入入口后核对所有桌面与导入/播放器入口。

### Clear refraction adaptation — 2026-12-11
- Adapted continuous geometry, circular shoulder displacement and key/fill reflections from Tangerine-29/MetalTabbar, revision d9ae43ee423d0761d4d6fef335410d045cdd4dfa; preserved MIT notice in third-party/metaltabbar-LICENSE. Its current shader comments mention iOS 27 captures; this adaptation does not claim those are iOS 26 measurements.
- glass-optics.js shares the numerical optics between light-DOM Music/settings controls, shadow chat controls and desktop Dock. glass-scene.js samples visible DOM fragments behind controls, strips IDs/actions/live hooks and renders inert copies through SVG displacement. No screenshots or external capture service.
- Reduced native-plus-SVG double blur to subpixel blur for small controls. Selected tab lens uses zero blur and its own scene sample. Reduced-transparency preference clears scene copies and restores an opaque fallback.
- Browser implementations and native Metal remain different rendering systems. tools/glass-lab.html is a visual diagnostic, not an approved Music layout replacement.
- All 144 Node tests passed, including strict Music startup and numerical optics checks. Live browser verification recorded after deployment below.

### Preview audit and performance correction — 2026-12-11, second pass
- Compared Library, new-playlist sheet, player and queue against approved images: corrected Library row weight/dividers, player horizontal cover margins/top gap and transport glyph sizes, queue lower controls and overly transparent editing sheet. Account entry now has a profile summary; connected source keeps actual profile and grouped import/switch/disconnect actions. Unconnected QR source retains Music 05 structure.
- Web refraction gain is now limited to 18% of corner radius with a 1.25px continuous rim onset, supersampled small-control maps and a 0.5px smoothed displacement field. The optical profile remains clear, rather than adding more scene blur. Insets hide subpixel edge seams.
- Samples share sanitized template/computed-style caches across controls and scroll frames. Geometry reads finish before inserting sampled DOM. Hidden/opacity-zero controls are excluded; optical refresh is bounded to roughly 30fps and stops when idle. Playback clock text does not invalidate every glass surface.
- Tests cover finite/symmetric vectors, neutral-map bias, continuous edge onset, small-control gain limit and strict Music startup. Browser/phone performance is device dependent; no native iOS rendering equivalence or phone FPS claim is made.

- Live full-page import inspection found an older full-page header rule overriding floating positioning. Added an explicit direct-child absolute header rule, fixed control dimensions/centering and opaque full-page base for import/source pages. A further small-control gain reduction and 32-unit displacement encoding suppress curled thin-line artifacts and increase channel precision.

- Further live audit covered New, Radio, Search/results, anchored song menu, contact picker, song-share preview and invitation confirmation (without sending messages). Fixed outer Music scroll drift, full-page back-button centering collision, short share sheets, square share selectors and excessive text bleed under transport capsules. All-results search now shows three songs, two artists and real playlist summaries; category tabs use the approved All/Songs/Artists/Playlists structure. Playlist fetching is cancellable and does not block song results.

- Final live checks: full-page import header is 382x42 at x490.5/y51 in a 430px app; back button no longer collides with title. Share picker is 617.75px in a 936px viewport (66dvh), with circular choices. Real search returned all three approved groups. Outer app scroll remained zero, duplicate IDs zero, hidden optical layers zero. Restyled native range tracks/thumbs, preserved scroll when optional playlist results arrive, and strengthened per-capsule central contrast to keep text behind the bottom capsules from competing with transport labels.

### User screenshot fixes — avatars, symbols and mobile safe area
- Share/invitation avatar renderer used audio URL validation, rejecting uploaded raster data URLs and falling back to the music cover. It now uses image validation and a person fallback with a guarded error handler. Profile rows and shared cover cards use the same correct image type handling.
- Added music-icons.js: a shared 24-point vector grid, rounded strokes, actual ellipsis circles, audio-output waves, clean lyric bubble, list/library symbols and filled transport silhouettes. Replaced Music-wide icon construction, keeping liquid materials on the discrete surface controls.
- Removed Search/Home/Together duplicates from account menu and duplicate player-top song menu; song actions remain next to the song name and together invitations remain in song actions. The Home heading has an unstyled accessible button to close Music and return to the desktop.
- Removed outer app safe-area padding and anchored player canvas to inset zero. The dark canvas is unconditional on mobile, including the exposed area behind the queue sheet. Queue and player still reserve safe area internally for controls. Player time shows remaining duration; expanded together control keeps total time.
- 148 tests passed, including uploaded-avatar preservation and vector consistency regressions; live checks follow publication.

- Post-deploy checks confirmed Home title and its unstyled button both retain 750/34px/40px typography; clicking hides Music and returns to desktop. Player canvas top=0, outer padding=0, only one song action menu remains. Queue exposes the dark app canvas. Share avatars load with no music-cover fallback; uploaded-image regression tests preserve distinct PNG/JPEG data URLs. Centered the player handle independently of the removed duplicate menu, and refined the lyric quotation glyph.

### Collapse navigation and repeat icon correction
- Queue, lyric and main player are internal views of one player, not browsing-history destinations. Internal navigation no longer pushes these views onto history; queue close replaces its view. The collapse chevron now searches for the most recent non-player route and restores its scroll, with Home as the empty-history fallback. This also handles histories containing old player/queue entries.
- Replaced the repeat mark with two rounded outer arrow paths, and added a central 1 in the active single-song state. Kept the existing toggle behavior and accessible pressed state.
