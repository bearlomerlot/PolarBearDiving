import { CountryDiveProfile, WorldDiveSiteInfo } from '../data/worldDiveMapData';
import { DIVE_SITES } from '../data/diveSites';
import { getLocalizedSiteInfo } from './siteTranslations';
import { LanguageCode } from './translations';

const ZH_TW_TO_CN_PAIRS = [
  '臺台', '灣湾', '亞亚', '國国', '際际', '島岛', '嶼屿', '環环', '斷断', '層层',
  '牆墙', '沈沉', '艦舰', '輪轮', '潛潜', '點点', '區区', '峽峡', '縫缝', '湧涌',
  '強强', '溫温', '帶带', '極极', '淺浅', '淵渊', '魚鱼', '鯊鲨', '鎚锤', '雙双',
  '龜龟', '綠绿', '魟鲼', '鯨鲸', '蝦虾', '鰻鳗', '烏乌', '賊贼', '貝贝', '軟软',
  '叢丛', '園园', '門门', '遺遗', '跡迹', '殘残', '歷历', '傳传', '聖圣', '經经',
  '觀观', '壯壮', '麗丽', '夢梦', '寶宝', '藍蓝', '紅红', '黃黄', '銀银', '繽缤',
  '紛纷', '淨净', '見见', '達达', '過过', '邊边', '緣缘', '內内', '遠远', '頂顶',
  '鐘钟', '階阶', '狀状', '龐庞', '豐丰', '護护', '著著', '認认', '訪访', '產产',
  '棲栖', '遷移', '遷迁', '風风', '捲卷', '圍围', '繞绕', '覓觅', '濾滤', '潔洁',
  '儀仪', '間间', '燈灯', '恆恒', '東东', '蘭兰', '墾垦', '後后', '鐵铁', '鋼钢',
  '郵邮', '龍龙', '沖冲', '繩绳', '榮荣', '慶庆', '諸诸', '靜静', '岡冈', '葉叶',
  '館馆', '與与', '賓宾', '霧雾', '圖图', '蘇苏', '祿禄', '軍军', '戰战', '機机',
  '馬马', '來来', '詩诗', '達达', '萊莱', '爾尔', '紐纽', '幾几', '濟济', '義义',
  '臘腊', '約约', '韓韩', '賽赛', '魯鲁', '凱凯', '薩萨', '瑪玛', '麗丽', '盧卢',
  '納纳', '維维', '歐欧', '鎮镇', '縣县', '總总', '統统', '驅驱', '護护', '衛卫',
  '轟轰', '彈弹', '輸输', '貨货', '艙舱', '輛辆', '車车', '頭头', '錨锚', '銅铜',
  '驗验', '測测', '險险', '驚惊', '絕绝', '賞赏', '體体', '尋寻', '觸触', '戲戏',
  '躍跃', '盤盘', '滾滚', '衝冲', '並并', '處处', '滿满', '鋪铺', '疊叠', '聳耸',
  '懸悬', '豎竖', '長长', '數数', '萬万', '億亿', '隻只', '個个', '類类', '種种',
  '學学', '術术', '營营', '業业', '場场', '號号', '標标', '誌志', '簽签', '級级',
  '聯联', '動动', '態态', '氣气', '壓壓', '煙烟', '囪囱', '熱热', '雲云', '閃闪',
  '輝辉', '悠悠', '優优', '馴驯', '兇凶', '瀕濒', '獨独', '領领', '飛飞', '鳥鸟',
  '鵝鹅', '獅狮', '鷹鹰', '鷲鹫', '鷗鸥', '幹干', '齒齿', '腳脚', '殼壳', '鱗鳞',
  '觸触', '須须', '網网', '線线', '繩绳', '鏈链', '鉤钩', '錘锤', '砲炮', '劍剑',
  '鐘钟', '鏡镜', '錶表', '籃篮', '盤盘', '爐炉', '燭烛', '鈴铃', '聲声', '響响',
  '樂乐', '歡欢', '愛爱', '戀恋', '願愿', '驚惊', '嘆叹', '讚赞', '評评', '選选',
  '擇择', '決决', '準准', '備备', '進进', '側侧', '轉转', '彎弯', '傾倾', '這这',
  '們们', '麼么', '為为', '卻却', '雖虽', '讓让', '給给', '對对', '說说', '聽听',
  '聞闻', '問问', '寫写', '讀读', '記记', '憶忆', '結结', '實实', '際际', '確确',
  '顯显', '隱隐', '連连', '開开', '關关', '閉闭', '啟启', '繼继', '續续', '敗败',
  '贏赢', '減减', '舊旧', '輕轻', '寬宽', '乾干', '濕湿', '鹹咸', '圓圆', '細细',
  '當当', '該該', '須须', '應应', '離离', '歸归', '還还', '飄飘', '蕩荡', '搖摇',
  '駐驻', '導导', '幫帮', '療疗', '傷伤', '餓饿', '講讲', '談谈', '論论', '討讨',
  '議议', '計计', '劃划', '設设', '裝装', '載载', '運运', '遞递', '換换', '買买',
  '賣卖', '購购', '費费', '錢钱', '幣币', '價价', '額额', '統统', '報报', '證证',
  '據据', '畫画', '視视', '頻频', '詞词', '書书', '頁页', '冊册', '檔档', '夾夹',
  '錄录', '資资', '訊讯', '紙纸', '筆笔', '鏈链', '帳账', '戶户', '碼码', '鎖鎖',
  '鑰钥', '權权', '責责', '務务', '損损', '勞劳', '績绩', '罰罚', '獎奖', '勵励',
  '懲惩', '則则', '條条', '系系', '構构', '組组', '織织', '團团', '隊队', '員员',
  '眾众', '齡龄', '歲岁', '輩辈', '質质', '農农', '漁渔', '礦矿', '貿贸', '稅税',
  '遊游', '飲饮', '藥药', '醫医', '藝艺', '競竞', '廳厅', '樓楼', '閣阁', '橋桥',
  '莊庄', '鄉乡', '陸陆', '澤泽', '澗涧', '佈布', '溝沟', '灘滩', '壩坝', '閘闸',
  '嶺岭', '嶽岳', '災灾', '變变', '異异', '靄霭', '陰阴', '晝昼', '時时', '週周',
  '紀纪', '節节', '誕诞', '喪丧', '禮礼', '習习', '慣惯', '語语', '譯译', '稱称',
  '絶绝', '鰓鳃', '鮪鲔', '鰺鲹', '鯛鲷', '鱸鲈', '鮭鲑', '鱒鳟', '鱈鳕', '鰭鳍',
  '魨鲀', '鰹鲣', '鯖鲭', '鯉鲤', '鱷鳄', '鼈鳖', '蝸蜗', '蠣蛎', '蟶蛏', '鮑鲍',
  '蠑蝾', '蟲虫', '蟻蚁', '蠅蝇', '蜘蛛', '廠厂', '廣广', '庫库', '廟庙', '倉仓',
  '複复', '單单', '兩两', '塊块', '顆颗', '張张', '輛辆', '盞盏', '條条', '團团',
  '題题', '項项', '樣样', '勢勢', '況况', '屬属', '顏颜', '覺觉', '情緒', '緒绪',
  '慮虑', '話话', '句句', '檢检', '試试', '審审', '許许', '阻阻', '擋挡', '範范',
  '適适', '請请', '謝谢', '賀贺', '運运', '難难', '禍祸', '壞坏', '毀毁', '滅灭',
  '穩稳', '堅坚', '緩缓', '鬆松', '緊紧', '隅隅', '裡里', '製制', '襲袭', '規规',
  '覽览', '親亲', '訂订', '訓训', '識识', '訴诉', '誰谁', '課课', '調调', '諒谅',
  '謎谜', '謠谣', '謹谨', '負负', '財财', '貢贡', '貯贮', '貸贷', '貼贴', '賠赔',
  '賢贤', '賴赖', '賺赚', '贈赠', '贊赞', '趕赶', '趨趋', '踐践', '蹟迹', '軀躯',
  '軸轴', '較较', '輔辅', '辨辨', '遙遥', '違違', '遲迟', '鄰邻', '醬酱', '釋释',
  '鑒鉴', '針针', '釣钓', '錢钱', '錦锦', '錯錯', '錫锡', '鍋锅', '鍵键', '閒闲',
  '閱阅', '鬧闹', '隸隶', '雞鸡', '雜杂', '電电', '靈灵', '順顺', '預预', '頑顽',
  '頒颁', '頻频', '顧顾', '顫颤', '飯饭', '飾饰', '飽饱', '馭驭', '騷骚', '髮发',
  '鬱郁', '鮮鲜', '鳳凤', '鳴鸣', '鴨鸭', '鴻鸿', '鶴鹤', '鹽盐', '麥麦', '齊齐',
  '壓压', '該该', '鎖锁', '勢势', '違违', '錯错', '遷迁',
];

const ZH_TW_TO_CN_MAP = new Map<string, string>();
for (const pair of ZH_TW_TO_CN_PAIRS) {
  if (pair.length === 2) {
    ZH_TW_TO_CN_MAP.set(pair[0], pair[1]);
  }
}
ZH_TW_TO_CN_MAP.set('壓', '压');
ZH_TW_TO_CN_MAP.set('該', '该');
ZH_TW_TO_CN_MAP.set('鎖', '锁');
ZH_TW_TO_CN_MAP.set('勢', '势');
ZH_TW_TO_CN_MAP.set('違', '违');
ZH_TW_TO_CN_MAP.set('錯', '错');
ZH_TW_TO_CN_MAP.set('與', '与');
ZH_TW_TO_CN_MAP.set('亞', '亚');
ZH_TW_TO_CN_MAP.set('歷', '历');
ZH_TW_TO_CN_MAP.set('適', '适');

export function convertZhTwToCn(text: string): string {
  if (!text) return text;
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    out += ZH_TW_TO_CN_MAP.get(ch) ?? ch;
  }
  return out;
}

export const WORLD_COUNTRY_NAMES: Record<string, Record<LanguageCode, string>> = {
  TW: { 'zh-TW': '台灣', 'zh-CN': '台湾', ja: '台湾', en: 'Taiwan', fr: 'Taïwan' },
  JP: { 'zh-TW': '日本', 'zh-CN': '日本', ja: '日本', en: 'Japan', fr: 'Japon' },
  PH: { 'zh-TW': '菲律賓', 'zh-CN': '菲律宾', ja: 'フィリピン', en: 'Philippines', fr: 'Philippines' },
  ID: { 'zh-TW': '印尼', 'zh-CN': '印尼', ja: 'インドネシア', en: 'Indonesia', fr: 'Indonésie' },
  MY: { 'zh-TW': '馬來西亞', 'zh-CN': '马来西亚', ja: 'マレーシア', en: 'Malaysia', fr: 'Malaisie' },
  TH: { 'zh-TW': '泰國', 'zh-CN': '泰国', ja: 'タイ', en: 'Thailand', fr: 'Thaïlande' },
  PW: { 'zh-TW': '帛琉', 'zh-CN': '帕劳', ja: 'パラオ', en: 'Palau', fr: 'Palaos' },
  MV: { 'zh-TW': '馬爾地夫', 'zh-CN': '马尔代夫', ja: 'モルディブ', en: 'Maldives', fr: 'Maldives' },
  AU: { 'zh-TW': '澳洲', 'zh-CN': '澳大利亚', ja: 'オーストラリア', en: 'Australia', fr: 'Australie' },
  FM: { 'zh-TW': '密克羅尼西亞 (楚克/雅浦)', 'zh-CN': '密克罗尼西亚 (楚克/雅浦)', ja: 'ミクロネシア (チューク・ヤップ)', en: 'Micronesia (Chuuk / Yap)', fr: 'Micronésie (Chuuk / Yap)' },
  PG: { 'zh-TW': '巴布亞紐幾內亞', 'zh-CN': '巴布亚新几内亚', ja: 'パプアニューギニア', en: 'Papua New Guinea', fr: 'Papouasie-Nouvelle-Guinée' },
  FJ: { 'zh-TW': '斐濟', 'zh-CN': '斐济', ja: 'フィジー', en: 'Fiji', fr: 'Fidji' },
  PF: { 'zh-TW': '法屬玻里尼西亞 (大溪地)', 'zh-CN': '法属波利尼西亚 (大溪地)', ja: 'フランス領ポリネシア (タヒチ)', en: 'French Polynesia (Tahiti)', fr: 'Polynésie française (Tahiti)' },
  EG: { 'zh-TW': '埃及 (紅海)', 'zh-CN': '埃及 (红海)', ja: 'エジプト (紅海)', en: 'Egypt (Red Sea)', fr: 'Égypte (Mer Rouge)' },
  SD: { 'zh-TW': '蘇丹 (紅海)', 'zh-CN': '苏丹 (红海)', ja: 'スーダン (紅海)', en: 'Sudan (Red Sea)', fr: 'Soudan (Mer Rouge)' },
  ZA: { 'zh-TW': '南非', 'zh-CN': '南非', ja: '南アフリカ', en: 'South Africa', fr: 'Afrique du Sud' },
  MZ: { 'zh-TW': '莫三比克', 'zh-CN': '莫桑比克', ja: 'モザンビーク', en: 'Mozambique', fr: 'Mozambique' },
  TZ: { 'zh-TW': '坦尚尼亞 (尚吉巴/馬菲亞)', 'zh-CN': '坦桑尼亚 (桑给巴尔/马菲亚)', ja: 'タンザニア (ザンジバル)', en: 'Tanzania (Zanzibar / Mafia)', fr: 'Tanzanie (Zanzibar / Mafia)' },
  SC: { 'zh-TW': '塞席爾', 'zh-CN': '塞舌尔', ja: 'セーシェル', en: 'Seychelles', fr: 'Seychelles' },
  MU: { 'zh-TW': '模里西斯', 'zh-CN': '毛里求斯', ja: 'モーリシャス', en: 'Mauritius', fr: 'Maurice' },
  MX: { 'zh-TW': '墨西哥', 'zh-CN': '墨西哥', ja: 'メキシコ', en: 'Mexico', fr: 'Mexique' },
  EC: { 'zh-TW': '厄瓜多 (加拉巴哥群島)', 'zh-CN': '厄瓜多尔 (加拉帕戈斯)', ja: 'エクアドル (ガラパゴス)', en: 'Ecuador (Galápagos)', fr: 'Équateur (Galápagos)' },
  CR: { 'zh-TW': '哥斯大黎加 (可可島)', 'zh-CN': '哥斯达黎加 (可可岛)', ja: 'コスタリカ (ココ島)', en: 'Costa Rica (Cocos Island)', fr: 'Costa Rica (Île Cocos)' },
  CO: { 'zh-TW': '哥倫比亞 (馬爾佩洛)', 'zh-CN': '哥伦比亚 (马尔佩洛)', ja: 'コロンビア (マルペロ)', en: 'Colombia (Malpelo)', fr: 'Colombie (Malpelo)' },
  BZ: { 'zh-TW': '貝里斯', 'zh-CN': '伯利兹', ja: 'ベリーズ', en: 'Belize', fr: 'Belize' },
  BS: { 'zh-TW': '巴哈馬', 'zh-CN': '巴哈马', ja: 'バハマ', en: 'Bahamas', fr: 'Bahamas' },
  BQ: { 'zh-TW': '波奈爾島 (加勒比荷蘭)', 'zh-CN': '博奈尔岛 (加勒比荷兰)', ja: 'ボネール島', en: 'Bonaire', fr: 'Bonaire' },
  KY: { 'zh-TW': '開曼群島', 'zh-CN': '开曼群岛', ja: 'ケイマン諸島', en: 'Cayman Islands', fr: 'Îles Caïmans' },
  US: { 'zh-TW': '美國 (夏威夷/加州/佛州)', 'zh-CN': '美国 (夏威夷/加州/佛州)', ja: 'アメリカ (ハワイ・カリフォルニア)', en: 'United States', fr: 'États-Unis' },
  CA: { 'zh-TW': '加拿大 (溫哥華島/托伯莫里)', 'zh-CN': '加拿大 (温哥华岛/托伯莫里)', ja: 'カナダ (バンクーバー島)', en: 'Canada', fr: 'Canada' },
  IS: { 'zh-TW': '冰島', 'zh-CN': '冰岛', ja: 'アイスランド', en: 'Iceland', fr: 'Islande' },
  NO: { 'zh-TW': '挪威', 'zh-CN': '挪威', ja: 'ノルウェー', en: 'Norway', fr: 'Norvège' },
  GB: { 'zh-TW': '英國 (蘇格蘭斯卡帕灣)', 'zh-CN': '英国 (苏格兰斯卡帕湾)', ja: 'イギリス (スカパ・フロー)', en: 'United Kingdom', fr: 'Royaume-Uni' },
  MT: { 'zh-TW': '馬爾他', 'zh-CN': '马耳他', ja: 'マルタ', en: 'Malta', fr: 'Malte' },
  ES: { 'zh-TW': '西班牙 (加那利/地中海)', 'zh-CN': '西班牙 (加那利/地中海)', ja: 'スペイン (カナリア諸島)', en: 'Spain', fr: 'Espagne' },
  PT: { 'zh-TW': '葡萄牙 (亞速爾群島/馬德拉)', 'zh-CN': '葡萄牙 (亚速尔/马德拉)', ja: 'ポルトガル (アゾレス諸島)', en: 'Portugal', fr: 'Portugal' },
  IT: { 'zh-TW': '義大利 (菲諾港/薩丁尼亞)', 'zh-CN': '意大利 (菲诺港/撒丁岛)', ja: 'イタリア (ポルトフィーノ)', en: 'Italy', fr: 'Italie' },
  HR: { 'zh-TW': '克羅埃西亞', 'zh-CN': '克罗地亚', ja: 'クロアチア', en: 'Croatia', fr: 'Croatie' },
  GR: { 'zh-TW': '希臘', 'zh-CN': '希腊', ja: 'ギリシャ', en: 'Greece', fr: 'Grèce' },
  TR: { 'zh-TW': '土耳其', 'zh-CN': '土耳其', ja: 'トルコ', en: 'Turkey', fr: 'Turquie' },
  OM: { 'zh-TW': '阿曼', 'zh-CN': '阿曼', ja: 'オマーン', en: 'Oman', fr: 'Oman' },
  JO: { 'zh-TW': '約旦 (亞喀巴)', 'zh-CN': '约旦 (亚喀巴)', ja: 'ヨルダン (アカバ)', en: 'Jordan (Aqaba)', fr: 'Jordanie (Aqaba)' },
  VN: { 'zh-TW': '越南 (芽莊/富國島)', 'zh-CN': '越南 (芽庄/富国岛)', ja: 'ベトナム (ニャチャン・フーコック)', en: 'Vietnam', fr: 'Viêt Nam' },
  KR: { 'zh-TW': '南韓 (濟州島)', 'zh-CN': '韩国 (济州岛)', ja: '韓国 (済州島)', en: 'South Korea (Jeju)', fr: 'Corée du Sud (Jeju)' },
  NZ: { 'zh-TW': '紐西蘭 (窮騎士群島)', 'zh-CN': '新西兰 (穷骑士群岛)', ja: 'ニュージーランド', en: 'New Zealand', fr: 'Nouvelle-Zélande' },
  TO: { 'zh-TW': '東加王國', 'zh-CN': '汤加王国', ja: 'トンガ', en: 'Tonga', fr: 'Tonga' },
  CU: { 'zh-TW': '古巴 (女王花園群島)', 'zh-CN': '古巴 (女王花园群岛)', ja: 'キューバ', en: 'Cuba', fr: 'Cuba' },
  HN: { 'zh-TW': '宏都拉斯 (羅阿坦/烏提拉)', 'zh-CN': '洪都拉斯 (罗阿坦/乌提拉)', ja: 'ホンジュラス (ロアタン)', en: 'Honduras (Roatán)', fr: 'Honduras (Roatán)' },
  BR: { 'zh-TW': '巴西 (費爾南多·迪諾羅尼亞)', 'zh-CN': '巴西 (费尔南多·迪诺罗尼亚)', ja: 'ブラジル', en: 'Brazil', fr: 'Brésil' },
  FR: { 'zh-TW': '法國 (科西嘉/馬賽/地中海)', 'zh-CN': '法国 (科西嘉/马赛/地中海)', ja: 'フランス (コルシカ・マルセイユ)', en: 'France', fr: 'France' },
  CY: { 'zh-TW': '賽普勒斯', 'zh-CN': '塞浦路斯', ja: 'キプロス', en: 'Cyprus', fr: 'Chypre' },
};

const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_FR = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];

export function localizeWorldCountryName(country: CountryDiveProfile, lang: LanguageCode): string {
  return WORLD_COUNTRY_NAMES[country.code]?.[lang] ?? (lang === 'en' || lang === 'fr' ? country.countryEn : country.countryZh);
}

export function localizeBestSeason(seasonZh: string, lang: LanguageCode): string {
  if (lang === 'zh-TW') return seasonZh;
  if (lang === 'zh-CN') return seasonZh === '全年皆宜' ? '全年适宜' : convertZhTwToCn(seasonZh);
  if (seasonZh === '全年皆宜') {
    if (lang === 'ja') return '通年';
    if (lang === 'fr') return "Toute l'année";
    return 'Year-round';
  }
  const m = seasonZh.match(/(\d+)\s*月\s*[–\-~～]\s*(\d+)\s*月/);
  if (m) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    if (a >= 1 && a <= 12 && b >= 1 && b <= 12) {
      if (lang === 'ja') return `${a}月〜${b}月`;
      if (lang === 'fr') return `${MONTHS_FR[a - 1]}–${MONTHS_FR[b - 1]}`;
      return `${MONTHS_EN[a - 1]}–${MONTHS_EN[b - 1]}`;
    }
  }
  return seasonZh.replace(/月/g, 'm');
}

const KNOWN_SITE_NAMES_MAP: Record<string, { en: string; fr: string; ja: string }> = {
  '墾丁・出水口 & 後壁湖': { en: 'Kenting · Outlet & Houbihu Reef', fr: 'Kenting · Outlet & Récif de Houbihu', ja: '墾丁・出水口＆後壁湖リーフ' },
  '綠島・石朗大香菇 & 鋼鐵礁': { en: 'Green Island · Shihlang & Steel Reef', fr: 'Île Verte · Shihlang & Récif d’Acier', ja: '緑島・石朗＆鋼鉄リーフ' },
  '蘭嶼・八代灣大沈船': { en: 'Orchid Island · Badai Bay Wreck', fr: 'Île des Orchidées · Épave de Badai Bay', ja: '蘭嶼・八代湾レック' },
  '小琉球・花瓶岩 & 杉福破沈船': { en: 'Xiaoliuqiu · Vase Rock & Shanfu Wreck', fr: 'Xiaoliuqiu · Vase Rock & Épave de Shanfu', ja: '小琉球・花瓶岩＆杉福沈船' },
  '東北角・龍洞 & 潮境公園': { en: 'Northeast Coast · Longdong & Chaojing', fr: 'Côte Nord-Est · Longdong & Chaojing', ja: '東北角・龍洞＆潮境公園' },
  '沖繩・真榮田岬青之洞窟': { en: 'Okinawa · Cape Maeda Blue Cave', fr: 'Okinawa · Grotte Bleue (Cap Maeda)', ja: '沖縄・真栄田岬 青の洞窟' },
  '慶良間諸島・阿嘉島': { en: 'Kerama Islands · Aka Island', fr: 'Îles Kerama · Île d’Aka', ja: '慶良間諸島・阿嘉島' },
  '石垣島・川平石崎 Manta Scramble': { en: 'Ishigaki · Manta Scramble', fr: 'Ishigaki · Manta Scramble', ja: '石垣島・川平石崎 マンタスクランブル' },
  '靜岡・神子元島 (Mikomoto)': { en: 'Mikomoto Island · Hammerheads', fr: 'Île de Mikomoto · Requins-marteaux', ja: '静岡・神子元島（ハンマーヘッド）' },
  '千葉・館山伊戶 (Shark Scramble)': { en: 'Tateyama Ito · Shark Scramble', fr: 'Tateyama Ito · Shark Scramble', ja: '千葉・館山伊戸 シャークスクランブル' },
  '與那國島・海底遺跡': { en: 'Yonaguni · Underwater Monument', fr: 'Yonaguni · Monument Sous-Marin', ja: '与那国島・海底遺跡' },
  '墨寶沙丁魚風暴 (Moalboal)': { en: 'Moalboal · Sardine Run', fr: 'Moalboal · Banc de Sardines', ja: 'モアルボアル・イワシの群れ' },
  '媽媽島・Monad Shoal 長尾鯊': { en: 'Malapascua · Monad Shoal Threshers', fr: 'Malapascua · Requins-renards', ja: 'マラパスクア・ニタリザメ' },
  '斯米蘭群島・象頭岩': { en: 'Similan Islands · Elephant Head Rock', fr: 'Îles Similan · Elephant Head Rock', ja: 'シミラン諸島・エレファントヘッドロック' },
  '大堡礁・Cod Hole 鱈魚洞': { en: 'Great Barrier Reef · Cod Hole', fr: 'Grande Barrière · Cod Hole', ja: 'グレートバリアリーフ・コッドホール' },
  '南澳海神海龍棲地 (Rapid Bay)': { en: 'Rapid Bay · Leafy Seadragon', fr: 'Rapid Bay · Dragon de mer feuillu', ja: 'ラピッドベイ・リーフィーシードラゴン' },
  '詩巴丹・梭魚角 (Barracuda Point)': { en: 'Sipadan · Barracuda Point', fr: 'Sipadan · Barracuda Point', ja: 'シパダン・バラクーダポイント' },
  '峇里島・圖蘭奔自由號沈船': { en: 'Tulamben · USAT Liberty Wreck', fr: 'Tulamben · Épave USAT Liberty', ja: 'トランベン・リバティ号沈船' },
  '美娜多・布納肯大斷層': { en: 'Manado · Bunaken Wall', fr: 'Manado · Tombant de Bunaken', ja: 'メナド・ブナケンウォール' },
  '達爾文島・Darwin’s Arch': { en: "Galápagos · Darwin's Arch", fr: 'Galápagos · Arche de Darwin', ja: 'ガラパゴス・ダーウィンズアーチ' },
  '老虎海灘 (Tiger Beach)': { en: 'Bahamas · Tiger Beach', fr: 'Bahamas · Tiger Beach', ja: 'バハマ・タイガービーチ' },
  '大藍洞 (Great Blue Hole)': { en: 'Belize · Great Blue Hole', fr: 'Belize · Grand Trou Bleu', ja: 'ベリーズ・グレートブルーホール' },
  '史費拉裂縫 (Silfra Fissure)': { en: 'Iceland · Silfra Fissure', fr: 'Islande · Faille de Silfra', ja: 'アイスランド・シルフラの割れ目' },
  '菲諾港・深淵耶穌像 (Christ of the Abyss)': { en: 'Portofino · Christ of the Abyss', fr: 'Portofino · Christ des Abysses', ja: 'ポルトフィーノ・深淵のキリスト像' },
  '薩爾特流 (Saltstraumen)': { en: 'Norway · Saltstraumen', fr: 'Norvège · Saltstraumen', ja: 'ノルウェー・サルトストラウメン' },
  'MS Zenobia 芝諾比亞號巨輪': { en: 'Cyprus · MS Zenobia Wreck', fr: 'Chypre · Épave MS Zenobia', ja: 'キプロス・ゼノビア号沈船' },
  'SS Thistlegorm 藍薊花號沈船': { en: 'Red Sea · SS Thistlegorm Wreck', fr: 'Mer Rouge · Épave SS Thistlegorm', ja: '紅海・ティスルゴルム沈船' },
  'Cedar Pride 黎巴嫩雪松號沈船': { en: 'Aqaba · Cedar Pride Wreck', fr: 'Aqaba · Épave Cedar Pride', ja: 'アカバ・シダープライド沈船' },
  '濟州・蚊島 (Munseom)': { en: 'Jeju · Munseom Soft Coral Wall', fr: 'Jeju · Mur de Corail de Munseom', ja: '済州島・ムンソム（蚊島）' },
  '濟州・森島 (Seopseom)': { en: 'Jeju · Seopseom', fr: 'Jeju · Seopseom', ja: '済州島・ソプソム（森島）' },
  '濟州・虎島 (Beomseom)': { en: 'Jeju · Beomseom', fr: 'Jeju · Beomseom', ja: '済州島・ボムソム（虎島）' },
  '芽莊・Hon Mun 黑島海洋保護區': { en: 'Nha Trang · Hon Mun Marine Reserve', fr: 'Nha Trang · Réserve de Hon Mun', ja: 'ニャチャン・ホンムン海洋保護区' },
};

function stripCjk(text: string): string {
  return text
    .replace(/[\u3400-\u9fff\uf900-\ufaff]+/g, ' ')
    .replace(/[・、。，；：！？「」『』（）【】《》]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildFeatureSummary(
  site: WorldDiveSiteInfo,
  countryName: string,
  lang: 'en' | 'fr' | 'ja'
): string {
  const txt = `${site.name} ${site.region} ${site.info}`;
  const tags: string[] = [];
  const add = (en: string, fr: string, ja: string) => {
    tags.push(lang === 'fr' ? fr : lang === 'ja' ? ja : en);
  };

  if (/鎚頭鯊|雙髻鯊|Hammerhead/i.test(txt)) add('hammerhead sharks', 'requins-marteaux', 'ハンマーヘッドシャーク');
  else if (/長尾鯊|Thresher/i.test(txt)) add('thresher sharks', 'requins-renards', 'ニタリザメ');
  else if (/大白鯊|Tiger|虎鯊|公牛鯊|牛鯊|鯊|Shark/i.test(txt)) add('shark encounters', 'rencontres de requins', 'サメ類');
  if (/鯨鯊/i.test(txt)) add('whale sharks', 'requins-baleines', 'ジンベエザメ');
  if (/鬼蝠魟|魔鬼魚|Manta/i.test(txt)) add('manta rays', 'raies manta', 'マンタ');
  if (/鷹魟|刺魟|魟/i.test(txt)) add('stingrays & eagle rays', 'raies aigles et pastenagues', 'エイ類');
  if (/海龜|綠蠵龜|玳瑁|Turtle/i.test(txt)) add('sea turtles', 'tortues marines', 'ウミガメ');
  if (/海豚|大翅鯨|座頭鯨|虎鯨/i.test(txt)) add('dolphins & whales', 'dauphins et baleines', 'イルカ・クジラ');
  if (/海獅|海豹|企鵝/i.test(txt)) add('pinnipeds & cold-water wildlife', 'otaries et phoques', 'アシカ・アザラシ');
  if (/沈船|沉船|軍艦|驅逐艦|油輪|貨輪|潛艇|戰機|轟炸機|Wreck|Maru/i.test(txt)) add('historic shipwreck', 'épave historique', '沈船ポイント');
  if (/洞穴|海蝕洞|隧道|天然井|Cenote|Cave/i.test(txt)) add('caverns & swim-throughs', 'grottes et tunnels', '洞窟・アーチ地形');
  if (/藍洞|Blue Hole/i.test(txt)) add('blue hole drop-off', 'trou bleu', 'ブルーホール');
  if (/海藻|海帶|巨藻|昆布|Kelp/i.test(txt)) add('giant kelp forest', 'forêt de kelp', 'ケルプの森');
  if (/海蛞蝓|微距|青蛙魚|豆丁海馬|章魚|Muck/i.test(txt)) add('rare macro life', 'macro-faune rare', 'マクロ生物');
  if (/強流|放流|潮汐|洗衣機/i.test(txt)) add('drift currents', 'courants dérivants', 'ドリフト潮流');
  if (/斷層|峭壁|垂直|懸崖|Wall/i.test(txt)) add('dramatic coral walls', 'tombants verticaux', 'ドロップオフ');
  if (/魚球|風暴|沙丁魚|海狼|梭魚|鰺/i.test(txt)) add('schooling baitballs', 'bancs de poissons', '魚群のトルネード');
  if (/珊瑚|Coral/i.test(txt)) add('vibrant coral gardens', 'jardins de corail', 'サンゴ礁');
  if (/雕像|雕塑|聖像|博物館|遺跡|考古/i.test(txt)) add('underwater monument', 'site sous-marin culturel', '水中遺跡・モニュメント');

  if (tags.length === 0) {
    if (site.topography === 'shipwreck') add('wreck structure & reef life', 'épave et faune récifale', '沈船と魚群');
    else if (site.topography === 'steep-wall') add('steep reef wall & pelagics', 'tombant profond', '急峻なドロップオフ');
    else if (site.topography === 'kelp-forest') add('temperate kelp forest', 'forêt de kelp tempérée', '海藻の森');
    else if (site.topography === 'cold-fjord') add('crystal-clear cold-water geology', 'géologie d’eau froide', '冷水域の地形');
    else add('healthy reef ecosystem', 'écosystème récifal préservé', '豊かなサンゴ礁');
  }

  const list = tags.slice(0, 3).join(lang === 'ja' ? '・' : ', ');
  if (lang === 'fr') {
    return `${countryName} (${site.difficulty}, ${site.maxDepthM} m) — Célèbre pour : ${list}.`;
  }
  if (lang === 'ja') {
    return `${countryName}（${site.difficulty}・最大水深 ${site.maxDepthM}m）— 見どころ：${list}。`;
  }
  return `${countryName} (${site.difficulty}, ${site.maxDepthM}m max) — Known for ${list}.`;
}

function localizeRegionFallback(
  countryName: string,
  site: WorldDiveSiteInfo,
  lang: 'en' | 'fr' | 'ja'
): string {
  const cleaned = stripCjk(site.region);
  if (cleaned.length >= 3) return cleaned;
  const topoLabels: Record<string, { en: string; fr: string; ja: string }> = {
    'coral-reef': { en: 'Coral Reef Sector', fr: 'Secteur Récifal', ja: 'サンゴ礁エリア' },
    'steep-wall': { en: 'Deep Drop-off', fr: 'Tombant', ja: 'ドロップオフ' },
    shipwreck: { en: 'Wreck Site', fr: 'Zone d’Épave', ja: '沈船エリア' },
    'kelp-forest': { en: 'Kelp Coast', fr: 'Côte de Kelp', ja: 'ケルプ沿岸' },
    'cold-fjord': { en: 'Cold-Water Fjord', fr: 'Fjord / Eau froide', ja: '冷水域フィヨルド' },
  };
  const label = topoLabels[site.topography ?? 'coral-reef']?.[lang] ?? countryName;
  return `${countryName} · ${label}`;
}

export interface LocalizedWorldSite {
  name: string;
  region: string;
  bestSeason: string;
  info: string;
}

export function localizeWorldSite(
  country: CountryDiveProfile,
  site: WorldDiveSiteInfo,
  idx: number,
  lang: LanguageCode
): LocalizedWorldSite {
  const bestSeason = localizeBestSeason(site.bestSeason, lang);
  if (lang === 'zh-TW') {
    return { name: site.name, region: site.region, bestSeason, info: site.info };
  }
  if (lang === 'zh-CN') {
    return {
      name: convertZhTwToCn(site.name),
      region: convertZhTwToCn(site.region),
      bestSeason,
      info: convertZhTwToCn(site.info),
    };
  }

  const countryName = localizeWorldCountryName(country, lang);
  const builtIn = site.builtInSiteId ? DIVE_SITES.find((ds) => ds.id === site.builtInSiteId) : undefined;
  const known = KNOWN_SITE_NAMES_MAP[site.name];

  if (known) {
    return {
      name: known[lang],
      region: localizeRegionFallback(countryName, site, lang),
      bestSeason,
      info: builtIn ? getLocalizedSiteInfo(builtIn, lang).description : buildFeatureSummary(site, countryName, lang),
    };
  }

  if (builtIn) {
    const loc = getLocalizedSiteInfo(builtIn, lang);
    return {
      name: loc.name,
      region: localizeRegionFallback(countryName, site, lang),
      bestSeason,
      info: loc.description,
    };
  }

  const parenMatch = site.name.match(/\(([^)]+)\)/);
  const stripped = stripCjk(site.name);
  const fallbackSiteName =
    parenMatch && parenMatch[1].trim().length >= 3
      ? `${country.countryEn} · ${parenMatch[1].trim()}`
      : stripped.length >= 4
        ? `${country.countryEn} · ${stripped}`
        : `${countryName} #${idx + 1}`;

  return {
    name: fallbackSiteName,
    region: localizeRegionFallback(countryName, site, lang),
    bestSeason,
    info: buildFeatureSummary(site, countryName, lang),
  };
}
