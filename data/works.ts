export type WorkCategory = 'graphic' | 'digital' | 'video' | 'illustration';

export interface WorkArtifact {
  id: string;
  title: string;
  category?: WorkCategory;
  imageUrl: string;
  caption?: string;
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
      },
      {
        id: 'dieline',
        title: '外盒模擬圖',
        category: 'graphic',
        imageUrl: '/images/works/nanjiang-xunwei/box.jpg',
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
    categories: ['graphic'],
    coverUrl: '/images/works/admission/cover.jpg',
    summary:
      '《ADMISSION》是視覺傳達設計課程的期中個人作業，一組 6 頁直式輪播圖（9:16）。作品以演唱會、展覽與機票的日常票根為物件隱喻，探討大學生在公共場合單獨行動的感受，並重新詮釋「Admit One」：打孔虛線對應舒適圈邊界、撕開動作對應打破依賴，留存的存根聯則記錄獨自經歷的完整記憶。\n\n設計決策上，保留具動作張力的撕裂設計；並在標題「Tear Alone the Line」的 Alone 後方加上半透明字母 g，避免雙關修辭被誤認為拼字錯誤。\n\n實際執行時，我測量了真實票券比例、在 Canva 中繪製幾何造型與打孔細節，並拍攝個人收藏的實體票根，再以三項格式塔原則應用：單一票券跨頁延伸建立延續性、傾斜缺口搭配閉合律呈現撕開動態，並以矩形框收納資訊形成共同區域。',
    liveUrl: 'https://xu-liw.github.io/-ADMISSION-/',
    allowEmbed: true,
    embedAspect: 'portrait',
    artifacts: [],
    credits: [],
  },
];
