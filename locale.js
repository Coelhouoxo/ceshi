// Exact interface labels only. Never submit user content to a translation service.
window.PhoneLocale=(()=>{
 const names={'zh-CN':'简体中文',en:'English',ko:'한국어',ja:'日本語'};
 const strings=`
聊天中的本地图片|Local chat images|채팅의 로컬 이미지|チャット内の端末画像
角色相册|Character album|캐릭터 앨범|キャラクターアルバム
相册最近删除|Recently deleted photos|최근 삭제된 사진|最近削除した写真
线下对话|Scene dialogue|오프라인 대화|シーンの会話
线下记忆|Scene memories|오프라인 기억|シーンの記憶
旧版线下记忆|Legacy scene memory|이전 오프라인 기억|旧シーンの記憶
线上记忆|Chat memories|채팅 기억|チャットの記憶
桌面预设|Home presets|홈 프리셋|ホームのプリセット
线下壁纸|Scene wallpaper|오프라인 배경|シーンの壁紙
聊天壁纸|Chat wallpaper|채팅 배경|チャットの壁紙
朋友圈封面|Moments cover|모멘트 커버|モーメンツのカバー
朋友圈背景|Moments background|모멘트 배경|モーメンツの背景
保留|Keep|유지|保持
项|items|개|件
角色资料和其他消息|Profiles & other messages|프로필 및 기타 메시지|プロフィールとその他のメッセージ
无日期|Undated|날짜 없음|日付なし
普通文字|Plain text|일반 텍스트|テキスト
清除正文，保留消息位置|Clear text in place|메시지 위치를 유지하고 본문 삭제|位置を残して本文を削除
确认清除所选对话原文|Clear selected conversation text|선택한 대화 원문 삭제 확인|選択した会話の本文を削除する
已有总结、引用和快照可能仍包含原文。|Summaries, quotes and snapshots may retain copies.|요약, 인용 및 스냅샷에 원문이 남을 수 있습니다.|要約、引用、スナップショットには原文が残る場合があります。
世界书、接口密钥和设置|Lorebooks, keys & settings|세계관, 키 및 설정|世界設定・キー・設定
歌曲、歌单和播放队列|Songs, playlists & queue|곡, 플레이리스트 및 대기열|曲・プレイリスト・キュー
帖子、私信和收藏|Posts, messages & bookmarks|게시물, 메시지 및 북마크|投稿・メッセージ・ブックマーク
余额、卡片和交易记录|Balance, cards & transactions|잔액, 카드 및 거래 내역|残高・カード・取引履歴
桌面位置和自定义文字|Layout & custom text|레이아웃 및 사용자 텍스트|配置・カスタムテキスト
作品与阅读进度|Books & progress|작품 및 읽기 진행률|作品と読書の進み具合
连接和进行中的任务|Connections & active tasks|연결 및 진행 중인 작업|接続・実行中のタスク
最新快照|Latest snapshot|최신 스냅샷|最新のスナップショット
用占位文字替换图片，保留消息位置|Replace images with text in place|메시지 위치를 유지하고 이미지를 텍스트로 변경|画像をその場でテキストに置き換えます
将删除原始内容|Deletes original data|원본 삭제|元のデータを削除
展开分类勾选明细。删除原始内容前建议先导出备份。|Expand a category to select items. Back up before deleting original data.|항목을 펼쳐 선택하세요. 원본 삭제 전 백업을 권장합니다.|カテゴリを開いて項目を選択してください。削除前のバックアップをおすすめします。
线下设置|Scene settings|오프라인 설정|シーン設定
楼层管理|Manage turns|대화 관리|発言の管理
剧情总结|Story summary|줄거리 요약|物語の要約
记忆库|Memories|기억 보관함|記憶
关联世界书|Linked lorebooks|연결된 세계관|世界設定の連携
场景与叙事|Scene & narration|장면 및 서술|場面と語り
阅读与外观|Reading & display|읽기 및 화면|表示と外観
写下动作或对话…|Write an action or dialogue…|행동이나 대화를 입력하세요…|行動や会話を書く…
携带最近楼层|Recent turns|최근 대화 수|直近の発言数
清空线下对话|Clear scene dialogue|오프라인 대화 삭제|シーンの会話を消去
自动归档|Auto archive|자동 보관|自動保存
自动总结后隐藏原楼层|Hide turns after auto summary|자동 요약 후 대화 숨기기|自動要約後に発言を隠す
手动总结|Manual summary|수동 요약|手動要約
总结所选范围|Summarize range|선택 범위 요약|範囲を要約
线下引用已启用的记忆|Use active scene memories|활성 기억 참조|有効な記憶を参照
线上聊天引用线下记忆|Share memories with chat|채팅에서 기억 참조|チャットで記憶を参照
线下引用线上总结|Use chat summaries|채팅 요약 참조|チャットの要約を参照
记忆片段|Entries|기억 조각|記憶の断片
添加记忆|Add memory|기억 추가|記憶を追加
本地图片|Local image|기기 이미지|端末の画像
图片链接|Image URL|이미지 링크|画像リンク
恢复默认|Restore defaults|기본값 복원|初期設定に戻す
请点击这里选择音乐|Choose music|음악 선택|音楽を選択
等待切歌|Waiting for next track|다음 곡 대기 중|次の曲を待っています
正在录音...|Recording…|녹음 중…|録音中…
头像显示设置|Profile pictures|프로필 사진 설정|アイコン表示設定
显示我方头像|Show my avatar|내 사진 표시|自分のアイコンを表示
我方人设|My persona|내 페르소나|自分の設定
回复消息条数|Replies per turn|답장 개수|返信数
时区设置|Time zones|시간대 설정|タイムゾーン設定
对方时区|Their time zone|상대방 시간대|相手のタイムゾーン
我方时区|My time zone|내 시간대|自分のタイムゾーン
记忆与总结设置|Memory & summaries|기억 및 요약|記憶と要約
携带上下文条数|Messages in context|포함할 메시지 수|参照するメッセージ数
总结触发阈值|Summarize after|요약 기준|要約のしきい値
总结模式|Summary mode|요약 모드|要約モード
手动|Manual|수동|手動
手动执行|Run now|지금 실행|今すぐ実行
总结记忆库 (Summaries)|Saved summaries|저장된 요약|保存済みの要約
Miu气泡美化(CSS)|Miu bubbles (CSS)|Miu 말풍선 (CSS)|Miu 吹き出し (CSS)
管理我的气泡预设|Manage bubble presets|말풍선 프리셋 관리|吹き出しプリセット管理
新建保存|Save as new|새로 저장|新規保存
覆盖更新|Overwrite|덮어쓰기|上書き
导出当前预设|Export preset|프리셋 내보내기|プリセットを書き出す
导入预设文件|Import preset|프리셋 가져오기|プリセットを読み込む
保存所有设置|Save all settings|모든 설정 저장|すべての設定を保存
全局字体|System font|시스템 글꼴|システムフォント
把喜欢的字，留在每一天。|Your favorite font, every day.|좋아하는 글꼴로 매일을 채워 보세요.|好きなフォントを毎日に。
字体链接|Font URL|글꼴 링크|フォントのリンク
应用链接字体|Apply font|글꼴 적용|フォントを適用
从文件导入|Import file|파일 가져오기|ファイルから読み込む
恢复系统字体|Restore system font|기본 글꼴 복원|標準フォントに戻す
文字大小|Text size|텍스트 크기|文字サイズ
保存当前字体|Save current font|현재 글꼴 저장|現在のフォントを保存
我的字体|My fonts|내 글꼴|マイフォント
恢复备份|Restore backup|백업 복원|バックアップを復元
桌面 MCP 工具决策|Home MCP tool selection|홈 MCP 도구 선택|ホームの MCP ツール選択
默认音色 ID|Default voice ID|기본 음성 ID|標準の音声 ID
声线调节|Voice tuning|음성 조절|音声調整
语言增强|Language boost|언어 강화|言語補正
音量增益|Volume gain|볼륨 증폭|音量ゲイン
表现力|Expression|표현력|表現力
变化度|Variation|변화량|変化量
延迟偏好|Latency preference|지연 시간 설정|遅延設定
音质优先|Best quality|음질 우선|音質優先
均衡|Balanced|균형|バランス
低延迟|Low latency|낮은 지연 시간|低遅延
连接方式|Connection|연결 방식|接続方法
原生接口|Native API|기본 API|ネイティブ API
OpenAI 兼容|OpenAI compatible|OpenAI 호환|OpenAI 互換
稳定度|Stability|안정성|安定性
相似度|Similarity|유사도|類似度
风格强度|Style intensity|스타일 강도|スタイルの強さ
朗读语言|Speech language|읽기 언어|読み上げ言語
声音增强|Enhance voice|음성 향상|音声補正
跟随模型|Model default|모델 기본값|モデルの既定値
音频码率|Bitrate|비트 전송률|ビットレート
Fish 音色来源|Fish voice source|Fish 음성 출처|Fish 音声の取得元
我的声音|My voices|내 음성|マイボイス
公开声音|Public voices|공개 음성|公開ボイス
查找音色|Find a voice|음성 찾기|音声を探す
加载更多音色|More voices|음성 더 보기|さらに表示
声线预设|Voice presets|음성 프리셋|音声プリセット
新建预设|New preset|새 프리셋|新規プリセット
预设名称|Preset name|프리셋 이름|プリセット名
保存声线|Save voice|음성 저장|音声を保存
删除预设|Delete preset|프리셋 삭제|プリセットを削除
试听文字|Sample text|미리 듣기 텍스트|試聴テキスト
试听语音|Preview voice|음성 미리 듣기|音声を試聴
通话自动朗读|Read aloud during calls|통화 중 자동 읽기|通話中に自動読み上げ
启用语音世界书|Use voice lorebook|음성 세계관 사용|音声用世界設定を有効化
语音规则|Voice rules|음성 규칙|音声ルール
引用世界书|Link lorebook|세계관 연결|世界設定を参照
跟随默认服务|Default provider|기본 서비스|標準サービス
专属音色 ID|Custom voice ID|전용 음성 ID|専用の音声 ID
保存角色声线|Save character voice|캐릭터 음성 저장|キャラクター音声を保存
正在压缩…|Compressing…|압축 중…|圧縮中…
正在验证文件…|Checking files…|파일 확인 중…|ファイルを確認中…
正在解密…|Decrypting…|복호화 중…|復号中…
系统|System|시스템|システム
语言|Language|언어|言語
更改小手机界面语言。聊天、角色设定和自定义内容保持原文。|Changes the interface only. Chats, characters and custom content stay in their original language.|화면 언어만 변경합니다. 채팅, 캐릭터 설정과 사용자 콘텐츠는 원문을 유지합니다.|画面の言語のみ変更します。チャット、キャラクター設定、カスタム内容は原文のままです。
存储与备份|Storage & Backup|저장 공간 및 백업|ストレージとバックアップ
本机数据估算|Estimated local data|기기 데이터 예상 크기|端末内の推定データ量
网站可用空间约|Available site storage ≈|사이트 여유 공간 약|サイトの空き容量 約
聊天记录|Chats|대화 기록|チャット履歴
设置与世界书|Settings & lore|설정 및 세계관|設定と世界観
音乐资料|Music library|음악 보관함|音楽ライブラリ
X 论坛|X forum|X 포럼|X フォーラム
钱包|Wallet|지갑|ウォレット
桌面布局|Home layout|홈 화면 구성|ホームの配置
本机快照|Local snapshots|기기 스냅샷|端末のスナップショット
正在统计…|Calculating…|계산 중…|集計中…
导出备份|Export|내보내기|書き出す
导入备份|Import|가져오기|読み込む
上次完整备份|Last full backup|최근 전체 백업|前回の完全バックアップ
尚未确认完整备份|No confirmed full backup yet|확인된 전체 백업이 없습니다|確認済みの完全バックアップはありません
空间清理|Free up space|저장 공간 정리|容量を整理
GitHub 云备份|GitHub backup|GitHub 백업|GitHub バックアップ
更多工具|More tools|기타 도구|その他のツール
找回旧版 X 数据|Recover legacy X data|이전 X 데이터 복구|旧版 X のデータを復元
压缩相册图片|Compress chat photos|채팅 사진 압축|チャットの写真を圧縮
重置所有数据|Reset all data|모든 데이터 초기화|全データをリセット
统计失败，仍可导出备份|Estimate unavailable. You can still export.|계산할 수 없지만 내보내기는 가능합니다.|集計できませんが書き出しは可能です。
已选项目估算|Estimated selected size|선택한 항목의 예상 크기|選択項目の推定サイズ
只清理勾选的项目。聊天、角色、钱包、歌曲和最新快照会保留。|Only selected items will be removed. Chats, characters, wallet, songs and the newest snapshot are kept.|선택한 항목만 삭제합니다. 채팅, 캐릭터, 지갑, 노래와 최신 스냅샷은 유지됩니다.|選択項目のみ削除します。チャット、キャラクター、ウォレット、曲、最新のスナップショットは残ります。
旧快照|Older snapshot|이전 스냅샷|古いスナップショット
每日快照|Daily snapshot|일일 스냅샷|毎日のスナップショット
手动快照|Manual snapshot|수동 스냅샷|手動スナップショット
恢复前|Before restore|복원 전|復元前
音乐搜索记录|Music searches|음악 검색 기록|曲の検索履歴
保留歌曲和歌单|Songs and playlists stay|노래와 플레이리스트 유지|曲とプレイリストは保持
X 浏览记录|X browsing history|X 방문 기록|X の閲覧履歴
保留帖子、私信和收藏|Keep posts, DMs and bookmarks|게시물, 쪽지, 북마크 유지|ポスト、DM、ブックマークは保持
MCP 已完成日志|Finished MCP logs|완료된 MCP 로그|完了済み MCP ログ
保留进行中的任务和连接|Active tasks and connections stay|진행 중인 작업 및 연결 유지|進行中のタスクと接続は保持
检查所选项目|Review selection|선택 항목 검토|選択内容を確認
没有可清理的记录|No records to clean up|정리할 기록이 없습니다|整理できる履歴はありません
运行内存|Working memory|실행 메모리|実行メモリ
释放音乐临时缓存|Clear temporary music results|임시 음악 검색 결과 지우기|音楽の一時検索結果を消去
请先关闭音乐页面|Close Music first|음악 화면을 먼저 닫으세요|先に音楽画面を閉じてください
已释放临时搜索结果，正在播放的队列保持不变。|Search results cleared. Your queue is unchanged.|검색 결과를 지웠습니다. 재생 대기열은 유지됩니다.|検索結果を消去しました。再生キューはそのままです。
仅管理小手机内部数据。浏览器实际释放的空间可能与估算不同。|Only app data is managed. Space freed by the browser may differ.|앱 데이터만 관리합니다. 실제 확보된 용량은 다를 수 있습니다.|アプリ内のデータのみ管理します。実際の空き容量は推定値と異なる場合があります。
确认清理|Confirm cleanup|정리 확인|削除を確認
所选记录将从本机删除，无法撤销。|Selected records will be permanently deleted from this device.|선택한 기록은 기기에서 영구 삭제됩니다.|選択した履歴は端末から削除され、元に戻せません。
正在清理…|Cleaning…|정리 중…|整理中…
清理未完成|Cleanup incomplete|일부 정리 실패|一部未完了
清理完成|Cleanup complete|정리 완료|整理完了
重新扫描|Scan again|다시 검색|再スキャン
每日自动保存，最多保留三份。清除网站数据也会删除快照。|Up to three snapshots, saved daily. Clearing site data also deletes these copies.|매일 최대 3개까지 보관합니다. 사이트 데이터 삭제 시 스냅샷도 삭제됩니다.|毎日保存し、最新3件を保持します。サイトデータの消去でスナップショットも消えます。
暂无本机快照|No local snapshots|기기 스냅샷 없음|スナップショットなし
立即创建快照|Create snapshot now|지금 스냅샷 생성|今すぐ作成
正在保存…|Saving…|저장 중…|保存中…
设置备份密码|Set a backup password|백업 암호 설정|バックアップ用パスワードを設定
解密备份|Unlock backup|백업 잠금 해제|バックアップを復号
至少 8 位。备份可能包含私信和密钥，密码遗失无法找回。|Use 8+ characters. Backups may include DMs and keys. Lost passwords cannot be recovered.|8자 이상 입력하세요. 쪽지와 키가 포함될 수 있으며 암호는 복구할 수 없습니다.|8文字以上。DMやキーを含む場合があります。パスワードは再発行できません。
密码只在本机用于解密。|Decryption happens on this device.|이 기기에서만 암호를 해제합니다.|この端末上でのみ復号します。
备份密码|Backup password|백업 암호|バックアップパスワード
再次输入密码|Repeat password|암호 다시 입력|パスワードを再入力
继续|Continue|계속|続ける
密码至少需要 8 位|Enter at least 8 characters|8자 이상 입력하세요|8文字以上入力してください
两次密码不一致|Passwords do not match|암호가 일치하지 않습니다|パスワードが一致しません
导出方式|Export format|내보내기 방식|書き出し方法
压缩整机备份|Compressed full backup|전체 압축 백업|圧縮フルバックアップ
一个加密文件，推荐日常使用|One encrypted file for daily use|일상용 암호화 파일 1개|日常用の暗号化ファイル1件
分卷备份|Split backup|분할 백업|分割バックアップ
每卷约 12 MB，恢复时需全部选中|About 12 MB per part. Select all to restore.|각 약 12MB. 복원 시 모두 선택하세요.|各約12MB。復元時は全て選択してください。
仅聊天|Chats only|채팅만|チャットのみ
包含角色、聊天和相册|Characters, chats and albums|캐릭터, 채팅, 앨범 포함|キャラクター、チャット、アルバムを含む
自选内容|Custom backup|선택 백업|カスタム
按模块选择要导出的内容|Select categories to export|내보낼 항목 선택|書き出す項目を選択
兼容格式|Compatible format|호환 형식|互換形式
适用于旧版加密备份工具|For older encrypted backup tools|이전 암호화 백업 도구용|旧版の暗号化ツール用
仅备份已保存的数据。快照不会重复打包。|Only saved data is included. Snapshots are excluded.|저장된 데이터만 포함하며 스냅샷은 제외됩니다.|保存済みのデータのみ。スナップショットは除外します。
请先选择内容|Select at least one item|항목을 선택하세요|項目を選択してください
生成加密备份|Create encrypted backup|암호화 백업 생성|暗号化バックアップを作成
正在打包…|Preparing backup…|백업 생성 중…|作成中…
备份已生成|Backup ready|백업 준비 완료|作成完了
逐个下载并检查文件。离开此页后需重新生成。|Download and check each file before leaving this page.|이 화면을 나가기 전에 파일을 각각 다운로드하고 확인하세요.|この画面を閉じる前に各ファイルをダウンロードして確認してください。
已确认文件保存完整|I saved all files|모든 파일 저장 확인|全ファイルの保存を確認
下载|Download|다운로드|ダウンロード
选择备份文件|Choose a backup|백업 파일 선택|バックアップを選択
支持旧版 JSON 和新加密文件。新分卷一次选齐，旧版分卷逐个导入。|Accepts legacy JSON and encrypted files. Select new parts together or legacy parts individually.|이전 JSON과 암호화 파일 지원. 새 분할 파일은 한 번에, 이전 파일은 개별 선택하세요.|旧JSONと暗号化ファイルに対応。新しい分割ファイルはまとめて、旧版は個別に選択。
选择文件|Choose files|파일 선택|ファイルを選択
先验证文件并预览内容，确认后才写入。仅使用可信来源的备份。|Preview before writing. Use backups you trust.|확인 전에는 저장되지 않습니다. 신뢰하는 백업만 사용하세요.|確認後に書き込みます。信頼できるバックアップのみ使用してください。
未找到可恢复的内容|Nothing to restore|복원할 내용이 없습니다|復元する内容がありません
恢复预览|Restore preview|복원 미리보기|復元プレビュー
已选内容|Selected data|선택한 데이터|選択したデータ
恢复内容|Data to restore|복원 항목|復元する項目
确认恢复|Confirm restore|복원 확인|復元を確定
合并并保留本机冲突项|Merge, keeping local values on conflict|충돌 시 기기 데이터 유지|競合時は端末の値を優先
替换同编号记录，可能覆盖本机较新的内容|Replace matching records. Newer local data may be overwritten.|일치하는 기록을 교체합니다. 최신 데이터가 덮어써질 수 있습니다.|同じIDの履歴を置換します。新しい内容も上書きされる可能性があります。
写入前会创建快照。恢复完成后自动重载。|A snapshot will be created first. The app reloads after restoration.|먼저 스냅샷을 생성합니다. 복원 후 앱이 다시 열립니다.|先にスナップショットを作成し、復元後に再読み込みします。
正在恢复…|Restoring…|복원 중…|復元中…
角色|Characters|캐릭터|キャラクター
同编号|Matching IDs|동일 ID|同一ID
消息|Messages|메시지|メッセージ
冲突处理|Conflicts|충돌 처리|競合処理
合并|Merge|병합|結合
保留现有值、钱包和布局，补入缺失内容|Keep local values, wallet and layout. Add missing data.|기존 값, 지갑, 배치를 유지하고 누락된 항목을 추가합니다.|既存の値、ウォレット、配置を保持し、不足分を追加します。
替换|Replace|교체|置換
用备份替换同编号记录和对应设置|Replace matching IDs and settings|일치하는 ID와 설정 교체|同じIDの記録と設定を置換
密码错误或备份损坏，未写入数据|Wrong password or damaged file. No data written.|암호 오류 또는 파일 손상. 저장되지 않았습니다.|パスワード違い、またはファイル破損。書き込みはありません。
请一次选齐同一套分卷，不能缺卷或重复|Select every part once from the same backup|같은 백업의 분할 파일을 하나씩 모두 선택하세요|同じバックアップの全ファイルを重複なく選択してください
无法识别该备份文件|Unrecognized backup|알 수 없는 백업|認識できないファイルです
完成|Done|완료|完了
确定|OK|확인|確定
确认|Confirm|확인|確認
取消|Cancel|취소|キャンセル
保存|Save|저장|保存
关闭|Close|닫기|閉じる
返回|Back|뒤로|戻る
返回桌面|Home|홈으로|ホームへ
下一步|Next|다음|次へ
编辑|Edit|편집|編集
删除|Delete|삭제|削除
移除|Remove|제거|取り除く
清空|Clear|비우기|消去
新建|New|새로 만들기|新規
添加|Add|추가|追加
上传|Upload|업로드|アップロード
导入|Import|가져오기|読み込み
导出|Export|내보내기|書き出し
恢复|Restore|복원|復元
重置|Reset|초기화|リセット
刷新|Refresh|새로고침|更新
重试|Retry|다시 시도|再試行
跳过|Skip|건너뛰기|スキップ
全部|All|전체|すべて
全选|Select all|전체 선택|すべて選択
取消全选|Deselect all|전체 해제|全選択解除
搜索|Search|검색|検索
搜索设置|Search settings|설정 검색|設定を検索
更多|More|더보기|その他
分享|Share|공유|共有
复制|Copy|복사|コピー
选择|Select|선택|選択
默认|Default|기본|デフォルト
自定义|Customize|사용자화|カスタマイズ
使用|Use|사용|使用
启用|Enable|활성화|有効化
开启|On|켜기|オン
已开启|On|켜짐|オン
已关闭|Off|꺼짐|オフ
未设置|Not set|미설정|未設定
未选择|None|선택 안 함|未選択
请选择|Select|선택하세요|選択してください
加载更多|Load more|더 보기|さらに表示
设置|Settings|설정|設定
帮助|Help|도움말|ヘルプ
个性设置|Personalize|개인 설정|カスタマイズ
壁纸|Wallpaper|배경화면|壁紙
主屏幕|Home Screen|홈 화면|ホーム画面
聊天设置|Chat settings|채팅 설정|チャット設定
聊天页|Chat screen|채팅 화면|トーク画面
聊天列表|Chat list|대화 목록|チャット一覧
语音通话|Voice call|음성 통화|音声通話
视频通话|Video call|영상 통화|ビデオ通話
线下剧场|Scenes|오프라인 극장|シーン
图标|Icons|아이콘|アイコン
Dock 栏|Dock|Dock|Dock
桌面 App 图标|App icons|앱 아이콘|アプリアイコン
清除自定义图标|Reset custom icons|사용자 아이콘 초기화|カスタムアイコンを解除
主页|Home|홈|ホーム
主页预设|Home presets|홈 프리셋|ホームのプリセット
保存三页布局、小组件内容、图标和壁纸。|Save layouts, widgets, icons and wallpaper.|배치, 위젯, 아이콘과 배경화면을 저장합니다.|配置、ウィジェット、アイコン、壁紙を保存します。
新预设名称|Preset name|새 프리셋 이름|新しいプリセット名
保存当前主页|Save current Home|현재 홈 저장|現在のホームを保存
恢复默认图标|Restore default icons|기본 아이콘 복원|初期アイコンに戻す
全部清除|Clear all|모두 지우기|すべて消去
清除所选|Clear selected|선택 삭제|選択を消去
确认清除|Confirm removal|삭제 확인|消去を確認
从相册选择|Choose photo|사진 선택|写真から選択
输入图片链接|Image URL|이미지 링크 입력|画像URLを入力
清除壁纸|Remove wallpaper|배경화면 삭제|壁紙を解除
世界书|Lorebook|세계관|世界設定
查手机|Phone|휴대폰|スマホ
真实相册|Photos|사진|写真
情侣空间|Together|커플 공간|二人の空間
未开通|Inactive|미개설|未開設
已开通|Active|개설됨|開設済み
邀请开通|Invite|초대하기|招待する
聊天|Chat|채팅|チャット
信息|Messages|메시지|メッセージ
日记|Diary|일기|日記
动态|Moments|소식|タイムライン
我的|Me|나|自分
朋友圈|Moments|모멘트|タイムライン
搜索聊天|Search chats|대화 검색|チャット検索
导入文档|Import document|문서 가져오기|書類を読み込む
置顶|Pin|고정|固定
取消置顶|Unpin|고정 해제|固定を解除
面具|Personas|페르소나|ペルソナ
新建角色|New character|새 캐릭터|キャラクター作成
添加头像|Add photo|사진 추가|写真を追加
表情包|Stickers|스티커|スタンプ
分类|Categories|카테고리|カテゴリー
反查|Phone check|역열람|スマホチェック
音乐|Music|음악|音楽
外卖|Delivery|배달|デリバリー
购物|Shopping|쇼핑|ショッピング
强制调用|Run tool|도구 실행|ツール実行
心声|Thoughts|속마음|心の声
语音|Voice|음성|音声
文字照片|Text photo|텍스트 사진|テキスト写真
照片与识图|Photos & vision|사진과 인식|写真と画像認識
转账|Transfer|송금|送金
亲属卡|Family card|가족 카드|家族カード
好友验证|Friend requests|친구 요청|友達申請
线下|Meet|만남|対面
发送|Send|보내기|送信
回复|Reply|답장|返信
撤回|Recall|보내기 취소|送信取消
转发|Forward|전달|転送
翻译|Translate|번역|翻訳
多选|Select|다중 선택|複数選択
重新生成|Regenerate|다시 생성|再生成
对话设定|Conversation|대화 설정|会話設定
记忆与总结|Memory & summaries|기억 및 요약|記憶と要約
主动消息|Proactive messages|먼저 보내는 메시지|自発メッセージ
聊天背景|Wallpaper|채팅 배경|チャット背景
气泡外观|Chat bubbles|말풍선|吹き出し
显示对方头像|Show their avatar|상대 사진 표시|相手のアイコンを表示
显示我的头像|Show my avatar|내 사진 표시|自分のアイコンを表示
表情包匹配|Sticker matching|스티커 매칭|スタンプの自動選択
管理表情包|Manage stickers|스티커 관리|スタンプ管理
共享图片|Shared photos|공유 사진|共有写真
查看全部|See all|모두 보기|すべて表示
暂无共享图片|No shared photos|공유 사진 없음|共有写真はありません
查看记录|View history|기록 보기|履歴を見る
拉黑此联系人|Block contact|연락처 차단|ブロック
解除拉黑|Unblock|차단 해제|ブロック解除
绑定与预设|Links & presets|연결 및 프리셋|連携とプリセット
真实姓名|Name|실명|本名
备注|Nickname|별명|表示名
对方人设|Character profile|캐릭터 설정|相手の設定
我的真实姓名|My name|내 이름|自分の名前
对方对我的称呼|They call me|나를 부르는 호칭|自分の呼ばれ方
我方设定|My persona|내 설정|自分の設定
音频|Audio|음성|音声
视频|Video|영상|ビデオ
反查设置|Phone check|역열람 설정|チェック設定
反查请求|Access request|열람 요청|閲覧リクエスト
我能看看你的手机吗？|Can I see your phone?|휴대폰 좀 봐도 돼?|スマホを見てもいい？
允许查看的应用|Allowed apps|허용한 앱|許可するアプリ
触发方式|Trigger|시작 방식|開始方法
仅手动|Manual only|수동만|手動のみ
聊到相关话题|Relevant topics|관련 주제|関連する話題
由角色主动提出|Character request|캐릭터 요청|相手からの提案
最短间隔|Min. interval|최소 간격|最短間隔
单次时长|Duration|지속 시간|継続時間
每段聊天|Chat depth|대화 범위|閲覧範囲
保留反查记忆|Remember visits|열람 기억 유지|閲覧を記憶
中途来信概率|Message chance|메시지 확률|着信確率
代回复|Proxy replies|대리 답장|代理返信
仅查看|View only|보기 전용|閲覧のみ
逐条确认|Ask each time|매번 확인|毎回確認
自动发送|Auto-send|자동 전송|自動送信
反查记录|Visit history|열람 기록|閲覧履歴
拒绝|Decline|거절|拒否
先聊聊|Talk first|먼저 대화|先に話す
可以|Allow|허용|許可
收回|Stop|중단|終了
插句话…|Say something…|한마디…|ひと言…
回到聊天|Back to chat|채팅으로|チャットに戻る
不发|Cancel send|전송 취소|送信しない
确认代回|Send reply|답장 보내기|代理返信する
API 设置|API settings|API 설정|API 設定
主 API|Primary API|기본 API|メイン API
副 API|Secondary API|보조 API|サブ API
未配置|Not set|미설정|未設定
配置方案|Profiles|프로필|プロファイル
流式传输|Streaming|스트리밍|ストリーミング
自动翻译|Auto-translate|자동 번역|自動翻訳
副 API 适用功能|Secondary API features|보조 API 기능|サブ API の用途
语音消息|Voice messages|음성 메시지|音声メッセージ
生图配置|Image generation|이미지 생성|画像生成
时间感知|Time awareness|시간 인식|時間認識
真实时间|Real time|실시간|実時間
字体|Fonts|글꼴|フォント
后台播放保活|Background playback|백그라운드 재생|バックグラウンド再生
数据备份与重置|Backup & reset|백업 및 초기화|バックアップとリセット
数据备份与恢复|Backup & restore|백업 및 복원|バックアップと復元
没有匹配的设置|No settings found|설정 없음|設定が見つかりません
接口地址|Endpoint|엔드포인트|エンドポイント
API 密钥|API key|API 키|API キー
模型|Model|모델|モデル
选择模型|Select model|모델 선택|モデルを選択
温度|Temperature|온도|温度
最大 Tokens|Max tokens|최대 토큰|最大トークン
副 API 方案|Secondary profile|보조 프로필|サブプロファイル
新建方案|New profile|새 프로필|新規プロファイル
方案名称|Profile name|프로필 이름|プロファイル名
启用方案|Use profile|프로필 사용|適用
保存方案|Save profile|프로필 저장|保存
删除方案|Delete profile|프로필 삭제|削除
当前配置|Current settings|현재 설정|現在の設定
保存主 API 方案|Save primary profile|기본 프로필 저장|メイン設定を保存
已保存的方案|Saved profiles|저장된 프로필|保存済みプロファイル
切换方案|Switch profile|프로필 전환|切り替え
删除选中的方案|Delete selected profile|선택 프로필 삭제|選択項目を削除
日常聊天|Regular chats|일상 대화|日常会話
总结|Summary|요약|要約
语音服务|Voice service|음성 서비스|音声サービス
语音模型|Voice model|음성 모델|音声モデル
语速|Speed|속도|速度
音量|Volume|음량|音量
音调|Pitch|높낮이|音程
情绪|Emotion|감정|感情
自动|Auto|자동|自動
音色库|Voices|음성 보관함|ボイス一覧
获取模型|Load models|모델 불러오기|モデル取得
语音世界书|Voice lorebook|음성 세계관|音声用世界設定
角色声线|Character voice|캐릭터 음성|キャラクターボイス
选择角色|Select character|캐릭터 선택|キャラクター選択
聊天生图|Chat images|채팅 이미지|チャット画像
生成图片|Generate image|이미지 생성|画像生成
生图历史|Image history|이미지 기록|画像履歴
保存到历史|Save to history|기록에 저장|履歴に保存
下载图片|Download image|이미지 다운로드|画像をダウンロード
首页|Home|홈|ホーム
为你推荐|For you|추천|おすすめ
正在关注|Following|팔로잉|フォロー中
关注者|Followers|팔로워|フォロワー
关注|Follow|팔로우|フォロー
粉丝|Followers|팔로워|フォロワー
设置与隐私|Settings and privacy|설정 및 개인정보|設定とプライバシー
个人资料|Profile|프로필|プロフィール
编辑个人资料|Edit profile|프로필 편집|プロフィールを編集
账号资料|Account|계정 정보|アカウント
内容偏好|Content preferences|콘텐츠 환경설정|コンテンツ設定
互动对象|People|상호작용 대상|交流相手
对话体验|Conversations|대화 환경|会話設定
场景与资料|Scenes and resources|세계관 및 자료|シーンと資料
数据与存储|Data and storage|데이터 및 저장 공간|データとストレージ
外观与显示|Appearance|화면 설정|表示設定
查看和更新你的个人资料、账号身份与方案，或切换账号。|Edit your profile and identities or switch accounts.|프로필과 정체성을 수정하거나 계정을 전환합니다.|プロフィールや設定を編集し、アカウントを切り替えます。
管理你在 X 上看到的内容类型、话题趋势与生成偏好。|Choose content, trends and generation settings.|콘텐츠, 트렌드 및 생성 환경을 설정합니다.|コンテンツ、トレンド、生成方法を設定します。
管理已关联角色、自定义账号与人物关系。|Manage linked characters, accounts and relationships.|연결된 캐릭터, 계정과 관계를 관리합니다.|連携キャラクター、アカウント、関係を管理します。
管理私信回复、表情与记忆。|Manage replies, stickers and memory.|쪽지 답장, 스티커와 기억을 관리합니다.|DMの返信、スタンプ、記憶を管理します。
编辑世界背景、关联资料与场景方案。|Edit the world, resources and scene presets.|세계관, 자료 및 장면 프리셋을 편집합니다.|世界観、関連資料、シーンの設定を編集します。
管理数据使用、媒体存储与备份，优化应用空间。|Manage media storage, data and backups.|미디어, 데이터와 백업을 관리합니다.|メディア、データ、バックアップを管理します。
浅色|Light|라이트|ライト
暗色|Dark|다크|ダーク
跟随系统|System|시스템 설정|システム設定
字号|Text size|글자 크기|文字サイズ
紧凑布局|Compact layout|간결한 레이아웃|コンパクト表示
媒体预览|Media previews|미디어 미리보기|メディアのプレビュー
预览|Preview|미리보기|プレビュー
帖子|Posts|게시물|ポスト
媒体|Media|미디어|メディア
喜欢|Likes|마음에 들어요|いいね
历史|History|기록|履歴
历史记录|History|기록|履歴
列表|Lists|리스트|リスト
帮助中心|Help Center|고객센터|ヘルプセンター
使用教程|Guide|사용 가이드|使い方
图文教程|Illustrated guide|사용 가이드|図解ガイド
收藏|Bookmarks|북마크|ブックマーク
通知|Notifications|알림|通知
探索|Explore|탐색|話題を検索
私信|Messages|쪽지|ダイレクトメッセージ
发布|Post|게시|投稿
草稿|Drafts|임시 저장|下書き
设置场景|Set up a scene|배경 설정|シーンを設定
这里的故事，由你开始|Your story starts here|여기서 시작하는 이야기|物語はここから
先设置你的身份和场景，再发现角色们的动态。|Set up your identity and scene to see character updates.|정체성과 배경을 설정하고 캐릭터 소식을 확인하세요.|自分とシーンを設定してキャラクターの近況を見ましょう。
搜索私信|Search messages|쪽지 검색|メッセージを検索
你的收件箱为空|Your inbox is empty|받은 쪽지가 없습니다|受信箱は空です
你的对话会出现在这里。|Conversations will appear here.|대화가 여기에 표시됩니다.|ここに会話が表示されます。
备份与恢复|Backup and restore|백업 및 복원|バックアップと復元
总余额|Total balance|총 잔액|合計残高
余额|Balance|잔액|残高
我的卡片|My cards|내 카드|マイカード
卡片|Cards|카드|カード
账单|Activity|거래 내역|明細
可用余额|Available balance|사용 가능 잔액|利用可能額
借记卡|Debit card|체크카드|デビットカード
默认付款卡|Default card|기본 결제 카드|デフォルトのカード
本月支出|Spent this month|이번 달 지출|今月の支出
本月收入|Monthly income|이번 달 수입|今月の収入
最近交易|Recent activity|최근 거래|最近の取引
收入|Income|수입|収入
支出|Expenses|지출|支出
还没有交易记录|No transactions yet|거래 내역 없음|取引履歴はありません
付款、收款和退款会显示在这里。|Payments and refunds appear here.|결제, 입금 및 환불 내역이 표시됩니다.|支払い、入金、返金が表示されます。
我的订单|My orders|내 주문|注文履歴
付款|Pay|결제|支払う
收款|Receive|받기|受け取る
添加卡片|Add card|카드 추가|カードを追加
新发行|New|신곡|新着
广播|Radio|라디오|ラジオ
电台|Radio|라디오|ラジオ
资料库|Library|보관함|ライブラリ
歌曲|Songs|노래|曲
艺人|Artists|아티스트|アーティスト
专辑|Albums|앨범|アルバム
歌单|Playlists|플레이리스트|プレイリスト
播放列表|Playlists|플레이리스트|プレイリスト
已下载|Downloaded|다운로드됨|ダウンロード済み
最近添加|Recently added|최근 추가|最近追加
正在播放|Now playing|재생 중|再生中
尚未播放|Not playing|재생 중인 곡 없음|停止中
一起听|Listen together|함께 듣기|一緒に聴く
歌词|Lyrics|가사|歌詞
播放|Play|재생|再生
暂停|Pause|일시 정지|一時停止
下一首|Next track|다음 곡|次の曲
上一首|Previous track|이전 곡|前の曲
还没有歌曲|No songs yet|노래가 없습니다|曲がありません
可以从搜索或本地导入添加。|Search or import local music.|검색하거나 로컬 음악을 가져오세요.|検索または端末から追加できます。
搜索歌曲、艺人或专辑|Songs, artists or albums|노래, 아티스트, 앨범 검색|曲、アーティスト、アルバムを検索
日历|Calendar|달력|カレンダー
今天|Today|오늘|今日
昨天|Yesterday|어제|昨日
相册|Albums|앨범|アルバム
照片|Photos|사진|写真
相机|Camera|카메라|カメラ
添加照片|Add photos|사진 추가|写真を追加
新建相册|New album|새 앨범|新規アルバム
新建世界书|New lorebook|새 세계관|世界設定を作成
全部世界书|All lorebooks|모든 세계관|すべての世界設定
管理|Manage|관리|管理
导入世界书|Import lorebook|세계관 가져오기|世界設定を読み込む
新建分组|New group|새 그룹|新規グループ
搜索世界书|Search lorebooks|세계관 검색|世界設定を検索
新建面具|New persona|새 페르소나|ペルソナを作成
联系人|Contacts|연락처|連絡先
通话|Calls|통화|通話
名称|Name|이름|名前
描述|Description|설명|説明
标题|Title|제목|タイトル
内容|Content|내용|内容
详情|Details|상세 정보|詳細
评论|Comments|댓글|コメント
点赞|Like|좋아요|いいね
服务|Services|서비스|サービス
工具|Tools|도구|ツール
日志|Logs|로그|ログ
添加服务|Add service|서비스 추가|サービスを追加
未连接|Disconnected|연결 안 됨|未接続
已连接|Connected|연결됨|接続済み
`.trim().split('\n').map(line=>line.split('|'));
 const dict=new Map(strings.map(row=>[row[0],row]));
 let lang='zh-CN';
 try{const saved=localStorage.getItem('miu.locale');if(Object.hasOwn(names,saved))lang=saved}catch{}
 const code=()=>lang;
 const t=value=>dict.get(value)?.[Object.keys(names).indexOf(lang)]||value;
 const originals=new WeakMap(),attrs=new WeakMap(),observed=new WeakSet(),roots=new Set();
 const excluded='.lg-optics,.liquid-optics,[data-no-i18n],script,style,textarea,pre,code,[contenteditable=true],#roomMessages,.history .message-wrapper,.chat-name,.chat-preview,.chat-time,#roomTitle,.contact,.message-bubble,.x-post,.x-dm,.x-message,.x-profile-name,.wx-post,.wx-feed,.cs-profile,.cs-book-preset,.diary-entry,#pv .speech,#pv .event,#pv .question,#pv .draft,#pv .notice,#pv .island span,#pv .who,#pv .step-title,.mu-track,.mu-song,.mu-card,.mu-mini,.miu-profile,.miu-editor';
 function label(n){
   const parent=n.parentElement;
   if(!parent||!n.data.trim()||n.data.length>240||parent.closest(excluded))return;
   if(parent.matches('option:not([value])'))return;
   const last=originals.get(n);
   const raw=last&&last.out===n.data?last.raw:n.data;
   const key=raw.trim();
   if(!dict.has(key))return;
   const home=parent.closest('[data-home-text]');
   if(home){
     if(!home.closest('[data-home-launch-label]'))return;
     if(lang==='zh-CN'||home.dataset.edited==='1')delete home.dataset.localized;
     else home.dataset.localized=t(key);
     return;
   }
   const out=raw.replace(key,t(key));
   originals.set(n,{raw,out});if(n.data!==out)n.data=out;
 }
 function element(n){
   if(n.shadowRoot)watch(n.shadowRoot);
   if(n.matches('iframe')&&!n.id.startsWith('personalLive')&&!observed.has(n)){
     observed.add(n);
     const attach=()=>{try{if(n.contentDocument?.body)watch(n.contentDocument.body)}catch{}};
     n.addEventListener('load',attach);attach();
   }
   if(!n.matches('[placeholder],[aria-label],[data-ios-label],[title]')||n.closest(excluded))return;
   const record=attrs.get(n)||{};
   for(const k of ['placeholder','aria-label','title','data-ios-label']){
     const value=n.getAttribute(k);if(!value)continue;
     const key=record[k]?.out===value?record[k].key:value;
     if(!dict.has(key))continue;
     const out=t(key);record[k]={key,out};
     if(out!==value)n.setAttribute(k,out);
   }
   attrs.set(n,record);
 }
 function scan(root){
   if(root.nodeType===3){label(root);return}
   if(root.nodeType===1){if(root.closest(excluded))return;element(root)}
   const it=(root.ownerDocument||document).createTreeWalker(root,5,{
     acceptNode:n=>n.nodeType===1&&n.matches(excluded)?2:1
   });
   for(let n=it.nextNode();n;n=it.nextNode())if(n.nodeType===3)label(n);else element(n);
 }
 const observer=new MutationObserver(events=>{
   if(lang==='zh-CN')return;
   const nodes=new Set();
   for(const e of events){
     if(e.type==='attributes')element(e.target);
     else if(e.type==='characterData')nodes.add(e.target);
     else for(const n of e.addedNodes)nodes.add(n);
   }
   for(const n of nodes)if(n.isConnected)scan(n);
 });
 function watch(root){
   if(observed.has(root))return;
   observed.add(root);roots.add(new WeakRef(root));
   observer.observe(root,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['placeholder','aria-label','title','data-ios-label']});
   scan(root);
 }
 function apply(){
   document.documentElement.lang=lang;
   document.getElementById('langValue').textContent=names[lang];
   if(!observed.has(document.body)){
     if(lang!=='zh-CN')watch(document.body);
   }else for(const ref of [...roots]){
     const root=ref.deref();
     if(!root)roots.delete(ref);
     else if(root.isConnected)scan(root);
   }
   window.dispatchEvent(new Event('miu-language'));
 }
 function set(value){
   if(!Object.hasOwn(names,value))return;
   localStorage.setItem('miu.locale',value);lang=value;apply();
 }
 document.addEventListener('DOMContentLoaded',apply,{once:true});
 return {names,code,t,set};
})();
