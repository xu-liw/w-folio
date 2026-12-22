import { GuideEntry, AppSettings } from '../types';

export const INITIAL_ENTRIES: GuideEntry[] = [
  {
      id: 1715423891001,
      name: "究醬石頭火鍋",
      mapLink: "https://share.google/z5ISzmCGutnermjJP",
      guideRating: 3,
      guideReview: [{ id: "1", type: "text", content: "暫無評論" }],
      photoUrl: "/images/restaurant/jiojiang.jpg",
      photos: [
          "/images/restaurant/jiojiang.jpg"
      ],
      country: "臺灣",
      city: "宜蘭縣",
      address: "265宜蘭縣羅東鎮大同路42巷2號",
      cuisine: "火鍋",
      category: 'dining',
      coordinates: { lat: 24.67878, lng: 121.77123 },
      timestamp: 1715423891001,
      updatedAt: 1767052800000 // 2025-12-30
  },
  {
      id: 1715423891002,
      name: "羅東紅豆湯圓",
      mapLink: "https://share.google/4zZl0C5e0LcN6TIqs",
      guideRating: 2,
      guideReview: [{ id: "1", type: "text", content: "暫無評論" }],
      photoUrl: "/images/restaurant/lodongredbeantangyuan.jpg",
      photos: [
          "/images/restaurant/lodongredbeantangyuan.jpg"
      ],
      country: "臺灣",
      city: "宜蘭縣",
      address: "265宜蘭縣羅東鎮中山路三段180號",
      cuisine: "甜點",
      category: 'dining',
      coordinates: { lat: 24.67492, lng: 121.77095 },
      timestamp: 1715423891002,
      updatedAt: 1767052800000 // 2025-12-30
  },
  {
      id: 1715423891003,
      name: "新平價牛排館",
      mapLink: "https://maps.app.goo.gl/QRWuC7j2aNopvJgy9",
      guideRating: 2,
      guideReview: [{ id: "1", type: "text", content: "暫無評論" }],
      photoUrl: "/images/restaurant/shin_pin_jia_steak.jpg",
      photos: [
          "/images/restaurant/shin_pin_jia_steak.jpg"
      ],
      country: "臺灣",
      city: "宜蘭縣",
      address: "265宜蘭縣羅東鎮天津路8之7號",
      cuisine: "西式",
      category: 'dining',
      coordinates: { lat: 24.67812, lng: 121.76865 },
      timestamp: 1715423891003,
      updatedAt: 1767052800000 // 2025-12-30
  },
  {
      id: 1715423891004,
      name: "阿伯烤地瓜",
      mapLink: "https://maps.app.goo.gl/rygpqvBmdv4ABaJ98",
      guideRating: 1,
      guideReview: [{ id: "1", type: "text", content: "充滿職人精神的烤地瓜，但是阿伯有點重聽要大聲一點。" }],
      photoUrl: "/images/restaurant/uncle_roasts_sweet_potatoes.webp",
      photos: [
          "/images/restaurant/uncle_roasts_sweet_potatoes.webp"
      ],
      country: "臺灣",
      city: "新北市",
      address: "234新北市永和區環河西路一段95巷4弄7號",
      cuisine: "甜點",
      category: 'dining',
      coordinates: { lat: 25.01185, lng: 121.51268 },
      timestamp: 1715423891004,
      updatedAt: 1767052800000
  },
  {
      id: 1715423891005,
      name: "埃及沙威瑪王",
      mapLink: "https://maps.app.goo.gl/2BFsQhfVGHfqgHVUA",
      guideRating: 1,
      guideReview: [{ id: "1", type: "text", content: "意外的好吃，看起來沒有特別衛生，不過製作過程蠻乾淨的。雞肉風味佳，相較起來偏鹹，不過整體是好吃的。麵包鬆軟，生菜新鮮。" }],
      photoUrl: "/images/lg/coming_soon.png",
      photos: [
          "/images/lg/coming_soon.png"
      ],
      country: "臺灣",
      city: "台北市",
      address: "106臺北市大安區羅斯福路三段325號",
      cuisine: "小吃",
      category: 'dining',
      coordinates: { lat: 25.01756, lng: 121.53321 },
      timestamp: 1715423891005,
      updatedAt: 1767052800000
  },
  {
      id: 1715423891006,
      name: "淺草牛光",
      mapLink: "https://maps.app.goo.gl/ocBos46Rjd2UUj6n8",
      guideRating: 2,
      guideReview: [{ id: "1", type: "text", content: "暫無評論" }],
      photoUrl: "https://lh3.googleusercontent.com/p/AF1QipNvtX-cjv8eAQOoESoYoIz92XPFqecWIUKizl8-=w900-h482-p-k-no",
      photos: [
          "https://lh3.googleusercontent.com/p/AF1QipNvtX-cjv8eAQOoESoYoIz92XPFqecWIUKizl8-=w900-h482-p-k-no"
      ],
      country: "日本",
      city: "東京",
      address: "日本〒111-0033 Tokyo, Taito City, Hanakawado, 1 Chome−2−8 コーポ 101",
      cuisine: "日式",
      category: 'dining',
      coordinates: { lat: 35.71265, lng: 139.79905 },
      timestamp: 1715423891006,
      updatedAt: 1767052800000
  },
  {
      id: 1715423891007,
      name: "Brulee Merize Tokyo Gift Palette Store ブリュレメリゼ 東京ギフトパレット店",
      mapLink: "https://maps.app.goo.gl/cinWo6iukH6PgJtU9",
      guideRating: 3,
      guideReview: [{ id: "1", type: "text", content: "暫無評論" }],
      photoUrl: "/images/lg/coming_soon.png",
      photos: ["/images/lg/coming_soon.png"],
      country: "日本",
      city: "東京",
      address: "日本〒100-0005 Tokyo, Chiyoda City, Marunouchi, 1 Chome−9−1 JR Tokyo Station, Yaesu North Exit 「東京ギフトパレット」 内",
      cuisine: "甜點",
      category: 'dining',
      coordinates: { lat: 35.68153, lng: 139.76882 },
      timestamp: 1715423891007,
      updatedAt: 1781822400000
  },
  {
      id: 1715423891008,
      name: "喫茶店に恋して。東京駅グランスタ店",
      mapLink: "https://maps.app.goo.gl/jqgCXDoMf8pbKQo57",
      guideRating: 2,
      guideReview: [{ id: "1", type: "text", content: "暫無評論" }],
      photoUrl: "/images/lg/coming_soon.png",
      photos: ["/images/lg/coming_soon.png"],
      country: "日本",
      city: "東京",
      address: "日本〒100-0005 Tokyo, Chiyoda City, Marunouchi, 1 Chome−9−1 JR Tokyo Station, 改札内 B1F 八重洲地下中央口 グランスタ内 銀の鈴エリア エレベーター前",
      cuisine: "甜點",
      category: 'dining',
      coordinates: { lat: 35.68120, lng: 139.76710 },
      timestamp: 1715423891008,
      updatedAt: 1781822400000
  },
  {
      id: 1715423891009,
      name: "各地鐵路便當 “祭”駅弁屋 駅弁屋 祭 グランスタ東京",
      mapLink: "https://maps.app.goo.gl/9dCivzdmcFc2djk1A",
      guideRating: 1,
      guideReview: [{ id: "1", type: "text", content: "暫無評論" }],
      photoUrl: "/images/lg/coming_soon.png",
      photos: ["/images/lg/coming_soon.png"],
      country: "日本",
      city: "東京",
      address: "JR Tokyo Station, 構内, 1 Chome-9-1 Marunouchi, Chiyoda City, Tokyo 100-0005日本",
      cuisine: "日式",
      category: 'dining',
      coordinates: { lat: 35.68138, lng: 139.76755 },
      timestamp: 1715423891009,
      updatedAt: 1781822400000
  },
  {
      id: 1715423891010,
      name: "Riziere",
      mapLink: "https://maps.app.goo.gl/ofSMngugAcbPtbVJ7",
      guideRating: 2,
      guideReview: [{ id: "1", type: "text", content: "暫無評論" }],
      photoUrl: "/images/lg/coming_soon.png",
      photos: ["/images/lg/coming_soon.png"],
      country: "日本",
      city: "京都",
      address: "日本〒605-0847 Kyoto, Higashiyama Ward, Higashihashizumecho, 23番",
      cuisine: "甜點",
      category: 'dining',
      coordinates: { lat: 34.99845, lng: 135.77212 },
      timestamp: 1715423891010,
      updatedAt: 1781822400000
  },
  {
      id: 1715423891011,
      name: "Brulee Kyoto 烏丸五条店",
      mapLink: "https://maps.app.goo.gl/rX294PEMZLqHa4xs7",
      guideRating: 1,
      guideReview: [{ id: "1", type: "text", content: "暫無評論" }],
      photoUrl: "/images/lg/coming_soon.png",
      photos: ["/images/lg/coming_soon.png"],
      country: "日本",
      city: "京都",
      address: "397-2 Osakacho, Shimogyo Ward, Kyoto, 600-8177日本",
      cuisine: "甜點",
      category: 'dining',
      coordinates: { lat: 34.99612, lng: 135.75978 },
      timestamp: 1715423891011,
      updatedAt: 1781822400000
  },
  {
      id: 1715423891012,
      name: "碧華樓",
      mapLink: "https://maps.app.goo.gl/vLr5T1KQgZ92vU9B7",
      guideRating: 1,
      guideReview: [{ id: "1", type: "text", content: "暫無評論" }],
      photoUrl: "/images/lg/coming_soon.png",
      photos: ["/images/lg/coming_soon.png"],
      country: "馬來西亞",
      city: "吉隆坡",
      address: "No134, Jalan Petaling, City Centre, 50000 Kuala Lumpur, Wilayah Persekutuan Kuala Lumpur, 馬來西亞",
      cuisine: "中式",
      category: 'dining',
      coordinates: { lat: 3.14152, lng: 101.69835 },
      timestamp: 1715423891012,
      updatedAt: 1781822400000
  },
  {
      id: 1715423891013,
      name: "Spaghetti Factory Central World",
      mapLink: "https://maps.app.goo.gl/khjKg7JWBbwQ3pwt8",
      guideRating: 1,
      guideReview: [{ id: "1", type: "text", content: "暫無評論" }],
      photoUrl: "/images/lg/coming_soon.png",
      photos: ["/images/lg/coming_soon.png"],
      country: "泰國",
      city: "曼谷",
      address: "999/9 ศูนย์การค้าเซ็นทรัลเวิลด์ ชั้น 6 แขวงปทุมวัน Pathum Wan, Bangkok 10330泰國",
      cuisine: "西式",
      category: 'dining',
      coordinates: { lat: 13.74663, lng: 100.53934 },
      timestamp: 1715423891013,
      updatedAt: 1781822400000
  },
  {
      id: 1715423891014,
      name: "Warung Soto Lamongan Kuala Lumpur",
      mapLink: "https://maps.app.goo.gl/wr24uTVwKB5PR1Mu5",
      guideRating: 2,
      guideReview: [{ id: "1", type: "text", content: "暫無評論" }],
      photoUrl: "/images/lg/coming_soon.png",
      photos: ["/images/lg/coming_soon.png"],
      country: "馬來西亞",
      city: "吉隆坡",
      address: "30-3, Jalan Raja Alang Chow Kit, Kampung Baru, 50300 Kuala Lumpur, 馬來西亞",
      cuisine: "印尼料理",
      category: 'dining',
      coordinates: { lat: 3.16458, lng: 101.69982 },
      timestamp: 1715423891014,
      updatedAt: 1781822400000
  }
];

// Carousel Slides Configuration
// Updated structure to split subtitle and title
export const DINING_SLIDES = [
    { 
        image: "/images/restaurant/jiojiang.jpg", 
        entryId: 1715423891001, 
        subtitle: "當月傑出餐廳",
        title: "究醬石頭火鍋" 
    },
    { 
        image: "/images/restaurant/lodongredbeantangyuan.jpg", 
        entryId: 1715423891002, 
        subtitle: "當月傑出餐廳",
        title: "羅東紅豆湯圓" 
    },
    { 
        image: "/images/restaurant/shin_pin_jia_steak.jpg", 
        entryId: 1715423891003, 
        subtitle: "當月傑出餐廳",
        title: "新平價牛排館" 
    },
    { 
        image: "/images/restaurant/uncle_roasts_sweet_potatoes.webp", 
        entryId: 1715423891004, 
        subtitle: "當月傑出餐廳",
        title: "阿伯烤地瓜" 
    },
    { 
        image: "/images/lg/coming_soon.png", 
        entryId: 1715423891005, 
        subtitle: "當月傑出餐廳",
        title: "埃及沙威瑪王" 
    }
];

export const TRAVEL_SLIDES = [
    { image: "/images/lg/coming_soon.png", entryId: 0, subtitle: "", title: "" }
];

export const STORY_SLIDES = [
    { image: "/images/lg/coming_soon.png", entryId: 0, subtitle: "", title: "" }
];

export const INITIAL_SETTINGS: AppSettings = {
    coverImageUrl: '',
    aboutCoverImageUrl: '/images/lg/coming_soon.png',
    aboutContent: [
        { 
            id: '1', 
            type: 'text', 
            content: '這裡是 w. folio，用來放我平常做的作品，和一些想留下來的生活紀錄。\n\n最初只是想把吃過覺得不錯的店整理起來，像自己的小本子一樣，所以保留了「guide」這個名字。後來慢慢多了旅行、照片跟隨手寫下來的東西，再加上剪片、設計和偶爾自己搭的網站，乾脆全都收進同一個地方。\n\n沒有什麼宏大的主題，單純想把喜歡的、做過的、還有走過的地方好好安放。慢慢更新，有空再來逛。'
        }
    ],
    socialLinks: [
        { id: 2, label: 'Google Maps', url: 'https://maps.app.goo.gl/HFUoXgzjCadJJaSo9' }
    ]
};