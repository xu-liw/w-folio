export type WorkCategory = 'graphic' | 'digital' | 'video' | 'illustration';

export interface WorkArtifact {
  id: string;
  title: string;
  category?: WorkCategory;
  imageUrl: string;
  caption?: string;
  featured?: boolean;
}

export interface WorkCredit {
  name: string;
  role: string;
}

export interface WorkProject {
  id: string;
  number: string;
  name: string;
  zhTitle: string;
  date: string;
  isGroup: boolean;
  myRole: string;
  medium?: string;
  categories: WorkCategory[];
  coverUrl: string;
  summary: string;
  liveUrl?: string;
  allowEmbed?: boolean;
  embedAspect?: 'default' | 'video' | 'portrait';
  videoUrl?: string;
  artifacts: WorkArtifact[];
  credits: WorkCredit[];
}

export const WORK_CATEGORIES: { id: WorkCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'all' },
  { id: 'graphic', label: 'graphic' },
  { id: 'digital', label: 'digital' },
  { id: 'video', label: 'video' },
  { id: 'illustration', label: 'illustration' },
];

export const WORK_PROJECTS: WorkProject[] = [
  {
    id: 'shengxing-167',
    number: '01',
    name: 'Shengxing 167',
    zhTitle: '山線未眠 167 | 1998 勝興・回憶舊山線線上策展',
    date: '2026.12',
    isGroup: true,
    myRole: '策展規劃及網頁開發、海報設計',
    medium: 'Google AI Studio, GitHub Pages, Adobe Illustrator, Adobe Photoshop',
    categories: ['digital', 'graphic'],
    coverUrl: '/images/works/shengxing-167/cover.jpg',
    summary:
      '這是一場以 1998 年 9 月 23 日 21:10 末班莒光 167 次停駛夜為切點的線上策展。展覽以勝興車站為核心，串聯三義到豐原沿線 13 件站牌、建築與鐵道設備檔案，希望觀眾能看見舊山線在觀光印象之外的工程與聚落脈絡。\n\n這是四人團隊合作的期末專題，我負責策展規劃與網頁開發，其餘組員分別負責文本撰述、音效製作與插畫攝影。網站以 React（搭配 Tailwind CSS 樣式結構）開發並部署於 GitHub Pages，支援繁中、英、日三語切換，同時實作了觀展回饋表單、Canvas 煙火動畫，以及 Google Search Console 索引與結構化資料設定。\n\n開發時我建立了直式與橫式兩套地圖座標系統，處理不同螢幕方向的雙向捲動與列車定位；也改用 useRef 修正 useEffect 閉包導致煙火排程提前中斷的問題，確保集滿 12 件故事後能順利放完長版謝幕動畫。',
    liveUrl: 'https://xu-liw.github.io/167-Shengxing/',
    allowEmbed: true,
    artifacts: [
      {
        id: 'poster',
        title: '宣傳海報',
        category: 'graphic',
        imageUrl: '/images/works/shengxing-167/poster.webp',
        featured: true,
      },
    ],
    credits: [
      { name: '陳主卉', role: '文本撰述與編排' },
      { name: '陳宏倫', role: '聽景設計及音效製作' },
      { name: '謝妮霓', role: '視覺插畫與攝影' },
    ],
  },
  {
    id: 'printdefect-inspector',
    number: '02',
    name: 'PrintDefect Inspector',
    zhTitle: '印刷瑕疵檢測系統',
    date: '2026.12',
    isGroup: false,
    myRole: '程式開發',
    medium: 'Python, PyTorch (Faster R-CNN), PySide6',
    categories: ['digital'],
    coverUrl: '/images/works/printdefect-inspector/cover.jpg',
    summary:
      '印刷品如果出現刮痕或墨漬，在一般白光下不難發現，但只要環境光偏黃或變暗，相機拍出來的顏色就會跑偏，常讓程式漏抓瑕疵。這個專題測試改用「把亮度與色彩分開記錄」的 CIELAB 色彩空間，能否讓電腦在不同燈光下更穩定地找出瑕疵。\n\n我拍攝 8 張印張並標註瑕疵位置，依原圖分組擴增為 60 張避免訓練與測試資料混用，再以 PyTorch 訓練 Faster R-CNN 偵測模型，比較三種色彩設定的表現。最後以 PySide6 寫成桌面介面，支援四種模型同時比對、調整判讀嚴格度、過濾重複框（NMS），也加上滑鼠提示與說明，方便第一次使用的人看懂結果。\n\n實驗發現，直接套用 CIELAB 效果反而不如傳統 RGB，加入訓練集專屬的 Z-score 正規化（把數值拉回相同範圍）後，黃光下的偵測指標 mAP@0.5 升至 0.6146、平均框選重疊度（IoU）達 0.2746。另外我也追蹤 40 輪訓練曲線找出最佳停止時機，並另寫背景相減腳本（Golden Reference），實測如何抵銷複雜印刷底圖、凸顯刮痕。',
    videoUrl: '',
    artifacts: [
      {
        id: 'guideline',
        title: '核心架構與方法論圖',
        imageUrl: '/images/works/printdefect-inspector/guideline.jpg',
        featured: false,
      },
    ],
    credits: [],
  },
  {
    id: 'nanjiang-xunwei',
    number: '03',
    name: 'Nanjiang Xunwei',
    zhTitle: '南江洵味・叁洵風味湯底禮盒',
    date: '2026.12',
    isGroup: true,
    myRole: '包裝背面設計、禮盒設計',
    medium: 'Adobe Illustrator',
    categories: ['graphic'],
    coverUrl: '/images/works/nanjiang-xunwei/cover.webp',
    summary:
      '以苗栗南庄「三工三旬，一味南尋」為核心，將客家酸菜（洵酸香）、南薑咖哩（洵咖哩）與剁椒（洵剁椒）三款湯底收進 185 × 150 × 275 mm 的日式交叉鎖底禮盒。配色捨棄直白的生鮮食材色，轉以低飽和度的山嵐青、暖陽琥珀與陶甕丹紅，呼應南江山城的地景光影，也象徵日曬、慢熬與甕釀的時間工藝。\n\n我負責外盒結構、連續印花與背面法定標示排版，全程以 Adobe Illustrator 執行刀模整合與資訊編排。為了讓背面資訊好讀又不顯擁擠，三款口味的成分與營養標示採並排呈現，並補齊保存方式、過敏原、警語、出品單位與烹調說明；側邊則撰寫三旬綜合小故事，搭配棉繩提孔預留出舒適的視覺間距。\n\n底紋設計初期參考工整的精品老花排法，但三元素磚形錯位容易連成斜向條紋，視覺偏硬。後來加入豆皮作為第四個元素，改用 4 × 4 梅花排無縫循環，再借鏡日本知名品牌的有機錯落手法微調高低、角度與色彩輪替，同時把正面上半部留白、壓低印花不透明度，讓書法標準字與底紋各自清楚。',
    artifacts: [
      {
        id: 'bags',
        title: '風味湯底包裝模擬圖',
        category: 'graphic',
        imageUrl: '/images/works/nanjiang-xunwei/bags.jpg',
        featured: true,
      },
      {
        id: 'dieline',
        title: '外盒模擬圖',
        category: 'graphic',
        imageUrl: '/images/works/nanjiang-xunwei/box.jpg',
        featured: true,
      },
    ],
    credits: [
      { name: '謝妮霓', role: '包裝正面設計、插圖繪製' },
      { name: '簡珮安', role: 'AI模擬圖生成' },
      { name: '盧莉恩', role: 'LOGO設計' },
    ],
  },
  {
    id: 'admission',
    number: '04',
    name: 'ADMISSION',
    zhTitle: '門票',
    date: '2026.11',
    isGroup: false,
    myRole: '海報設計',
    medium: 'Canva, Ticket Stub Photography',
    categories: ['graphic'],
    coverUrl: '/images/works/admission/cover.webp',
    summary:
      '《ADMISSION》是視覺傳達設計課程的期中個人作業，一組 6 頁直式輪播圖（9:16）。作品以演唱會、展覽與機票的日常票根為物件隱喻，探討大學生在公共場合單獨行動的感受，並重新詮釋「Admit One」：打孔虛線對應舒適圈邊界、撕開動作對應打破依賴，留存的存根聯則記錄獨自經歷的完整記憶。\n\n設計決策上，保留具動作張力的撕裂設計；並在標題「Tear Alone the Line」的 Alone 後方加上半透明字母 g，避免雙關修辭被誤認為拼字錯誤。\n\n實際執行時，我測量了真實票券比例、在 Canva 中繪製幾何造型與打孔細節，並拍攝個人收藏的實體票根，再以三項格式塔原則應用：單一票券跨頁延伸建立延續性、傾斜缺口搭配閉合律呈現撕開動態，並以矩形框收納資訊形成共同區域。',
    liveUrl: 'https://xu-liw.github.io/-ADMISSION-/',
    allowEmbed: true,
    embedAspect: 'portrait',
    artifacts: [],
    credits: [],
  },
  {
    id: 'the-party-lion',
    number: '05',
    name: 'The Party Lion',
    zhTitle: '團康會大獅',
    date: '2026.6',
    isGroup: true,
    myRole: '藝術總監、動畫、後期製作、音效設計',
    medium: 'Studio Production, CapCut, Canva',
    categories: ['video', 'graphic'],
    coverUrl: '/images/works/the-party-lion/cover.jpg',
    summary:
      '《團康會大獅》是課程「燈光、音效技術」期末製作的棚內綜藝節目，全片約 40 分鐘，上架 YouTube 時拆分為上下兩集。團隊在攝影棚內以紙造樹林、滿地楓葉與暖黃光營造野地童軍露營氛圍，並結合四個低門檻團康遊戲與陣營臥底機制，打造適合全年齡觀看、輕鬆好懂的團體競賽。\n\n本次團隊合作專題中，我擔任藝術總監、後期製作，並負責片頭動畫與音效設計。前期與導播、攝影及主持共同規劃視覺與節奏；後期則自行設計多款素材，製作 15 秒的片頭動畫與片中字卡。在保留五個原始標準字的前提下，結合楓葉飛散開場、橘色箭頭貫穿、線圈彈開與徽章砸下震動收尾，同時補上風聲、撞擊聲等環境與轉場音效。\n\n片頭長度最初設定為 20 秒，後來為了讓綜藝節奏更緊湊、減少等待感，決定壓縮至 15 秒並讓各段動態銜接更密。此專案讓我在有限的學生製片條件下，練習同時掌握視覺調性、動態節奏與聲音層次。',
    videoUrl: 'https://youtu.be/ldzVrdwkdwQ?si=GOOZVvVm43hx_5aC',
    artifacts: [
      {
        id: '1',
        title: '上集封面',
        category: 'graphic',
        imageUrl: '/images/works/the-party-lion/1.webp',
        featured: false,
      },
      {
        id: '2',
        title: '下集封面',
        category: 'graphic',
        imageUrl: '/images/works/the-party-lion/2.webp',
        featured: false,
      },
    ],
    credits: [
      { name: '祝濬清', role: '指導老師' },
      { name: '李奕辰', role: '導播、燈光' },
      { name: '陳亞實', role: '助理導播、燈光' },
      { name: '叢盈日', role: '現場指導、攝影、燈光' },
      { name: '林廷璇、房玉婕', role: '攝影、燈光' },
      { name: '陳柔伊', role: '主持' },
      { name: '吳侑璇、李正菊、崔馨予、陳主卉、盧乙德、謝妮霓', role: '節目來賓' },
    ],
  },
  {
    id: 'midwife',
    number: '06',
    name: 'Midwife+',
    zhTitle: '孕助醫＋',
    date: '2026.7',
    isGroup: true,
    myRole: '網站架設、內容規劃',
    medium: 'Google AI Studio, GitHub Pages',
    categories: ['graphic', 'digital'],
    coverUrl: '/images/works/midwife/cover.jpg',
    summary:
      '「孕助醫＋」是我在臺北市立聯合醫院婦幼院區進行公衛實習期間，與夥伴針對醫師與助產師共同照護（醫助共照）理念所製作的多媒體微學習網站。起因是我們在門診第一線觀察到，許多初次懷孕的準媽媽面對生產充滿焦慮，常覺得自己還沒準備好。這份現場觀察直接決定了網站的資訊架構與文案方向：我們捨棄單向宣導的醫療術語，改以傾聽與陪伴的視角拆解知識，讓準父母能依自身步調消化生產選擇。\n\n網站的內容規劃與臨床素材蒐集由組員共同分擔，而我主要負責網站架設，使用 Google AI Studio 協助建置微學習頁面，並部署至 GitHub Pages 上線。\n\n設計過程裡，我把原本偏向衛教海報的資訊轉化為容易閱讀的網頁單元，讓衛教專業與介面編排能彼此配合。這段實習經歷後來也成為我獲得 2026 年臺師大實習故事競賽圖文組第一名作品《媽媽，成為母親的路上》的基礎。',
    liveUrl: 'https://lianhefuyou.github.io/Midwife-/',
    allowEmbed: true,
    artifacts: [
      {
        id: '1',
        title: '《媽媽，成為母親的路上》',
        imageUrl: '/images/works/midwife/1.jpg',
        featured: false,
      },
    ],
    credits: [
      { name: '王麗盈、柯子凡、陳薇芹', role: '內容規劃、臨床資料與問卷蒐集' },
    ],
  },
  {
    id: 'draw-you-flowers',
    number: '07',
    name: 'Draw You Flowers',
    zhTitle: '我把你畫成花',
    date: '2025.12',
    isGroup: false,
    myRole: '繪圖',
    medium: 'Oil Pastel on Pastel Paper',
    categories: ['illustration'],
    coverUrl: '/images/works/draw-you-flowers/cover.jpg',
    summary:
      '這是一幅用油性粉彩畫的夜間靜物。左上方掛著一顆大得有點誇張的滿月，光暈在深藍色夜空裡暈開，底下稍微泛白、帶點顆粒感的藍色桌面也映著一點月光。\n\n畫面中間放著一個曲線歪歪扭扭、比例很怪的暗紅色花瓶，瓶口和邊緣勾了亮橘紅色的線，底座墊著一圈放射狀的白色小盤。裡面插著隨手畫上的幾枝綠葉，夾著白花和兩朵黃色的小花，保留了油性粉彩厚實堆疊、露出紙紋的筆觸。\n\n月亮太大、花瓶很怪，花也只是單純地畫出來——所有不太合常理的比例湊在一起，反而莫名安靜又和諧。大概世界本來就是這個樣子吧。',
    artifacts: [],
    credits: [],
  },
  {
    id: 'the-three-cottages',
    number: '08',
    name: 'The Three Cottages',
    zhTitle: '三小屋',
    date: '2025.12',
    isGroup: false,
    myRole: '繪圖',
    medium: 'Colored Pencil on Drawing Paper',
    categories: ['illustration'],
    coverUrl: '/images/works/the-three-cottages/cover.jpg',
    summary:
      '這是一幅用色鉛筆畫的白川鄉「三小屋」。畫面下半部被一整片亮綠色的草地填滿，用直向的細密筆觸一層一層疊出陽光下的層次，上方則整齊地排列著三棟標誌性的合掌造茅草屋，屋頂邊緣帶點暖橘色的受光面，搭配後方深綠色的樹叢與淡藍色天空。\n\n把畫面留給大面積的綠地，屋子和白色的窗戶安靜地待在遠方，看起來像明信片一樣舒服。\n\n雖然畫都畫好了，白川鄉也是真的很想去啦，不過我也真的滿怕遇到熊的。',
    artifacts: [],
    credits: [],
  },
  {
    id: 'fish',
    number: '09',
    name: 'Fish',
    zhTitle: '我是一隻魚',
    date: '2025.12',
    isGroup: false,
    myRole: '繪圖',
    medium: 'Fineliner Pen on Drawing Paper',
    categories: ['illustration'],
    coverUrl: '/images/works/fish/cover.jpg',
    summary:
      '這是一幅用代針筆繪製的黑白禪繞畫，以類似小丑魚的輪廓為主角，在身體的不同區塊填滿完全不一樣的圖樣——頭部是密集的黑白幾何三角、前段疊著帶有排線的魚鱗與黑底白點的胸鰭，後半身則是視覺張力很強的放射狀黑白旋渦棋盤格，尾鰭再用交錯的斜線拼貼收尾，中間留了一段乾淨的白條紋加上細微點描，讓整隻魚在密集的線條裡不會顯得太滿。\n\n魚身兩旁穿插著帶點編織感的水草和圓弧狀的珊瑚，背景則用粗黑線分割出流動的區塊，分別填入不同方向的平行線與小圓點。\n\n如果這世界真的有長得這麼奇怪的魚，養在家裡客廳的水族箱裡應該會滿帥的。',
    artifacts: [],
    credits: [],
  },
];
