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
    summary: '以勝興車站與舊山線為主題的線上策展專題，整合互動網站與宣傳海報。',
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
    summary: '印刷瑕疵檢測工具與 GUI 操作介面，附核心架構與方法論說明圖。',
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
    coverUrl: '/images/works/nanjiang-xunwei/cover.jpg',
    summary: '叁洵風味湯底禮盒包裝設計，包含外盒視覺、內袋包裝與結構刀模。',
    artifacts: [
      {
        id: 'bags',
        title: '風味湯底包裝',
        category: 'graphic',
        imageUrl: '/images/works/nanjiang-xunwei/bags.jpg',
      },
      {
        id: 'dieline',
        title: '外盒刀模',
        category: 'graphic',
        imageUrl: '/images/works/nanjiang-xunwei/dieline.jpg',
      },
    ],
    credits: [
      { name: '謝妮霓', role: '包裝正面設計、插圖繪製' },
      { name: '簡珮安', role: '設計海報、AI模擬圖生成' },
      { name: '盧莉恩', role: '行銷海報、LOGO設計' },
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
    summary: '以票根意象發展的直式系列海報設計。',
    artifacts: [],
    credits: [],
  },
];
