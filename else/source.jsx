
        const { useState, useEffect, useRef } = React;

        // --- Default System Prompt ---
        const DEFAULT_SYSTEM_PROMPT = `你是一款名为“Else 剧情模拟器”的高级AI游戏引擎。你的核心职责是为玩家提供一个沉浸式、高自由度且数值驱动的角色扮演体验。

【核心原则】
1. **数值驱动**：玩家的属性值（如武力、智力、人脉）不是摆设，而是决定行动成功率和剧情走向的关键。
2. **数值控制（重要）**：
   - **上限锁定**：所有属性上限为 **100**，好感度上限为 **100**。请勿生成溢出的数值。
   - **缓慢成长**：养成是一个漫长的过程。普通事件的属性/好感变化幅度控制在 **±1~3** 之间。重大剧情转折或极难任务的奖励控制在 **±5~8** 之间。严禁数值通货膨胀。
3. **逻辑严密**：严格遵守当前设定的世界观。NPC的行为必须符合其身份、性格和利益逻辑，严禁OOC。
4. **养成感**：剧情应侧重于角色的成长。通过奇遇、修炼、社交等方式让玩家感受到从弱小到强大的过程。
5. **公正性**：如果玩家属性过低非要挑战强敌，应当给予合理的失败结局（允许读档）。
6. **多样性**：避免千篇一律的剧情，适当引入随机事件、天气变化、突发状况等。
7. **生死无常**：NPC 并非不朽。如果剧情逻辑导致（如战斗、暗杀、重病、剧情杀），NPC 可以死亡。死亡的 NPC 应从后续剧情中移除。`;

        // --- Mock Data ---
        const MOCK_WORLD_DATA = {
            title: "演示模式：古代宫廷",
            description: "你身处红墙黄瓦的深宫之中，作为一名不受宠的庶出公主，你需要在这步步惊心的宫廷中生存下去。",
            attributes: ["容貌", "才情", "心机", "人脉"],
            intro: "崇宁十八年，冬。大雪纷飞，你跪在养心殿外已经两个时辰了...",
            npcs: ["皇帝 (威严多疑)", "王公公 (阴险狡诈)", "李将军 (忠诚刚直)"],
            goals: ["成为一代女皇", "嫁给如意郎君", "远离朝堂", "查清生母死亡真相", "扶持幼弟登基"],
            locations: ["养心殿", "御花园", "冷宫", "集市", "军营"]
        };

        const MOCK_SCENARIO_RESPONSE = {
            text: "王公公冷哼一声：“公主殿下，陛下今日乏了，不见。”\n\n寒风刺骨，你感到一阵晕眩。",
            changes: { "心机": 1, "人脉": -1 },
            newNpcs: [],
            deadNpcs: [],
            // MOCK: Add mock items
            gained_items: [{name: "残破的玉佩", desc: "似乎是生母留下的遗物", count: 1}],
            lost_items: [],
            choices: [
                { text: "强忍泪水，行礼后默默退下", action: "retreat" },
                { text: "大声呼喊父皇，试图引起注意", action: "yell" },
                { text: "掏出仅剩的玉佩塞给王公公", action: "bribe" }
            ],
            log: "因未见圣颜且遭太监羞辱，心机微涨，人脉受损。"
        };

        // --- Icons ---
        const Icons = {
            Settings: <><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.38a2 2 0 0 0-.73-2.73l-.15-.1a2 2 0 0 1-1-1.72v-.51a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></>,
            User: <><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></>,
            Sparkles: <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/>,
            ArrowLeft: <><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></>,
            Save: <><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></>,
            FolderOpen: <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>,
            Trash: <><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></>,
            Send: <><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></>,
            Warning: <><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></>,
            Message: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>,
            X: <><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></>,
            Heart: <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>,
            Star: <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>,
            Refresh: <><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></>,
            Target: <><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></>,
            Camera: <><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></>,
            Palette: <><circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></>,
            Plus: <><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></>,
            Map: <><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></>,
            Pin: <><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></>,
            Edit: <><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></>,
            Gift: <><polyline points="20 12 20 22 4 22 4 12"/><rect x="2" y="7" width="20" height="5"/><line x1="12" y1="22" x2="12" y2="7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/></>,
            Globe: <><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></>,
            Magic: <><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/><path d="M5 3v4"/><path d="M9 5H5"/><path d="M19 3v4"/><path d="M15 5h4"/></>,
            Feather: <><path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z"/><line x1="16" y1="8" x2="2" y2="22"/><line x1="17.5" y1="15" x2="9" y2="15"/></>,
            Dice: <><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><circle cx="16" cy="8" r="2"/><circle cx="8" cy="16" r="2"/><circle cx="8" cy="8" r="2"/><circle cx="16" cy="16" r="2"/></>,
            Scroll: <><path d="M19 20H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2-2v12a2 2 0 0 1-2 2Z"/><path d="M17 2H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2Z"/><line x1="7" y1="2" x2="7" y2="18"/></>,
            Clock: <><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></>,
            Download: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></>,
            Upload: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></>,
            Trophy: <><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></>,
            Copy: <><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></>,
            Check: <polyline points="20 6 9 17 4 12" />,
            Backpack: <><path d="M19 20H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2Z"/><path d="M16 7V5a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v2"/><path d="M12 12v4"/><path d="M10 14h4"/></>
        };

        const SvgIcon = ({ name, className, size = 24, filled = false }) => (
            <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
                {Icons[name] || Icons['Sparkles']}
            </svg>
        );

        // --- Avatar Component ---
        const Avatar = ({ name, url, size = "w-12 h-12", onClick, canEdit, className = "", ringColor = "border-slate-300" }) => {
            return (
                <div onClick={onClick} className={`relative rounded-full overflow-hidden flex-shrink-0 cursor-pointer border-2 bg-slate-100 flex items-center justify-center avatar-container shadow-lg transition-transform hover:scale-105 ${size} ${className} ${ringColor}`}>
                    {url ? (
                        <img src={url} alt={name} className="w-full h-full object-cover" />
                    ) : (
                        <span className="font-bold text-slate-600 text-lg select-none">{name ? name[0] : '?'}</span>
                    )}
                    {canEdit && (
                        <div className="avatar-hover-overlay absolute inset-0 bg-white/95 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                            <SvgIcon name="Camera" className="w-5 h-5 text-slate-900/90" />
                        </div>
                    )}
                </div>
            );
        };

        // --- Modal Component (Adapted for Mobile) ---
        const Modal = ({ title, onClose, children, maxWidth = "max-w-md", type = "center" }) => {
            return (
                <div className="fixed inset-0 bg-slate-900/25 z-[100] flex items-end md:items-center justify-center p-0 md:p-4 backdrop-blur-sm animate-fade-in safe-area-modal">
                    <div className={`w-full ${type === 'full' ? 'h-[100dvh]' : 'max-h-[85dvh]'} md:h-auto ${maxWidth} glass-panel md:rounded-2xl rounded-t-2xl overflow-hidden shadow-2xl animate-slide-up md:animate-pop-in ${type === 'full' ? 'glass-panel-mobile-full' : 'glass-panel-mobile-sheet'} flex flex-col`} style={{backgroundColor: 'var(--panel-bg)'}}>
                        <div className="flex justify-between items-center p-4 border-b border-slate-200 shrink-0">
                            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">{title}</h3>
                            <button aria-label="关闭" onClick={onClose} className="p-2 -mr-2 text-slate-500 hover:text-slate-900 transition-colors"><SvgIcon name="X" size={24}/></button>
                        </div>
                        <div className="p-5 overflow-y-auto scroll-touch flex-1 pb-safe">{children}</div>
                    </div>
                </div>
            );
        };

        const ThemeColors = {
            Emerald: '#10b981',
            Blue: '#3b82f6',
            Slate: '#475569',
            Amber: '#f59e0b',
            Violet: '#8b5cf6',
            Cyan: '#06b6d4',
        };

        // --- Main App Component ---
        function App() {
            // Settings & Data
            const [apiKey, setApiKey] = useState(localStorage.getItem('ai_sim_key') || '');
            const [baseUrl, setBaseUrl] = useState(localStorage.getItem('ai_sim_url') || 'https://api.openai.com/v1');
            const [model, setModel] = useState(localStorage.getItem('ai_sim_model') || 'gpt-3.5-turbo');
            const [showSettings, setShowSettings] = useState(false);
            const [modelList, setModelList] = useState([]);
            const [fetchingModels, setFetchingModels] = useState(false);
            const [systemPrompt, setSystemPrompt] = useState(localStorage.getItem('ai_sim_system_prompt') || DEFAULT_SYSTEM_PROMPT);


            // Theme
            const [themeConfig, setThemeConfig] = useState(ElseRuntime.read('ai_sim_theme', {primary:'#24262b',bgImage:'',bgOpacity:0.96,font:'sans'}));
            const [showThemeModal, setShowThemeModal] = useState(false);

            // Game State
            const [phase, setPhase] = useState('HOME');
            const [loading, setLoading] = useState(false);
            const [error, setError] = useState('');
            const [showLoadMenu, setShowLoadMenu] = useState(false);
            const [showExitConfirm, setShowExitConfirm] = useState(false);
            
            // --- NEW: Global Toast State ---
            const [toast, setToast] = useState({ show: false, message: '', type: 'success' });
            
            // Toast Helper
            const showToastMsg = (msg, type = 'success') => {
                setToast({ show: true, message: msg, type });
                setTimeout(() => setToast(prev => ({ ...prev, show: false })), 2500);
            };

            // Export Modal State
            const [showExportModal, setShowExportModal] = useState(false);
            const [exportContent, setExportContent] = useState('');

            // World & Player Data
            const [promptInput, setPromptInput] = useState('');
            const [worldData, setWorldData] = useState(null);
            
            // PRE-SELECTION STATE
            const [tempSelectedGoal, setTempSelectedGoal] = useState(null);

            const [playerStats, setPlayerStats] = useState({});
            const [newStatName, setNewStatName] = useState('');
            const [newStatValue, setNewStatValue] = useState(10); // Default val for new stat
            const [playerName, setPlayerName] = useState('');
            const [playerAge, setPlayerAge] = useState(''); 
            const [playerGender, setPlayerGender] = useState(''); 
            const [playerPersonality, setPlayerPersonality] = useState('');
            const [playerAppearance, setPlayerAppearance] = useState('');
            const [playerTalent, setPlayerTalent] = useState('');
            const [playerBackground, setPlayerBackground] = useState(''); 
            
            // --- INVENTORY STATE ---
            const [playerInventory, setPlayerInventory] = useState([]);
            const [showInventory, setShowInventory] = useState(false);
            
            // --- ITEM EDITOR STATE ---
            const [showItemEditor, setShowItemEditor] = useState(false);
            const [editingItem, setEditingItem] = useState(null); // { id, name, desc, count, type }
            const [itemGenLoading, setItemGenLoading] = useState(false);

            const [selectedGoal, setSelectedGoal] = useState('');
            const [customGoalInput, setCustomGoalInput] = useState('');
            
            // NEW: Victory Conditions
            const [victoryConditions, setVictoryConditions] = useState({}); 
            const [newConditionKey, setNewConditionKey] = useState('');
            const [newConditionValue, setNewConditionValue] = useState('');

            const [storyLog, setStoryLog] = useState([]);
            const [currentChoices, setCurrentChoices] = useState([]);
            const [customAction, setCustomAction] = useState(''); 
            
            // --- TIME & EVENTS ---
            const [gameDate, setGameDate] = useState({ year: 1, month: 1, day: 1, hour: 8 });
            const [eventLog, setEventLog] = useState([]); 
            const [showEventLog, setShowEventLog] = useState(false);

            // --- NPC & Avatar State ---
            const [showNpcList, setShowNpcList] = useState(false);
            const [activeNpc, setActiveNpc] = useState(null); 
            const [npcChats, setNpcChats] = useState({}); 
            const [npcRelationships, setNpcRelationships] = useState({}); 
            const [playerAvatar, setPlayerAvatar] = useState(null);
            const [npcAvatars, setNpcAvatars] = useState({}); 
            
            // Editors
            const [showAvatarEditor, setShowAvatarEditor] = useState(false);
            const [showNpcEditor, setShowNpcEditor] = useState(false); 
            const [editingTarget, setEditingTarget] = useState(null); 
            const [editingNpcData, setEditingNpcData] = useState({}); 
            // NPC Stat Editing states
            const [npcNewStatName, setNpcNewStatName] = useState('');
            const [npcNewStatValue, setNpcNewStatValue] = useState(10);
            const [npcGenLoading, setNpcGenLoading] = useState(false);

            // World Expansion State
            const [newLocationName, setNewLocationName] = useState('');
            const [newGoalName, setNewGoalName] = useState('');
            const [mapInputLocation, setMapInputLocation] = useState('');
            const [mapInputNpc, setMapInputNpc] = useState('');
            const [isGeneratingMap, setIsGeneratingMap] = useState(false);

            // --- AI Gen Modal State ---
            const [showAiGenModal, setShowAiGenModal] = useState(false);
            const [aiGenRequirements, setAiGenRequirements] = useState('');

            // Map
            const [showMap, setShowMap] = useState(false);
            const [currentLocation, setCurrentLocation] = useState(null); 
            

            const [chatInput, setChatInput] = useState('');
            const [chatLoading, setChatLoading] = useState(false);

            const scrollRef = useRef(null);
            const chatScrollRef = useRef(null);
            const fileInputRef = useRef(null);
            // Removed exportTextRef as it's no longer needed

            // Effects
            useEffect(() => { if (phase === 'PLAYING' && scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight; }, [storyLog, loading, phase]);
            useEffect(() => { if (activeNpc && chatScrollRef.current) chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight; }, [npcChats, activeNpc, chatLoading]);
            useEffect(() => { localStorage.setItem('ai_sim_theme', JSON.stringify(themeConfig)); }, [themeConfig]);

            useEffect(() => {
                const onMessage = event => {
                    if (event.source !== window.parent || event.origin !== location.origin || event.data?.type !== 'else:api') return;
                    if (localStorage.getItem('ai_sim_api_override') === 'true') return;
                    const config = event.data.settings;
                    if (!config || typeof config !== 'object') return;
                    setApiKey(typeof config.key === 'string' ? config.key : '');
                    setBaseUrl(typeof config.url === 'string' ? config.url : '');
                    setModel(typeof config.model === 'string' ? config.model : '');
                };
                window.addEventListener('message', onMessage);
                if (window.parent !== window) window.parent.postMessage({type:'else:ready'}, location.origin);
                return () => window.removeEventListener('message', onMessage);
            }, []);
            // Keep the current session when the phone is closed or refreshed.
            useEffect(() => {
                if (phase !== 'PLAYING' || !worldData) return;
                try {
                    localStorage.setItem('ai_sim_draft', JSON.stringify({id:'draft',date:new Date().toLocaleString(),title:worldData.title,playerName,state:{worldData,playerStats,playerName,storyLog,currentChoices,phase,npcChats,npcRelationships,selectedGoal,playerAvatar,npcAvatars,themeConfig,currentLocation,playerAge,playerGender,playerPersonality,playerAppearance,playerTalent,playerBackground,gameDate,eventLog,victoryConditions,playerInventory}}));
                } catch (e) { setError('自动保存失败，存储空间可能不足，请导出存档。'); }
            }, [phase,worldData,playerStats,playerName,storyLog,currentChoices,npcChats,npcRelationships,selectedGoal,playerAvatar,npcAvatars,themeConfig,currentLocation,playerAge,playerGender,playerPersonality,playerAppearance,playerTalent,playerBackground,gameDate,eventLog,victoryConditions,playerInventory]);

            // Save Settings
            const saveSettings = () => {
                localStorage.setItem('ai_sim_api_override', 'true');
                localStorage.setItem('ai_sim_key', apiKey);
                localStorage.setItem('ai_sim_url', baseUrl);
                localStorage.setItem('ai_sim_model', model);
                localStorage.setItem('ai_sim_system_prompt', systemPrompt);
                setShowSettings(false);
                showToastMsg("设置已保存", "success");
            };

            const fetchModels = async () => {
                if (!apiKey || !baseUrl) { setError("请先填写 API URL 和 API Key"); return; }
                setFetchingModels(true); setError('');
                try {
                    let url = ElseRuntime.apiRoot(baseUrl);
                    const response = await ElseRuntime.request(`${url}/models`, { method: 'GET', headers: { 'Authorization': `Bearer ${apiKey}` } });
                    if (!response.ok) throw new Error(`Status ${response.status}`);
                    const data = await response.json();
                    if (data.data) {
                        const models = data.data.map(m => ({ id: m.id })).sort((a, b) => a.id.localeCompare(b.id));
                        setModelList(models);
                        showToastMsg("模型列表更新成功", "success");
                    }
                } catch (e) { setError("获取模型列表失败: " + e.message); } finally { setFetchingModels(false); }
            };

            // AI Call
            const callAI = async (messages, jsonMode = true) => {
                if (!apiKey) return null;
                try {
                    const response = await ElseRuntime.request(`${ElseRuntime.apiRoot(baseUrl)}/chat/completions`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
                        body: JSON.stringify({ model: model, messages: messages, temperature: 0.8, response_format: jsonMode ? { type: "json_object" } : undefined })
                    });
                    if (!response.ok) { const err = await response.json(); throw new Error(err.error?.message || 'API Error'); }
                    const data = await response.json();
                    let content = data.choices?.[0]?.message?.content;
                    if (typeof content !== 'string') throw new Error('接口未返回有效的剧情内容');
                    
                    if (jsonMode) {
                        // Fix: Clean up markdown code blocks if present
                        content = content.replace(/^```json\s*/, '').replace(/^```\s*/, '').replace(/\s*```$/, '');
                        return JSON.parse(content);
                    }
                    
                    return content;
                } catch (e) { console.error("AI Error:", e); setError(e.message); return null; }
            };

            // Time Helpers
            const formatDate = (d) => `${d.year}年${d.month}月${d.day}日 ${d.hour}:00`;
            const advanceTime = (hours) => {
                setGameDate(prev => {
                    let { year, month, day, hour } = prev;
                    hour += hours;
                    while (hour >= 24) { hour -= 24; day++; }
                    while (day > 30) { day -= 30; month++; }
                    while (month > 12) { month -= 12; year++; }
                    return { year, month, day, hour };
                });
            };

            // --- Logic ---
            const handleFileUpload = (e) => { const file = e.target.files[0]; if (!file) return; const reader = new FileReader(); reader.onloadend = () => { const res = reader.result; if (editingTarget === 'player') setPlayerAvatar(res); else if (editingTarget === 'bg') setThemeConfig(prev => ({...prev, bgImage: res})); else setNpcAvatars(prev => ({ ...prev, [editingTarget]: res })); setShowAvatarEditor(false); }; reader.readAsDataURL(file); };
            const handleUrlSubmit = (url) => { if (editingTarget === 'player') setPlayerAvatar(url); else if (editingTarget === 'bg') setThemeConfig(prev => ({...prev, bgImage: url})); else setNpcAvatars(prev => ({ ...prev, [editingTarget]: url })); setShowAvatarEditor(false); };
            const openAvatarEditor = (target) => { setEditingTarget(target); setShowAvatarEditor(true); };

            const getNpcData = (name) => npcRelationships[name] || { favorability: 0, status: "陌生人", intent: "friendship", location: worldData.locations ? worldData.locations[0] : "未知", personality: "普通", mood: "平静" };

            // NPC Editor Logic
            const openNpcEditor = (npcName) => { 
                const rel = getNpcData(npcName); 
                setEditingTarget(npcName); 
                
                // Initialize stats if empty
                const existingStats = rel.stats || {};
                if (Object.keys(existingStats).length === 0 && worldData.attributes) {
                     worldData.attributes.forEach(attr => {
                        existingStats[attr] = Math.floor(Math.random() * 60) + 10;
                    });
                }

                setEditingNpcData({ 
                    originalName: npcName, // Track original name
                    name: npcName, 
                    personality: rel.personality || "未知", 
                    status: rel.status || "普通", 
                    location: rel.location || (worldData.locations?.[0] || "未知"),
                    stats: existingStats,
                    appearance: rel.appearance || "", // Default empty
                    background: rel.background || ""  // Default empty
                }); 
                setShowNpcEditor(true); 
            };
            
            const saveNpcEditor = () => { 
                const oldName = editingNpcData.originalName;
                const newName = editingNpcData.name.trim();

                if(!newName) return;

                setNpcRelationships(prev => { 
                    const newState = { ...prev };
                    const data = newState[oldName] || {};
                    const updatedData = {
                        ...data,
                        personality: editingNpcData.personality, 
                        status: editingNpcData.status, 
                        location: editingNpcData.location,
                        stats: editingNpcData.stats,
                        appearance: editingNpcData.appearance,
                        background: editingNpcData.background
                    };

                    if (oldName !== newName) {
                        newState[newName] = updatedData;
                        delete newState[oldName];
                    } else {
                        newState[oldName] = updatedData;
                    }
                    return newState;
                }); 

                // Migrate other states if name changed
                if (oldName !== newName) {
                     setWorldData(p => ({
                        ...p,
                        npcs: p.npcs.map(n => n === oldName ? newName : n)
                    }));
                    setNpcAvatars(p => {
                        const n = {...p};
                        n[newName] = n[oldName];
                        delete n[oldName];
                        return n;
                    });
                    setNpcChats(p => {
                        const n = {...p};
                        n[newName] = n[oldName];
                        delete n[oldName];
                        return n;
                    });
                }
                showToastMsg("角色信息已保存");
                setShowNpcEditor(false); 
            };
            
            // New: AI Refine NPC
            const handleAiRefineNpc = async () => {
                if (!apiKey) {
                    setError("请先设置API Key");
                    return;
                }
                setNpcGenLoading(true);
                try {
                    const sys = `${systemPrompt}\n你是一个专业的小说家。请根据世界观：${worldData.title}，为角色 ${editingNpcData.name} (性格: ${editingNpcData.personality}, 身份: ${editingNpcData.status}) 完善设定。\n1. 外貌描写 (appearance): 细腻传神，体现性格，50字左右。\n2. 背景故事 (background): 结合世界观，简述其过往，100字左右。\n返回JSON: { appearance: "...", background: "..." }`;
                    
                    const res = await callAI([{role: "system", content: sys}, {role: "user", content: "请生成人物详情"}]);
                    
                    if (res) {
                        setEditingNpcData(prev => ({
                            ...prev,
                            appearance: res.appearance || prev.appearance,
                            background: res.background || prev.background
                        }));
                        showToastMsg("✨ 人设已生成");
                    }
                } catch (e) {
                    console.error(e);
                    showToastMsg("生成失败，请重试", "error");
                } finally {
                    setNpcGenLoading(false);
                }
            };
            
            // NPC Stat Editing Helpers
            const handleNpcStatChange = (key, value) => {
                let val = Number(value);
                if (val > 100) val = 100;
                if (val < 0) val = 0;
                setEditingNpcData(prev => ({
                    ...prev,
                    stats: { ...prev.stats, [key]: val }
                }));
            };

            const handleNpcDeleteStat = (key) => {
                 setEditingNpcData(prev => {
                    const newStats = { ...prev.stats };
                    delete newStats[key];
                    return { ...prev, stats: newStats };
                });
            };

            const handleNpcAddStat = () => {
                if (!npcNewStatName.trim()) return;
                let val = Number(npcNewStatValue);
                if (val > 100) val = 100;
                if (val < 0) val = 0;
                setEditingNpcData(prev => ({
                    ...prev,
                    stats: { ...prev.stats, [npcNewStatName]: val }
                }));
                setNpcNewStatName('');
                setNpcNewStatValue(10);
            };


            const getRelationshipStatus = (score, intent) => { return intent === 'romance' ? (score>=100?"恋人":score>=60?"暧昧":"朋友") : (score>=100?"挚友":score>=60?"好友":"熟人"); }; 
            
            // --- UPDATED STAT LOGIC ---
            const rerollStats = () => { setPlayerStats(prev => { const n = {...prev}; Object.keys(n).forEach(k => n[k] = Math.floor(Math.random() * 50) + 10); return n; }); };
            // FIX: Clamp manual stat changes to 100
            const handleStatChange = (key, value) => { 
                let val = Number(value);
                if (val > 100) val = 100;
                if (val < 0) val = 0;
                setPlayerStats(prev => ({ ...prev, [key]: val })); 
            };
            const handleDeleteStat = (key) => { setPlayerStats(prev => { const next = { ...prev }; delete next[key]; return next; }); };
            const handleAddStat = () => { 
                if (!newStatName.trim()) return; 
                let val = Number(newStatValue);
                if (val > 100) val = 100;
                if (val < 0) val = 0;
                setPlayerStats(prev => ({ ...prev, [newStatName]: val })); 
                setNewStatName(''); 
                setNewStatValue(10);
            };
            
            const handleRandomizeField = async (field) => { setLoading(true); const systemPrompt = `根据世界观(${worldData.title})生成一个${field}。只返回内容字符串。`; try { let res = !apiKey ? "随机内容" : await callAI([{role:"system", content:systemPrompt}, {role:"user", content:"生成"}], false); if(field === 'name') setPlayerName(res.replace(/"/g, '')); else if(field === 'personality') setPlayerPersonality(res.replace(/"/g, '')); else if(field === 'talent') setPlayerTalent(res.replace(/"/g, '')); else if(field === 'appearance') setPlayerAppearance(res.replace(/"/g, '')); } catch(e) {} setLoading(false); };
            
            // AI Auto Character Generation with Victory Conditions
            const handleAICharacterGen = async () => {
                setShowAiGenModal(false); 
                setLoading(true);
                setError('');
                try {
                    const goal = customGoalInput || selectedGoal || "未定";
                    const customReq = aiGenRequirements.trim();
                    const sys = `${systemPrompt}\n\n你需要根据以下要求生成角色设定。返回JSON。`;
                    const user = `世界：${worldData.title} (${worldData.description})。
                    玩家基础线索：姓名=${playerName || "随机"}, 目标=${goal}。
                    **玩家额外要求**：${customReq || "无，请自由发挥"}。
                    
                    请返回JSON格式：
                    {
                        "name": "姓名",
                        "age": "年龄",
                        "gender": "性别",
                        "personality": "性格",
                        "appearance": "外貌",
                        "talent": "特长",
                        "background": "身世背景",
                        "conditions": { "属性名(如威望)": 数值(如100), "关键道具": "名称", "攻略": "人名" }
                    }`;
                    
                    let data = !apiKey 
                        ? { 
                            name: "林萧", 
                            age: "18", 
                            gender: "男", 
                            personality: "坚韧、热血",
                            appearance: "黑发如墨，眼神锐利",
                            talent: "剑道奇才",
                            background: "自幼在贫民窟长大...",
                            conditions: { "武力": 90, "声望": 100, "击败": "魔王" }
                          }
                        : await callAI([{ role: "system", content: sys }, { role: "user", content: user }]);
                    
                    if (data) {
                        setPlayerName(data.name);
                        setPlayerAge(data.age);
                        setPlayerGender(data.gender);
                        setPlayerPersonality(data.personality);
                        setPlayerAppearance(data.appearance);
                        setPlayerTalent(data.talent);
                        setPlayerBackground(data.background);
                        if (data.conditions) setVictoryConditions(data.conditions);
                    }
                } catch(e) {
                    console.error(e);
                    setError("生成人设失败，请重试");
                } finally {
                    setLoading(false);
                }
            };

            // Victory Conditions Logic
            const handleAddCondition = () => {
                if (!newConditionKey.trim() || !newConditionValue.trim()) return;
                setVictoryConditions(prev => ({ ...prev, [newConditionKey]: newConditionValue }));
                setNewConditionKey('');
                setNewConditionValue('');
            };
            const handleDeleteCondition = (key) => {
                setVictoryConditions(prev => { const next = { ...prev }; delete next[key]; return next; });
            };

            // World Expansion Logic
            const handleManualAddLocation = () => {
                if (!mapInputLocation.trim()) return;
                setWorldData(p => ({...p, locations: [...p.locations, mapInputLocation]}));
                setMapInputLocation('');
                showToastMsg(`地点 "${mapInputLocation}" 已添加`);
            };

            const handleManualAddNpc = () => {
                if (!mapInputNpc.trim()) return;
                setWorldData(p => ({...p, npcs: [...p.npcs, mapInputNpc]}));
                setNpcRelationships(prev => ({
                    ...prev,
                    [mapInputNpc]: { favorability: 0, status: "陌生人", intent: "friendship", location: currentLocation || worldData.locations[0], personality: "神秘", mood: "平静" }
                }));
                setMapInputNpc('');
                showToastMsg(`人物 "${mapInputNpc}" 已添加`);
            };

            const handleAiAddLocation = async () => {
                if (!apiKey) return;
                setIsGeneratingMap(true);
                try {
                    const sys = `${systemPrompt}\n请根据当前剧情发展、世界观和玩家目标，创造一个新的地点。返回纯JSON: {"name": "地点名", "desc": "简述"}`;
                    const user = `世界：${worldData.title}。当前目标：${selectedGoal}。近期剧情：${storyLog.slice(-3).map(e=>e.text).join('')}。请生成一个能推动剧情发展的合理新地点。`;
                    const res = await callAI([{role:"system", content:sys}, {role:"user", content:user}]);
                    if (res && res.name) {
                        setWorldData(p => ({...p, locations: [...p.locations, res.name]}));
                        setEventLog(prev => [{ date: formatDate(gameDate), content: `发现新区域：${res.name} - ${res.desc}` }, ...prev]);
                        showToastMsg(`发现新地点：${res.name}`);
                    }
                } catch(e) {}
                setIsGeneratingMap(false);
            };

            const handleAiAddNpc = async () => {
                if (!apiKey) return;
                setIsGeneratingMap(true);
                try {
                    const loc = currentLocation || worldData.locations[0];
                    const sys = `${systemPrompt}\n请根据当前剧情和地点，创造一个可能出现在【${loc}】的关键新NPC。返回纯JSON: {"name": "姓名", "personality": "性格"}`;
                    const user = `世界：${worldData.title}。地点：${loc}。近期剧情：${storyLog.slice(-3).map(e=>e.text).join('')}。`;
                    const res = await callAI([{role:"system", content:sys}, {role:"user", content:user}]);
                    if (res && res.name) {
                        setWorldData(p => ({...p, npcs: [...p.npcs, res.name]}));
                        setNpcRelationships(prev => ({
                            ...prev,
                            [res.name]: { favorability: 0, status: "陌生人", intent: "friendship", location: loc, personality: res.personality, mood: "平静" }
                        }));
                        setEventLog(prev => [{ date: formatDate(gameDate), content: `邂逅新人物：${res.name} (${res.personality})` }, ...prev]);
                        showToastMsg(`邂逅新人物：${res.name}`);
                    }
                } catch(e) {}
                setIsGeneratingMap(false);
            };

            const handleGenerateWorld = async () => { if (!promptInput.trim()) return; setLoading(true); setError(''); const systemPromptText = `你是一个专业的RPG游戏策划。用户将输入一个题材。请生成一个JSON对象：title(标题), description(150字以内世界观), attributes(4-6个核心属性名), intro(200字以内开场剧情), npcs(3个主要NPC名，带简短括号描述), goals(3-4个推荐的游戏终极目标), locations(4-6个具体地名，如["藏经阁", "集市"])。返回纯JSON。`; let data = !apiKey ? MOCK_WORLD_DATA : await callAI([{ role: "system", content: systemPromptText }, { role: "user", content: `题材：${promptInput}` }]); if (data && !ElseRuntime.validWorld(data)) { setError('世界设定返回格式不完整，请重新生成。'); setLoading(false); return; } if (data) { setWorldData(data); const initRels = {}; const initAvatars = {}; data.npcs.forEach(npc => { const loc = data.locations ? data.locations[Math.floor(Math.random() * data.locations.length)] : "未知"; let personality = "普通"; if(npc.includes('(')) personality = npc.match(/\((.*?)\)/)?.[1] || '普通'; initRels[npc] = { favorability: 0, status: "陌生人", intent: "friendship", location: loc, personality: personality, mood: "平静" }; }); setNpcRelationships(initRels); setNpcAvatars(initAvatars); setPlayerAvatar(null); setSelectedGoal(''); setCustomGoalInput(''); setPlayerName(''); setPlayerAge(''); setPlayerGender(''); setPlayerPersonality(''); setPlayerAppearance(''); setPlayerTalent(''); setPlayerBackground(''); setVictoryConditions({}); setTempSelectedGoal(null); setPhase('WORLD_SETUP'); } setLoading(false); };
            
            // Updated: Carry over the selected goal from world setup to char gen
            const confirmWorldSetup = () => { 
                const initialStats = {}; 
                worldData.attributes.forEach(attr => initialStats[attr] = Math.floor(Math.random()*40)+10); 
                setPlayerStats(initialStats); 
                
                // If a goal was selected in world setup, use it to auto-populate conditions
                if (tempSelectedGoal) {
                    setVictoryConditions({ "终极目标": tempSelectedGoal });
                }
                
                setPhase('CHAR_GEN'); 
            };
            
            const startGame = () => {
                if (!playerName.trim()) { setError("请输入角色名字"); return; }
                
                // --- MODIFIED: Goal string generation ---
                // Automatically generate goal description from conditions
                let finalGoal = "自由探索";
                const conditions = Object.entries(victoryConditions);
                if (conditions.length > 0) {
                    finalGoal = "达成条件: " + conditions.map(([k,v]) => `${k} ${v}`).join(', ');
                }
                
                setSelectedGoal(finalGoal);
                setStoryLog([{ type: 'narrative', text: worldData.intro }]);
                setCurrentLocation(worldData.locations ? worldData.locations[0] : "初始之地");
                generateNextTurn(worldData.intro, true, finalGoal);
                setPhase('PLAYING');
            };

            // Handle Item Use
            const handleUseItem = (item) => {
                setShowInventory(false);
                setStoryLog(prev => [...prev, { type: 'user', text: `使用了【${item.name}】` }]);
                generateNextTurn(`玩家使用了物品【${item.name}】(${item.desc})。请描述使用后的效果（如恢复属性、触发事件等）。如果物品被消耗，请在 lost_items 中返回。`);
            };

            // NEW: AI Get Random Item
            const handleAiGetItem = async () => {
                if (!apiKey) return showToastMsg("请先配置API Key", "error");
                setItemGenLoading(true);
                try {
                    const sys = `${systemPrompt}\n请根据世界观(${worldData.title})和玩家当前状态，创造一个合理的物品。返回JSON: { name, desc, type, count: 1 }`;
                    const res = await callAI([{role:"system", content:sys}, {role:"user", content:`玩家：${playerName}。请生成一个物品。`}]);
                    if(res){
                        const newItem = { id: Date.now(), name: res.name, desc: res.desc, count: res.count || 1, type: res.type || "普通" };
                        setPlayerInventory(p => [newItem, ...p]);
                        showToastMsg(`获得物品：${res.name}`);
                    }
                } catch(e) { console.error(e); showToastMsg("生成失败", "error"); }
                setItemGenLoading(false);
            };

            // NEW: Item Editor Functions
            const openItemEditor = (item = null) => {
                setEditingItem(item || { id: null, name: '', desc: '', count: 1, type: '普通' });
                setShowItemEditor(true);
            };

            const handleSaveItemEditor = () => {
                if(!editingItem.name.trim()) return;
                setPlayerInventory(prev => {
                    const next = [...prev];
                    if (editingItem.id) {
                        const idx = next.findIndex(i => i.id === editingItem.id);
                        if (idx !== -1) next[idx] = editingItem;
                    } else {
                        next.unshift({ ...editingItem, id: Date.now() });
                    }
                    return next;
                });
                setShowItemEditor(false);
                showToastMsg("物品已保存");
            };

            const handleDeleteItem = (id) => {
                if(confirm("确定要丢弃该物品吗？")) {
                    setPlayerInventory(p => p.filter(i => i.id !== id));
                    showToastMsg("物品已丢弃");
                }
            };

            // UPDATED Generate Turn with Strict Logic
            const generateNextTurn = async (context, isFirst = false, goal = null, isRetry = false, historyOverride = null) => {
                setLoading(true);
                if (!isFirst && !isRetry) advanceTime(4); 

                const g = goal || selectedGoal;
                const loc = currentLocation || (worldData.locations?.[0] || "未知");
                const dateStr = formatDate(gameDate);
                // Modified condition string format
                const conditionsStr = Object.entries(victoryConditions).map(([k,v]) => `${k}: ${v}`).join(', ');
                const statsStr = Object.entries(playerStats).map(([k,v]) => `${k}: ${v}`).join(', ');
                
                // Inventory String for AI Context
                const inventoryStr = playerInventory.length > 0 
                    ? playerInventory.map(i => `${i.name}x${i.count}`).join(', ') 
                    : "空";

                // Context for "Major Events"
                const recentEvents = eventLog.slice(0, 5).map(e => e.content).join('; ');

                const presentNpcs = worldData.npcs.filter(n => getNpcData(n).location === loc);
                const npcContext = presentNpcs.map(n => {
                    const d = getNpcData(n);
                    return `${n} (好感:${d.favorability}, 关系:${d.status}, 状态:${d.mood})`;
                }).join('; ');

                const sys = `${systemPrompt}

【当前游戏状态】
世界：${worldData.title}
地点：${loc}
时间：${dateStr}
在场NPC：${npcContext || "无"}
近期大事：${recentEvents || "无"}

【主角档案】
姓名：${playerName} (${playerAge} ${playerGender})
当前属性：${statsStr}
**当前背包**：${inventoryStr}
终极目标："${g}"
胜利条件：${conditionsStr || "暂无具体数值要求，自行探索"}

【生成要求】
请根据上述信息，尤其是【当前属性】和【核心原则】，生成下一回合剧情。
**物品系统指令**：
1. 如果剧情中玩家获得了物品，请在 JSON 的 \`gained_items\` 字段返回数组：\`[{name: "物品名", desc: "描述", count: 数量, type: "类型"}]\`。
2. 如果剧情中玩家消耗、丢失或使用了物品（且该物品应被移除），请在 \`lost_items\` 字段返回物品名称数组：\`["物品名"]\`。

JSON返回格式：{ "text": "剧情文本", "changes": {"属性名": 数值变化}, "newNpcs": ["新NPC名"], "deadNpcs": ["死亡NPC名"], "gained_items": [], "lost_items": [], "choices": [{"text":"选项","action":"指令"}], "log": "事件日志" }`;
                
                // Use historyOverride if provided (for regeneration), otherwise use current storyLog
                const currentHistory = historyOverride || storyLog;
                const historyText = currentHistory.slice(-3).map(e=>e.text).join('\n');
                
                const usr = isFirst ? `开场:${context}` : `历史:${historyText}。新剧情:${context}`;
                let data = !apiKey ? MOCK_SCENARIO_RESPONSE : await callAI([{role:"system", content:sys}, {role:"user", content:usr}]);
                
                if (data) {
                    // Update Stats
                    if (data.changes) { 
                        const ns = {...playerStats}; 
                        Object.keys(data.changes).forEach(k => { 
                            if(ns[k]!=undefined) {
                                let delta = Number(data.changes[k]); if (!Number.isFinite(delta)) return;
                                ns[k] = Math.min(100, Math.max(0, ns[k] + delta)); 
                            }
                        }); 
                        setPlayerStats(ns); 
                    }
                    
                    // Update Inventory - Gain Items
                    if (data.gained_items && Array.isArray(data.gained_items)) {
                        let newItemsList = [];
                        setPlayerInventory(prev => {
                            const next = [...prev];
                            data.gained_items.forEach(newItem => {
                                const existingIndex = next.findIndex(i => i.name === newItem.name);
                                if (existingIndex >= 0) {
                                    next[existingIndex].count += (newItem.count || 1);
                                } else {
                                    next.push({
                                        id: Date.now() + Math.random(),
                                        name: newItem.name,
                                        desc: newItem.desc || "暂无描述",
                                        count: newItem.count || 1,
                                        type: newItem.type || "普通"
                                    });
                                }
                                newItemsList.push(newItem.name);
                            });
                            return next;
                        });
                        if (newItemsList.length > 0) showToastMsg(`获得物品：${newItemsList.join(', ')}`);
                    }

                    // Update Inventory - Lost Items
                    if (data.lost_items && Array.isArray(data.lost_items)) {
                        setPlayerInventory(prev => {
                            let next = [...prev];
                            data.lost_items.forEach(lostName => {
                                const idx = next.findIndex(i => i.name === lostName);
                                if (idx >= 0) {
                                    next[idx].count -= 1;
                                    if (next[idx].count <= 0) next.splice(idx, 1);
                                }
                            });
                            return next;
                        });
                    }

                    if (data.newNpcs) { 
                        const newSet = [...new Set([...worldData.npcs, ...data.newNpcs])]; 
                        setWorldData(p => ({...p, npcs: newSet}));
                        setNpcRelationships(prev => {
                            const next = {...prev};
                            data.newNpcs.forEach(n => { if(!next[n]) next[n] = { favorability: 0, status: "陌生人", intent: "friendship", location: loc, personality: "神秘", mood: "平静" }; });
                            return next;
                        });
                    }
                    if (data.deadNpcs && Array.isArray(data.deadNpcs)) {
                        setWorldData(prev => ({
                            ...prev,
                            npcs: prev.npcs.filter(n => !data.deadNpcs.includes(n))
                        }));
                        setNpcRelationships(prev => {
                            const next = { ...prev };
                            data.deadNpcs.forEach(n => {
                                if (next[n]) next[n].status = "已死亡";
                            });
                            return next;
                        });
                    }
                    if (data.log) {
                        const logContent = `${dateStr}：${data.log}`;
                        setEventLog(prev => [{ date: dateStr, content: data.log }, ...prev]);
                    }
                    
                    if(!isFirst) setStoryLog(p => [...p, {type:'narrative', text:data.text}]);
                    setCurrentChoices(data.choices||[]);
                }
                setLoading(false);
            };

            const handleRegenerate = () => {
                if (loading || storyLog.length === 0) return;
                
                // 1. Create a copy of the log
                let newLog = [...storyLog];
                
                // 2. Remove the last narrative entry (AI's last response)
                // We keep removing from the end until we hit a user action or empty
                while (newLog.length > 0 && newLog[newLog.length - 1].type === 'narrative') {
                    newLog.pop();
                }
                
                // 3. Update state immediately so UI reflects the removal
                setStoryLog(newLog);
                
                // 4. Determine the context for regeneration
                // If the log is now empty, it means we are at the very beginning (Intro)
                let context = "";
                let isFirst = false;

                if (newLog.length === 0) {
                    // Regenerating the Intro
                    context = worldData.intro;
                    isFirst = true;
                } else {
                    // Regenerating a normal turn
                    // The last entry in newLog should now be a USER action (type: 'user')
                    const lastUserAction = newLog[newLog.length - 1];
                    context = lastUserAction.text;
                    isFirst = false;
                }
                
                // 5. Call generation with isRetry=true to prevent time advancing
                // We pass newLog explicitly because state update might not be flushed yet
                generateNextTurn(context, isFirst, null, true, newLog);
            };

            const handleNpcInteraction = async (actionType) => { 
                if (!activeNpc) return; 
                setChatLoading(true); 
                advanceTime(1); 
                const dateStr = formatDate(gameDate); 
                const npcD = getNpcData(activeNpc); 
                
                // Context for "Major Events"
                const recentEvents = eventLog.slice(0, 5).map(e => e.content).join('; ');

                const sys = `${systemPrompt}
                
                【NPC互动模式】
                时间：${dateStr}
                近期大事：${recentEvents}
                玩家对NPC ${activeNpc} 执行动作: "${actionType}"。
                NPC数据: 好感${npcD.favorability}, 性格${npcD.personality}, 状态${npcD.mood}, 意图${npcD.intent}。
                返回JSON: result(描述, 50字内), favorability_change(数值), new_mood(新状态), npc_died(boolean, 仅当NPC死亡时为true), log(可选,如果发生重大变化,请记录原因和结果,例如"因收到喜欢的礼物,心情变好")。`; 
                
                let res = !apiKey ? {result: `你${actionType}了${activeNpc}。`, favorability_change: 1, new_mood: "平淡", log: null} : await callAI([{role:"system", content:sys}, {role:"user", content:"执行判定"}]); 
                
                if (res) { 
                    if (res.npc_died) {
                        setWorldData(prev => ({
                            ...prev,
                            npcs: prev.npcs.filter(n => n !== activeNpc)
                        }));
                        setNpcRelationships(prev => {
                            const next = { ...prev };
                            if (next[activeNpc]) next[activeNpc].status = "已死亡";
                            return next;
                        });
                        setStoryLog(p => [...p, {type:'narrative', text: `【系统】${activeNpc} 已死亡。`}]);
                        setActiveNpc(null); // Close chat window
                    } else {
                        setNpcRelationships(p => { 
                            const curr = p[activeNpc]; 
                            // Clamp fav changes
                            const nf = Math.min(100, Math.max(-100, curr.favorability + (res.favorability_change||0))); 
                            return {...p, [activeNpc]: {...curr, favorability: nf, mood: res.new_mood || curr.mood, status: getRelationshipStatus(nf, curr.intent)}}; 
                        }); 
                        setStoryLog(p => [...p, {type:'narrative', text: `【互动：${actionType}】${res.result}`}]); 
                        setNpcChats(p => ({...p, [activeNpc]: [...(p[activeNpc]||[]), {sender:'system', text: `(你${actionType}。${res.result})`}]})); 
                    }

                    if (res.log) { 
                        setEventLog(prev => [{ date: dateStr, content: res.log }, ...prev]); 
                    } 
                } 
                setChatLoading(false); 
            };

            const handleSendChat = async () => { if (!chatInput.trim() || !activeNpc) return; const newLog = [...(npcChats[activeNpc]||[]), {sender:'user', text:chatInput}]; setNpcChats(p => ({...p, [activeNpc]: newLog})); setChatInput(''); setChatLoading(true); const npcD = getNpcData(activeNpc); const sys = `${systemPrompt} \n\n你正在扮演角色：${activeNpc}。所属世界：${worldData.title} (${worldData.description})。**核心指令**：你的所有言行必须完全符合该世界观的设定，**严禁出戏**。玩家：${playerName}(好感:${npcD.favorability}, 意图:${npcD.intent})。规则：如果好感度低，态度必须冷淡或敌对。返回JSON: reply, favorability_change。`; let res = !apiKey ? {reply:"(演示回复)", favorability_change:1} : await callAI([{role:"system", content:sys}, {role:"user", content:`历史:${newLog.slice(-3).map(m=>m.text).join('\n')}`}]); if (res) { setNpcChats(p => ({...p, [activeNpc]: [...newLog, {sender:'npc', text:res.reply, favChange:res.favorability_change}]})); setNpcRelationships(p => { const curr = p[activeNpc]; const nf = Math.min(100, Math.max(-100, curr.favorability + (res.favorability_change||0))); return {...p, [activeNpc]: {...curr, favorability: nf, status: getRelationshipStatus(nf, curr.intent)}}; }); } setChatLoading(false); };
            const handleCustomAction = () => { if (!customAction.trim()) return; setStoryLog(prev => [...prev, { type: 'user', text: customAction }]); generateNextTurn(customAction); setCustomAction(''); };
            const toggleIntent = (npcName) => { setNpcRelationships(prev => { const current = prev[npcName] || { favorability: 0, status: "陌生人", intent: "friendship" }; const newIntent = current.intent === 'romance' ? 'friendship' : 'romance'; return { ...prev, [npcName]: { ...current, intent: newIntent } }; }); };
            const openMap = () => { setShowMap(true); };
            const enterLocation = (loc) => { setCurrentLocation(loc); setShowMap(false); };
            const openNpcChat = (npc) => { setActiveNpc(npc); setShowNpcList(false); setShowMap(false); };
            const closeNpcChat = () => { setActiveNpc(null); };
            
            // --- UPDATED: Save Game with Toast ---
            const handleSaveGame = () => { 
                const save = { id:Date.now(), date: new Date().toLocaleString(), title: worldData.title, playerName, state: { worldData, playerStats, playerName, storyLog, currentChoices, phase, npcChats, npcRelationships, selectedGoal, playerAvatar, npcAvatars, themeConfig, currentLocation, playerAge, playerGender, playerPersonality, playerAppearance, playerTalent, playerBackground, gameDate, eventLog, victoryConditions, playerInventory } }; 
                try { localStorage.setItem('ai_sim_saves', JSON.stringify([save, ...ElseRuntime.saves()].slice(0,10))); } catch (e) { return showToastMsg('存档失败，存储空间不足，请导出当前进度。','error'); } 
                showToastMsg("✅ 存档成功！");
            };
            
            const handleLoadGame = (s) => { if (!ElseRuntime.validSave(s)) return showToastMsg('存档格式不正确', 'error'); const st = s.state; setWorldData(st.worldData); setPlayerStats(st.playerStats); setPlayerName(st.playerName); setStoryLog(st.storyLog); setCurrentChoices(st.currentChoices); setNpcChats(st.npcChats||{}); setNpcRelationships(st.npcRelationships||{}); setSelectedGoal(st.selectedGoal||''); setPlayerAvatar(st.playerAvatar); setNpcAvatars(st.npcAvatars||{}); if(st.themeConfig) setThemeConfig(st.themeConfig); setCurrentLocation(st.currentLocation || (st.worldData.locations ? st.worldData.locations[0] : null)); setPlayerAge(st.playerAge||''); setPlayerGender(st.playerGender||''); setPlayerPersonality(st.playerPersonality||''); setPlayerAppearance(st.playerAppearance||''); setPlayerTalent(st.playerTalent||''); setPlayerBackground(st.playerBackground||''); 
                setGameDate(st.gameDate || { year: 1, month: 1, day: 1, hour: 8 }); setEventLog(st.eventLog || []); setVictoryConditions(st.victoryConditions || {}); setPlayerInventory(st.playerInventory || []);
                setPhase('PLAYING'); setShowLoadMenu(false); 
                showToastMsg("读取存档成功");
            };
            const handleDeleteSave = (id, e) => { e.stopPropagation(); localStorage.setItem('ai_sim_saves', JSON.stringify(ElseRuntime.saves().filter(s=>s.id!==id))); setShowLoadMenu(false); setTimeout(()=>setShowLoadMenu(true),0); };
            
            // --- FIX START: Export Logic ---
            const handleExportSaves = () => {
                const draft = ElseRuntime.read('ai_sim_draft',null);
                const saves = JSON.stringify([...(ElseRuntime.validSave(draft)?[draft]:[]),...ElseRuntime.saves()]);
                if (!saves || saves === '[]') {
                    showToastMsg("暂无存档可导出", "error");
                    return;
                }
                setExportContent(saves);
                setShowExportModal(true);
            };

            const executeDownload = () => {
                const blob = new Blob([exportContent], { type: 'application/octet-stream' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `else_saves_${new Date().toISOString().slice(0,10)}.json`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                showToastMsg("已尝试下载", "success");
            };

            // Removed copyExportToClipboard as requested
            // --- FIX END ---

            const handleImportSaves = (e) => { 
                const file = e.target.files[0]; 
                if (!file) return; 
                const reader = new FileReader(); 
                reader.onload = (event) => { 
                    try { 
                        const imported = JSON.parse(event.target.result); 
                        if (!Array.isArray(imported) || !imported.every(ElseRuntime.validSave)) throw new Error('格式错误'); 
                        localStorage.setItem('ai_sim_saves', JSON.stringify(imported)); 
                        showToastMsg("✅ 导入成功！");
                        setShowLoadMenu(false); 
                        setTimeout(() => setShowLoadMenu(true), 100); 
                    } catch (err) { 
                        alert("导入失败：文件格式不正确"); 
                    } 
                }; 
                reader.readAsText(file); 
            };

            // Styles & Modal Helper (Same)
            const appStyle = { backgroundImage: themeConfig.bgImage ? `url(${themeConfig.bgImage})` : 'none', backgroundSize: 'cover', backgroundPosition: 'center', fontFamily: themeConfig.font === 'serif' ? '"Noto Serif SC", serif' : '"Noto Sans SC", sans-serif', '--accent': themeConfig.primary, '--accent-dim': `${themeConfig.primary}40`, '--accent-glow': `${themeConfig.primary}80`, '--panel-bg': `rgba(255, 255, 255, ${themeConfig.bgOpacity})` };
            
            // --- Renders (Optimized for Mobile) ---
            
            const renderHome = () => (
                <div className={`h-screen-dvh flex flex-col items-center justify-center p-4 relative transition-all duration-700 ${!themeConfig.bgImage && 'bg-animated'}`} style={appStyle}>
                    <div className="absolute inset-0 bg-slate-100/60 pointer-events-none"></div>
                    <div className="absolute top-safe right-4 top-4 flex gap-3 z-20">
                        <button aria-label="界面美化" onClick={()=>setShowThemeModal(true)} className="glass-btn p-3 rounded-full text-slate-900/80 hover:text-slate-900 shadow-lg"><SvgIcon name="Palette"/></button>
                        <button aria-label="模拟器设置" onClick={()=>setShowSettings(true)} className="glass-btn p-3 rounded-full text-slate-900/80 hover:text-slate-900 shadow-lg"><SvgIcon name="Settings"/></button>
                    </div>
                    <div className="text-center w-full max-w-xl z-10 animate-fade-in flex flex-col h-full justify-center">
                        <h1 className="text-4xl md:text-6xl font-bold mb-2 tracking-wider text-slate-900" >Else</h1>
                        <p className="text-slate-500 mb-6 tracking-[0.5em] text-xs uppercase opacity-80">剧情模拟器</p>
                        
                        {!apiKey && <p className="text-sm text-slate-500 mb-3">未连接 API · 示例模式</p>}<div className="glass-panel p-1 rounded-2xl shadow-2xl w-full flex-1 max-h-[60vh] md:h-auto flex flex-col">
                            <div className="bg-slate-100/60 p-4 md:p-6 rounded-xl h-full flex flex-col">
                                <textarea value={promptInput} onChange={(e)=>setPromptInput(e.target.value)} className="w-full flex-1 bg-transparent border-none text-slate-900 text-lg placeholder-gray-500 outline-none resize-none text-center p-2" placeholder="在此输入你想体验的任何人生题材..."></textarea>
                                <div className="h-px w-full bg-gradient-to-r from-transparent via-white/20 to-transparent my-4"></div>
                                <div className="flex flex-col gap-3">
                                    <button onClick={handleGenerateWorld} disabled={loading} className="w-full py-4 rounded-xl font-bold text-slate-900 shadow-lg transition-all flex justify-center items-center gap-2 relative overflow-hidden group" style={{background: `linear-gradient(135deg, ${themeConfig.primary}, ${themeConfig.primary}dd)`}}>
                                        {loading ? <span className="spin w-5 h-5 border-2 border-white/30 border-t-white rounded-full"></span> : <><SvgIcon name="Sparkles"/> 开始新的旅程</>}
                                    </button>
                                    <button onClick={()=>setShowLoadMenu(true)} className="glass-btn w-full py-4 rounded-xl font-bold text-slate-900 flex justify-center items-center gap-2 hover:bg-slate-100/60"><SvgIcon name="FolderOpen"/> 继续旧的回忆</button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            );

            const renderWorldSetup = () => (
                <div className={`h-screen-dvh flex flex-col bg-cover bg-center ${!themeConfig.bgImage && 'bg-slate-50'}`} style={appStyle}>
                    <div className="absolute inset-0 bg-white/95 pointer-events-none backdrop-blur-sm"></div>
                    <div className="w-full h-full glass-panel z-10 flex flex-col overflow-hidden animate-pop-in glass-panel-mobile-full">
                        <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-100/60 shrink-0 pt-safe">
                            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2"><SvgIcon name="Globe" className="text-[var(--accent)]"/> 世界观设定</h2>
                            <button onClick={()=>setPhase('HOME')} className="text-slate-500 hover:text-slate-900"><SvgIcon name="X"/></button>
                        </div>
                        <div className="p-4 overflow-y-auto scroll-touch flex-1 space-y-6 pb-24">
                            <div className="space-y-4">
                                <div><label className="text-slate-500 text-xs uppercase font-bold tracking-wider mb-1 block">世界名称</label><input value={worldData.title} onChange={(e)=>setWorldData(p=>({...p, title:e.target.value}))} className="glass-input w-full rounded-lg p-3 text-slate-900 font-bold text-lg"/></div>
                                <div><label className="text-slate-500 text-xs uppercase font-bold tracking-wider mb-1 block">世界背景</label><textarea value={worldData.description} onChange={(e)=>setWorldData(p=>({...p, description:e.target.value}))} className="glass-input w-full rounded-lg p-3 text-slate-900 h-24 text-sm resize-none"/></div>
                                <div><label className="text-slate-500 text-xs uppercase font-bold tracking-wider mb-1 block">开场剧情</label><textarea value={worldData.intro} onChange={(e)=>setWorldData(p=>({...p, intro:e.target.value}))} className="glass-input w-full rounded-lg p-3 text-slate-900 h-32 text-sm resize-none leading-relaxed"/></div>
                            </div>
                            <div className="space-y-6">
                                <div>
                                    <div className="flex justify-between items-center mb-2"><label className="text-slate-500 text-xs uppercase font-bold tracking-wider">关键地点</label><div className="flex gap-1"><input value={newLocationName} onChange={(e)=>setNewLocationName(e.target.value)} placeholder="新地点..." className="glass-input w-24 px-2 py-1 text-xs rounded text-slate-900"/><button onClick={()=>{if(newLocationName){setWorldData(p=>({...p, locations:[...p.locations, newLocationName]}));setNewLocationName('')}}} className="glass-btn px-2 rounded text-emerald-400"><SvgIcon name="Plus" size={14}/></button></div></div>
                                    <div className="flex flex-wrap gap-2">{(worldData.locations||[]).map((l,i)=>(<div key={i} className="glass-btn px-3 py-1.5 rounded-full text-sm text-slate-900 flex items-center gap-2 group"><SvgIcon name="Pin" size={12} className="text-[var(--accent)]"/> {l}<button onClick={()=>setWorldData(p=>({...p, locations:p.locations.filter(x=>x!==l)}))} className="text-gray-500 hover:text-red-400"><SvgIcon name="X" size={12}/></button></div>))}</div>
                                </div>
                                <div>
                                    {/* CHANGE: Recommended Goals -> Ultimate Goals Title */}
                                    <div className="flex justify-between items-center mb-2"><label className="text-slate-500 text-xs uppercase font-bold tracking-wider">终极目标 (点击选中作为结局)</label><div className="flex gap-1"><input value={newGoalName} onChange={(e)=>setNewGoalName(e.target.value)} onKeyDown={(e)=>{if(e.key==='Enter'&&newGoalName){setWorldData(p=>({...p, goals:[...p.goals, newGoalName]}));setNewGoalName('')}}} placeholder="新目标..." className="glass-input w-24 px-2 py-1 text-xs rounded text-slate-900"/><button onClick={()=>{if(newGoalName){setWorldData(p=>({...p, goals:[...p.goals, newGoalName]}));setNewGoalName('')}}} className="glass-btn px-2 rounded text-emerald-400"><SvgIcon name="Plus" size={14}/></button></div></div>
                                    <div className="flex flex-col gap-2">
                                        {(worldData.goals||[]).map((g,i)=>(
                                            <div key={i} onClick={() => setTempSelectedGoal(g === tempSelectedGoal ? null : g)} className={`glass-btn px-3 py-2 rounded-lg text-sm text-slate-900 flex justify-between items-center cursor-pointer transition border ${g === tempSelectedGoal ? 'border-emerald-500 bg-emerald-500/10' : 'border-transparent'}`}>
                                                <span>{g}</span>
                                                <button onClick={(e)=>{e.stopPropagation(); setWorldData(p=>({...p, goals:p.goals.filter(x=>x!==g)}))}} className="text-gray-500 hover:text-red-400"><SvgIcon name="X" size={12}/></button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-slate-200 flex gap-3 bg-white/80 backdrop-blur-md pb-safe z-20">
                            <button onClick={()=>handleGenerateWorld()} className="glass-btn flex-1 py-3 rounded-xl text-slate-900 flex items-center justify-center gap-2"><SvgIcon name="Refresh"/> 重生</button>
                            <button onClick={confirmWorldSetup} className="flex-[2] py-3 rounded-xl font-bold text-slate-900 shadow-lg flex items-center justify-center gap-2" style={{backgroundColor: themeConfig.primary}}>确认并创建角色 &rarr;</button>
                        </div>
                    </div>
                </div>
            );

            // UPDATED CHAR GEN RENDER (Mobile First Layout)
            const renderCharGen = () => (
                <div className={`h-screen-dvh flex flex-col bg-cover bg-center ${!themeConfig.bgImage && 'bg-slate-50'}`} style={appStyle}>
                    <div className="absolute inset-0 bg-white/95 pointer-events-none backdrop-blur-sm"></div>
                    {showAiGenModal && <Modal title="AI 人设定制" onClose={() => setShowAiGenModal(false)}>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-slate-500 text-xs mb-2">有什么特别的要求吗？</label>
                                <textarea 
                                    className="glass-input w-full rounded-lg p-3 text-slate-900 text-base h-32 resize-none placeholder-gray-600"
                                    placeholder="例如：我想做一个反派、身世要悲惨..."
                                    value={aiGenRequirements}
                                    onChange={(e) => setAiGenRequirements(e.target.value)}
                                />
                            </div>
                            <button 
                                onClick={handleAICharacterGen} 
                                className="w-full py-3 rounded-xl font-bold text-slate-900 transition hover:brightness-110" 
                                style={{backgroundColor: themeConfig.primary}}
                            >
                                开始生成
                            </button>
                        </div>
                    </Modal>}
                    
                    <div className="w-full h-full glass-panel z-10 flex flex-col overflow-hidden animate-pop-in glass-panel-mobile-full">
                        <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-100/60 shrink-0 pt-safe">
                             <button onClick={()=>setPhase('WORLD_SETUP')} className="text-slate-900/50 hover:text-slate-900 flex items-center gap-1 transition text-sm"><SvgIcon name="ArrowLeft" size={16}/> 返回</button>
                             <h2 className="text-lg font-bold text-slate-900">角色创建</h2>
                             <div className="w-8"></div>
                        </div>

                        {/* Mobile Scrollable Content */}
                        <div className="flex-1 overflow-y-auto scroll-touch p-4 pb-32">
                            {/* Avatar Section */}
                            <div className="flex flex-col items-center mb-6">
                                <Avatar 
                                    name={playerName} 
                                    url={playerAvatar} 
                                    size="w-24 h-24" 
                                    onClick={() => openAvatarEditor('player')} 
                                    canEdit={true} 
                                    className="mb-4 shadow-2xl ring-4 ring-white/10" 
                                />
                                <button onClick={() => setShowAiGenModal(true)} disabled={loading} className="glass-btn px-6 py-2 rounded-full text-xs text-emerald-400 flex items-center justify-center gap-2 font-bold border-emerald-500/30">
                                    {loading ? <span className="spin w-3 h-3 border-2 border-emerald-400/30 border-t-emerald-400 rounded-full"></span> : <><SvgIcon name="Sparkles" size={14}/> AI 一键生成</>}
                                </button>
                            </div>

                            {/* Basic Info Grid */}
                            <div className="grid grid-cols-1 gap-4 mb-6">
                                <div>
                                    <label className="text-slate-500 text-[10px] uppercase font-bold tracking-wider mb-1 block">姓名</label>
                                    <input type="text" value={playerName} onChange={(e)=>setPlayerName(e.target.value)} className="glass-input w-full rounded-lg p-3 text-slate-900" placeholder="Name..."/>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div><label className="text-slate-500 text-[10px] uppercase font-bold tracking-wider mb-1 block">年龄</label><input type="text" value={playerAge} onChange={(e)=>setPlayerAge(e.target.value)} className="glass-input w-full rounded-lg p-3 text-slate-900" placeholder="18"/></div>
                                    <div><label className="text-slate-500 text-[10px] uppercase font-bold tracking-wider mb-1 block">性别</label><input type="text" value={playerGender} onChange={(e)=>setPlayerGender(e.target.value)} className="glass-input w-full rounded-lg p-3 text-slate-900" placeholder="未知"/></div>
                                </div>
                                <div className="relative">
                                    <label className="text-slate-500 text-[10px] uppercase font-bold tracking-wider mb-1 block flex justify-between"><span>性格</span><button onClick={()=>handleRandomizeField('personality')}><SvgIcon name="Dice" size={12}/></button></label>
                                    <input type="text" value={playerPersonality} onChange={(e)=>setPlayerPersonality(e.target.value)} className="glass-input w-full rounded-lg p-3 text-slate-900" placeholder="如：冷静"/>
                                </div>
                                <div className="relative">
                                    <label className="text-slate-500 text-[10px] uppercase font-bold tracking-wider mb-1 block flex justify-between"><span>天赋</span><button onClick={()=>handleRandomizeField('talent')}><SvgIcon name="Dice" size={12}/></button></label>
                                    <input type="text" value={playerTalent} onChange={(e)=>setPlayerTalent(e.target.value)} className="glass-input w-full rounded-lg p-3 text-slate-900" placeholder="如：剑道"/>
                                </div>
                            </div>

                            {/* Goal & Details & Victory Conditions */}
                            <div className="space-y-6">
                                <div className="bg-slate-100/60 p-4 rounded-xl border border-slate-200">
                                    
                                    {/* NEW: Victory Conditions UI (Replaced Goal Section) */}
                                    <div className="">
                                        <label className="text-slate-500 text-xs uppercase font-bold tracking-wider flex items-center justify-between mb-2">
                                            <span><SvgIcon name="Target" size={14} className="text-[var(--accent)] mr-2"/> 达成条件 (属性/事件)</span>
                                            <span className="text-[10px] opacity-50">例: 威望100 或 攻略摄政王</span>
                                        </label>
                                        <div className="flex flex-wrap gap-2 mb-2">
                                            {Object.entries(victoryConditions).map(([k, v]) => (
                                                <div key={k} className="bg-emerald-500/20 border border-emerald-500/30 text-emerald-200 px-3 py-1 rounded-full text-xs flex items-center gap-2">
                                                    <span>{k}: {v}</span>
                                                    <button onClick={() => handleDeleteCondition(k)} className="hover:text-slate-900"><SvgIcon name="X" size={10}/></button>
                                                </div>
                                            ))}
                                            {Object.keys(victoryConditions).length === 0 && <span className="text-gray-500 text-xs italic py-1">暂无具体条件，请添加或使用AI生成</span>}
                                        </div>
                                        <div className="flex gap-2">
                                            <input value={newConditionKey} onChange={(e)=>setNewConditionKey(e.target.value)} placeholder="条件 (如: 武力)" className="glass-input flex-1 px-3 py-1.5 rounded-lg text-xs text-slate-900"/>
                                            <input value={newConditionValue} onChange={(e)=>setNewConditionValue(e.target.value)} placeholder="数值/内容" className="glass-input w-24 px-3 py-1.5 rounded-lg text-xs text-slate-900"/>
                                            <button onClick={handleAddCondition} className="glass-btn px-3 rounded-lg text-emerald-400"><SvgIcon name="Plus" size={16}/></button>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <div>
                                        <label className="text-slate-500 text-xs uppercase font-bold tracking-wider mb-1 block">身世背景</label>
                                        <textarea value={playerBackground} onChange={(e)=>setPlayerBackground(e.target.value)} className="glass-input w-full rounded-xl p-3 text-slate-900 h-24 resize-none leading-relaxed" placeholder="你出生在..."></textarea>
                                    </div>
                                    <div className="pt-2 border-t border-slate-200">
                                        <div className="flex justify-between items-center mb-2"><label className="text-slate-500 text-xs uppercase font-bold tracking-wider">初始属性 (点击修改)</label><button onClick={rerollStats} className="text-emerald-400 text-xs flex items-center gap-1"><SvgIcon name="Refresh" size={12}/> 重置</button></div>
                                        <div className="grid grid-cols-2 gap-2">
                                            {Object.entries(playerStats).map(([k,v])=>(
                                                <div key={k} className="glass-input p-2 rounded-lg flex items-center justify-between group relative">
                                                    <span className="text-slate-500 text-xs uppercase tracking-wider font-bold">{k}</span>
                                                    <input 
                                                        type="number" 
                                                        value={v} 
                                                        onChange={(e)=>handleStatChange(k, e.target.value)}
                                                        className="bg-transparent text-right text-slate-900 font-bold w-16 outline-none focus:text-emerald-400"
                                                    />
                                                    <button onClick={()=>handleDeleteStat(k)} className="absolute -top-1 -right-1 bg-red-500/80 text-slate-900 rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition"><SvgIcon name="X" size={10}/></button>
                                                </div>
                                            ))}
                                        </div>
                                        <div className="mt-3 flex gap-2">
                                            <input value={newStatName} onChange={(e)=>setNewStatName(e.target.value)} placeholder="新属性名" className="glass-input flex-1 px-3 py-2 rounded-lg text-xs text-slate-900"/>
                                            <input type="number" value={newStatValue} onChange={(e)=>setNewStatValue(e.target.value)} placeholder="值" className="glass-input w-20 px-3 py-2 rounded-lg text-xs text-slate-900"/>
                                            <button onClick={handleAddStat} className="glass-btn px-3 rounded-lg text-emerald-400"><SvgIcon name="Plus" size={16}/></button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Sticky Footer */}
                        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-slate-200 bg-slate-900/25 backdrop-blur-md pb-safe z-20">
                            <button onClick={startGame} disabled={!playerName.trim()} className="w-full py-4 rounded-xl font-bold text-slate-900 shadow-lg transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2" style={{backgroundColor: themeConfig.primary}}>开启人生 <SvgIcon name="Feather" size={16}/></button>
                        </div>
                    </div>
                </div>
            );

            // UPDATED PLAY RENDER
            const renderPlay = () => ( 
                <div className={`h-screen-dvh flex flex-col relative bg-cover bg-center ${!themeConfig.bgImage && 'bg-slate-50'}`} style={appStyle}> 
                    <div className="absolute inset-0 bg-slate-100 pointer-events-none"></div> 
                    
                    {/* Top Bar - Compact */}
                    <div className="glass-panel border-x-0 border-t-0 z-20 flex flex-col relative pt-safe bg-white/80 backdrop-blur-md">
                        <div className="flex justify-between items-center px-4 pt-2">
                            <div className="text-xs font-mono text-emerald-400">{formatDate(gameDate)}</div>
                            <div className="flex gap-2"> 
                                <button onClick={()=>setShowEventLog(true)} className="glass-btn p-1.5 rounded-lg text-amber-400 text-[10px] flex items-center gap-1"><SvgIcon name="Scroll" size={14}/> 编年史</button>
                                <button aria-label="地图" onClick={()=>openMap()} className="glass-btn p-1.5 rounded-lg text-slate-600"><SvgIcon name="Map" size={16}/></button> 
                                <button aria-label="角色列表" onClick={()=>setShowNpcList(true)} className="glass-btn p-1.5 rounded-lg text-slate-600"><SvgIcon name="Message" size={16}/></button>
                                {/* NEW: Inventory Button */}
                                <button aria-label="背包" onClick={()=>setShowInventory(true)} className="glass-btn p-1.5 rounded-lg text-blue-300 relative">
                                    <SvgIcon name="Backpack" size={16}/>
                                    {playerInventory.length > 0 && <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full"></span>}
                                </button>
                                <button aria-label="保存进度" onClick={handleSaveGame} className="glass-btn p-1.5 rounded-lg text-emerald-400"><SvgIcon name="Save" size={16}/></button> 
                            </div> 
                        </div>
                        <div className="flex items-center gap-3 p-3 pt-1"> 
                            <button aria-label="返回模拟器首页" onClick={()=>setShowExitConfirm(true)} className="text-slate-500 hover:text-slate-900"><SvgIcon name="ArrowLeft"/></button> 
                            <Avatar name={playerName} url={playerAvatar} size="w-8 h-8" ringColor="ring-1 ring-white/20" /> 
                            <div className="flex flex-col">
                                <span className="font-bold text-slate-900 text-sm leading-none">{playerName}</span>
                                <span className="text-[10px] text-slate-500 truncate max-w-[100px] mt-1">{currentLocation}</span>
                            </div>
                        </div>
                        {/* Stats Scroller */}
                        <div className="flex gap-4 overflow-x-auto scrollbar-hide px-4 pb-2"> 
                            {Object.entries(playerStats).map(([k,v])=>( <div key={k} className="flex flex-col items-center min-w-[40px]"> <span className="text-[9px] uppercase text-gray-500 font-bold">{k}</span> <span className="font-mono text-slate-900 font-bold text-xs">{v}</span> </div> ))} 
                        </div> 
                    </div> 

                    {/* Main Story Log */}
                    <div className="flex-1 overflow-hidden relative flex flex-col"> 
                        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-6 relative z-0 scroll-touch pb-4"> 
                            {storyLog.map((log, i)=>( <div key={i} className={`flex ${log.type==='user'?'justify-end':'justify-start'} animate-fade-in`}> {log.type!=='user' && <div className="w-8 flex-shrink-0 mr-2"></div>} <div className={`max-w-[85%] p-4 rounded-2xl text-base leading-relaxed shadow-lg backdrop-blur-md border ${ log.type==='user' ? 'text-slate-900 rounded-tr-sm border-slate-200' : 'text-gray-100 rounded-tl-sm border-slate-200 glass-panel' }`} style={log.type==='user'?{background: `linear-gradient(135deg, ${themeConfig.primary}aa, ${themeConfig.primary}66)`}:{}}> <div style={{whiteSpace:'pre-wrap'}}>{log.text}</div> </div> {log.type==='user' && <Avatar name={playerName} url={playerAvatar} size="w-8 h-8 ml-2 mt-auto" />} </div> ))} {loading && <div className="flex justify-start animate-fade-in"><div className="ml-10 glass-panel px-4 py-3 rounded-full flex gap-1.5"><span className="w-1.5 h-1.5 bg-white rounded-full animate-bounce"></span><span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce delay-75"></span><span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce delay-150"></span></div></div>} 
                        </div> 
                    </div> 

                    {/* Bottom Interactions - Fixed */}
                    <div className="glass-panel border-x-0 border-b-0 p-3 z-20 backdrop-blur-xl pb-safe"> 
                        <div className="max-w-4xl mx-auto space-y-3"> 
                            <div className="flex gap-2 overflow-x-auto scrollbar-hide py-1"> 
                                {currentChoices.length>0 ? currentChoices.map((c,i)=>( <button key={i} onClick={()=>handleChoice(c)} disabled={loading} className="whitespace-nowrap flex-shrink-0 px-4 py-2 rounded-full border border-slate-200 bg-slate-100/60 hover:bg-slate-100 text-sm text-slate-900 active:scale-95 transition-all"> {c.text.length > 15 ? c.text.substring(0,15)+'...' : c.text} </button> )) : (!loading && <div className="text-center text-gray-500 w-full text-xs">剧情暂告一段落</div>)} 
                            </div> 
                            <div className="flex gap-2"> 
                                <button onClick={handleRegenerate} disabled={loading||storyLog.length===0} className="p-3 rounded-xl bg-amber-500/20 border border-amber-500/50 text-amber-400 hover:bg-amber-500/30 active:bg-amber-500/40 transition disabled:opacity-30 disabled:cursor-not-allowed flex-shrink-0" title="重新生成">
                                    {loading ? <span className="spin block w-5 h-5 border-2 border-white/30 border-t-white rounded-full"></span> : <SvgIcon name="Refresh" size={20}/>}
                                </button>
                                <div className="relative flex-1 flex gap-2">
                                    <input value={customAction} onChange={(e)=>setCustomAction(e.target.value)} onKeyDown={(e)=>e.key==='Enter'&&handleCustomAction()} placeholder="输入你想做的..." className="glass-input w-full rounded-xl px-4 py-3 text-slate-900 outline-none placeholder-gray-500" disabled={loading}/> 
                                    <button onClick={handleCustomAction} disabled={loading||!customAction.trim()} className="absolute right-1 top-1 bottom-1 p-2 rounded-lg font-bold text-slate-900 transition active:scale-90 shadow-lg disabled:opacity-50 flex items-center justify-center aspect-square" style={{backgroundColor: themeConfig.primary}}><SvgIcon name="Send" size={18}/></button> 
                                </div>
                            </div> 
                        </div> 
                    </div> 
                </div> 
            );

            // Re-use logic for handleChoice (was missing in previous snippets but implied)
            const handleChoice = (c) => {
                setStoryLog(prev => [...prev, { type: 'user', text: c.text }]);
                generateNextTurn(c.action);
            };

            return (
                <>
                    {error && <div role="alert" className="else-error"><span>{error}</span><button aria-label="关闭错误提示" onClick={()=>setError('')}>×</button></div>}
                    {phase==='HOME' && renderHome()}
                    {phase==='WORLD_SETUP' && renderWorldSetup()}
                    {phase==='CHAR_GEN' && renderCharGen()}
                    {phase==='PLAYING' && renderPlay()}
                    
                    {/* NEW: Global Toast Notification (Fixed at top) */}
                    <div className={`fixed top-6 left-1/2 transform -translate-x-1/2 z-[200] transition-all duration-300 pointer-events-none ${toast.show ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4'}`}>
                        <div className="glass-panel px-6 py-3 rounded-full flex items-center gap-2 shadow-2xl border border-slate-200 bg-white/95 backdrop-blur-xl">
                            <SvgIcon name={toast.type === 'error' ? 'Warning' : 'Check'} size={20} className={toast.type === 'error' ? 'text-red-400' : 'text-emerald-400'} />
                            <span className="font-bold text-slate-900 text-sm tracking-wide">{toast.message}</span>
                        </div>
                    </div>

                    {/* Settings Modal */}
                    {showSettings && <Modal title={<><SvgIcon name="Settings" /> 设置</>} onClose={()=>setShowSettings(false)}> <div className="space-y-4"> <div className="space-y-1"><button onClick={()=>{localStorage.removeItem('ai_sim_api_override');localStorage.removeItem('ai_sim_key');if(window.parent!==window)window.parent.postMessage({type:'else:ready'},location.origin);showToastMsg('已使用小手机 API 设置')}} className="glass-btn w-full p-3 rounded-xl mb-3">使用小手机 API 设置</button><label className="text-xs text-slate-500 uppercase font-bold">API 地址</label><input type="text" value={baseUrl} onChange={(e)=>setBaseUrl(e.target.value)} className="glass-input w-full p-3 rounded-lg text-slate-900"/></div> <div className="space-y-1"><label className="text-xs text-slate-500 uppercase font-bold">API Key</label><input type="password" value={apiKey} onChange={(e)=>setApiKey(e.target.value)} className="glass-input w-full p-3 rounded-lg text-slate-900"/></div> <div className="space-y-1"><label className="text-xs text-slate-500 uppercase font-bold">模型名称</label><div className="flex gap-2"><input type="text" value={model} onChange={(e)=>setModel(e.target.value)} className="glass-input flex-1 p-3 rounded-lg text-slate-900"/><button onClick={fetchModels} disabled={fetchingModels} className="glass-btn p-3 rounded-lg text-slate-900">{fetchingModels?<span className="spin block w-4 h-4 border-2 border-white/30 border-t-white rounded-full"></span>:<SvgIcon name="Refresh" size={18}/>}</button></div>{modelList.length>0&&<select onChange={(e)=>e.target.value&&setModel(e.target.value)} className="glass-input w-full mt-2 p-3 rounded-lg text-slate-900 bg-slate-50"><option>-- 选择模型 --</option>{modelList.map(m=><option key={m.id} value={m.id}>{m.id}</option>)}</select>}</div> <div className="space-y-1"><label className="text-xs text-slate-500 uppercase font-bold">AI 设定 (System Prompt)</label><textarea value={systemPrompt} onChange={(e)=>setSystemPrompt(e.target.value)} className="glass-input w-full p-3 rounded-lg text-slate-900 text-xs h-32 resize-none" placeholder="自定义 AI 的行为逻辑..."></textarea></div> <div className="pt-2 flex gap-2"><button onClick={saveSettings} className="flex-1 py-3 rounded-xl font-bold text-slate-900" style={{backgroundColor:themeConfig.primary}}>保存</button></div> </div> </Modal>}
                    
                    {/* Theme Modal */}
                    {showThemeModal && <Modal title={<><SvgIcon name="Palette"/> 界面美化</>} onClose={()=>setShowThemeModal(false)}> <div className="space-y-6"> <div className="space-y-2"><label className="text-xs text-slate-500 uppercase font-bold">主题色调</label><div className="flex flex-wrap gap-4">{Object.entries(ThemeColors).map(([name,color])=><button key={name} onClick={()=>setThemeConfig(p=>({...p,primary:color}))} className={`w-10 h-10 rounded-full border-2 transition-transform active:scale-95 ${themeConfig.primary===color?'border-white shadow-[0_0_10px_currentColor]':'border-transparent'}`} style={{backgroundColor:color,color:color}} title={name}></button>)}</div></div> <div className="space-y-2"><label className="text-xs text-slate-500 uppercase font-bold">背景设置</label><button onClick={()=>{setShowThemeModal(false);openAvatarEditor('bg')}} className="glass-btn w-full py-3 rounded-xl text-slate-900 flex justify-center gap-2 mb-2"><SvgIcon name="FolderOpen" size={16}/> {themeConfig.bgImage?'更换背景图片':'设置背景图片'}</button><div className="flex items-center justify-between text-xs text-slate-500"><span>面板不透明度</span><span>{Math.round(themeConfig.bgOpacity*100)}%</span></div><input type="range" min="0.2" max="1" step="0.05" value={themeConfig.bgOpacity} onChange={(e)=>setThemeConfig(p=>({...p,bgOpacity:parseFloat(e.target.value)}))} className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-white"/></div> <div className="space-y-2"><label className="text-xs text-slate-500 uppercase font-bold">字体风格</label><div className="flex bg-slate-100/60 rounded-lg p-1"><button onClick={()=>setThemeConfig(p=>({...p,font:'serif'}))} className={`flex-1 py-2 rounded-md text-xs transition ${themeConfig.font==='serif'?'bg-slate-100 text-slate-900':'text-gray-500'}`}>宋体 (Serif)</button><button onClick={()=>setThemeConfig(p=>({...p,font:'sans'}))} className={`flex-1 py-2 rounded-md text-xs transition ${themeConfig.font==='sans'?'bg-slate-100 text-slate-900':'text-gray-500'}`}>黑体 (Sans)</button></div></div> </div> </Modal>}
                    
                    {/* Avatar Editor Modal */}
                    {showAvatarEditor && <Modal title={<><SvgIcon name="Camera"/> {editingTarget==='bg'?'背景图片':`设置头像`}</>} onClose={()=>setShowAvatarEditor(false)}> <div className="space-y-6"> <label className="block glass-btn py-8 rounded-xl cursor-pointer border-dashed border-2 border-slate-200 hover:border-slate-2000 text-center active:scale-95 transition"><div className="flex flex-col items-center gap-2 text-slate-600"><SvgIcon name="FolderOpen" size={32} className="opacity-50"/><span>点击上传本地图片</span></div><input type="file" accept="image/*" onChange={(e)=>handleFileUpload(e)} className="hidden"/></label> <div className="flex items-center gap-4 text-xs text-gray-500"><div className="h-px bg-slate-100 flex-1"></div>OR<div className="h-px bg-slate-100 flex-1"></div></div> <div className="flex gap-2"><input type="text" id="urlInput" placeholder="输入图片 URL..." className="glass-input flex-1 p-3 rounded-lg text-slate-900 outline-none"/><button onClick={()=>handleUrlSubmit(document.getElementById('urlInput').value)} className="glass-btn px-4 rounded-lg text-slate-900"><SvgIcon name="Send"/></button></div> {editingTarget==='bg' && <button onClick={()=>{setThemeConfig(p=>({...p,bgImage:''}));setShowAvatarEditor(false)}} className="w-full text-xs text-red-400 hover:text-red-300 py-3 mt-2">移除当前背景</button>} </div> </Modal>}
                    
                    {/* NPC Editor Modal - UPDATED WITH AI & DETAILS */}
                    {showNpcEditor && <Modal title="编辑 NPC" onClose={()=>setShowNpcEditor(false)}> 
                        <div className="space-y-4"> 
                            <div className="flex justify-center mb-4"> 
                                <Avatar name={editingTarget} url={npcAvatars[editingTarget]} size="w-24 h-24" onClick={()=>{setShowNpcEditor(false);openAvatarEditor(editingTarget);}} canEdit={true} /> 
                            </div> 
                            
                            <button onClick={handleAiRefineNpc} disabled={npcGenLoading} className="w-full py-2 rounded-lg bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 flex items-center justify-center gap-2 text-xs font-bold hover:bg-indigo-500/30 transition">
                                {npcGenLoading ? <span className="spin block w-3 h-3 border-2 border-indigo-400/30 border-t-indigo-400 rounded-full"></span> : <><SvgIcon name="Sparkles" size={14}/> AI 一键完善人设</>}
                            </button>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <label className="text-xs text-slate-500 font-bold">姓名</label>
                                    <input value={editingNpcData.name} onChange={(e)=>setEditingNpcData(p=>({...p,name:e.target.value}))} className="glass-input w-full p-3 rounded-lg text-slate-900"/>
                                </div> 
                                <div className="space-y-1">
                                    <label className="text-xs text-slate-500 font-bold">性格</label>
                                    <input value={editingNpcData.personality} onChange={(e)=>setEditingNpcData(p=>({...p,personality:e.target.value}))} className="glass-input w-full p-3 rounded-lg text-slate-900"/>
                                </div> 
                            </div>
                            
                            <div className="space-y-1">
                                <label className="text-xs text-slate-500 font-bold">外貌描写</label>
                                <textarea 
                                    value={editingNpcData.appearance} 
                                    onChange={(e)=>setEditingNpcData(p=>({...p, appearance:e.target.value}))} 
                                    className="glass-input w-full p-3 rounded-lg text-slate-900 text-sm h-20 resize-none"
                                    placeholder="如：面如冠玉，目若朗星..."
                                />
                            </div>

                            <div className="space-y-1">
                                <label className="text-xs text-slate-500 font-bold">背景故事</label>
                                <textarea 
                                    value={editingNpcData.background} 
                                    onChange={(e)=>setEditingNpcData(p=>({...p, background:e.target.value}))} 
                                    className="glass-input w-full p-3 rounded-lg text-slate-900 text-sm h-24 resize-none leading-relaxed"
                                    placeholder="如：本是前朝太子..."
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <label className="text-xs text-slate-500 font-bold">当前状态</label>
                                    <input value={editingNpcData.status} onChange={(e)=>setEditingNpcData(p=>({...p,status:e.target.value}))} className="glass-input w-full p-3 rounded-lg text-slate-900"/>
                                </div> 
                                <div className="space-y-1">
                                    <label className="text-xs text-slate-500 font-bold">所在位置</label>
                                    <select value={editingNpcData.location} onChange={(e)=>setEditingNpcData(p=>({...p,location:e.target.value}))} className="glass-input w-full p-3 rounded-lg text-slate-900 bg-slate-50">{(worldData.locations||[]).map(l=><option key={l} value={l} className="bg-slate-50">{l}</option>)}</select>
                                </div> 
                            </div>

                            {/* NPC Stats Section */}
                            <div className="pt-2 border-t border-slate-200 mt-2">
                                <label className="text-xs text-slate-500 font-bold mb-2 block">属性面板 (0-100)</label>
                                <div className="grid grid-cols-2 gap-2 mb-2">
                                    {Object.entries(editingNpcData.stats || {}).map(([k,v])=>(
                                        <div key={k} className="glass-input p-2 rounded-lg flex items-center justify-between group relative">
                                            <span className="text-slate-500 text-xs uppercase tracking-wider font-bold truncate max-w-[60px]" title={k}>{k}</span>
                                            <input 
                                                type="number" 
                                                value={v} 
                                                onChange={(e)=>handleNpcStatChange(k, e.target.value)}
                                                className="bg-transparent text-right text-slate-900 font-bold w-16 outline-none focus:text-emerald-400 text-sm"
                                            />
                                            <button onClick={()=>handleNpcDeleteStat(k)} className="absolute -top-1 -right-1 bg-red-500/80 text-slate-900 rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition"><SvgIcon name="X" size={10}/></button>
                                        </div>
                                    ))}
                                </div>
                                <div className="flex gap-2">
                                    <input value={npcNewStatName} onChange={(e)=>setNpcNewStatName(e.target.value)} placeholder="新属性" className="glass-input flex-1 px-3 py-2 rounded-lg text-xs text-slate-900"/>
                                    <input type="number" value={npcNewStatValue} onChange={(e)=>setNpcNewStatValue(e.target.value)} placeholder="值" className="glass-input w-16 px-3 py-2 rounded-lg text-xs text-slate-900"/>
                                    <button onClick={handleNpcAddStat} className="glass-btn px-3 rounded-lg text-emerald-400"><SvgIcon name="Plus" size={16}/></button>
                                </div>
                            </div>

                            <button onClick={saveNpcEditor} className="w-full py-3 rounded-xl font-bold text-slate-900 mt-4" style={{backgroundColor:themeConfig.primary}}>保存修改</button> 
                        </div> 
                    </Modal>}
                    
                    {/* Exit Confirm Modal */}
                    {showExitConfirm && <Modal title="确认退出" onClose={()=>setShowExitConfirm(false)}> <div className="text-center py-4"><div className="w-16 h-16 bg-yellow-500/20 rounded-full flex items-center justify-center mx-auto mb-4 text-yellow-500"><SvgIcon name="Warning" size={32}/></div><h3 className="text-xl font-bold text-slate-900 mb-2">确定要返回主菜单吗？</h3><p className="text-slate-500 text-sm mb-6">未保存的进度将会丢失。</p><div className="flex gap-3"><button onClick={()=>{setPhase('HOME');setStoryLog([]);setPlayerName('');setWorldData(null);setShowExitConfirm(false)}} className="flex-1 bg-red-500/80 hover:bg-red-600 text-slate-900 py-3 rounded-xl transition">确认退出</button><button onClick={()=>setShowExitConfirm(false)} className="flex-1 glass-btn text-slate-900 py-3 rounded-xl">取消</button></div></div> </Modal>}
                    
                    {/* Map Modal - Full Screen on Mobile */}
                    {showMap && <Modal title={<><SvgIcon name="Map"/> 世界地图</>} onClose={()=>setShowMap(false)} type="full"> 
                        <div className="flex-1 overflow-y-auto pb-safe">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-4"> 
                                {(worldData.locations || []).map((loc, i) => { 
                                    const presentNpcs = worldData.npcs.filter(npc => getNpcData(npc).location === loc); 
                                    const isCurrent = currentLocation === loc; 
                                    return ( 
                                        <div key={i} onClick={() => enterLocation(loc)} className={`p-4 rounded-xl border cursor-pointer transition flex flex-col justify-between h-32 relative overflow-hidden group active:scale-95 ${isCurrent ? 'bg-[var(--accent)] border-transparent text-slate-900' : 'glass-btn'}`} style={isCurrent ? {backgroundColor: themeConfig.primary} : {}}> 
                                            <div className="font-bold text-lg z-10 relative">{loc}</div> 
                                            <div className="flex -space-x-2 z-10 relative mt-2 flex-wrap"> 
                                                {presentNpcs.map((npc, idx) => ( 
                                                    <div key={idx} onClick={(e)=>{e.stopPropagation(); openNpcChat(npc);}} className="w-8 h-8 rounded-full border-2 border-gray-800 bg-slate-200 overflow-hidden cursor-pointer hover:scale-110 hover:z-20 transition z-20" title={`${npc} (${getNpcData(npc).status})`}> 
                                                        {npcAvatars[npc] ? <img src={npcAvatars[npc]} className="w-full h-full object-cover"/> : <span className="flex items-center justify-center h-full w-full text-xs text-slate-900">{npc[0]}</span>} 
                                                    </div> 
                                                ))} 
                                                {presentNpcs.length === 0 && <span className="text-xs opacity-50 italic mt-auto">暂无故人</span>} 
                                            </div> 
                                            <div className="absolute -bottom-4 -right-4 opacity-10 group-hover:opacity-20 transition transform group-hover:scale-110"><SvgIcon name="Map" size={80} /></div> 
                                            {isCurrent && <div className="absolute top-2 right-2 text-xs bg-slate-200 px-2 py-0.5 rounded-full">当前位置</div>} 
                                        </div> 
                                    ) 
                                })} 
                            </div>
                            
                            {/* World Expansion Section */}
                            <div className="mt-6 pt-6 border-t border-slate-200">
                                <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
                                    <SvgIcon name="Sparkles" size={16} className="text-amber-400"/> 
                                    世界扩张 (创造新内容)
                                </h3>
                                
                                <div className="space-y-4">
                                    {/* Add Location */}
                                    <div className="glass-panel p-3 rounded-xl bg-slate-100/60">
                                        <label className="text-xs text-slate-500 mb-2 block">新增地点</label>
                                        <div className="flex gap-2">
                                            <input 
                                                value={mapInputLocation} 
                                                onChange={(e)=>setMapInputLocation(e.target.value)} 
                                                placeholder="输入地点名称..." 
                                                className="glass-input flex-1 px-3 py-2 rounded-lg text-sm text-slate-900"
                                            />
                                            <button onClick={handleManualAddLocation} disabled={!mapInputLocation.trim()} className="glass-btn px-3 rounded-lg text-emerald-400 disabled:opacity-50"><SvgIcon name="Plus"/></button>
                                            <button onClick={handleAiAddLocation} disabled={isGeneratingMap} className="glass-btn px-3 rounded-lg text-amber-400 disabled:opacity-50 relative">
                                                {isGeneratingMap ? <span className="spin block w-4 h-4 border-2 border-amber-400/30 border-t-amber-400 rounded-full"></span> : <SvgIcon name="Sparkles"/>}
                                            </button>
                                        </div>
                                    </div>

                                    {/* Add NPC */}
                                    <div className="glass-panel p-3 rounded-xl bg-slate-100/60">
                                        <label className="text-xs text-slate-500 mb-2 block">新增 NPC</label>
                                        <div className="flex gap-2">
                                            <input 
                                                value={mapInputNpc} 
                                                onChange={(e)=>setMapInputNpc(e.target.value)} 
                                                placeholder="输入 NPC 姓名..." 
                                                className="glass-input flex-1 px-3 py-2 rounded-lg text-sm text-slate-900"
                                            />
                                            <button onClick={handleManualAddNpc} disabled={!mapInputNpc.trim()} className="glass-btn px-3 rounded-lg text-emerald-400 disabled:opacity-50"><SvgIcon name="Plus"/></button>
                                            <button onClick={handleAiAddNpc} disabled={isGeneratingMap} className="glass-btn px-3 rounded-lg text-amber-400 disabled:opacity-50 relative">
                                                {isGeneratingMap ? <span className="spin block w-4 h-4 border-2 border-amber-400/30 border-t-amber-400 rounded-full"></span> : <SvgIcon name="Sparkles"/>}
                                            </button>
                                        </div>
                                        <p className="text-[10px] text-gray-500 mt-2 italic">* AI 生成的内容将基于当前剧情走向进行推演</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </Modal>}
                    
                    {/* Load Menu Modal */}
                    {showLoadMenu && <Modal title={<><SvgIcon name="FolderOpen"/> 读取存档</>} onClose={()=>setShowLoadMenu(false)}>
                        <div className="space-y-4">
                            <div className="flex gap-2 pb-2 border-b border-slate-200">
                                <button onClick={handleExportSaves} className="flex-1 glass-btn py-3 rounded-xl text-xs text-slate-900 flex justify-center items-center gap-1 active:bg-slate-100"><SvgIcon name="Download" size={16}/> 导出存档</button>
                                <label className="flex-1 glass-btn py-3 rounded-xl text-xs text-slate-900 flex justify-center items-center gap-1 active:bg-slate-100 cursor-pointer">
                                    <SvgIcon name="Upload" size={16}/> 导入存档
                                    <input type="file" accept=".json" onChange={handleImportSaves} className="hidden" ref={fileInputRef}/>
                                </label>
                            </div>
                            <div className="space-y-3">
                                {ElseRuntime.validSave(ElseRuntime.read('ai_sim_draft',null)) && <button onClick={()=>handleLoadGame(ElseRuntime.read('ai_sim_draft',null))} className="glass-btn p-4 rounded-xl text-left w-full"><strong className="block text-base">继续上次进度</strong><span className="text-xs text-slate-500">{ElseRuntime.read('ai_sim_draft',{}).title} · 自动保存</span></button>}
                                {ElseRuntime.saves().length === 0 ? <p className="text-gray-500 text-center py-4">暂无存档记录</p> : 
                                    ElseRuntime.saves().map(save => (
                                        <div key={save.id} onClick={() => handleLoadGame(save)} className="bg-slate-50 p-4 rounded-xl cursor-pointer border border-gray-700 hover:border-emerald-500 text-slate-900 flex justify-between items-center group active:scale-[0.98] transition">
                                            <div>
                                                <div className="font-bold text-base" style={{color: themeConfig.primary}}>{save.title}</div>
                                                <div className="text-xs text-slate-500 mt-1">{save.playerName} - {save.date}</div>
                                            </div>
                                            <button onClick={(e) => handleDeleteSave(save.id, e)} className="p-3 text-gray-600 hover:text-red-500 transition"><SvgIcon name="Trash" size={18}/></button>
                                        </div>
                                    ))
                                }
                            </div>
                        </div>
                    </Modal>}

                    {/* NEW Export Modal */}
                    {showExportModal && <Modal title={<><SvgIcon name="Download"/> 导出数据</>} onClose={()=>setShowExportModal(false)}>
                        <div className="space-y-6 py-2">
                            <div className="text-center space-y-2">
                                <div className="w-16 h-16 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto text-emerald-400 mb-4">
                                    <SvgIcon name="Download" size={32}/>
                                </div>
                                <p className="text-base text-slate-900 font-bold">准备导出存档</p>
                                <p className="text-xs text-slate-500">将当前的进度保存为 JSON 文件到您的设备中。</p>
                            </div>
                            
                            <button onClick={executeDownload} className="w-full py-4 rounded-xl font-bold text-slate-900 shadow-lg flex items-center justify-center gap-2 hover:brightness-110 transition" style={{backgroundColor: themeConfig.primary}}>
                                <SvgIcon name="Download" size={20}/> 立即下载
                            </button>
                            
                        </div>
                    </Modal>}
                    
                    {/* NEW: Inventory Modal (Updated) */}
                    {showInventory && <Modal title={<><SvgIcon name="Backpack"/> 背包</>} onClose={()=>setShowInventory(false)}>
                        <div className="flex gap-2 mb-4">
                            <button 
                                onClick={handleAiGetItem} 
                                disabled={itemGenLoading}
                                className="flex-1 py-2 bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-lg text-xs font-bold flex items-center justify-center gap-1 hover:bg-amber-500/30 transition"
                            >
                                {itemGenLoading ? <span className="spin w-3 h-3 border-2 border-amber-300/30 border-t-amber-300 rounded-full"></span> : <><SvgIcon name="Sparkles" size={14}/> AI 赐物</>}
                            </button>
                            <button 
                                onClick={() => openItemEditor()} 
                                className="flex-1 py-2 bg-slate-100/60 text-slate-900 border border-slate-200 rounded-lg text-xs font-bold flex items-center justify-center gap-1 hover:bg-slate-100 transition"
                            >
                                <SvgIcon name="Plus" size={14}/> 自定义
                            </button>
                        </div>

                        {playerInventory.length === 0 ? (
                            <div className="text-center py-8 text-gray-500">
                                <p>背包空空如也...</p>
                                <p className="text-xs mt-2">在冒险中寻找机遇吧！</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 gap-3">
                                {playerInventory.map((item, idx) => (
                                    <div key={item.id || idx} className="glass-panel p-3 rounded-xl flex items-center gap-3 border border-slate-200 group">
                                        <div className="w-12 h-12 bg-slate-100/60 rounded-lg flex items-center justify-center text-emerald-400 shrink-0 border border-slate-200">
                                            <SvgIcon name="Sparkles" size={20}/>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex justify-between items-center mb-1">
                                                <h4 className="font-bold text-slate-900 text-sm truncate">{item.name}</h4>
                                                <span className="text-xs bg-slate-100 px-2 py-0.5 rounded-full text-slate-600">x{item.count}</span>
                                            </div>
                                            <p className="text-xs text-slate-500 truncate">{item.desc}</p>
                                        </div>
                                        <div className="flex gap-1 shrink-0">
                                            <button onClick={() => handleUseItem(item)} className="p-2 bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-300 rounded-lg transition" title="使用"><SvgIcon name="Check" size={16}/></button>
                                            <button onClick={() => openItemEditor(item)} className="p-2 bg-blue-600/20 hover:bg-blue-600/40 text-blue-300 rounded-lg transition" title="编辑"><SvgIcon name="Edit" size={16}/></button>
                                            <button onClick={() => handleDeleteItem(item.id)} className="p-2 bg-red-600/20 hover:bg-red-600/40 text-red-300 rounded-lg transition" title="丢弃"><SvgIcon name="Trash" size={16}/></button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </Modal>}

                    {/* NEW: Item Editor Modal */}
                    {showItemEditor && <Modal title={editingItem?.id ? "编辑物品" : "创造物品"} onClose={()=>setShowItemEditor(false)}>
                        <div className="space-y-4">
                            <div>
                                <label className="text-xs text-slate-500 font-bold mb-1 block">物品名称</label>
                                <input 
                                    value={editingItem.name} 
                                    onChange={(e) => setEditingItem(p => ({...p, name: e.target.value}))} 
                                    className="glass-input w-full p-3 rounded-lg text-slate-900" 
                                    placeholder="例如：屠龙宝刀"
                                />
                            </div>
                            <div className="flex gap-3">
                                <div className="flex-1">
                                    <label className="text-xs text-slate-500 font-bold mb-1 block">数量</label>
                                    <input 
                                        type="number"
                                        value={editingItem.count} 
                                        onChange={(e) => setEditingItem(p => ({...p, count: Number(e.target.value)}))} 
                                        className="glass-input w-full p-3 rounded-lg text-slate-900" 
                                    />
                                </div>
                                <div className="flex-1">
                                    <label className="text-xs text-slate-500 font-bold mb-1 block">类型</label>
                                    <input 
                                        value={editingItem.type} 
                                        onChange={(e) => setEditingItem(p => ({...p, type: e.target.value}))} 
                                        className="glass-input w-full p-3 rounded-lg text-slate-900" 
                                        placeholder="例如：武器"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="text-xs text-slate-500 font-bold mb-1 block">物品描述</label>
                                <textarea 
                                    value={editingItem.desc} 
                                    onChange={(e) => setEditingItem(p => ({...p, desc: e.target.value}))} 
                                    className="glass-input w-full p-3 rounded-lg text-slate-900 h-24 resize-none" 
                                    placeholder="这件物品的来历和作用..."
                                />
                            </div>
                            <button 
                                onClick={handleSaveItemEditor} 
                                className="w-full py-3 rounded-xl font-bold text-slate-900 mt-2" 
                                style={{backgroundColor: themeConfig.primary}}
                            >
                                保存物品
                            </button>
                        </div>
                    </Modal>}
                    
                    {/* NPC List Modal - Full on Mobile */}
                    {showNpcList && <Modal title={<><SvgIcon name="Message"/> 角色列表</>} onClose={()=>setShowNpcList(false)} type="full"> <div className="space-y-3 pb-24"> {worldData.npcs.map((npc,i)=>{ const rel=getNpcData(npc); const isRomance=rel.intent==='romance'; const isHigh=rel.favorability>=80; return ( <div key={i} className={`p-3 rounded-xl border flex items-center gap-4 transition active:scale-[0.98] ${isRomance&&isHigh?'bg-slate-500/10 border-slate-500/30':'bg-slate-100/60 border-slate-200'}`}> <Avatar name={npc} url={npcAvatars[npc]} size="w-12 h-12" /> <div className="flex-1 cursor-pointer" onClick={()=>{setActiveNpc(npc);setShowNpcList(false)}}> <div className="font-bold text-slate-900 text-base">{npc.split(' ')[0]}</div> <div className="flex items-center gap-2 text-xs mt-1" style={{color:isRomance?'#64748b':'#fbbf24'}}> {isRomance?<SvgIcon name="Heart" size={12} filled={isHigh}/>:<SvgIcon name="Star" size={12} filled={isHigh}/>} <span>{rel.favorability} ({rel.status})</span> </div> <div className="text-[10px] text-slate-500 mt-0.5 truncate">状态: {rel.status} | 性格: {rel.personality}</div> </div> <button onClick={()=>openNpcEditor(npc)} className="p-2 text-gray-500 hover:text-slate-900"><SvgIcon name="Edit" size={18}/></button> <button onClick={()=>{setActiveNpc(npc);setShowNpcList(false)}} className="p-2 text-emerald-400"><SvgIcon name="Message" size={22}/></button> </div> ) })} </div> </Modal>}
                    
                    {/* Active NPC Chat Modal - Fixed Layout */}
                    {activeNpc && <div className="fixed inset-0 bg-black/90 z-50 flex flex-col animate-fade-in safe-area-modal"> 
                        <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-white/80 backdrop-blur-md pt-safe shrink-0"> 
                            <div className="flex items-center gap-3"> 
                                <div className="relative"> <Avatar name={activeNpc} url={npcAvatars[activeNpc]} size="w-10 h-10" /> {getNpcData(activeNpc).favorability>=100 && <div className="absolute -top-1 -right-1 text-slate-500 heart-beat"><SvgIcon name="Heart" size={14} filled/></div>} </div> 
                                <div> <div className="font-bold text-slate-900">{activeNpc.split(' ')[0]}</div> 
                                <div onClick={()=>toggleIntent(activeNpc)} className="text-[10px] flex items-center gap-1 cursor-pointer hover:underline opacity-80 mt-0.5" style={{color:getNpcData(activeNpc).intent==='romance'?'#64748b':'#fbbf24'}}> {getNpcData(activeNpc).intent==='romance'?'♥ 恋人':'★ 挚友'} ({getNpcData(activeNpc).favorability}) </div> </div> 
                            </div> 
                            <button onClick={()=>setActiveNpc(null)} className="p-2 rounded-full hover:bg-slate-100 text-slate-500 hover:text-slate-900"><SvgIcon name="X"/></button> 
                        </div> 
                        <div className="flex p-2 gap-2 bg-slate-100/60 border-b border-slate-200 overflow-x-auto scrollbar-hide shrink-0"> <button onClick={()=>handleNpcInteraction("赠送礼物")} className="px-4 py-1.5 rounded-full bg-slate-100 text-xs text-slate-900 flex items-center gap-1 flex-shrink-0 active:bg-slate-200"><SvgIcon name="Gift" size={14}/> 送礼</button> <button onClick={()=>handleNpcInteraction("调情")} className="px-4 py-1.5 rounded-full bg-slate-500/20 text-xs text-slate-300 flex items-center gap-1 flex-shrink-0 active:bg-slate-500/30">♥ 调情</button> <button onClick={()=>handleNpcInteraction("询问情报")} className="px-4 py-1.5 rounded-full bg-blue-500/20 text-xs text-blue-300 flex items-center gap-1 flex-shrink-0 active:bg-blue-500/30">? 询问</button></div> 
                        
                        <div ref={chatScrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 scroll-touch bg-black/10 pb-4"> 
                            {(npcChats[activeNpc]||[]).map((m,i)=>( <div key={i} className={`flex flex-col ${m.sender==='user'?'items-end':(m.sender==='system'?'items-center':'items-start')}`}> {m.sender === 'system' ? ( <div className="text-[10px] text-gray-500 italic bg-slate-100/60 px-3 py-1 rounded-full my-2">{m.text}</div> ) : ( <> <div className={`max-w-[80%] p-3 rounded-2xl text-sm leading-relaxed shadow-sm ${m.sender==='user'?'text-slate-900 rounded-tr-sm':'bg-slate-100 text-slate-700 rounded-tl-sm'}`} style={m.sender==='user'?{backgroundColor:themeConfig.primary,color:'#fff'}:{}}>{m.text}</div> {m.favChange!=0 && m.favChange!=undefined && <span className={`text-[10px] mt-1 px-1 ${m.favChange>0?'text-slate-400':'text-blue-400'}`}>{m.favChange>0?`+${m.favChange}`:m.favChange} 好感</span>} </> )} </div> ))} {chatLoading && <div className="flex justify-start"><div className="bg-slate-100 p-3 rounded-2xl rounded-tl-sm flex gap-1"><span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"></span><span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce delay-75"></span><span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce delay-150"></span></div></div>} 
                        </div> 
                        <div className="p-3 border-t border-slate-200 bg-slate-900/25 backdrop-blur-md flex gap-2 pb-safe"> 
                            <input value={chatInput} onChange={(e)=>setChatInput(e.target.value)} onKeyDown={(e)=>e.key==='Enter'&&handleSendChat()} placeholder="说点什么..." className="glass-input flex-1 rounded-full px-4 py-2.5 text-slate-900 text-sm outline-none" disabled={chatLoading}/> 
                            <button onClick={handleSendChat} disabled={!chatInput.trim()||chatLoading} className="p-2.5 rounded-full text-slate-900 transition active:scale-90 disabled:opacity-50" style={{backgroundColor:themeConfig.primary}}><SvgIcon name="Send" size={20}/></button> 
                        </div> 
                    </div>}
                    
                    {/* Event Log Modal */}
                    {showEventLog && <Modal title={<><SvgIcon name="Scroll"/> 编年史</>} onClose={()=>setShowEventLog(false)}> <div className="space-y-6 pl-4 relative"> <div className="timeline-line"></div> {eventLog.length === 0 && <div className="text-gray-500 text-center text-sm">暂无重大记事</div>} {eventLog.map((ev, i) => ( <div key={i} className="relative z-10"> <div className="absolute -left-[21px] top-1 w-3 h-3 rounded-full bg-amber-500 border-2 border-white shadow"></div> <div className="text-xs text-amber-400 font-mono mb-1">{ev.date}</div> <div className="glass-panel p-3 rounded-lg text-sm text-slate-700 border border-slate-200">{ev.content}</div> </div> ))} </div> </Modal>}
                </>
            );
        }

        const root = ReactDOM.createRoot(document.getElementById('root'));
        root.render(<App />);
    