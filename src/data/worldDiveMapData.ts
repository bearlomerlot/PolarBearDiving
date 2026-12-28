import { TopographyType } from '../types/dive';

export interface WorldDiveSiteInfo {
  name: string;
  region: string;
  bestSeason: string;
  difficulty: 'OW' | 'AOW' | 'Deep' | 'Tech';
  maxDepthM: number;
  info: string;
  lat?: number;
  lng?: number;
  topography?: TopographyType;
  builtInSiteId?: string;
}

export interface CountryDiveProfile {
  code: string;
  countryZh: string;
  countryEn: string;
  regionGroup: 'Asia-Pacific' | 'Americas' | 'Europe & Atlantic' | 'Red Sea & Africa';
  lat: number;
  lng: number;
  sites: WorldDiveSiteInfo[];
}

export function resolveWorldSiteCoords(
  country: CountryDiveProfile,
  site: WorldDiveSiteInfo,
  idx: number
): { lat: number; lng: number } {
  if (typeof site.lat === 'number' && typeof site.lng === 'number') {
    return { lat: site.lat, lng: site.lng };
  }
  const angle = idx * 1.256637; // 2*pi/5
  const radius = 0.65 + (idx % 2) * 0.35;
  return {
    lat: Math.round((country.lat + Math.sin(angle) * radius * 0.7) * 1000) / 1000,
    lng: Math.round((country.lng + Math.cos(angle) * radius) * 1000) / 1000,
  };
}

export const WORLD_DIVE_COUNTRIES: CountryDiveProfile[] = [
  {
    code: 'TW',
    countryZh: '台灣',
    countryEn: 'Taiwan',
    regionGroup: 'Asia-Pacific',
    lat: 23.5,
    lng: 121.0,
    sites: [
      { name: '墾丁・出水口 & 後壁湖', region: '屏東恆春', bestSeason: '4月–10月', difficulty: 'OW', maxDepthM: 22, info: '黑潮溫暖海域，豐富珊瑚礁、海龜與熱帶魚群。', lat: 21.932, lng: 120.745, topography: 'coral-reef', builtInSiteId: 'kenting-houbihu' },
      { name: '綠島・石朗大香菇 & 鋼鐵礁', region: '台東綠島', bestSeason: '4月–11月', difficulty: 'AOW', maxDepthM: 35, info: '能見度常達 30-40m，世界知名燕魚群與海底郵筒。', lat: 22.652, lng: 121.473, topography: 'coral-reef', builtInSiteId: 'green-island-shihlang' },
      { name: '蘭嶼・八代灣大沈船', region: '台東蘭嶼', bestSeason: '5月–9月', difficulty: 'AOW', maxDepthM: 38, info: '全台最大 40m+ 沈船，船身覆滿海扇與巨型魚群。', lat: 22.025, lng: 121.558, topography: 'shipwreck', builtInSiteId: 'orchid-island-wreck' },
      { name: '小琉球・花瓶岩 & 杉福破沈船', region: '屏東琉球', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 24, info: '極高機率與綠蠵龜共游，冬季不受東北季風影響。', lat: 22.356, lng: 120.381, topography: 'coral-reef' },
      { name: '東北角・龍洞 & 潮境公園', region: '新北/基隆', bestSeason: '5月–9月', difficulty: 'OW', maxDepthM: 25, info: '豐富海蛞蝓微距生態、軟絲產房與火山岩地形。', lat: 25.113, lng: 121.919, topography: 'steep-wall' },
    ],
  },
  {
    code: 'JP',
    countryZh: '日本',
    countryEn: 'Japan',
    regionGroup: 'Asia-Pacific',
    lat: 33.5,
    lng: 136.5,
    sites: [
      { name: '沖繩・真榮田岬青之洞窟', region: '沖繩恩納', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 20, info: '世界級寶藍洞穴光影奇景與熱帶魚群。', lat: 26.444, lng: 127.772, topography: 'steep-wall', builtInSiteId: 'okinawa-blue-cave' },
      { name: '慶良間諸島・阿嘉島', region: '沖繩慶良間', bestSeason: '4月–11月', difficulty: 'OW', maxDepthM: 30, info: '慶良間藍高能見度與密集造礁珊瑚。', lat: 26.197, lng: 127.281, topography: 'coral-reef' },
      { name: '石垣島・川平石崎 Manta Scramble', region: '沖繩八重山', bestSeason: '5月–11月', difficulty: 'AOW', maxDepthM: 25, info: '全球最高機率遇見鬼蝠魟清潔站的夢幻潛點。', lat: 24.477, lng: 124.132, topography: 'coral-reef' },
      { name: '靜岡・神子元島 (Mikomoto)', region: '伊豆半島', bestSeason: '7月–10月', difficulty: 'Deep', maxDepthM: 35, info: '強流黑潮海域，上百隻鎚頭鯊群聚洄游。', lat: 34.573, lng: 138.944, topography: 'steep-wall', builtInSiteId: 'mikomoto-hammerheads' },
      { name: '千葉・館山伊戶 (Shark Scramble)', region: '千葉縣', bestSeason: '全年皆宜', difficulty: 'AOW', maxDepthM: 25, info: '數百隻皺唇鯊與赤魟環繞的鯊魚風暴體驗。', lat: 34.962, lng: 139.776, topography: 'coral-reef', builtInSiteId: 'tateyama-shark-scramble' },
      { name: '與那國島・海底遺跡', region: '沖繩與那國', bestSeason: '12月–3月', difficulty: 'AOW', maxDepthM: 30, info: '神祕階梯狀巨石遺跡與冬季鎚頭鯊群。', lat: 24.436, lng: 123.012, topography: 'steep-wall', builtInSiteId: 'yonaguni-monument' },
    ],
  },
  {
    code: 'PH',
    countryZh: '菲律賓',
    countryEn: 'Philippines',
    regionGroup: 'Asia-Pacific',
    lat: 10.3,
    lng: 123.9,
    sites: [
      { name: '墨寶沙丁魚風暴 (Moalboal)', region: '宿霧', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 25, info: '百萬隻沙丁魚在岸邊形成遮天蔽日的銀色魚球。', lat: 9.946, lng: 123.366, topography: 'steep-wall' },
      { name: '媽媽島・Monad Shoal 長尾鯊', region: '宿霧北端', bestSeason: '11月–5月', difficulty: 'AOW', maxDepthM: 30, info: '清晨固定造訪清潔站的長尾鯊世界唯一穩定潛點。', lat: 11.309, lng: 124.197, topography: 'steep-wall' },
      { name: '圖巴塔哈群礁 (Tubbataha)', region: '蘇祿海', bestSeason: '3月–6月', difficulty: 'AOW', maxDepthM: 40, info: '世界遺產級船宿秘境，鯨鯊、雙髻鯊與垂直珊瑚壁。', lat: 8.854, lng: 119.919, topography: 'steep-wall' },
      { name: '科隆島二戰沈船群 (Coron)', region: '巴拉望', bestSeason: '10月–5月', difficulty: 'AOW', maxDepthM: 38, info: '多艘保存完整的二戰日軍大型軍艦沈船探索。', lat: 11.983, lng: 120.132, topography: 'shipwreck' },
      { name: '阿尼洛 (Anilao)', region: '八打雁', bestSeason: '11月–5月', difficulty: 'OW', maxDepthM: 28, info: '全球水下微距攝影之都，數百種稀有海蛞蝓與鬼龍。', lat: 13.733, lng: 120.927, topography: 'coral-reef' },
    ],
  },
  {
    code: 'ID',
    countryZh: '印尼',
    countryEn: 'Indonesia',
    regionGroup: 'Asia-Pacific',
    lat: -1.5,
    lng: 120.5,
    sites: [
      { name: '四王群島 (Raja Ampat)', region: '西巴布亞', bestSeason: '10月–4月', difficulty: 'AOW', maxDepthM: 35, info: '全球海洋生物多樣性心臟地帶，600+ 種珊瑚。', lat: -0.506, lng: 130.654, topography: 'coral-reef', builtInSiteId: 'raja-ampat-garden' },
      { name: '科莫多國家公園 (Komodo)', region: '努沙登加拉', bestSeason: '4月–11月', difficulty: 'AOW', maxDepthM: 35, info: '強流放流聖地，鬼蝠魟大道與色彩爆棚軟珊瑚。', lat: -8.543, lng: 119.488, topography: 'steep-wall' },
      { name: '峇里島・圖蘭奔自由號沈船', region: '峇里島', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 30, info: '岸潛即可抵達的 120 米美軍貨輪沈船。', lat: -8.274, lng: 115.593, topography: 'shipwreck' },
      { name: '藍碧海峽 (Lembeh Strait)', region: '北蘇拉威西', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 25, info: '黑沙垃圾潛水聖地，擬態章魚與火焰烏賊天堂。', lat: 1.448, lng: 125.228, topography: 'coral-reef' },
      { name: '美娜多・布納肯大斷層', region: '北蘇拉威西', bestSeason: '4月–11月', difficulty: 'OW', maxDepthM: 40, info: '壯觀垂直珊瑚懸崖與高密度綠蠵龜群。', lat: 1.615, lng: 124.756, topography: 'steep-wall' },
    ],
  },
  {
    code: 'MY',
    countryZh: '馬來西亞',
    countryEn: 'Malaysia',
    regionGroup: 'Asia-Pacific',
    lat: 4.1,
    lng: 118.6,
    sites: [
      { name: '詩巴丹・梭魚角 (Barracuda Point)', region: '沙巴仙本那', bestSeason: '3月–11月', difficulty: 'AOW', maxDepthM: 35, info: '世界五大潛點之一，龐大海狼風暴與百隻海龜。', lat: 4.122, lng: 118.629, topography: 'steep-wall' },
      { name: '詩巴丹・龜洞 (Turtle Tomb)', region: '沙巴仙本那', bestSeason: '3月–11月', difficulty: 'Tech', maxDepthM: 25, info: '神祕石灰岩水下洞穴系統。', lat: 4.113, lng: 118.634, topography: 'steep-wall' },
      { name: '馬布島 (Mabul)', region: '沙巴', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 22, info: '微距生物樂園，藍環章魚與豆丁海馬。', lat: 4.246, lng: 118.630, topography: 'coral-reef' },
      { name: '拉央拉央島 (Layang-Layang)', region: '南沙海域', bestSeason: '3月–8月', difficulty: 'Deep', maxDepthM: 40, info: '深海環礁壁，成群雙髻鯊洄游。', lat: 7.375, lng: 113.842, topography: 'steep-wall' },
      { name: '停泊島 & 熱浪島', region: '登嘉樓', bestSeason: '4月–9月', difficulty: 'OW', maxDepthM: 24, info: '平靜溫暖海域，適合初學考照與礁鯊觀察。', lat: 5.908, lng: 102.749, topography: 'coral-reef' },
    ],
  },
  {
    code: 'TH',
    countryZh: '泰國',
    countryEn: 'Thailand',
    regionGroup: 'Asia-Pacific',
    lat: 8.6,
    lng: 97.6,
    sites: [
      { name: '斯米蘭群島・象頭岩', region: '安達曼海', bestSeason: '11月–4月', difficulty: 'AOW', maxDepthM: 35, info: '巨大花崗岩水下拱門隧道與鯨鯊造訪。', lat: 8.627, lng: 97.641, topography: 'steep-wall' },
      { name: '黎塞留岩 (Richelieu Rock)', region: '蘇林群島', bestSeason: '11月–4月', difficulty: 'AOW', maxDepthM: 35, info: '馬蹄形孤礁覆滿紫紅軟珊瑚，鯨鯊與鬼蝠魟熱點。', lat: 9.363, lng: 98.021, topography: 'coral-reef' },
      { name: '龜島・春蓬尖塔 (Chumphon Pinnacle)', region: '泰國灣', bestSeason: '3月–9月', difficulty: 'AOW', maxDepthM: 32, info: '花崗岩柱群聚巨型石斑、海狼與牛鯊。', lat: 10.172, lng: 99.782, topography: 'steep-wall' },
      { name: '皮皮島・Bida Nok', region: '喀比', bestSeason: '11月–5月', difficulty: 'OW', maxDepthM: 26, info: '豹紋鯊與黑鰭礁鯊出沒的石灰岩壁。', lat: 7.651, lng: 98.765, topography: 'coral-reef' },
      { name: '象島・HTMS Chang 沈船', region: '桐艾府', bestSeason: '11月–4月', difficulty: 'AOW', maxDepthM: 30, info: '泰國最大人工沈船，超過 100 米長。', lat: 11.889, lng: 102.275, topography: 'shipwreck' },
    ],
  },
  {
    code: 'PW',
    countryZh: '帛琉',
    countryEn: 'Palau',
    regionGroup: 'Asia-Pacific',
    lat: 7.3,
    lng: 134.5,
    sites: [
      { name: '藍角 (Blue Corner)', region: '帛琉外礁', bestSeason: '11月–5月', difficulty: 'AOW', maxDepthM: 32, info: '使用流鉤掛在礁緣，欣賞數十隻灰礁鯊與拿破崙魚巡游。', lat: 7.136, lng: 134.221, topography: 'steep-wall', builtInSiteId: 'palau-blue-corner' },
      { name: '藍洞 (Blue Holes)', region: '帛琉', bestSeason: '11月–5月', difficulty: 'AOW', maxDepthM: 38, info: '四座相連海底豎井透出壯麗神聖光柱。', lat: 7.134, lng: 134.229, topography: 'steep-wall' },
      { name: '德國水道 (German Channel)', region: '帛琉', bestSeason: '11月–5月', difficulty: 'OW', maxDepthM: 25, info: '鬼蝠魟清潔站與大群魚球。', lat: 7.129, lng: 134.281, topography: 'coral-reef' },
      { name: '大斷層 (Big Drop Off)', region: '貝里琉', bestSeason: '11月–5月', difficulty: 'OW', maxDepthM: 35, info: '垂直落差數百米的壯觀珊瑚牆。', lat: 7.110, lng: 134.236, topography: 'steep-wall' },
      { name: '烏龍水道 (Ulong Channel)', region: '帛琉', bestSeason: '11月–5月', difficulty: 'AOW', maxDepthM: 24, info: '高速放流水道盡頭的巨大玫瑰珊瑚園。', lat: 7.289, lng: 134.262, topography: 'coral-reef' },
    ],
  },
  {
    code: 'MV',
    countryZh: '馬爾地夫',
    countryEn: 'Maldives',
    regionGroup: 'Asia-Pacific',
    lat: 3.2,
    lng: 73.2,
    sites: [
      { name: '阿里環礁・Maaya Thila', region: '北阿里環礁', bestSeason: '12月–4月', difficulty: 'AOW', maxDepthM: 30, info: '知名夜潛與白天礁鯊、鰺魚風暴聖地。', lat: 4.075, lng: 72.885, topography: 'coral-reef' },
      { name: '芭環礁・Hanifaru Bay (浮潛/周邊)', region: '芭環礁', bestSeason: '6月–10月', difficulty: 'OW', maxDepthM: 20, info: '西南季風季上百隻鬼蝠魟聚集濾食。', lat: 5.174, lng: 73.144, topography: 'coral-reef' },
      { name: '南阿里環礁・鯨鯊角', region: '南阿里', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 25, info: '全年穩定遇見幼年與成年鯨鯊巡游。', lat: 3.479, lng: 72.864, topography: 'coral-reef', builtInSiteId: 'maldives-manta-point' },
      { name: '瓦武環礁・Alimatha 夜潛', region: '瓦武環礁', bestSeason: '12月–4月', difficulty: 'AOW', maxDepthM: 22, info: '數十隻護士鯊與巨型魟魚夜間共舞。', lat: 3.595, lng: 73.498, topography: 'coral-reef' },
      { name: '福阿穆拉庫 (Fuvahmulah)', region: '南部赤道', bestSeason: '1月–4月', difficulty: 'Deep', maxDepthM: 40, info: '「虎鯊之都」外洋環礁，長尾鯊與遠洋魔鬼魚同框。', lat: -0.298, lng: 73.424, topography: 'steep-wall' },
    ],
  },
  {
    code: 'AU',
    countryZh: '澳洲',
    countryEn: 'Australia',
    regionGroup: 'Asia-Pacific',
    lat: -18.2,
    lng: 147.6,
    sites: [
      { name: '大堡礁・Cod Hole 鱈魚洞', region: '昆士蘭', bestSeason: '6月–11月', difficulty: 'OW', maxDepthM: 24, info: '巨型土豆石斑好奇貼近潛水員面鏡。', lat: -14.663, lng: 145.661, topography: 'coral-reef' },
      { name: '大堡礁・Osprey Reef', region: '珊瑚海', bestSeason: '6月–11月', difficulty: 'AOW', maxDepthM: 40, info: '能見度常達 40 米的遠洋珊瑚礁，鯊魚餵食點。', lat: -13.866, lng: 146.618, topography: 'steep-wall' },
      { name: 'SS Yongala 永加拉號沈船', region: '湯斯維爾', bestSeason: '4月–11月', difficulty: 'AOW', maxDepthM: 30, info: '百年歷史巨輪沈船，海蛇、牛鯊與魔鬼魚聚集。', lat: -19.304, lng: 147.624, topography: 'shipwreck' },
      { name: '寧格魯礁・Navy Pier', region: '西澳', bestSeason: '3月–10月', difficulty: 'OW', maxDepthM: 16, info: '碼頭橋墩下密密麻麻的鬚鯊、海龜與魚群。', lat: -21.821, lng: 114.185, topography: 'coral-reef' },
      { name: '南澳海神海龍棲地 (Rapid Bay)', region: '阿得雷德', bestSeason: '11月–4月', difficulty: 'OW', maxDepthM: 14, info: '尋找世界罕見的葉海龍 (Leafy Seadragon) 聖地。', lat: -35.524, lng: 138.187, topography: 'kelp-forest' },
    ],
  },
  {
    code: 'FM',
    countryZh: '密克羅尼西亞 (楚克/雅浦)',
    countryEn: 'Micronesia',
    regionGroup: 'Asia-Pacific',
    lat: 7.4,
    lng: 151.8,
    sites: [
      { name: '楚克潟湖・富士川丸 (Fujikawa Maru)', region: '楚克', bestSeason: '全年皆宜', difficulty: 'AOW', maxDepthM: 34, info: '艙內保留零式戰機機身與滿滿軟珊瑚的世界第一沈船墓場。', lat: 7.345, lng: 151.882, topography: 'shipwreck', builtInSiteId: 'truk-shipwreck' },
      { name: '楚克潟湖・平安丸 (Heian Maru)', region: '楚克', bestSeason: '全年皆宜', difficulty: 'Deep', maxDepthM: 36, info: '155 米長潛艇補給艦，魚雷與潛望鏡歷歷在目。', lat: 7.386, lng: 151.855, topography: 'shipwreck' },
      { name: '楚克・三藩市丸 (San Francisco Maru)', region: '楚克', bestSeason: '全年皆宜', difficulty: 'Tech', maxDepthM: 60, info: '甲板上停放著二戰坦克與水雷的經典深水沈船。', lat: 7.367, lng: 151.902, topography: 'shipwreck' },
      { name: '雅浦島・Miil Channel', region: '雅浦', bestSeason: '12月–4月', difficulty: 'OW', maxDepthM: 22, info: '清澈水道內的鬼蝠魟清潔站與交配儀式。', lat: 9.546, lng: 138.071, topography: 'coral-reef' },
      { name: '雅浦島・Vertigo 鯊魚點', region: '雅浦', bestSeason: '全年皆宜', difficulty: 'AOW', maxDepthM: 28, info: '高密度灰礁鯊與黑鰭鯊群聚巡游。', lat: 9.512, lng: 138.062, topography: 'steep-wall' },
    ],
  },
  {
    code: 'PG',
    countryZh: '巴布亞紐幾內亞',
    countryEn: 'Papua New Guinea',
    regionGroup: 'Asia-Pacific',
    lat: -5.4,
    lng: 150.1,
    sites: [
      { name: '金貝灣・Bradford Shoal', region: '新不列顛島', bestSeason: '5月–11月', difficulty: 'AOW', maxDepthM: 35, info: '未受破壞的巨型海扇與雙髻鯊海山。', lat: -5.344, lng: 150.158, topography: 'steep-wall' },
      { name: '米爾恩灣・Dinah’s Beach', region: '東南端', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 20, info: '世界「垃圾潛水 Muck Diving」發源地之一。', lat: -10.227, lng: 150.453, topography: 'coral-reef' },
      { name: '拉包爾・二戰零式戰機殘骸', region: '東新不列顛', bestSeason: '5月–11月', difficulty: 'AOW', maxDepthM: 28, info: '沉睡於火山灰海域的完整戰機與運輸艦。', lat: -4.228, lng: 152.172, topography: 'shipwreck' },
      { name: '圖菲峽灣 (Tufi Fjords)', region: '奧羅省', bestSeason: '10月–5月', difficulty: 'AOW', maxDepthM: 32, info: '熱帶火山峽灣與垂直珊瑚礁牆。', lat: -9.085, lng: 149.318, topography: 'steep-wall' },
      { name: '卡維恩・Albatross Passage', region: '新愛爾蘭', bestSeason: '6月–11月', difficulty: 'AOW', maxDepthM: 30, info: '強流通道中的鷹魟與魔鬼魚群。', lat: -2.616, lng: 150.715, topography: 'coral-reef' },
    ],
  },
  {
    code: 'FJ',
    countryZh: '斐濟',
    countryEn: 'Fiji',
    regionGroup: 'Asia-Pacific',
    lat: -17.7,
    lng: 178.0,
    sites: [
      { name: '貝卡潟湖 (Beqa Lagoon)', region: '維提島南端', bestSeason: '全年皆宜', difficulty: 'AOW', maxDepthM: 30, info: '世界著名公牛鯊與虎鯊近距離生態觀察點。', lat: -18.308, lng: 178.021, topography: 'coral-reef' },
      { name: '索莫索莫海峽・Great White Wall', region: '塔韋烏尼島', bestSeason: '4月–10月', difficulty: 'AOW', maxDepthM: 35, info: '整面牆壁開滿發光純白軟珊瑚的「世界軟珊瑚之都」。', lat: -16.819, lng: -179.961, topography: 'steep-wall' },
      { name: 'Bligh Water・E6 海山', region: '布萊水域', bestSeason: '5月–10月', difficulty: 'AOW', maxDepthM: 38, info: '海底尖峰頂端覆滿七彩軟珊瑚與魚群風暴。', lat: -17.163, lng: 178.414, topography: 'steep-wall' },
      { name: '奈加尼島・Nigali Passage', region: '洛邁維蒂', bestSeason: '全年皆宜', difficulty: 'AOW', maxDepthM: 25, info: '放流水道兩側排滿灰礁鯊與海狼群。', lat: -17.902, lng: 178.791, topography: 'coral-reef' },
      { name: '亞薩瓦群島・Manta Reef', region: '西北部', bestSeason: '5月–10月', difficulty: 'OW', maxDepthM: 20, info: '清澈潟湖中的鬼蝠魟濾食通道。', lat: -17.175, lng: 177.211, topography: 'coral-reef' },
    ],
  },
  {
    code: 'PF',
    countryZh: '法屬玻里尼西亞 (大溪地)',
    countryEn: 'French Polynesia',
    regionGroup: 'Asia-Pacific',
    lat: -16.2,
    lng: -145.6,
    sites: [
      { name: '法卡拉瓦・南峽谷 (Tumakohua Pass)', region: '土阿莫土群島', bestSeason: '6月–8月', difficulty: 'AOW', maxDepthM: 32, info: '傳說中的「七百隻灰礁鯊之牆」與大群石斑產卵。', lat: -16.512, lng: -145.462, topography: 'steep-wall' },
      { name: '朗伊羅阿・Tiputa Pass', region: '土阿莫土', bestSeason: '12月–3月', difficulty: 'AOW', maxDepthM: 38, info: '野生寬吻海豚水下陪伴潛水員玩耍，以及雙髻鯊。', lat: -14.972, lng: -147.628, topography: 'steep-wall' },
      { name: '茉莉亞島・Tiki Shark Point', region: '社會群島', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 24, info: '檸檬鯊與黑鰭鯊群聚巡游的蔚藍淺礁。', lat: -17.489, lng: -149.914, topography: 'coral-reef' },
      { name: '波拉波拉・Toopua', region: '社會群島', bestSeason: '5月–11月', difficulty: 'OW', maxDepthM: 26, info: '火山潟湖內優雅盤旋的鷹魟群。', lat: -16.518, lng: -151.786, topography: 'coral-reef' },
      { name: '提克豪環礁・Tuheiava Pass', region: '土阿莫土', bestSeason: '全年皆宜', difficulty: 'AOW', maxDepthM: 30, info: '天然魚類密集度最高環礁，巨型魚球與鬼蝠魟。', lat: -15.059, lng: -148.295, topography: 'coral-reef' },
    ],
  },
  {
    code: 'EG',
    countryZh: '埃及 (紅海)',
    countryEn: 'Egypt',
    regionGroup: 'Red Sea & Africa',
    lat: 27.2,
    lng: 33.8,
    sites: [
      { name: 'SS Thistlegorm 藍薊花號沈船', region: '西奈半島', bestSeason: '全年皆宜', difficulty: 'AOW', maxDepthM: 32, info: '二戰英軍補給艦，貨艙內停滿軍用卡車、摩托車與火車頭。', lat: 27.814, lng: 33.920, topography: 'shipwreck' },
      { name: '拉斯穆罕默德・Shark & Yolanda Reef', region: '夏姆雪赫', bestSeason: '全年皆宜', difficulty: 'AOW', maxDepthM: 35, info: '紅海最具指標性的雙峰斷層，甲板散落知名衛浴貨物。', lat: 27.721, lng: 34.259, topography: 'coral-reef', builtInSiteId: 'red-sea-ras-mohammed' },
      { name: '達哈布・紅海藍洞 (Blue Hole)', region: '達哈布', bestSeason: '全年皆宜', difficulty: 'Deep', maxDepthM: 55, info: '深達百米的岸邊天然珊瑚豎井與 Bells 裂縫。', lat: 28.572, lng: 34.537, topography: 'steep-wall' },
      { name: '兄弟島 (Brothers Islands)', region: '紅海中段', bestSeason: '4月–11月', difficulty: 'AOW', maxDepthM: 40, info: '大洋白鰭鯊與長尾鯊巡游的遠洋孤島斷層。', lat: 26.306, lng: 34.854, topography: 'steep-wall' },
      { name: 'Elphinstone Reef', region: '馬薩阿拉姆', bestSeason: '5月–11月', difficulty: 'AOW', maxDepthM: 40, info: '雪茄狀外礁兩端覆滿鮮紅軟珊瑚與大洋白鰭鯊。', lat: 25.309, lng: 34.861, topography: 'steep-wall' },
    ],
  },
  {
    code: 'SD',
    countryZh: '蘇丹 (紅海)',
    countryEn: 'Sudan',
    regionGroup: 'Red Sea & Africa',
    lat: 19.8,
    lng: 37.3,
    sites: [
      { name: 'Precontinent II 庫斯托海底屋', region: 'Shaab Rumi', bestSeason: '2月–5月', difficulty: 'AOW', maxDepthM: 28, info: '傳奇潛水先驅庫斯托 1963 年建造的水下實驗室遺跡。', lat: 19.936, lng: 37.416, topography: 'coral-reef' },
      { name: 'Sanganeb 燈塔環礁', region: '蘇丹港外', bestSeason: '2月–5月', difficulty: 'AOW', maxDepthM: 38, info: '未受干擾的原始垂直壁與大群雙髻鯊。', lat: 19.727, lng: 37.441, topography: 'steep-wall' },
      { name: 'Angarosh Reef', region: '北部紅海', bestSeason: '2月–5月', difficulty: 'AOW', maxDepthM: 35, info: '「鯊魚之母」環礁，雙髻鯊與鬼蝠魟群聚。', lat: 20.897, lng: 37.392, topography: 'steep-wall' },
      { name: 'Umbria 翁布里亞號沈船', region: 'Wingate Reef', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 36, info: '二戰義大利貨輪，滿載炸彈、葡萄酒與飛雅特老爺車。', lat: 19.635, lng: 37.291, topography: 'shipwreck' },
      { name: 'Shaab Ambar', region: '蘇丹南部', bestSeason: '2月–5月', difficulty: 'AOW', maxDepthM: 32, info: '孤寂原始的軟珊瑚花園與大群梭魚。', lat: 19.048, lng: 37.498, topography: 'coral-reef' },
    ],
  },
  {
    code: 'ZA',
    countryZh: '南非',
    countryEn: 'South Africa',
    regionGroup: 'Red Sea & Africa',
    lat: -30.2,
    lng: 30.8,
    sites: [
      { name: '阿里瓦爾淺灘 (Aliwal Shoal)', region: '夸祖魯-納塔爾', bestSeason: '6月–11月', difficulty: 'AOW', maxDepthM: 28, info: '冬季數十隻沙虎鯊 (Ragged-tooth) 群聚及虎鯊出沒。', lat: -30.264, lng: 30.822, topography: 'coral-reef' },
      { name: '普羅蒂亞淺灘 (Protea Banks)', region: '謝利海灘', bestSeason: '全年皆宜', difficulty: 'Deep', maxDepthM: 40, info: '公牛鯊、虎鯊與雙髻鯊共游的刺激深礁。', lat: -30.844, lng: 30.488, topography: 'steep-wall' },
      { name: '沙丁魚大遷徙 (Sardine Run)', region: '野性海岸', bestSeason: '6月–7月', difficulty: 'AOW', maxDepthM: 25, info: '億萬沙丁魚引來海豚、鯊魚、鰹鳥與座頭鯨的海洋奇觀。', lat: -31.635, lng: 29.556, topography: 'coral-reef' },
      { name: '索德瓦納灣 (Sodwana Bay)', region: '聖露西亞', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 27, info: '印度洋最南端珊瑚礁，鯨鯊與紅海龜棲息。', lat: -27.542, lng: 32.681, topography: 'coral-reef' },
      { name: '開普敦海藻林 (False Bay)', region: '西開普', bestSeason: '11月–4月', difficulty: 'OW', maxDepthM: 18, info: '七鰓鯊 (Sevengill Shark) 在高聳寒帶海藻林中穿行。', lat: -34.228, lng: 18.463, topography: 'kelp-forest' },
    ],
  },
  {
    code: 'MZ',
    countryZh: '莫三比克',
    countryEn: 'Mozambique',
    regionGroup: 'Red Sea & Africa',
    lat: -23.8,
    lng: 35.5,
    sites: [
      { name: '托福 Manta Reef (Tofo)', region: '伊尼揚巴內', bestSeason: '全年皆宜', difficulty: 'AOW', maxDepthM: 26, info: '「鬼蝠魟與鯨鯊之路」，印度洋大物密度極高。', lat: -23.876, lng: 35.565, topography: 'coral-reef' },
      { name: '托福 Giants Castle', region: '托福', bestSeason: '6月–10月', difficulty: 'Deep', maxDepthM: 32, info: '座頭鯨歌聲迴盪水下的魔鬼魚與大魚清理站。', lat: -23.829, lng: 35.596, topography: 'steep-wall' },
      { name: '蓬塔杜歐魯 (Ponta do Ouro)', region: '南部邊境', bestSeason: '全年皆宜', difficulty: 'AOW', maxDepthM: 30, info: 'Pinnacles 潛點可見公牛鯊、雙髻鯊與野生海豚。', lat: -26.835, lng: 32.915, topography: 'steep-wall' },
      { name: '巴扎魯托群島・Two Mile Reef', region: '維蘭庫洛', bestSeason: '4月–10月', difficulty: 'OW', maxDepthM: 20, info: '清澈溫暖海草與珊瑚礁保護區。', lat: -21.815, lng: 35.489, topography: 'coral-reef' },
      { name: 'Zavora・Red Sands', region: '伊尼揚巴內', bestSeason: '全年皆宜', difficulty: 'AOW', maxDepthM: 28, info: '新發現的稀有海蛞蝓與鬼蝠魟處女地。', lat: -24.516, lng: 35.225, topography: 'coral-reef' },
    ],
  },
  {
    code: 'TZ',
    countryZh: '坦尚尼亞 (尚吉巴/馬菲亞)',
    countryEn: 'Tanzania',
    regionGroup: 'Red Sea & Africa',
    lat: -7.8,
    lng: 39.7,
    sites: [
      { name: '馬菲亞島・Chole Bay & Kinasi Pass', region: '馬菲亞群島', bestSeason: '10月–3月', difficulty: 'OW', maxDepthM: 26, info: '印度洋少見的無壓力鯨鯊共存潛點與原始珊瑚。', lat: -7.967, lng: 39.782, topography: 'coral-reef' },
      { name: '尚吉巴・Mnemba Atoll', region: '尚吉巴北岸', bestSeason: '6月–3月', difficulty: 'OW', maxDepthM: 25, info: '綠蠵龜、寬吻海豚與色彩繽紛熱帶魚群。', lat: -5.821, lng: 39.383, topography: 'coral-reef' },
      { name: '奔巴島・Njao Gap', region: '奔巴島', bestSeason: '10月–3月', difficulty: 'AOW', maxDepthM: 35, info: '未受商業化開發的壯麗珊瑚斷層壁。', lat: -4.969, lng: 39.671, topography: 'steep-wall' },
      { name: '尚吉巴・Leven Bank', region: '尚吉巴海峽', bestSeason: '11月–3月', difficulty: 'Deep', maxDepthM: 38, info: '深海海山，大群金梭魚與大型石斑聚集。', lat: -5.662, lng: 39.461, topography: 'steep-wall' },
      { name: '奔巴島・Misali Island', region: '西岸', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 28, info: '健康造礁珊瑚與鷹魟出沒。', lat: -5.242, lng: 39.605, topography: 'coral-reef' },
    ],
  },
  {
    code: 'SC',
    countryZh: '塞席爾',
    countryEn: 'Seychelles',
    regionGroup: 'Red Sea & Africa',
    lat: -4.6,
    lng: 55.4,
    sites: [
      { name: '馬埃島・Shark Bank', region: '內島', bestSeason: '4月–10月', difficulty: 'AOW', maxDepthM: 28, info: '花崗岩海底平台與成群鷹魟、灰礁鯊。', lat: -4.573, lng: 55.349, topography: 'steep-wall' },
      { name: '拉迪格島・Marianne Island', region: '內島', bestSeason: '3月–11月', difficulty: 'AOW', maxDepthM: 25, info: '巨大花崗岩峽谷通道與鷹魟、烏龜。', lat: -4.354, lng: 55.925, topography: 'steep-wall' },
      { name: '阿爾達布拉環礁 (Aldabra)', region: '外島', bestSeason: '11月–4月', difficulty: 'AOW', maxDepthM: 30, info: '世界第二大珊瑚環礁，壯觀放流與大魚群。', lat: -9.419, lng: 46.208, topography: 'coral-reef' },
      { name: 'Ennerdale 沈船', region: '馬埃島外海', bestSeason: '4月–11月', difficulty: 'AOW', maxDepthM: 30, info: '1970 年代油輪沈船，成群蝙蝠魚與海鰻。', lat: -4.528, lng: 55.565, topography: 'shipwreck' },
      { name: '普拉蘭・Ave Maria Rock', region: '內島', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 20, info: '雙座花崗岩尖塔，鷹魟與白頂礁鯊休息處。', lat: -4.316, lng: 55.814, topography: 'coral-reef' },
    ],
  },
  {
    code: 'MU',
    countryZh: '模里西斯',
    countryEn: 'Mauritius',
    regionGroup: 'Red Sea & Africa',
    lat: -20.2,
    lng: 57.5,
    sites: [
      { name: 'Flic en Flac・Cathedral 大教堂洞穴', region: '西岸', bestSeason: '10月–4月', difficulty: 'AOW', maxDepthM: 30, info: '陽光穿透火山岩巨大拱門洞穴的神聖光影。', lat: -20.289, lng: 57.351, topography: 'steep-wall' },
      { name: '蛇島・Shark Pit', region: '北海岸', bestSeason: '11月–4月', difficulty: 'AOW', maxDepthM: 26, info: '火山口內的黑鰭與銀鰭礁鯊巡游。', lat: -19.814, lng: 57.792, topography: 'steep-wall' },
      { name: 'Bella Mare・Stella Maru 沈船', region: '西岸', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 26, info: '保存良好的日本漁船人工魚礁。', lat: -20.036, lng: 57.541, topography: 'shipwreck' },
      { name: '藍灣海洋公園 (Blue Bay)', region: '東南岸', bestSeason: '10月–5月', difficulty: 'OW', maxDepthM: 18, info: '超過 50 種大型腦珊瑚與鹿角珊瑚花園。', lat: -20.443, lng: 57.716, topography: 'coral-reef' },
      { name: 'Coin de Mire・Carpenter Wall', region: '北岸', bestSeason: '10月–4月', difficulty: 'AOW', maxDepthM: 32, info: '深水海扇岩壁與大群梭魚。', lat: -19.946, lng: 57.621, topography: 'steep-wall' },
    ],
  },
  {
    code: 'MX',
    countryZh: '墨西哥',
    countryEn: 'Mexico',
    regionGroup: 'Americas',
    lat: 20.5,
    lng: -87.4,
    sites: [
      { name: '尤卡坦・天然井天使洞 (Cenote Angelita)', region: '圖盧姆', bestSeason: '全年皆宜', difficulty: 'Deep', maxDepthM: 35, info: '水下 30 米處神祕硫化氫「水下雲霧河流」奇觀。', lat: 20.136, lng: -87.577, topography: 'cold-fjord' },
      { name: '天然井・The Pit & Dos Ojos', region: '圖盧姆', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 28, info: '能見度破百米的淡水鐘乳石洞窟與雷射光束。', lat: 20.325, lng: -87.391, topography: 'steep-wall' },
      { name: '索科羅島 (Socorro Islands)', region: '下加利福尼亞', bestSeason: '11月–5月', difficulty: 'AOW', maxDepthM: 40, info: '世界公認最會與潛水員眼神互動的巨型遠洋魔鬼魚。', lat: 18.789, lng: -110.955, topography: 'steep-wall' },
      { name: '瓜達盧佩島 (Guadalupe)', region: '太平洋外海', bestSeason: '8月–10月', difficulty: 'OW', maxDepthM: 15, info: '能見度 30 米清澈水域的經典大白鯊鐵籠潛水。', lat: 29.012, lng: -118.258, topography: 'shipwreck', builtInSiteId: 'guadalupe-wreck' },
      { name: '科蘇梅爾・Palancar Reef', region: '加勒比海', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 30, info: '世界第二大堡礁高聳珊瑚塔與放流隧道。', lat: 20.322, lng: -87.022, topography: 'coral-reef' },
      { name: '卡波普爾莫 (Cabo Pulmo)', region: '柯爾特斯海', bestSeason: '8月–11月', difficulty: 'OW', maxDepthM: 24, info: '成千上萬大眼鰺組成的巨型移動龍捲風魚球。', lat: 23.428, lng: -109.423, topography: 'coral-reef' },
    ],
  },
  {
    code: 'EC',
    countryZh: '厄瓜多 (加拉巴哥群島)',
    countryEn: 'Ecuador (Galápagos)',
    regionGroup: 'Americas',
    lat: -0.9,
    lng: -90.9,
    sites: [
      { name: '達爾文島・Darwin’s Arch', region: '北部極遠洋', bestSeason: '6月–11月', difficulty: 'Deep', maxDepthM: 35, info: '數百隻雙髻鯊與懷孕巨型鯨鯊齊聚的世界之巔。', lat: 1.673, lng: -91.989, topography: 'steep-wall' },
      { name: '沃爾夫島 (Wolf Island)', region: '北部遠洋', bestSeason: '6月–11月', difficulty: 'AOW', maxDepthM: 32, info: '雙髻鯊牆、加拉巴哥鯊與成群鷹魟。', lat: 1.383, lng: -91.815, topography: 'steep-wall' },
      { name: '巴托洛梅・Cousins Rock', region: '中部群島', bestSeason: '12月–5月', difficulty: 'OW', maxDepthM: 24, info: '海獅、企鵝、海鬣蜥與黑珊瑚共處。', lat: -0.236, lng: -90.573, topography: 'steep-wall' },
      { name: '哥登岩 (Gordon Rocks)', region: '聖克魯茲', bestSeason: '全年皆宜', difficulty: 'AOW', maxDepthM: 30, info: '火山口強流中的「洗衣機流」與雙髻鯊群。', lat: -0.568, lng: -90.141, topography: 'steep-wall' },
      { name: '伊莎貝拉・Punta Vicente Roca', region: '西部冷水區', bestSeason: '6月–11月', difficulty: 'AOW', maxDepthM: 30, info: '與翻車魚 (Mola mola)、企鵝及水下吃海藻的海鬣蜥共游。', lat: -0.056, lng: -91.556, topography: 'kelp-forest' },
    ],
  },
  {
    code: 'CR',
    countryZh: '哥斯大黎加 (可可島)',
    countryEn: 'Costa Rica',
    regionGroup: 'Americas',
    lat: 5.5,
    lng: -87.0,
    sites: [
      { name: '可可島・Bajo Alcyone', region: '太平洋遠洋', bestSeason: '6月–11月', difficulty: 'Deep', maxDepthM: 35, info: '電影《侏羅紀公園》靈感來源島嶼，海山頂端盤旋數百隻雙髻鯊。', lat: 5.512, lng: -87.041, topography: 'steep-wall' },
      { name: '可可島・Dirty Rock', region: '可可島', bestSeason: '6月–11月', difficulty: 'AOW', maxDepthM: 32, info: '巨型大理石魟、雙髻鯊與大眼鰺魚球。', lat: 5.545, lng: -87.094, topography: 'steep-wall' },
      { name: '可可島・Manuelita', region: '可可島', bestSeason: '全年皆宜', difficulty: 'AOW', maxDepthM: 30, info: '夜潛可見數十隻白鰭礁鯊聯手獵食的震撼畫面。', lat: 5.558, lng: -87.045, topography: 'coral-reef' },
      { name: '卡尼奧島 (Caño Island)', region: '奧薩半島', bestSeason: '12月–4月', difficulty: 'OW', maxDepthM: 24, info: '魔鬼魚與鯨鯊出沒的近海生物保護區。', lat: 8.705, lng: -83.884, topography: 'coral-reef' },
      { name: '蝙蝠島・Big Scare', region: '瓜納卡斯特', bestSeason: '5月–11月', difficulty: 'AOW', maxDepthM: 30, info: '太平洋公牛鯊與巨大鬼蝠魟遭遇點。', lat: 10.858, lng: -85.869, topography: 'steep-wall' },
    ],
  },
  {
    code: 'CO',
    countryZh: '哥倫比亞 (馬爾佩洛)',
    countryEn: 'Colombia',
    regionGroup: 'Americas',
    lat: 4.0,
    lng: -81.6,
    sites: [
      { name: '馬爾佩洛島・El Bajo del Monstruo', region: '太平洋', bestSeason: '1月–5月', difficulty: 'Deep', maxDepthM: 38, info: '成群沙虎鯊 (Smalltooth Sand Tiger) 與雙髻鯊共舞的傳奇礁石。', lat: 3.988, lng: -81.615, topography: 'steep-wall' },
      { name: '馬爾佩洛・La Catedral', region: '馬爾佩洛', bestSeason: '全年皆宜', difficulty: 'AOW', maxDepthM: 35, info: '巨大火山隧道，數十隻白鰭礁鯊鋪滿洞底。', lat: 4.006, lng: -81.608, topography: 'steep-wall' },
      { name: '聖安德烈斯・Blue Wall', region: '加勒比海', bestSeason: '12月–5月', difficulty: 'OW', maxDepthM: 30, info: '七色海清澈珊瑚壁與鷹魟。', lat: 12.532, lng: -81.724, topography: 'steep-wall' },
      { name: '普羅維登西亞・Tete’s Place', region: '加勒比海', bestSeason: '12月–6月', difficulty: 'OW', maxDepthM: 22, info: '加勒比海礁鯊與密集大管海綿。', lat: 13.347, lng: -81.391, topography: 'coral-reef' },
      { name: '戈爾戈納島 (Gorgona)', region: '太平洋沿岸', bestSeason: '7月–10月', difficulty: 'OW', maxDepthM: 25, info: '座頭鯨育幼季水下聽鯨歌與白鰭鯊。', lat: 2.968, lng: -78.178, topography: 'coral-reef' },
    ],
  },
  {
    code: 'BZ',
    countryZh: '貝里斯',
    countryEn: 'Belize',
    regionGroup: 'Americas',
    lat: 17.3,
    lng: -87.5,
    sites: [
      { name: '大藍洞 (Great Blue Hole)', region: '燈塔礁', bestSeason: '4月–6月', difficulty: 'Deep', maxDepthM: 42, info: '直徑 300 米的世界最著名海洋天坑，40 米處有冰河期巨型鐘乳石。', lat: 17.316, lng: -87.535, topography: 'steep-wall' },
      { name: 'Half Moon Caye Wall', region: '燈塔礁', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 30, info: '白沙沙丘與紅海綿覆蓋的懸崖，花園鰻與鷹魟。', lat: 17.203, lng: -87.531, topography: 'steep-wall' },
      { name: 'Gladden Spit 鯨鯊區', region: '普拉森西亞', bestSeason: '4月–6月', difficulty: 'AOW', maxDepthM: 30, info: '滿月期間鯛魚群集體產卵吸引大量鯨鯊前來大快朵頤。', lat: 16.516, lng: -87.983, topography: 'coral-reef' },
      { name: 'Turneffe Atoll・The Elbow', region: '特內夫環礁', bestSeason: '全年皆宜', difficulty: 'AOW', maxDepthM: 32, info: '強流放流與大群許氏鰺、鷹魟聚集。', lat: 17.163, lng: -87.901, topography: 'steep-wall' },
      { name: 'Hol Chan Marine Reserve', region: '安伯格里斯島', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 12, info: '與護士鯊及南部刺魟共游的經典淺點。', lat: 17.862, lng: -87.973, topography: 'coral-reef' },
    ],
  },
  {
    code: 'BS',
    countryZh: '巴哈馬',
    countryEn: 'Bahamas',
    regionGroup: 'Americas',
    lat: 26.8,
    lng: -79.0,
    sites: [
      { name: '老虎海灘 (Tiger Beach)', region: '大巴哈馬島', bestSeason: '10月–5月', difficulty: 'AOW', maxDepthM: 15, info: '清澈淺白沙地與多隻溫馴巨型虎鯊近距離接觸。', lat: 26.863, lng: -79.035, topography: 'coral-reef' },
      { name: '比米尼島・大雙髻鯊點', region: '比米尼', bestSeason: '1月–3月', difficulty: 'AOW', maxDepthM: 12, info: '冬季全球最高機率遇見體長 4 米以上的大雙髻鯊。', lat: 25.736, lng: -79.313, topography: 'coral-reef' },
      { name: '卡特島 (Cat Island) 大洋白鰭鯊', region: '外島', bestSeason: '4月–6月', difficulty: 'AOW', maxDepthM: 18, info: '遠洋白鰭鯊 (Oceanic Whitetip) 貼身巡游的震撼體驗。', lat: 24.316, lng: -75.466, topography: 'steep-wall' },
      { name: '拿騷・Stuart Cove 沈船與鯊魚壁', region: '新普羅維登斯', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 25, info: '007 電影取景沈船與加勒比礁鯊。', lat: 24.988, lng: -77.523, topography: 'shipwreck' },
      { name: '埃克蘇馬・洗衣機流 (Washing Machine)', region: '埃克蘇馬', bestSeason: '全年皆宜', difficulty: 'AOW', maxDepthM: 20, info: '潮汐渦流將潛水員旋轉翻滾出繽紛珊瑚通道。', lat: 24.382, lng: -76.647, topography: 'coral-reef' },
    ],
  },
  {
    code: 'BQ',
    countryZh: '波奈爾島 (加勒比荷蘭)',
    countryEn: 'Bonaire',
    regionGroup: 'Americas',
    lat: 12.1,
    lng: -68.2,
    sites: [
      { name: 'Hilma Hooker 沈船', region: '西岸', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 30, info: '72 米貨輪側臥沙地，岸潛即可輕鬆抵達的經典沈船。', lat: 12.104, lng: -68.288, topography: 'shipwreck' },
      { name: 'Salt Pier 鹽業碼頭', region: '西岸', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 16, info: '巨型碼頭柱子覆滿海綿與珊瑚，魚群與海龜雲集。', lat: 12.083, lng: -68.281, topography: 'coral-reef' },
      { name: '1000 Steps 千階海灘', region: '北西岸', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 28, info: '高聳星狀珊瑚塔與極高機率遇見鷹魟與海龜。', lat: 12.210, lng: -68.321, topography: 'coral-reef' },
      { name: 'Alice in Wonderland', region: '雙礁區', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 30, info: '內外雙層平行珊瑚礁與沙地通道。', lat: 12.115, lng: -68.294, topography: 'coral-reef' },
      { name: 'Karpata', region: '北部保護區', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 30, info: '壯觀麋角珊瑚台地與極佳能見度。', lat: 12.218, lng: -68.353, topography: 'coral-reef' },
    ],
  },
  {
    code: 'KY',
    countryZh: '開曼群島',
    countryEn: 'Cayman Islands',
    regionGroup: 'Americas',
    lat: 19.6,
    lng: -80.0,
    sites: [
      { name: '小開曼・血灣大斷層 (Bloody Bay Wall)', region: '小開曼', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 35, info: '加勒比海最知名垂直懸崖，覆滿橘黃海綿與拿騷石斑。', lat: 19.696, lng: -80.088, topography: 'steep-wall' },
      { name: 'USS Kittiwake 沈船', region: '大開曼七哩灘', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 20, info: '76 米潛艇救援艦，潔白清澈見底且艙內安全通暢。', lat: 19.362, lng: -81.401, topography: 'shipwreck' },
      { name: 'Stingray City 魔鬼魚城', region: '大開曼北灣', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 4, info: '數十隻南方刺魟溫馴圍繞的淺沙洲。', lat: 19.386, lng: -81.304, topography: 'coral-reef' },
      { name: 'Eden Rock & Devil’s Grotto', region: '喬治敦', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 15, info: '陽光射入多孔岩洞與夏季百萬銀魚魚球。', lat: 19.291, lng: -81.385, topography: 'coral-reef' },
      { name: '開曼布拉克・MV Capt. Keith Tibbetts', region: '開曼布拉克', bestSeason: '全年皆宜', difficulty: 'AOW', maxDepthM: 28, info: '西半球少數前蘇聯製飛彈護衛艦沈船。', lat: 19.723, lng: -79.887, topography: 'shipwreck' },
    ],
  },
  {
    code: 'US',
    countryZh: '美國 (夏威夷/加州/佛州)',
    countryEn: 'United States',
    regionGroup: 'Americas',
    lat: 21.3,
    lng: -157.8,
    sites: [
      { name: '夏威夷大島・Kona Manta 夜潛', region: '夏威夷 Kona', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 14, info: '潛水員手電筒聚集浮游生物，十數隻鬼蝠魟貼面翻滾空翻！', lat: 19.738, lng: -156.059, topography: 'coral-reef' },
      { name: '茂宜島・Molokini Crater 後壁', region: '夏威夷茂宜', bestSeason: '全年皆宜', difficulty: 'AOW', maxDepthM: 35, info: '火山半月形環礁外壁，懸崖深達百米。', lat: 20.631, lng: -156.496, topography: 'steep-wall' },
      { name: '加州・蒙特雷灣巨藻林 (Monterey)', region: '加州', bestSeason: '8月–11月', difficulty: 'OW', maxDepthM: 20, info: '高聳海藻林與加州海獅在陽光柱間穿梭嬉戲。', lat: 36.618, lng: -121.901, topography: 'kelp-forest', builtInSiteId: 'monterey-kelp-forest' },
      { name: '佛羅里達・藍蒼鷺橋 (Blue Heron Bridge)', region: '西棕櫚灘', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 6, info: '全美最佳微距聖地，海馬、青蛙魚與章魚大集合。', lat: 26.784, lng: -80.044, topography: 'coral-reef' },
      { name: '佛羅里達・Key Largo Spiegel Grove 沈船', region: '佛羅里達礁島', bestSeason: '全年皆宜', difficulty: 'AOW', maxDepthM: 40, info: '155 米巨型登陸艦，壯觀如海底摩天大樓。', lat: 25.067, lng: -80.310, topography: 'shipwreck' },
    ],
  },
  {
    code: 'CA',
    countryZh: '加拿大 (溫哥華島/托伯莫里)',
    countryEn: 'Canada',
    regionGroup: 'Americas',
    lat: 49.3,
    lng: -124.2,
    sites: [
      { name: '布朗寧水道 (Browning Passage)', region: '卑詩省哈迪港', bestSeason: '10月–3月', difficulty: 'AOW', maxDepthM: 30, info: '寒帶「世界軟珊瑚之都」，北太平洋巨型章魚與狼鰻棲地。', lat: 50.858, lng: -127.674, topography: 'kelp-forest' },
      { name: '納奈莫・HMCS Saskatchewan 沈船', region: '溫哥華島', bestSeason: '全年皆宜', difficulty: 'AOW', maxDepthM: 35, info: '112 米海軍驅逐艦，覆滿白色羽毛海葵。', lat: 49.216, lng: -123.884, topography: 'shipwreck' },
      { name: '多德水道 (Dodd Narrows)', region: '溫哥華島', bestSeason: '全年皆宜', difficulty: 'AOW', maxDepthM: 25, info: '極限平潮潛水，與大批加州海獅和北海獅共游。', lat: 49.132, lng: -123.817, topography: 'steep-wall' },
      { name: '托伯莫里・Sweepstakes 雙桅帆船', region: '安大略五噚公園', bestSeason: '6月–10月', difficulty: 'OW', maxDepthM: 7, info: '淡水冷湖中保存完好的 1885 年百年木造帆船。', lat: 45.256, lng: -81.682, topography: 'shipwreck' },
      { name: 'Campbell River 鮭魚河口潛水', region: '溫哥華島', bestSeason: '8月–10月', difficulty: 'OW', maxDepthM: 12, info: '與百萬洄游返鄉的太平洋鮭魚並肩逆流而上。', lat: 50.042, lng: -125.249, topography: 'kelp-forest' },
    ],
  },
  {
    code: 'IS',
    countryZh: '冰島',
    countryEn: 'Iceland',
    regionGroup: 'Europe & Atlantic',
    lat: 64.2,
    lng: -21.1,
    sites: [
      { name: '史費拉裂縫 (Silfra Fissure)', region: '辛格韋德利國家公園', bestSeason: '全年皆宜', difficulty: 'AOW', maxDepthM: 18, info: '潛入歐亞與北美兩大板塊之間，能見度超過 100 米的純淨冰川融水！', lat: 64.256, lng: -21.117, topography: 'cold-fjord', builtInSiteId: 'silfra-fissure' },
      { name: 'Strytan 地熱煙囪', region: '北冰島艾亞峽灣', bestSeason: '5月–10月', difficulty: 'AOW', maxDepthM: 40, info: '海底冒出 70°C 淡水熱泉形成的 55 米高水下石柱。', lat: 65.774, lng: -18.081, topography: 'cold-fjord' },
      { name: 'Litlaá 地熱沙地', region: '北冰島', bestSeason: '5月–10月', difficulty: 'OW', maxDepthM: 5, info: '火山黑沙不斷冒出溫暖熱水氣泡的「水下香檳泉」。', lat: 66.087, lng: -17.078, topography: 'cold-fjord' },
      { name: 'Garður 海藻岬', region: '雷恰內斯半島', bestSeason: '5月–9月', difficulty: 'OW', maxDepthM: 18, info: '北大西洋海帶林、鱈魚與大西洋狼魚。', lat: 64.082, lng: -22.695, topography: 'kelp-forest' },
      { name: 'Davíðsgjá 黑暗裂縫', region: '辛格韋德利', bestSeason: '全年皆宜', difficulty: 'AOW', maxDepthM: 21, info: '史費拉旁較寬闊深邃的火山岩裂縫。', lat: 64.248, lng: -21.106, topography: 'cold-fjord' },
    ],
  },
  {
    code: 'NO',
    countryZh: '挪威',
    countryEn: 'Norway',
    regionGroup: 'Europe & Atlantic',
    lat: 61.2,
    lng: 5.5,
    sites: [
      { name: '薩爾特流 (Saltstraumen)', region: '博德北極圈', bestSeason: '4月–10月', difficulty: 'AOW', maxDepthM: 32, info: '世界最強潮汐海流，水下海葵、大鱈魚與狼魚滿布。', lat: 67.229, lng: 14.614, topography: 'cold-fjord', builtInSiteId: 'norway-cold-fjord' },
      { name: '納爾維克二戰驅逐艦群 (Narvik)', region: '北極圈峽灣', bestSeason: '10月–4月', difficulty: 'AOW', maxDepthM: 35, info: '能見度極佳的冷海沈船，保存完好的德軍驅逐艦。', lat: 68.436, lng: 17.419, topography: 'shipwreck' },
      { name: '居倫峽灣・SS Frankenwald', region: '西挪威', bestSeason: '全年皆宜', difficulty: 'Deep', maxDepthM: 42, info: '122 米直立於峽灣沙底的壯觀貨輪沈船。', lat: 61.028, lng: 4.962, topography: 'shipwreck' },
      { name: '特羅姆瑟・虎鯨與大翅鯨水域', region: '北挪威', bestSeason: '11月–1月', difficulty: 'OW', maxDepthM: 15, info: '極夜追逐鯡魚大軍的虎鯨群（多以浮潛進行）。', lat: 69.921, lng: 20.996, topography: 'cold-fjord' },
      { name: '羅弗敦群島海藻峽灣', region: '羅弗敦', bestSeason: '5月–9月', difficulty: 'OW', maxDepthM: 25, info: '極地清澈昆布林與帝王蟹生態。', lat: 68.149, lng: 14.212, topography: 'kelp-forest' },
    ],
  },
  {
    code: 'GB',
    countryZh: '英國 (蘇格蘭斯卡帕灣)',
    countryEn: 'United Kingdom',
    regionGroup: 'Europe & Atlantic',
    lat: 58.9,
    lng: -3.1,
    sites: [
      { name: '斯卡帕灣・SMS Kronprinz Wilhelm', region: '奧克尼群島', bestSeason: '4月–10月', difficulty: 'Deep', maxDepthM: 38, info: '一戰德意志帝國 146 米戰列艦沈船，巨型主砲塔依稀可見。', lat: 58.884, lng: -3.164, topography: 'shipwreck' },
      { name: '斯卡帕灣・SMS Dresden', region: '奧克尼群島', bestSeason: '4月–10月', difficulty: 'AOW', maxDepthM: 34, info: '世界最知名冷海戰艦沈船群核心之一。', lat: 58.881, lng: -3.128, topography: 'shipwreck' },
      { name: '法恩群島 (Farne Islands) 灰海豹', region: '諾森伯蘭', bestSeason: '8月–11月', difficulty: 'OW', maxDepthM: 18, info: '數百隻野生灰海豹主動咬潛水員蛙鞋與嬉戲。', lat: 55.622, lng: -1.622, topography: 'kelp-forest' },
      { name: 'Lundy Island 海豹潛點', region: '德文郡外海', bestSeason: '6月–10月', difficulty: 'OW', maxDepthM: 22, info: '大西洋灰海豹與粉色海扇礁石。', lat: 51.178, lng: -4.666, topography: 'kelp-forest' },
      { name: '馬納克爾 (The Manacles)', region: '康瓦爾', bestSeason: '5月–10月', difficulty: 'AOW', maxDepthM: 35, info: '超過百艘歷史帆船與輪船的礁石沈船群，偶遇姥鯊。', lat: 50.052, lng: -5.045, topography: 'shipwreck' },
    ],
  },
  {
    code: 'MT',
    countryZh: '馬爾他',
    countryEn: 'Malta',
    regionGroup: 'Europe & Atlantic',
    lat: 36.0,
    lng: 14.2,
    sites: [
      { name: '戈佐島・藍洞 & 內海隧道 (Inland Sea)', region: '戈佐島', bestSeason: '4月–11月', difficulty: 'AOW', maxDepthM: 35, info: '穿過 80 米深邃岩石隧道出大藍洞的歐洲第一名點。', lat: 36.053, lng: 14.188, topography: 'steep-wall' },
      { name: 'Um El Faroud 巨型油輪沈船', region: '馬爾他南岸', bestSeason: '全年皆宜', difficulty: 'AOW', maxDepthM: 36, info: '110 米長整齊立於沙底的地中海最具代表性沈船。', lat: 35.819, lng: 14.449, topography: 'shipwreck' },
      { name: '科米諾・Santa Maria Caves', region: '科米諾島', bestSeason: '5月–10月', difficulty: 'OW', maxDepthM: 18, info: 'Z 字形透明海水洞穴群，大批地中海鯛魚主動圍繞。', lat: 36.017, lng: 14.337, topography: 'steep-wall' },
      { name: 'HMS Maori 二戰驅逐艦', region: '瓦萊塔港', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 15, info: '岸潛即可探索的二戰英軍驅逐艦前段殘骸。', lat: 35.901, lng: 14.519, topography: 'shipwreck' },
      { name: 'Cirkewwa・Rozi 拖船 & 天使像', region: '馬爾他北端', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 35, info: '水下聖母像、天然拱門與完整小沈船一次滿足。', lat: 35.987, lng: 14.326, topography: 'shipwreck' },
    ],
  },
  {
    code: 'ES',
    countryZh: '西班牙 (加那利/地中海)',
    countryEn: 'Spain',
    regionGroup: 'Europe & Atlantic',
    lat: 28.0,
    lng: -16.5,
    sites: [
      { name: 'El Hierro・El Bajón 火山柱', region: '加那利群島', bestSeason: '全年皆宜', difficulty: 'AOW', maxDepthM: 38, info: '雙座海底火山尖柱，大西洋鬼蝠魟、沙虎鯊與黑珊瑚。', lat: 27.619, lng: -17.981, topography: 'steep-wall' },
      { name: '蘭薩羅特・大西洋海底博物館', region: '加那利群島', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 14, info: '300 座真人比例海底雕塑組成的人工生態藝術館。', lat: 28.856, lng: -13.788, topography: 'coral-reef' },
      { name: '梅德斯群島 (Medes Islands)', region: '加泰隆尼亞', bestSeason: '5月–10月', difficulty: 'OW', maxDepthM: 28, info: '地中海保育最成功的保護區，巨型石斑不怕人。', lat: 42.047, lng: 3.226, topography: 'steep-wall' },
      { name: '特內里費・Las Galletas 天使鯊點', region: '加那利', bestSeason: '11月–4月', difficulty: 'OW', maxDepthM: 22, info: '極度瀕危的扁平天使鯊 (Angel Shark) 與大群魟魚。', lat: 28.005, lng: -16.662, topography: 'coral-reef' },
      { name: '馬略卡・El Toro 海洋保護區', region: '巴利亞利群島', bestSeason: '5月–10月', difficulty: 'OW', maxDepthM: 30, info: '能見度高達 30 米的梭魚與石斑海崖。', lat: 39.462, lng: 2.469, topography: 'steep-wall' },
    ],
  },
  {
    code: 'PT',
    countryZh: '葡萄牙 (亞速爾群島/馬德拉)',
    countryEn: 'Portugal',
    regionGroup: 'Europe & Atlantic',
    lat: 38.5,
    lng: -28.6,
    sites: [
      { name: '皮科島・Princess Alice Bank', region: '亞速爾群島', bestSeason: '7月–9月', difficulty: 'AOW', maxDepthM: 35, info: '大西洋中央遠洋海山，數十隻智利魔鬼魚 (Mobula tarapacana) 環繞。', lat: 37.988, lng: -29.310, topography: 'steep-wall' },
      { name: '皮科島・藍鯊開放水域 (Blue Sharks)', region: '亞速爾', bestSeason: '7月–10月', difficulty: 'AOW', maxDepthM: 20, info: '與寶藍色流線型大青鯊 (Blue Shark) 共游的經典大洋點。', lat: 38.495, lng: -28.765, topography: 'steep-wall' },
      { name: '馬德拉・Garajau 海洋保護區', region: '馬德拉島', bestSeason: '5月–11月', difficulty: 'OW', maxDepthM: 26, info: '溫馴巨型褐色石斑貼臉陪伴潛水員。', lat: 32.634, lng: -16.849, topography: 'coral-reef' },
      { name: '聖瑪麗亞・Ambrosio Reef', region: '亞速爾', bestSeason: '6月–10月', difficulty: 'AOW', maxDepthM: 35, info: '魔鬼魚群與金梭魚高密度聚集點。', lat: 37.018, lng: -25.146, topography: 'steep-wall' },
      { name: '阿爾加維・Ocean Revival 沈船公園', region: '波爾蒂芒', bestSeason: '5月–10月', difficulty: 'AOW', maxDepthM: 30, info: '四艘退役葡國海軍艦艇組成的歐洲最大人工魚礁群。', lat: 37.098, lng: -8.567, topography: 'shipwreck' },
    ],
  },
  {
    code: 'IT',
    countryZh: '義大利 (菲諾港/薩丁尼亞)',
    countryEn: 'Italy',
    regionGroup: 'Europe & Atlantic',
    lat: 44.3,
    lng: 9.2,
    sites: [
      { name: '菲諾港・深淵耶穌像 (Christ of the Abyss)', region: '利古里亞', bestSeason: '5月–10月', difficulty: 'OW', maxDepthM: 17, info: '1954 年安置於 17 米海底的青銅耶穌聖像，全球潛水朝聖原型。', lat: 44.316, lng: 9.175, topography: 'coral-reef', builtInSiteId: 'christ-of-the-abyss' },
      { name: '薩丁尼亞・Nereo Cave 尼羅洞穴', region: '阿爾蓋羅', bestSeason: '5月–10月', difficulty: 'AOW', maxDepthM: 30, info: '地中海最大紅珊瑚海蝕洞穴系統，內部滿布紅珊瑚與龍蝦。', lat: 40.564, lng: 8.163, topography: 'steep-wall' },
      { name: '烏斯蒂卡島・Scoglio del Medico', region: '西西里', bestSeason: '6月–10月', difficulty: 'AOW', maxDepthM: 30, info: '火山岩拱門、琥珀洞光影與大群梭魚。', lat: 38.705, lng: 13.154, topography: 'steep-wall' },
      { name: '托斯卡納・Giglio Island', region: '托斯卡納群島', bestSeason: '5月–10月', difficulty: 'OW', maxDepthM: 32, info: '紅海扇岩壁與鷹魟出沒。', lat: 42.362, lng: 10.916, topography: 'steep-wall' },
      { name: '拜亞水下考古公園 (Baiae)', region: '拿坡里灣', bestSeason: '5月–10月', difficulty: 'OW', maxDepthM: 8, info: '漫步於古羅馬時期因火山沉降入海的貴族別墅馬賽克地板！', lat: 40.822, lng: 14.076, topography: 'coral-reef' },
    ],
  },
  {
    code: 'HR',
    countryZh: '克羅埃西亞',
    countryEn: 'Croatia',
    regionGroup: 'Europe & Atlantic',
    lat: 43.0,
    lng: 16.1,
    sites: [
      { name: '維斯島・B-17 空中堡壘轟炸機', region: '達爾馬提亞', bestSeason: '5月–10月', difficulty: 'Tech', maxDepthM: 72, info: '保存異常完整的二戰 B-17 重型轟炸機殘骸。', lat: 43.012, lng: 16.216, topography: 'shipwreck' },
      { name: '羅維尼・Baron Gautsch 郵輪沈船', region: '伊斯特拉', bestSeason: '5月–10月', difficulty: 'AOW', maxDepthM: 40, info: '1914 年奧匈帝國「亞得里亞海鐵達尼號」豪華郵輪沈船。', lat: 44.941, lng: 13.591, topography: 'shipwreck' },
      { name: '比舍沃島・Blue Cave & Monk Seal Cave', region: '維斯外島', bestSeason: '5月–10月', difficulty: 'OW', maxDepthM: 25, info: '洞底反射夢幻銀藍光芒的海蝕洞奇景。', lat: 42.980, lng: 16.021, topography: 'steep-wall' },
      { name: '科爾納提國家公園 (Kornati)', region: '扎達爾外海', bestSeason: '5月–10月', difficulty: 'OW', maxDepthM: 32, info: '百座石灰岩島嶼垂直牆面覆滿紫紅海扇。', lat: 43.802, lng: 15.324, topography: 'steep-wall' },
      { name: '赫瓦爾島・Vodnjak Campanile', region: '斯普利特外海', bestSeason: '5月–10月', difficulty: 'AOW', maxDepthM: 38, info: '水下鐘樓般的巨大石灰岩尖柱與紅珊瑚洞。', lat: 43.164, lng: 16.318, topography: 'steep-wall' },
    ],
  },
  {
    code: 'GR',
    countryZh: '希臘',
    countryEn: 'Greece',
    regionGroup: 'Europe & Atlantic',
    lat: 37.0,
    lng: 25.0,
    sites: [
      { name: '克里特島・El Greco Cave', region: '伊拉克利翁', bestSeason: '5月–10月', difficulty: 'OW', maxDepthM: 20, info: '巨型海蝕洞內的天然氣室可浮出抬頭欣賞鐘乳石。', lat: 35.409, lng: 25.021, topography: 'steep-wall' },
      { name: '基奧斯島 (Chios) 古代陶罐沈船', region: '愛琴海', bestSeason: '5月–10月', difficulty: 'AOW', maxDepthM: 32, info: '海底散布數百個公元前古希臘雙耳陶罐 (Amphorae)。', lat: 38.374, lng: 26.135, topography: 'shipwreck' },
      { name: '扎金索斯・Marathonisi Caves', region: '愛奧尼亞海', bestSeason: '5月–10月', difficulty: 'OW', maxDepthM: 22, info: '地中海赤蠵龜棲地與寶藍岩洞。', lat: 37.684, lng: 20.871, topography: 'steep-wall' },
      { name: '聖托里尼・Adiavati 火山壁', region: '基克拉澤斯', bestSeason: '5月–10月', difficulty: 'AOW', maxDepthM: 35, info: '火山口邊緣急墜岩壁與沈船。', lat: 36.369, lng: 25.377, topography: 'steep-wall' },
      { name: '羅德島・Kallithea Caves', region: '多德卡尼斯', bestSeason: '5月–10月', difficulty: 'OW', maxDepthM: 25, info: '清晰透徹的火山岩洞與石斑群。', lat: 36.377, lng: 28.235, topography: 'steep-wall' },
    ],
  },
  {
    code: 'TR',
    countryZh: '土耳其',
    countryEn: 'Turkey',
    regionGroup: 'Europe & Atlantic',
    lat: 36.2,
    lng: 29.6,
    sites: [
      { name: '卡什・Dakota C-47 二戰運輸機', region: '安塔利亞', bestSeason: '5月–11月', difficulty: 'AOW', maxDepthM: 24, info: '完整機艙可直接穿過並與駕駛艙合影。', lat: 36.191, lng: 29.619, topography: 'shipwreck' },
      { name: '卡什・Canyon 大峽谷 & Dimitri 沈船', region: '卡什', bestSeason: '5月–11月', difficulty: 'AOW', maxDepthM: 30, info: '狹窄高聳水下峽谷穿出後迎接整艘貨輪沈船。', lat: 36.173, lng: 29.616, topography: 'steep-wall' },
      { name: '博德魯姆・SG-115 海岸防衛艦', region: '愛琴海', bestSeason: '5月–10月', difficulty: 'OW', maxDepthM: 25, info: '清澈水域中覆滿彩色海綿的人工沈船。', lat: 37.018, lng: 27.436, topography: 'shipwreck' },
      { name: '恰納卡萊・HMS Majestic (加里波利)', region: '達達尼爾海峽', bestSeason: '5月–10月', difficulty: 'AOW', maxDepthM: 24, info: '一戰英軍前無畏級戰列艦歷史遺跡。', lat: 40.041, lng: 26.173, topography: 'shipwreck' },
      { name: '費特希耶・Af Kule 洞穴', region: '穆拉省', bestSeason: '5月–11月', difficulty: 'OW', maxDepthM: 28, info: '懸崖下方透出奇幻藍光的軟珊瑚隧道。', lat: 36.578, lng: 29.042, topography: 'steep-wall' },
    ],
  },
  {
    code: 'OM',
    countryZh: '阿曼',
    countryEn: 'Oman',
    regionGroup: 'Red Sea & Africa',
    lat: 23.8,
    lng: 58.1,
    sites: [
      { name: '達馬尼亞特群島・Aquarium', region: '馬斯喀特外海', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 20, info: '阿拉伯海未開發秘境，高密度海龜、鯨鯊與豹紋鯊。', lat: 23.857, lng: 58.084, topography: 'coral-reef' },
      { name: '法哈爾島・Al Munassir 沈船', region: '馬斯喀特', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 30, info: '84 米海軍艦艇，群聚數萬隻金擬花鮨與巨型海鰻。', lat: 23.679, lng: 58.504, topography: 'shipwreck' },
      { name: '穆桑代姆半島・Lima Rock', region: '荷姆茲海峽', bestSeason: '10月–5月', difficulty: 'AOW', maxDepthM: 35, info: '阿拉伯峽灣強流尖峰，大群海狼與魔鬼魚。', lat: 25.936, lng: 56.473, topography: 'steep-wall' },
      { name: '米爾巴特 (Mirbat) 海帶季節', region: '薩拉拉', bestSeason: '10月–4月', difficulty: 'OW', maxDepthM: 22, info: '季風湧升流帶來獨特的熱帶海帶林與軟珊瑚共存奇觀！', lat: 16.976, lng: 54.696, topography: 'kelp-forest' },
      { name: '達馬尼亞特・Three Sisters', region: '阿曼灣', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 22, info: '三座水下礁岩尖峰與極佳微距生態。', lat: 23.851, lng: 58.117, topography: 'coral-reef' },
    ],
  },
  {
    code: 'JO',
    countryZh: '約旦 (亞喀巴)',
    countryEn: 'Jordan',
    regionGroup: 'Red Sea & Africa',
    lat: 29.5,
    lng: 34.9,
    sites: [
      { name: 'Cedar Pride 黎巴嫩雪松號沈船', region: '亞喀巴紅海', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 27, info: '74 米貨輪側躺珊瑚斜坡，船身覆滿軟珊瑚與黑珊瑚。', lat: 29.439, lng: 34.972, topography: 'shipwreck' },
      { name: '水下軍事博物館 (Underwater Military Museum)', region: '亞喀巴', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 28, info: '坦克、裝甲車、戰鬥機與直昇機組成的紅海人工魚礁軍團。', lat: 29.423, lng: 34.969, topography: 'shipwreck' },
      { name: 'The Tank M42 防空坦克', region: '亞喀巴南岸', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 6, info: '岸邊淺水區即可輕鬆拍攝的真實履帶戰車。', lat: 29.442, lng: 34.975, topography: 'shipwreck' },
      { name: 'Japanese Garden 日本花園', region: '亞喀巴', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 22, info: '色彩繽紛的造礁珊瑚台地與海龜。', lat: 29.438, lng: 34.973, topography: 'coral-reef' },
      { name: 'Black Rock 黑岩', region: '亞喀巴', bestSeason: '全年皆宜', difficulty: 'AOW', maxDepthM: 35, info: '深水黑珊瑚林與鷹魟巡游。', lat: 29.419, lng: 34.966, topography: 'steep-wall' },
    ],
  },
  {
    code: 'VN',
    countryZh: '越南 (芽莊/富國島)',
    countryEn: 'Vietnam',
    regionGroup: 'Asia-Pacific',
    lat: 12.2,
    lng: 109.2,
    sites: [
      { name: '芽莊・Hon Mun 黑島海洋保護區', region: '慶和省', bestSeason: '4月–9月', difficulty: 'OW', maxDepthM: 25, info: '越南珊瑚物種最豐富保護區，青蛙魚與海蛞蝓。', lat: 12.168, lng: 109.303, topography: 'coral-reef' },
      { name: '芽莊・Madonna Rock', region: 'Hon Mun', bestSeason: '4月–9月', difficulty: 'AOW', maxDepthM: 28, info: '多條可穿越的火山岩洞穴通道。', lat: 12.172, lng: 109.298, topography: 'steep-wall' },
      { name: '崑崙群島 (Con Dao)', region: '巴地頭頓省', bestSeason: '3月–8月', difficulty: 'OW', maxDepthM: 24, info: '海龜產卵保護島與珍稀儒艮棲地周邊。', lat: 8.683, lng: 106.605, topography: 'coral-reef' },
      { name: '富國島・Turtle Island', region: '堅江省', bestSeason: '11月–4月', difficulty: 'OW', maxDepthM: 18, info: '平靜淺礁珊瑚花園與蝴蝶魚群。', lat: 10.305, lng: 103.854, topography: 'coral-reef' },
      { name: '占婆島 (Cham Islands)', region: '會安外海', bestSeason: '4月–8月', difficulty: 'OW', maxDepthM: 22, info: 'UNESCO 生物圈保護區岩礁與軟珊瑚。', lat: 15.956, lng: 108.504, topography: 'coral-reef' },
    ],
  },
  {
    code: 'KR',
    countryZh: '南韓 (濟州島)',
    countryEn: 'South Korea',
    regionGroup: 'Asia-Pacific',
    lat: 33.2,
    lng: 126.5,
    sites: [
      { name: '濟州・蚊島 (Munseom)', region: '西歸浦', bestSeason: '6月–11月', difficulty: 'AOW', maxDepthM: 32, info: '世界罕見的高緯度七彩軟珊瑚岩壁與巨型海扇。', lat: 33.227, lng: 126.565, topography: 'steep-wall' },
      { name: '濟州・森島 (Seopseom)', region: '西歸浦', bestSeason: '6月–11月', difficulty: 'OW', maxDepthM: 28, info: '粉紫與橘紅軟珊瑚地毯與成群鯛魚。', lat: 33.228, lng: 126.597, topography: 'coral-reef' },
      { name: '濟州・虎島 (Beomseom)', region: '西歸浦', bestSeason: '全年皆宜', difficulty: 'AOW', maxDepthM: 35, info: '火山柱狀節理水下峭壁與海女文化海域。', lat: 33.218, lng: 126.517, topography: 'steep-wall' },
      { name: '牛島 (Udo) 水下洞穴', region: '濟州東端', bestSeason: '5月–10月', difficulty: 'OW', maxDepthM: 22, info: '火山玄武岩拱門與溫暖黑潮支流魚群。', lat: 33.504, lng: 126.953, topography: 'steep-wall' },
      { name: '鬱陵島 (Ulleungdo)', region: '東海', bestSeason: '7月–10月', difficulty: 'AOW', maxDepthM: 35, info: '清澈火山海山與寒暖流交會魚群。', lat: 37.526, lng: 130.869, topography: 'steep-wall' },
    ],
  },
  {
    code: 'NZ',
    countryZh: '紐西蘭 (窮騎士群島)',
    countryEn: 'New Zealand',
    regionGroup: 'Asia-Pacific',
    lat: -35.4,
    lng: 174.7,
    sites: [
      { name: '窮騎士群島・Rikoriko Cave', region: '北島圖圖卡卡', bestSeason: '11月–5月', difficulty: 'OW', maxDepthM: 26, info: '世界最大海蝕洞之一，內部容納大批魔鬼魚與藍毛魚群。', lat: -35.483, lng: 174.736, topography: 'steep-wall' },
      { name: '窮騎士・Middle Arch', region: '窮騎士群島', bestSeason: '11月–5月', difficulty: 'AOW', maxDepthM: 30, info: '庫斯托評選世界十大潛點，拱門下充滿毛利魚群。', lat: -35.479, lng: 174.739, topography: 'steep-wall' },
      { name: '彩虹戰士號沈船 (Rainbow Warrior)', region: '島嶼灣', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 26, info: '綠色和平傳奇旗艦沈船，覆滿繽紛寶石海葵。', lat: -34.976, lng: 173.935, topography: 'shipwreck' },
      { name: '米爾福德峽灣 (Milford Sound)', region: '南島峽灣區', bestSeason: '10月–4月', difficulty: 'AOW', maxDepthM: 28, info: '表層淡水層過濾陽光，讓深水黑珊瑚在僅 10 米處盛開！', lat: -44.641, lng: 167.897, topography: 'cold-fjord' },
      { name: '山羊島 (Goat Island)', region: '奧克蘭北端', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 18, info: '紐西蘭首座海洋保護區，巨型真鯛毫無畏懼。', lat: -36.269, lng: 174.796, topography: 'kelp-forest' },
    ],
  },
  {
    code: 'TO',
    countryZh: '東加王國',
    countryEn: 'Tonga',
    regionGroup: 'Asia-Pacific',
    lat: -18.6,
    lng: -173.9,
    sites: [
      { name: '瓦瓦烏群島・Swallows Cave', region: '瓦瓦烏', bestSeason: '7月–10月', difficulty: 'OW', maxDepthM: 18, info: '陽光直射大型岩洞，數萬隻銀魚魚球形成活動帷幕。', lat: -18.698, lng: -174.027, topography: 'steep-wall' },
      { name: '瓦瓦烏・Mariner’s Cave', region: '瓦瓦烏', bestSeason: '全年皆宜', difficulty: 'AOW', maxDepthM: 15, info: '水下入口進入全封閉海蝕洞，海浪拍打時洞內會出現水霧。', lat: -18.707, lng: -174.062, topography: 'steep-wall' },
      { name: 'Clan McWilliam 沈船', region: '瓦瓦烏港', bestSeason: '全年皆宜', difficulty: 'AOW', maxDepthM: 34, info: '1927 年蒸汽船沈船遺跡。', lat: -18.656, lng: -173.987, topography: 'shipwreck' },
      { name: '湯加塔布・Hakaumamao Reef', region: '主島外礁', bestSeason: '7月–10月', difficulty: 'OW', maxDepthM: 24, info: '冬季大翅鯨產仔海域旁的健康珊瑚礁壁。', lat: -21.028, lng: -175.207, topography: 'coral-reef' },
      { name: '哈派群島・Coral Gardens', region: '哈派', bestSeason: '6月–10月', difficulty: 'OW', maxDepthM: 20, info: '原始未受開發的硬珊瑚迷宮。', lat: -19.802, lng: -174.351, topography: 'coral-reef' },
    ],
  },
  {
    code: 'CU',
    countryZh: '古巴 (女王花園群島)',
    countryEn: 'Cuba',
    regionGroup: 'Americas',
    lat: 20.8,
    lng: -78.9,
    sites: [
      { name: '女王花園・Pipin', region: '南岸外海', bestSeason: '11月–5月', difficulty: 'AOW', maxDepthM: 30, info: '加勒比海生態保存最完好保護區，絲鯊與加勒比礁鯊共游。', lat: 20.818, lng: -78.921, topography: 'coral-reef' },
      { name: '女王花園・Farallón', region: '女王花園', bestSeason: '11月–5月', difficulty: 'AOW', maxDepthM: 32, info: '巨型海底礁塔通道與歌利亞石斑。', lat: 20.842, lng: -78.967, topography: 'steep-wall' },
      { name: '瑪麗亞拉戈達・El Salón de María', region: '西端', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 25, info: '覆滿粉紅海綿與黑珊瑚的垂直珊瑚牆。', lat: 21.797, lng: -84.496, topography: 'steep-wall' },
      { name: '豬玀灣・Punta Perdiz', region: '馬坦薩斯', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 30, info: '岸邊直接墜入百米深淵的清澈珊瑚壁與沈船。', lat: 22.129, lng: -81.179, topography: 'steep-wall' },
      { name: '青年島・Black Coral Wall', region: '青年島', bestSeason: '11月–5月', difficulty: 'AOW', maxDepthM: 35, info: '罕見大片黑珊瑚林與鷹魟。', lat: 21.621, lng: -83.179, topography: 'steep-wall' },
    ],
  },
  {
    code: 'HN',
    countryZh: '宏都拉斯 (羅阿坦/烏提拉)',
    countryEn: 'Honduras',
    regionGroup: 'Americas',
    lat: 16.3,
    lng: -86.5,
    sites: [
      { name: '羅阿坦・Cara a Cara 鯊魚點', region: '海灣群島', bestSeason: '全年皆宜', difficulty: 'AOW', maxDepthM: 22, info: '十多隻加勒比海礁鯊面對面巡游的經典潛點。', lat: 16.311, lng: -86.526, topography: 'coral-reef' },
      { name: '羅阿坦・El Aguila 沈船', region: '羅阿坦', bestSeason: '全年皆宜', difficulty: 'AOW', maxDepthM: 33, info: '70 米貨輪沈船，船艙分成三段供探索。', lat: 16.327, lng: -86.584, topography: 'shipwreck' },
      { name: '羅阿坦・Mary’s Place', region: '南岸', bestSeason: '全年皆宜', difficulty: 'AOW', maxDepthM: 35, info: '火山地震裂開的狹窄珊瑚大峽谷，深處長滿黑珊瑚。', lat: 16.332, lng: -86.473, topography: 'steep-wall' },
      { name: '烏提拉・Black Hills 海山', region: '烏提拉島', bestSeason: '3月–9月', difficulty: 'AOW', maxDepthM: 32, info: '遠洋魚群龍捲風與鯨鯊洄游路徑。', lat: 16.082, lng: -86.885, topography: 'steep-wall' },
      { name: '烏提拉・Halliburton 沈船', region: '烏提拉', bestSeason: '全年皆宜', difficulty: 'AOW', maxDepthM: 30, info: '30 米直立沈船，滿布珊瑚與綠海鰻。', lat: 16.089, lng: -86.906, topography: 'shipwreck' },
    ],
  },
  {
    code: 'BR',
    countryZh: '巴西 (費爾南多·迪諾羅尼亞)',
    countryEn: 'Brazil',
    regionGroup: 'Americas',
    lat: -3.8,
    lng: -32.4,
    sites: [
      { name: '費爾南多·迪諾羅尼亞・Corveta V17 沈船', region: '伯南布哥州外海', bestSeason: '8月–11月', difficulty: 'Deep', maxDepthM: 62, info: '大西洋島嶼深水完整海軍護衛艦沈船。', lat: -3.834, lng: -32.455, topography: 'shipwreck' },
      { name: '費爾南多・Cabeço da Sapata', region: '諾羅尼亞', bestSeason: '8月–11月', difficulty: 'AOW', maxDepthM: 38, info: '垂直海底山峰，飛旋海豚、檸檬鯊與鷹魟出沒。', lat: -3.876, lng: -32.458, topography: 'steep-wall' },
      { name: '費爾南多・Laje Dois Irmãos', region: '諾羅尼亞', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 25, info: '能見度高達 40 米的火山岩礁，玳瑁與大群黃尾笛鯛。', lat: -3.848, lng: -32.439, topography: 'coral-reef' },
      { name: '拉熱迪桑托斯 (Laje de Santos)', region: '聖保羅州外海', bestSeason: '4月–9月', difficulty: 'OW', maxDepthM: 30, info: '南美冬季巨型鬼蝠魟聚集地。', lat: -24.319, lng: -46.181, topography: 'steep-wall' },
      { name: '博尼托・Abismo Anhumas (淡水洞穴)', region: '南馬托格羅索', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 18, info: '垂降 72 米進入地底鐘乳石水下大教堂！', lat: -21.158, lng: -56.551, topography: 'cold-fjord' },
    ],
  },
  {
    code: 'FR',
    countryZh: '法國 (科西嘉/馬賽/地中海)',
    countryEn: 'France',
    regionGroup: 'Europe & Atlantic',
    lat: 43.2,
    lng: 5.4,
    sites: [
      { name: '波克羅勒島・Le Donator 貨輪沈船', region: '耶爾群島', bestSeason: '5月–10月', difficulty: 'Deep', maxDepthM: 51, info: '地中海公認最美的深水沈船，覆滿紫色柳珊瑚海扇。', lat: 42.987, lng: 6.265, topography: 'shipwreck' },
      { name: '馬賽・Le Chaouen 沈船', region: '普蘭尼耶島', bestSeason: '5月–10月', difficulty: 'AOW', maxDepthM: 33, info: '1970 年擱淺沈船，船艙陽光通透適合攝影。', lat: 43.199, lng: 5.231, topography: 'shipwreck' },
      { name: '科西嘉・Lavezzi 群島 Merouville', region: '博尼法喬海峽', bestSeason: '6月–10月', difficulty: 'OW', maxDepthM: 28, info: '數十隻重達 30 公斤的巨型地中海褐石斑群聚。', lat: 41.339, lng: 9.257, topography: 'steep-wall' },
      { name: '卡蘭克斯峽灣・Grotte à Pérez', region: '馬賽卡蘭克斯', bestSeason: '5月–10月', difficulty: 'OW', maxDepthM: 22, info: '石灰岩懸崖紅珊瑚洞穴。', lat: 43.208, lng: 5.367, topography: 'steep-wall' },
      { name: '拉西奧塔・Le Rubis 潛艇沈船', region: '聖特羅佩', bestSeason: '5月–10月', difficulty: 'Deep', maxDepthM: 40, info: '二戰自由法國海軍傳奇佈雷潛艇，完整立於沙地。', lat: 43.166, lng: 6.695, topography: 'shipwreck' },
    ],
  },
  {
    code: 'CY',
    countryZh: '賽普勒斯',
    countryEn: 'Cyprus',
    regionGroup: 'Europe & Atlantic',
    lat: 34.8,
    lng: 33.6,
    sites: [
      { name: 'MS Zenobia 芝諾比亞號巨輪', region: '拉納卡', bestSeason: '全年皆宜', difficulty: 'AOW', maxDepthM: 42, info: '世界十大沈船之一！172 米滾裝渡輪，貨艙內停滿百輛大卡車。', lat: 34.892, lng: 33.653, topography: 'shipwreck' },
      { name: 'MUSAN 聖納帕水下雕塑博物館', region: '聖納帕', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 10, info: '93 座雕塑組成的「水下森林」，吸引大批地中海魚群。', lat: 34.982, lng: 33.987, topography: 'coral-reef' },
      { name: 'Green Bay 綠灣', region: '普羅塔拉斯', bestSeason: '全年皆宜', difficulty: 'OW', maxDepthM: 10, info: '水下羅馬柱遺跡與綠蠵龜棲地。', lat: 35.002, lng: 34.065, topography: 'coral-reef' },
      { name: 'Cyclops Cave & Cape Greco', region: '格雷科角', bestSeason: '5月–11月', difficulty: 'OW', maxDepthM: 25, info: '清澈湛藍海水洞穴拱門。', lat: 34.985, lng: 34.076, topography: 'steep-wall' },
      { name: 'Elpida 沈船', region: '拉納卡人工魚礁', bestSeason: '全年皆宜', difficulty: 'AOW', maxDepthM: 30, info: '63 米貨輪人工魚礁，通道寬敞明亮。', lat: 34.972, lng: 33.704, topography: 'shipwreck' },
    ],
  },
];

export interface CountryPhotoInfo {
  photoUrl: string;
  fallbackUrl: string;
  caption: string;
}

const REGION_LOCAL_FALLBACK: Record<CountryDiveProfile['regionGroup'], string> = {
  'Asia-Pacific': './images/encyclopedia/clownfish.jpg',
  Americas: './images/encyclopedia/whale_dolphin.jpg',
  'Europe & Atlantic': './images/encyclopedia/shark.jpg',
  'Red Sea & Africa': './images/encyclopedia/anemone.jpg',
};

const COUNTRY_HERO_PHOTOS: Record<string, { url: string; caption: string; fallback?: string }> = {
  TW: { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Chelonia_mydas_E.JPG?width=800', caption: 'Taiwan · Xiaoliuqiu, Kenting & Lanyu', fallback: './images/encyclopedia/shark.jpg' },
  JP: { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Sea_of_okinawa.jpg?width=800', caption: 'Japan · Okinawa Blue Cave & Kerama Blue', fallback: './images/encyclopedia/kelp_seagrass.jpg' },
  PH: { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Acropora_cervicornis.jpg?width=800', caption: 'Philippines · Moalboal & Coron Wrecks', fallback: './images/encyclopedia/lionfish.jpg' },
  ID: { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Coral_in_Raja_Ampat.jpg?width=800', caption: 'Indonesia · Raja Ampat Coral Gardens', fallback: './images/encyclopedia/clownfish.jpg' },
  MY: { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Green_Turtle_(Chelonia_mydas)_(8504162944).jpg?width=800', caption: 'Malaysia · Sipadan Barracuda Point', fallback: './images/encyclopedia/shark.jpg' },
  TH: { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Gorgonia_ventalina.jpg?width=800', caption: 'Thailand · Similan & Richelieu Rock', fallback: './images/encyclopedia/lionfish.jpg' },
  PW: { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Anemonefish_on_Big_Drop_Off_reef,_Palau_(9971794944).jpg?width=800', caption: 'Palau · Blue Corner & Big Drop Off', fallback: './images/encyclopedia/shark.jpg' },
  MV: { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Manta_alfredi_maldives.jpg?width=800', caption: 'Maldives · Ari Atoll Manta Rays', fallback: './images/encyclopedia/whale_dolphin.jpg' },
  AU: { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Great_Barrier_Reef_Coral.jpg?width=800', caption: 'Australia · Great Barrier Reef', fallback: './images/encyclopedia/giant_clam.jpg' },
  FM: { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Fujikawa_maru.jpg?width=800', caption: 'Micronesia · Chuuk Lagoon Wrecks', fallback: './images/encyclopedia/shark.jpg' },
  PG: { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Coral_in_Raja_Ampat.jpg?width=800', caption: 'Papua New Guinea · Kimbe Bay', fallback: './images/encyclopedia/starfish_urchin.jpg' },
  FJ: { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Gorgonia_ventalina.jpg?width=800', caption: 'Fiji · Great White Wall Soft Corals', fallback: './images/encyclopedia/anemone.jpg' },
  EG: { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Red_sea_coral_reef.jpg?width=800', caption: 'Egypt · Red Sea Coral Walls', fallback: './images/encyclopedia/lionfish.jpg' },
  MX: { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Cenote_Pool_Uinic,_Homun,_Yucatan,_Mexico_-_05.jpg?width=800', caption: 'Mexico · Riviera Maya Cenotes', fallback: './images/encyclopedia/whale_dolphin.jpg' },
  BZ: { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Great_Blue_Hole.jpg?width=800', caption: 'Belize · Great Blue Hole', fallback: './images/encyclopedia/shark.jpg' },
  IS: { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Silfra_TectonicPlates.jpg?width=800', caption: 'Iceland · Silfra Fissure', fallback: './images/encyclopedia/kelp_seagrass.jpg' },
  NO: { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Kelp_forest_Monterey.jpg?width=800', caption: 'Norway · Arctic Kelp Fjords', fallback: './images/encyclopedia/kelp_seagrass.jpg' },
  US: { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Kelp_forest_Monterey.jpg?width=800', caption: 'USA · Kelp Forests & Florida Keys', fallback: './images/encyclopedia/kelp_seagrass.jpg' },
  EC: { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Sphyrna_lewini_school.jpg?width=800', caption: 'Ecuador · Galapagos Hammerheads', fallback: './images/encyclopedia/shark.jpg' },
  GR: { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Thistlegorm_propellor.jpg?width=800', caption: 'Greece · Aegean Caverns & Wrecks', fallback: './images/encyclopedia/octopus.jpg' },
  TR: { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Thistlegorm_propellor.jpg?width=800', caption: 'Turkey · Kas Canyons & Wrecks', fallback: './images/encyclopedia/octopus.jpg' },
  OM: { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Red_sea_coral_reef.jpg?width=800', caption: 'Oman · Daymaniyat Islands', fallback: './images/encyclopedia/giant_clam.jpg' },
  JO: { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/USAT_Liberty_Wreck_Dive.jpg?width=800', caption: 'Jordan · Aqaba Cedar Pride Wreck', fallback: './images/encyclopedia/tube_worm.jpg' },
  VN: { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Acropora_cervicornis.jpg?width=800', caption: 'Vietnam · Nha Trang Hon Mun', fallback: './images/encyclopedia/starfish_urchin.jpg' },
  KR: { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Gorgonia_ventalina.jpg?width=800', caption: 'South Korea · Jeju Munseom Soft Corals', fallback: './images/encyclopedia/kelp_seagrass.jpg' },
  NZ: { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Kelp_forest_Monterey.jpg?width=800', caption: 'New Zealand · Poor Knights Islands', fallback: './images/encyclopedia/kelp_seagrass.jpg' },
  TO: { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Manta_alfredi_maldives.jpg?width=800', caption: 'Tonga · Vavau Swallows Cave', fallback: './images/encyclopedia/whale_dolphin.jpg' },
  CU: { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Carcharhinus_amblyrhynchos_1.jpg?width=800', caption: 'Cuba · Jardines de la Reina', fallback: './images/encyclopedia/shark.jpg' },
  HN: { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Acropora_cervicornis.jpg?width=800', caption: 'Honduras · Roatan & Utila', fallback: './images/encyclopedia/shell_cowrie.jpg' },
  BR: { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Carcharhinus_amblyrhynchos_1.jpg?width=800', caption: 'Brazil · Fernando de Noronha', fallback: './images/encyclopedia/whale_dolphin.jpg' },
  FR: { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Zenobia_2003_7.jpg?width=800', caption: 'France · Marseille & Corsica', fallback: './images/encyclopedia/octopus.jpg' },
  CY: { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Zenobia_2003_7.jpg?width=800', caption: 'Cyprus · MS Zenobia Wreck', fallback: './images/encyclopedia/shark.jpg' },
};

export function getCountryHeroPhoto(
  code: string,
  regionGroup: CountryDiveProfile['regionGroup']
): CountryPhotoInfo {
  const entry = COUNTRY_HERO_PHOTOS[code];
  const fallbackUrl = entry?.fallback ?? REGION_LOCAL_FALLBACK[regionGroup] ?? './images/encyclopedia/shark.jpg';
  if (entry) {
    return {
      photoUrl: entry.url,
      fallbackUrl,
      caption: entry.caption,
    };
  }
  return {
    photoUrl: fallbackUrl,
    fallbackUrl,
    caption: regionGroup,
  };
}

export function getDiveSiteHeroPhoto(
  country: CountryDiveProfile,
  site?: WorldDiveSiteInfo
): CountryPhotoInfo {
  if (!site) return getCountryHeroPhoto(country.code, country.regionGroup);
  const txt = `${site.name} ${site.region} ${site.info}`;
  if (/八代灣|沈船|沉船|Wreck|Maru|Liberty|Zenobia|Thistlegorm/i.test(txt)) {
    const url = /Zenobia/i.test(txt)
      ? 'https://commons.wikimedia.org/wiki/Special:FilePath/Zenobia_2003_7.jpg?width=800'
      : /Fujikawa|富士川|楚克|Chuuk|八代灣/i.test(txt)
        ? 'https://commons.wikimedia.org/wiki/Special:FilePath/Fujikawa_maru.jpg?width=800'
        : /Thistlegorm/i.test(txt)
          ? 'https://commons.wikimedia.org/wiki/Special:FilePath/Thistlegorm_propellor.jpg?width=800'
          : 'https://commons.wikimedia.org/wiki/Special:FilePath/USAT_Liberty_Wreck_Dive.jpg?width=800';
    return { photoUrl: url, fallbackUrl: './images/encyclopedia/shark.jpg', caption: site.name };
  }
  if (/與那國|Yonaguni/i.test(txt)) {
    return { photoUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/Yonaguni_Ruins_Scuba.jpg?width=800', fallbackUrl: './images/encyclopedia/shark.jpg', caption: site.name };
  }
  if (/青之洞窟|Blue Cave|沖繩|Okinawa/i.test(txt)) {
    return { photoUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/Sea_of_okinawa.jpg?width=800', fallbackUrl: './images/encyclopedia/giant_clam.jpg', caption: site.name };
  }
  if (/鎚頭鯊|雙髻鯊|神子元|Galapagos|Hammerhead/i.test(txt)) {
    return { photoUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/Sphyrna_lewini_school.jpg?width=800', fallbackUrl: './images/encyclopedia/shark.jpg', caption: site.name };
  }
  if (/鯊|Shark|藍角|Blue Corner/i.test(txt)) {
    return { photoUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/Carcharhinus_amblyrhynchos_1.jpg?width=800', fallbackUrl: './images/encyclopedia/shark.jpg', caption: site.name };
  }
  if (/鬼蝠魟|Manta|石垣/i.test(txt)) {
    return { photoUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/Manta_alfredi_maldives.jpg?width=800', fallbackUrl: './images/encyclopedia/whale_dolphin.jpg', caption: site.name };
  }
  if (/Cenote|洞穴/i.test(txt)) {
    return { photoUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/Cenote_Pool_Uinic,_Homun,_Yucatan,_Mexico_-_05.jpg?width=800', fallbackUrl: './images/encyclopedia/octopus.jpg', caption: site.name };
  }
  if (/Blue Hole|藍洞/i.test(txt)) {
    return { photoUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/Great_Blue_Hole.jpg?width=800', fallbackUrl: './images/encyclopedia/shark.jpg', caption: site.name };
  }
  if (/Silfra|史費拉|冰島/i.test(txt)) {
    return { photoUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/Silfra_TectonicPlates.jpg?width=800', fallbackUrl: './images/encyclopedia/kelp_seagrass.jpg', caption: site.name };
  }
  if (/Kelp|海帶|巨藻|峽灣|冷/i.test(txt)) {
    return { photoUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/Kelp_forest_Monterey.jpg?width=800', fallbackUrl: './images/encyclopedia/kelp_seagrass.jpg', caption: site.name };
  }
  if (/綠蠵龜|小琉球|Sipadan|詩巴丹|Turtle/i.test(txt)) {
    return { photoUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/Chelonia_mydas_E.JPG?width=800', fallbackUrl: './images/encyclopedia/giant_clam.jpg', caption: site.name };
  }
  if (/四王|Raja Ampat/i.test(txt)) {
    return { photoUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/Coral_in_Raja_Ampat.jpg?width=800', fallbackUrl: './images/encyclopedia/starfish_urchin.jpg', caption: site.name };
  }
  if (/大堡礁|Barrier Reef/i.test(txt)) {
    return { photoUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/Great_Barrier_Reef_Coral.jpg?width=800', fallbackUrl: './images/encyclopedia/giant_clam.jpg', caption: site.name };
  }
  if (/紅海|Red Sea/i.test(txt)) {
    return { photoUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/Red_sea_coral_reef.jpg?width=800', fallbackUrl: './images/encyclopedia/lionfish.jpg', caption: site.name };
  }
  return getCountryHeroPhoto(country.code, country.regionGroup);
}
