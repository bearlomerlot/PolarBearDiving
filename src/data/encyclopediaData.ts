export interface EncyclopediaEntry {
  id: string;
  nameZh: string;
  nameEn: string;
  nameJa: string;
  scientificName: string;
  category: 'vertebrate' | 'invertebrate' | 'plant';
  region: string;
  habitat: string;
  habits: string;
  story: string;
  emoji: string;
  colorHex: string;
}

type CompactAnimalTuple = [
  string, // nameZh
  string, // nameEn
  string, // nameJa
  string, // scientificName
  'vertebrate' | 'invertebrate',
  string, // region
  string, // habitat
  string, // habits
  string, // story
  string  // emoji
];

const ANIMALS_RAW: CompactAnimalTuple[] = [
  // === 50 Vertebrates (Taiwan & Japan) ===
  ['眼斑海葵魚 (尼莫)', 'Ocellaris Clownfish', 'カクレクマノミ', 'Amphiprion ocellaris', 'vertebrate', '台灣・日本', '墾丁、綠島、沖繩淺礁海葵叢', '與海葵共生，體表黏液可免疫刺絲胞', '群體中最強壯的雌魚若消失，雄魚會變性成為新領袖。', '🐠'],
  ['條紋蓋刺魚 (皇后神仙)', 'Emperor Angelfish', 'タテジマキンチャクダイ', 'Pomacanthus imperator', 'vertebrate', '台灣・日本', '珊瑚礁斜坡與礁洞 5-35m', '領域性強，受驚時會發出低沉咕嚕聲', '幼魚為藍白同心圓紋，長大後蛻變為華麗的藍黃橫紋。', '🐠'],
  ['綠蠵龜', 'Green Sea Turtle', 'アオウミガメ', 'Chelonia mydas', 'vertebrate', '台灣・日本', '小琉球、澎湖望安、慶良間諸島海草床', '草食性為主，啃食海草與海藻並定期浮出換氣', '小琉球海域因海草豐富，成為台灣近岸最容易巧遇綠蠵龜的聖地。', '🐢'],
  ['玳瑁', 'Hawksbill Sea Turtle', 'タイマイ', 'Eretmochelys imbricata', 'vertebrate', '台灣・日本', '熱帶珊瑚礁壁 5-25m', '尖喙專啃食礁壁海綿與軟珊瑚', '能消化有毒海綿，累積微弱生物毒素而不受影響。', '🐢'],
  ['雙髻鯊 (紅肉丫髻鮫)', 'Scalloped Hammerhead', 'アカシュモクザメ', 'Sphyrna lewini', 'vertebrate', '日本', '日本神子元島、與那國島黑潮強流區', '大群洄游，利用寬闊頭部勞倫氏壺腹偵測電場', '每年夏季神子元島會出現上百隻組成的壯觀「鎚頭鯊河」。', '🦈'],
  ['鬼蝠魟', 'Reef Manta Ray', 'ナンヨウマンタ', 'Mobula alfredi', 'vertebrate', '台灣・日本', '石垣島川平石崎、綠島大白沙清潔站', '濾食浮游生物，常於清潔站盤旋讓飄飄魚除寄生蟲', '石垣島的 Manta Scramble 是全球潛水員朝聖的清潔站。', '🦈'],
  ['雪花鴨嘴燕魟', 'Spotted Eagle Ray', 'マダラトビエイ', 'Aetobatus narinari', 'vertebrate', '台灣・日本', '沙地與外礁強流區 8-30m', '以扁平齒板壓碎沙地貝類與甲殼類', '翼展可達 2.5 公尺，有時會躍出水面展現優雅弧線。', '🦈'],
  ['魔鬼簑鮋 (獅子魚)', 'Red Lionfish', 'ハナミノカサゴ', 'Pterois volitans', 'vertebrate', '台灣・日本', '礁石陰影、沈船與珊瑚洞口', '黃昏展開羽狀胸鰭將小魚逼入死角一口吞下', '背鰭棘刺含強效蛋白質毒液，潛水時切勿觸碰。', '🐡'],
  ['角蝶魚 (海神像)', 'Moorish Idol', 'ツノダシ', 'Zanclus cornutus', 'vertebrate', '台灣・日本', '墾丁、沖繩清澈珊瑚礁區', '成對或小群游動，以尖吻啄食礁石海綿', '因《海底總動員》吉哥一角聞名，長背鰭如絲帶般飄逸。', '🐠'],
  ['人字蝶魚', 'Threadfin Butterflyfish', 'トゲチョウチョウウオ', 'Chaetodon auriga', 'vertebrate', '台灣・日本', '淺層珊瑚礁坪 2-20m', '背鰭後端有假眼斑迷惑掠食者', '常成雙成對在珊瑚枝條間穿梭覓食水螅體。', '🐠'],
  ['三間火箭蝶魚', 'Copperband Butterflyfish', 'ハシナガチョウチョウウオ', 'Chelmon rostratus', 'vertebrate', '台灣・日本', '珊瑚礁縫隙與海扇區', '細長管狀口吻深入礁縫夾出多毛類小蟲', '對水質極為敏感，是健康珊瑚礁的指標魚種。', '🐠'],
  ['藍綠光鰓雀鯛', 'Blue-green Chromis', 'デバスズメダイ', 'Chromis viridis', 'vertebrate', '台灣・日本', '鹿角珊瑚叢上方 1-15m', '遇危險時全群瞬間縮入鹿角珊瑚分枝內避難', '陽光照射下會閃耀出夢幻的翡翠藍光澤。', '🐟'],
  ['裸胸鯙 (錢鰻)', 'Giant Moray Eel', 'ドクウツボ', 'Gymnothorax javanicus', 'vertebrate', '台灣・日本', '礁岩洞穴與沈船縫隙', '晝伏夜出，張口呼吸實為維持水流過鰓', '有時會與石斑魚「合作狩獵」，一隻鑽洞一隻堵口。', '🐍'],
  ['花園鰻', 'Spotted Garden Eel', 'チンアナゴ', 'Heteroconger hassi', 'vertebrate', '台灣・日本', '砂質斜坡水流處 10-35m', '後半身埋入沙洞，隨海流擺動啄食浮游生物', '一旦潛水員靠太近，整片花園鰻會同步縮回沙裡消失。', '🐍'],
  ['蘇眉魚 (曲紋唇魚)', 'Humphead Wrasse', 'メガネモチノウオ', 'Cheilinus undulatus', 'vertebrate', '台灣・日本', '外礁斷層與深處斜坡', '大型珊瑚礁魚王，以厚唇翻石捕食海膽與毒棘海星', '被列為瀕危保育物種，在蘭嶼與八重山偶見其雄偉身影。', '🐟'],
  ['鯨鯊 (豆腐鯊)', 'Whale Shark', 'ジンベエザメ', 'Rhincodon typus', 'vertebrate', '台灣・日本', '台灣東部黑潮海域、沖繩近海', '全球最大魚類，張開寬口垂直濾食磷蝦與小魚', '體表白點斑紋如同指紋般每隻獨一無二。', '🦈'],
  ['燕魚 (圓翅燕魚)', 'Batfish', 'ツバメウオ', 'Platax orbicularis', 'vertebrate', '台灣・日本', '沈船周邊與礁盤中層水', '幼魚擬態枯葉隨波漂流，成魚常成群好奇跟隨潛水員', '在綠島鋼鐵礁常看到數十隻燕魚列隊迎接潛客。', '🐟'],
  ['黑點箱魨 (木瓜魚)', 'Yellow Boxfish', 'ミナミハコフグ', 'Ostracion cubicus', 'vertebrate', '台灣・日本', '珊瑚礁遮蔽處與海藻區', '方形骨板護體，受威脅會分泌箱魨毒素', '幼魚如亮黃色骰子，游泳方式像小螺旋槳般可愛。', '🐡'],
  ['六斑刺河豚', 'Porcupinefish', 'ハリセンボン', 'Diodon holocanthus', 'vertebrate', '台灣・日本', '海草床與珊瑚碎石地', '遇敵時吸入海水膨脹成滿身尖刺的圓球', '日文名意為「一千根針」，其實體表約有三百多根棘刺。', '🐡'],
  ['花斑連鰭䲗 (麒麟魚 / 官服魚)', 'Mandarinfish', 'ニシキテグリ', 'Synchiropus splendidus', 'vertebrate', '台灣・日本', '綠島、石垣島碎石礁縫', '黃昏時雄雌成對升起產卵，體表藍紋來自結構色', '少數擁有真正藍色色素細胞的脊椎動物之一。', '🐠'],
  ['白條雙鋸魚 (鞍背小丑)', 'Clark’s Anemonefish', 'クマノミ', 'Amphiprion clarkii', 'vertebrate', '台灣・日本', '溫帶至熱帶岩礁海葵', '耐寒力最強的小丑魚，分布北至日本本州伊豆', '尾巴常呈現亮黃色或白色，性格比尼莫更兇悍。', '🐠'],
  ['灰三齒鯊 (白頂礁鯊)', 'Whitetip Reef Shark', 'ネムリブカ', 'Triaenodon obesus', 'vertebrate', '台灣・日本', '珊瑚礁洞穴底部 8-40m', '白天常群聚躺在沙底洞內休息，不需游動也能呼吸', '夜間嗅覺敏銳，能鑽進珊瑚縫捕食睡覺的鸚哥魚。', '🦈'],
  ['大鱗鯙 / 台灣龍膽石斑', 'Giant Grouper', 'タマカイ', 'Epinephelus lanceolatus', 'vertebrate', '台灣・日本', '大型沈船艙內與深礁洞', '潛伏伏擊獵物，最大可長至 2.7 公尺', '台灣重要保育魚種，龐大身軀出現在沈船裡極具震撼力。', '🐟'],
  ['雙帶烏尾冬 (梅鯛)', 'Yellowback Fusilier', 'タカサゴ', 'Caesio teres', 'vertebrate', '台灣・日本', '外礁迎流坡中層水', '成千上萬隻組成流線型魚群風暴', '夜間停歇在礁石上時，體色會變成紅褐色偽裝。', '🐟'],
  ['金擬花鮨 (櫻花蝦魚)', 'Sea Goldie', 'キンギョハナダイ', 'Pseudanthias squamipinnis', 'vertebrate', '台灣・日本', '青洞、大斷層海扇旁', '一夫多妻制，水下橘紅身影宛如水中飛舞的金魚', '雄魚擁有紫紅色長背鰭，會不斷跳舞宣示主權。', '🐠'],
  ['四線笛鯛', 'Bluestripe Snapper', 'ヨスジフエダイ', 'Lutjanus kasmira', 'vertebrate', '台灣・日本', '礁石陰影處、沈船甲板下', '白天組成耀眼金黃魚牆，夜晚散開覓食甲殼類', '亮黃底色搭配四條螢光藍線條，是水下攝影的絕佳主角。', '🐟'],
  ['金梭魚 (海狼)', 'Great Barracuda', 'オニカマス', 'Sphyraena barracuda', 'vertebrate', '台灣・日本', '外礁深水邊緣與沈船上方', '靜止懸停水層，受金屬反光物吸引，瞬間加速極快', '大群旋繞組成的「海狼風暴」是潛水員的夢幻畫面。', '🐟'],
  ['藍紋砲彈 (小丑砲彈)', 'Clown Triggerfish', 'モンガラカワハギ', 'Balistoides conspicillum', 'vertebrate', '台灣・日本', '外礁陡坡 10-35m', '以強大顎齒咬碎海膽與甲殼動物', '腹部黑白大圓點配背部黃斑，宛如高訂時尚藝術品。', '🐡'],
  ['黑邊鯙 / 藍環蛇鰻 / 闊帶青斑海蛇', 'Banded Sea Krait', 'エラブウミヘビ', 'Laticauda semifasciata', 'vertebrate', '台灣・日本', '蘭嶼、沖繩珊瑚礁洞隙', '會上岸產卵的海蛇，性情溫馴但具劇毒', '沖繩傳統料理「伊良部汁」曾以此物種聞名，水下極具優雅。', '🐍'],
  ['豆丁海馬 (克氏海馬)', 'Denise’s Pygmy Seahorse', 'ピグミーシーホース', 'Hippocampus denise', 'vertebrate', '台灣・日本', '深處紅海扇分枝 18-40m', '尾部捲住海扇枝幹，幾乎完全融入背景', '全長不到 2 公分，考驗潛水員中性浮力與眼力。', '🐴'],
  ['紅甘鰺 (高體鰤)', 'Greater Amberjack', 'カンパチ', 'Seriola dumerili', 'vertebrate', '台灣・日本', '日本神子元、台灣外礁流區', '高速巡游掠食魚群，臉部有斜貫眼睛的暗帶', '漢字「間八」源自臉部條紋正面看起來像「八」字。', '🐟'],
  ['皺唇鯊 (多齒鯊)', 'Banded Houndshark', 'ドチザメ', 'Triakis scyllium', 'vertebrate', '日本・台灣', '千葉館山伊戶、溫帶砂礫底', '群聚性溫馴底棲鯊，以甲殼類與小魚為食', '館山伊戶神社海底鳥居旁每天都有數百隻皺唇鯊聚集。', '🦈'],
  ['赤魟 (黃貂魚)', 'Red Stingray', 'アカエイ', 'Hemitrygon akajei', 'vertebrate', '台灣・日本', '近海砂泥底與館山漁港外', '貼沙潛行，尾棘具毒腺作為防禦', '常與皺唇鯊一起出現在日本千葉館山的餵食點。', '🦈'],
  ['青點藍斑鰩', 'Bluespotted Ribbontail Ray', 'ヤッコエイ', 'Taeniura lymma', 'vertebrate', '台灣・日本', '珊瑚礁沙地與礁盤底部', '亮藍斑點警告掠食者，常半埋於沙中休息', '退潮時甚至會在淺水礁石窪地間穿梭尋找螃蟹。', '🦈'],
  ['條紋斑竹鯊 (狗鯊)', 'Brownbanded Bamboo Shark', 'イヌザメ', 'Chiloscyllium punctatum', 'vertebrate', '台灣・日本', '珊瑚礁洞穴底部 5-25m', '卵生鯊魚，用胸鰭在海底「爬行」尋找蝦蟹', '幼鯊有顯眼的黑白橫紋，長大後漸轉為均勻褐色。', '🦈'],
  ['日本鬚鯊 (歐氏鬚鯊)', 'Japanese Wobbegong', 'オオセ', 'Orectolobus japonicus', 'vertebrate', '日本・台灣', '伊豆、北部岩礁區', '嘴邊長滿流蘇狀皮瓣，完美偽裝成覆藻礁石', '伏擊型掠食者，會在原地靜止數小時等待獵物游過。', '🦈'],
  ['長尾鯊', 'Pelagic Thresher Shark', 'ニタリ', 'Alopias pelagicus', 'vertebrate', '台灣・日本', '台灣東部深水、外洋清潔站', '以長度等同體長的尾鰭高速甩擊暈眩魚群', '在黑潮深水邊緣偶然可見其如鐮刀般的長尾剪影。', '🦈'],
  ['隆頭鸚哥魚', 'Bumphead Parrotfish', 'カンムリブダイ', 'Bolbometopon muricatum', 'vertebrate', '台灣・日本', '蘭嶼、八重山外礁晨昏巡游', '啃食活珊瑚與岩藻，排泄出潔白珊瑚沙', '每隻成魚每年可製造高達數噸的珊瑚白沙，是造沙功臣。', '🐟'],
  ['綠鸚哥魚 (青衣)', 'Bicolor Parrotfish', 'イロブダイ', 'Cetoscarus bicolor', 'vertebrate', '台灣・日本', '珊瑚礁斜坡 5-25m', '夜間會分泌透明黏液「睡袋」包裹全身防禦寄生蟲', '黏液睡袋還能掩蓋氣味，防止海鰻在夜裡嗅到牠。', '🐟'],
  ['藍倒吊 (擬刺尾鯛)', 'Palette Surgeonfish', 'ナンヨウハギ', 'Paracanthurus hepatus', 'vertebrate', '台灣・日本', '鹿角珊瑚群上方水流處', '尾柄兩側藏有如手術刀般的銳利骨刺', '《海底總動員》多莉的原型，受驚時會裝死側躺礁縫。', '🐟'],
  ['紋倒吊', 'Lined Surgeonfish', 'ニジハギ', 'Acanthurus lineatus', 'vertebrate', '台灣・日本', '浪湧強烈的淺礁坪 1-10m', '藍黃黑條紋極度鮮豔，領域性極強', '是墾丁出水口與後壁湖淺坪最常見的亮麗魚種之一。', '🐟'],
  ['日本刺尾鯛 / 黃三角倒吊', 'Yellow Tang', 'キイロハギ', 'Zebrasoma flavescens', 'vertebrate', '日本・台灣', '沖繩、小笠原群島淺礁', '全天持續啃食礁面絲狀藻，維持珊瑚健康', '若沒有倒吊魚除藻，珊瑚礁很快會被藻類覆蓋窒息。', '🐟'],
  ['石狗公 (褐菖鮋)', 'False Kelpfish / Scorpionfish', 'カサゴ', 'Sebastiscus marmoratus', 'vertebrate', '台灣・日本', '東北角、伊豆岩礁縫隙', '擬態岩石色彩靜止伏擊，背鰭棘有微毒', '日本與台灣岩礁潛水最親切的「表情包」底棲魚。', '🐟'],
  ['日本海龍 / 楊枝魚', 'Banded Pipefish', 'オイランヨウジ', 'Dunckerocampus dactyliophorus', 'vertebrate', '台灣・日本', '洞穴天花板倒掛、礁石陰影', '與海馬近親，由雄魚腹囊孵化幼魚', '黑白相間搭配火紅扇尾，常在黑暗洞穴頂部成對游動。', '🐴'],
  ['櫻花蝦魚 / 黃金鰺幼魚', 'Golden Trevally', 'コガネシマアジ', 'Gnathanodon speciosus', 'vertebrate', '台灣・日本', '砂地與大物身邊', '幼魚鮮黃黑條紋，常伴隨鯨鯊或大魚前方領航', '利用大魚游動產生的水壓波省力前進並獲得保護。', '🐟'],
  ['大西洋狼魚 / 北太平洋氣球魚 (團扇魚)', 'Pacific Spiny Lumpsucker', 'ダンゴウオ', 'Eumicrotremus pacificus', 'vertebrate', '日本', '日本宮城、岩手、伊豆寒流岩礁海藻', '腹鰭特化成吸盤緊貼海藻或岩石抵禦海浪', '體型僅約 1-2 公分如丸子般可愛，是日本冬季人氣王。', '🐡'],
  ['台灣櫻花鉤吻鮭之海親 / 黑岩魚', 'Black Rockfish', 'クロソイ', 'Sebastes schlegelii', 'vertebrate', '日本・韓國', '北海道、東北沿岸昆布林', '寒帶冷水性魚類，胎生繁殖直接產下小魚', '常藏身在茂密的巨藻與昆布陰影下等待甲殼類。', '🐟'],
  ['條紋雞魚 (三線磯鱸)', 'Threeline Grunt', 'イサキ', 'Parapristipoma trilineatum', 'vertebrate', '台灣・日本', '東北角、伊豆、紀伊半島岩礁', '春夏繁殖期形成數千隻巨大魚球', '是台灣北部與日本本州溫帶潛點最具代表性的群游魚。', '🐟'],
  ['青條花鮨 (櫻花鯛)', 'Cherry Anthias', 'サクラダイ', 'Sacura margaritacea', 'vertebrate', '日本', '伊豆大島、富戶深岩礁 20-45m', '雄魚體側有如櫻花瓣般的粉紅斑點', '日本特有度極高的深水觀賞魚，是伊豆潛水的代表象徵。', '🐠'],
  ['比目魚 (褐牙鲆)', 'Olive Flounder', 'ヒラメ', 'Paralichthys olivaceus', 'vertebrate', '台灣・日本', '細砂海床全區', '雙眼移至身體同側，能瞬間變色融入沙地粒徑', '潛水員若沒仔細看，往往游過牠上方都沒發現！', '🐟'],

  // === 50 Invertebrates (Taiwan & Japan) ===
  ['藍龍海蛞蝓', 'Anna’s Nudibranch', 'アンナウミウシ', 'Chromodoris annae', 'invertebrate', '台灣・日本', '墾丁、沖繩碎石珊瑚區', '專吃有毒海綿並將毒素儲存於鮮豔外套膜警告天敵', '宛如寶藍色鑲金邊的迷你寶石，是微距攝影最愛。', '🐌'],
  ['皮卡丘海蛞蝓', 'Pikachu Nudibranch', 'ウデフリツノザヤウミウシ', 'Thecacera pacifica', 'invertebrate', '台灣・日本', '東北角龍洞、伊豆大瀨崎', '亮黃身體搭配黑尖觸角，以苔蘚蟲為食', '因長相酷似皮卡丘而在台日潛水圈享有超高人氣！', '🐌'],
  ['西班牙舞孃 (血紅六鰓海蛞蝓)', 'Spanish Dancer', 'ミカドウミウシ', 'Hexabranchus sanguineus', 'invertebrate', '台灣・日本', '珊瑚礁夜潛區 5-25m', '受驚擾時會展開鮮紅裙邊在水中波浪狀起舞游泳', '體長可達 40 公分，為全球體型最大的海蛞蝓之一。', '💃'],
  ['紫翼海蛞蝓', 'Bullock’s Nudibranch', 'シンデレラウミウシ', 'Hypselodoris bullockii', 'invertebrate', '台灣・日本', '墾丁、綠島、琉球群島海扇旁', '細長紫粉身軀配橘紅鰓羽，日文名意為「灰姑娘」', '受到水流擾動時會瞬間將背部羽毛狀鰓叢縮回體內。', '🐌'],
  ['藍環章魚', 'Blue-ringed Octopus', 'ヒョウモンダコ', 'Hapalochlaena lunulata', 'invertebrate', '台灣・日本', '潮間帶至 20m 礁縫與空貝殼', '受威脅時全身亮起電光藍圓環警告敵人', '唾液含河豚毒素 (TTX)，只可遠觀拍攝切勿觸碰。', '🐙'],
  ['擬態章魚', 'Mimic Octopus', 'ミミックオクトパス', 'Thaumoctopus mimicus', 'invertebrate', '台灣・日本', '平坦泥沙海床', '能改變體色與姿勢模仿海蛇、獅子魚與比目魚', '會根據遭遇的不同天敵切換最有效嚇阻的擬態對象。', '🐙'],
  ['虎斑烏賊 (大花枝)', 'Broadclub Cuttlefish', 'コブシメ', 'Sepia latimanus', 'invertebrate', '台灣・日本', '珊瑚礁斜坡與產卵鹿角珊瑚區', '皮膚色素細胞能在 0.1 秒內閃爍催眠般的黑白波紋', '求偶期雄性會展現耀眼色彩守護在鹿角珊瑚旁產卵的雌花枝。', '🦑'],
  ['軟絲 (萊氏擬烏賊)', 'Bigfin Reef Squid', 'アオリイカ', 'Sepioteuthis lessoniana', 'invertebrate', '台灣・日本', '東北角產卵竹叢、珊瑚礁中層', '成列懸停水中，利用漏斗噴水精準前進或後退', '東北角每年春夏都有潛水員設置「軟絲產房」保育復育。', '🦑'],
  ['錦繡龍蝦', 'Painted Spiny Lobster', 'ニシキエビ', 'Panulirus versicolor', 'invertebrate', '台灣・日本', '礁岩深洞與沈船暗處', '白綠條紋搭配亮藍腿節，僅以長觸鬚探出洞口', '夜潛時用手電筒掃過岩縫，常會看見兩道反光紅眼。', '🦞'],
  ['美人蝦 (條紋清潔蝦)', 'Banded Coral Shrimp', 'オトヒメエビ', 'Stenopus hispidus', 'invertebrate', '台灣・日本', '珊瑚礁洞穴入口清潔站', '揮動白色長觸鬚吸引大魚前來清理寄生蟲', '常一夫一妻終生守著同一個礁洞，日文名「乙姬蝦」。', '🦐'],
  ['海百合蝦 / 綿羊海蛞蝓', 'Leaf Sheep Sea Slug', 'テングモウミウシ', 'Costasiella kuroshimae', 'invertebrate', '日本・台灣', '沖繩黑島、綠島海藻叢', '吃掉綠藻後保留葉綠體進行「盜葉綠體光合作用」', '可愛的粉紅臉頰與草綠背刺讓牠紅遍全球社群媒體。', '🐑'],
  ['白襪清潔蝦', 'Scarlet Skunk Cleaner Shrimp', 'アカシマシラヒゲエビ', 'Lysmata amboinensis', 'invertebrate', '台灣・日本', '岩縫清潔站 6-30m', '大膽跳上潛水員摘下調節器張開的嘴邊幫忙清牙齒', '鮮紅背脊配白色中線，是礁區最敬業的小牙醫。', '🦐'],
  ['拳擊蟹 (啦啦隊蟹)', 'Pom-pom Crab', 'キンチャクガニ', 'Lybia tessellata', 'invertebrate', '台灣・日本', '碎石珊瑚底 3-20m', '雙螯各夾一隻有毒小海葵揮舞當作啦啦隊彩球防禦', '若失去其中一隻海葵，牠會把另一隻撕成兩半慢慢養回來。', '🦀'],
  ['饅頭蟹 (逍遙饅頭蟹)', 'Shame-faced Crab', 'トラフカラッパ', 'Calappa calappa', 'invertebrate', '台灣・日本', '純淨沙地底層', '遇險時將寬大雙螯緊貼臉前宛如掩面害羞', '右螯演化出開罐器般的突起，專門剪開寄居蟹的螺殼。', '🦀'],
  ['雀尾螳螂蝦', 'Peacock Mantis Shrimp', 'モンハナシャコ', 'Odontodactylus scyllarus', 'invertebrate', '台灣・日本', '沙礫底洞穴 5-35m', '出拳速度如子彈般快，瞬間水壓能產生空蝕閃光', '擁有地球上最複雜的視覺系統之一，具備 16 種色覺受器。', '🦐'],
  ['諾亞硨磲貝 (大干貝)', 'Giant Clam', 'ヒメジャコ / オオジャコ', 'Tridacna maxima', 'invertebrate', '台灣・日本', '陽光充足的淺珊瑚礁盤', '外套膜內的蟲黃藻行光合作用，呈現電光藍與翡翠紋', '一旦感受陰影靠近會迅速閉合厚重波浪殼。', '🐚'],
  ['長棘海膽 (魔鬼海膽)', 'Long-spined Sea Urchin', 'ガンガゼ', 'Diadema setosum', 'invertebrate', '台灣・日本', '礁石平台與碎石坡', '細長紫黑棘刺具倒鉤與輕微毒液，常有小蝦躲藏其間', '頂部中央有個如藍寶石般的醒目環狀構造，能感光避敵。', '🟣'],
  ['馬糞海膽', 'Collector Urchin', 'シラヒゲウニ', 'Tripneustes gratilla', 'invertebrate', '台灣・日本', '海草床與淺礁岩藻地', '常頂著碎貝殼與海藻在背上偽裝防曬', '以大型海藻為食，是台灣與沖繩重要海洋生態成員。', '🟣'],
  ['藍指海星', 'Blue Sea Star', 'アオヒトデ', 'Linckia laevigata', 'invertebrate', '台灣・日本', '淺層熱帶珊瑚礁 1-15m', '亮鈷藍色五腕，斷裂的單隻腕足能再長出全新個體', '鮮豔藍色來自體表特有的類胡蘿蔔素結合蛋白。', '⭐'],
  ['棘冠海星', 'Crown-of-thorns Starfish', 'オニヒトデ', 'Acanthaster planci', 'invertebrate', '台灣・日本', '造礁珊瑚區', '夜間將胃翻出直接消化珊瑚蟲，大爆發時會毀滅珊瑚礁', '天敵是大法螺，因此保護大法螺就是保護珊瑚礁。', '⭐'],
  ['梅花參 (鳳梨參)', 'Pineapple Sea Cucumber', 'バイカナマコ', 'Thelenota ananas', 'invertebrate', '台灣・日本', '砂質珊瑚礁斜坡 8-30m', '體型龐大達 70 公分，吞食沙礫消化有機物再排出潔淨白沙', '扮演「海底吸塵器」角色，維持珊瑚沙潔淨與氧氣交換。', '🥒'],
  ['黑海參', 'Black Sea Cucumber', 'クロナマコ', 'Holothuria atra', 'invertebrate', '台灣・日本', '淺層沙地 1-15m', '體表常黏附一層細沙防曬與降溫', '遇到掠食者時會吐出黏稠的居維氏管絲線困住敵人。', '🥒'],
  ['雙色海百合 (羽星)', 'Feather Star', 'ウミシダ', 'Oxycomanthus bennetti', 'invertebrate', '台灣・日本', '強流礁頂與海扇頂端', '伸出數十條羽狀腕濾食水流中的浮游生物', '受驚擾時會鬆開根足，在水中優雅拍動腕足游泳遷移。', '🌿'],
  ['紅海扇珊瑚', 'Gorgonian Sea Fan', 'イソバナ', 'Annella mollis', 'invertebrate', '台灣・日本', '大斷層與流區峭壁 10-40m', '垂直於海流展開網狀扇面，捕捉每一滴海水中的浮游生物', '仔細觀察往往能發現偽裝極佳的豆丁海馬或梭螺。', '🪸'],
  ['奶嘴海葵', 'Bubble-tip Anemone', 'サンゴイソギンチャク', 'Entacmaea quadricolor', 'invertebrate', '台灣・日本', '淺礁石洞與向光面', '觸手末端膨大如奶嘴，是小丑魚最喜愛的「家」', '夜晚或無小丑魚時，觸手可能會拉長呈細絲狀。', '🌸'],
  ['地毯海葵', 'Giant Carpet Anemone', 'ハタゴイソギンチャク', 'Stichodactyla gigantea', 'invertebrate', '台灣・日本', '砂礁交界處', '盤面密布極黏刺絲胞，專門接待雙帶或黑邊小丑魚', '觸手黏性極強，潛水員中性浮力不佳時切忌誤觸。', '🌸'],
  ['千手佛 (管海葵)', 'Tube Anemone', 'ハナギンチャク', 'Cerianthus filiformis', 'invertebrate', '台灣・日本', '夜潛沙地與泥砂斜坡', '雙層螢光觸手如煙火綻放，遇震動瞬間縮回軟管內', '並不是真正的海葵，而是構造獨特的六放珊瑚近親。', '🎆'],
  ['海綿 / 樽海綿 (桶狀海綿)', 'Barrel Sponge', 'ザルカイメン', 'Xestospongia testudinaria', 'invertebrate', '台灣・日本', '外礁斜坡與深礁台地', '每日過濾數千公升海水，被稱為「海洋中的紅杉」', '壽命可達上百年，巨大桶口常躲藏小魚與寄居蟹。', '🧽'],
  ['海鞘 (藍鈴海鞘)', 'Bluebell Tunicate', 'アオボヤ', 'Clavelina moluccensis', 'invertebrate', '台灣・日本', '礁石陰影面與沈船壁', '半透明晶瑩藍鐘狀群體，濾食浮游微藻', '雖然像植物或珊瑚，其實幼體擁有脊索，是人類的遠親！', '🫐'],
  ['海月水母', 'Moon Jellyfish', 'ミズクラゲ', 'Aurelia aurita', 'invertebrate', '台灣・日本', '港灣、內灣與表層水 0-20m', '傘緣微弱透光，中央四葉草狀為生殖腺', '毒性極弱對人類幾乎無害，水面停留時常可近觀其脈動。', '🪼'],
  ['僧帽水母 (遠洋警示)', 'Portuguese Man o’ War', 'カツオノエボシ', 'Physalia physalis', 'invertebrate', '台灣・日本', '季風吹拂的沿岸表層水面', '藍紫色半透明氣囊漂浮水面，水下拖曳長達數米毒觸手', '即使被沖上沙灘乾燥後，刺絲胞仍可能造成嚴重灼傷。', '🪼'],
  ['聖誕樹管蟲', 'Christmas Tree Worm', 'イバラカンザシ', 'Spirobranchus giganteus', 'invertebrate', '台灣・日本', '微孔珊瑚與腦珊瑚表面', '雙螺旋羽冠色彩繽紛，感應水壓變化瞬間縮入鈣管蓋上蓋子', '一生固定在珊瑚骨骼中，只露出如迷你聖誕樹般的鰓冠。', '🎄'],
  ['大法螺', 'Triton’s Trumpet', 'ホラガイ', 'Charonia tritonis', 'invertebrate', '台灣・日本', '珊瑚礁砂地 10-35m', '棘冠海星少數的天敵，能撕裂有毒海星吞食', '古代日本與太平洋島嶼常將其巨型螺殼加工為號角。', '🐚'],
  ['寶螺 (虎斑寶螺)', 'Tiger Cowrie', 'ホシダカラ', 'Cypraea tigris', 'invertebrate', '台灣・日本', '珊瑚礁洞穴夜間出沒', '光滑瓷質外殼被兩側外套膜包覆保持亮澤', '因殼面斑紋如虎皮且光滑如瓷，自古便被人類當作貨幣或飾品。', '🐚'],
  ['梭螺 (海扇寄生螺)', 'Allied Cowrie', 'ウミウサギガイ', 'Ovula ovum', 'invertebrate', '台灣・日本', '海扇與軟珊瑚枝幹上', '外套膜顏色與寄主海扇完全一致，以珊瑚組織為食', '黑白強烈對比或擬態點點，是微距攝影的隱藏驚喜。', '🐚'],
  ['海蜘蛛 / 箭蟹', 'Arrow Crab / Decorator Crab', 'クモガニ', 'Camposcia retusa', 'invertebrate', '台灣・日本', '海藻與珊瑚碎石堆', '將活海綿、海藻與珊瑚碎片剪下插在背上當迷彩服', '若把牠放到不同顏色的環境，牠會重新換裝搭配背景！', '🦀'],
  ['寄居蟹 (藍腳寄居蟹)', 'Electric Blue Hermit Crab', 'スベスベサンゴヤドカリ', 'Calcinus elegans', 'invertebrate', '台灣・日本', '潮間帶至 15m 礁岩沙地', '亮藍黑相間步足背著螺殼四處撿食藻類與碎屑', '長大後會群聚「排隊換殼」，依體型大小依次接手空殼。', '🐚'],
  ['清潔魚好搭檔 / 蝦虎共生槍蝦', 'Randall’s Pistol Shrimp', 'ニシキテッポウエビ', 'Alpheus randalli', 'invertebrate', '台灣・日本', '白沙海床洞口', '視力極差但挖洞一流，與擔任哨兵的共生蝦虎魚同住', '蝦虎魚擺動尾鰭傳遞警報，遇敵時槍蝦能彈出爆音嚇阻。', '🦐'],
  ['扁蟲 (紫邊平渦蟲)', 'Purple-bordered Flatworm', 'クロスジニセツノヒラムシ', 'Pseudobiceros uniarborensis', 'invertebrate', '台灣・日本', '珊瑚礁岩表面', '無呼吸與循環系統，靠扁平身體在水中波浪滑行', '常被初學者誤認為海蛞蝓，其實沒有背部鰓羽與嗅角。', '🟣'],
  ['花笠水母', 'Flower Hat Jelly', 'ハナガサクラゲ', 'Olindias formosus', 'invertebrate', '日本・台灣', '日本沿岸海草與砂底', '傘頂綴滿粉紅與螢光綠觸手，宛如日本傳統花笠斗笠', '白天多蜷縮在海底休息，夜晚才浮上中層水獵食小魚。', '🪼'],
  ['雪花珊瑚 (太陽花珊瑚)', 'Sun Coral', 'イボヤギ', 'Tubastraea coccinea', 'invertebrate', '台灣・日本', '陰暗洞穴與沈船陰影處', '無共生蟲黃藻，全靠夜間伸出鮮黃觸手捕食浮游動物', '開燈一照便如滿牆綻放的金黃菊花，極為耀眼。', '🌻'],
  ['腦紋珊瑚', 'Brain Coral', 'ノウサンゴ', 'Diploria labyrinthiformis', 'invertebrate', '台灣・日本', '淺中層珊瑚礁坪 2-20m', '迷宮般的鈣質溝槽猶如人類大腦，壽命可長達數百年', '極為堅硬耐浪，是抵抗海浪侵蝕礁岸的重要防波堤。', '🧠'],
  ['鹿角珊瑚 (軸孔珊瑚)', 'Staghorn Coral', 'ミドリイシ', 'Acropora cervicornis', 'invertebrate', '台灣・日本', '陽光充足的 2-18m 淺礁', '生長速度最快的造礁珊瑚之一，每年可長出 10 公分以上', '每年農曆三月媽祖生前後在墾丁會發生壯觀的珊瑚集體產卵。', '🪸'],
  ['玫瑰珊瑚 (葉片表孔珊瑚)', 'Rose Coral', 'ウスコモンサンゴ', 'Montipora foliosa', 'invertebrate', '台灣・日本', '斜坡與緩流珊瑚礁', '層層疊疊如盛開玫瑰花瓣，大幅增加受光面積', '花瓣縫隙間為小丑魚、蝦蟹與幼魚提供絕佳避難空間。', '🌹'],
  ['氣泡珊瑚', 'Bubble Coral', 'ミズタマサンゴ', 'Plerogyra sinuosa', 'invertebrate', '台灣・日本', '緩流岩架陰影處 10-30m', '白天充滿如葡萄般透亮氣泡，夜晚伸出尖刺觸手獵食', '氣泡其實是伸縮囊泡，在強光下擴大以收集更多陽光。', '🫧'],
  ['靈芝珊瑚 (微孔盤珊瑚)', 'Table Coral', 'テーブルサンゴ', 'Acropora hyacinthus', 'invertebrate', '台灣・日本', '外礁斜坡與平台 4-20m', '水平展開如巨型圓桌，下方陰影成為雀鯛與龍蝦的庇護所', '日本石垣島與台灣蘭嶼海域可見直徑超過 2 公尺的巨型桌珊瑚。', '🪸'],
  ['紅扇蟹 (珊瑚蟹)', 'Coral Guard Crab', 'サンゴガニ', 'Trapezia rufopunctata', 'invertebrate', '台灣・日本', '鹿角珊瑚分枝深處', '終生居住在鹿角珊瑚內，為珊瑚清理沉積物並擊退棘冠海星', '珊瑚會分泌富含脂質的黏液直接餵養這位忠誠的「警衛」。', '🦀'],
  ['短尾烏賊 (耳烏賊)', 'Bobtail Squid', 'ミミイカ', 'Euprymna berryi', 'invertebrate', '台灣・日本', '夜潛淺沙地', '體內發光細菌發出微弱藍光消除月光下的陰影（反照明偽裝）', '身長僅 3 公分，天亮時會用觸腕把沙撥到身上蓋被子睡覺。', '🦑'],
  ['海蛞蝓 (紅邊黑白星)', 'Phyllidia varicosa', 'タテヒダイボウミウシ', 'Phyllidia varicosa', 'invertebrate', '台灣・日本', '珊瑚礁岩表面全區', '背部黃頂疣突堅硬，受壓時會釋放強烈蒜味毒素', '魚類咬一口就會立刻吐出，因此許多扁蟲會刻意模仿牠的花紋。', '🐌'],
  ['日本伊勢龍蝦', 'Japanese Spiny Lobster', 'イセエビ', 'Panulirus japonicus', 'invertebrate', '日本・台灣', '伊豆、千葉、東北角岩礁洞隙', '日本新年祝賀與高級海產代表，白天藏身岩縫夜間出來覓食', '水下觀察可見牠長長的紅褐色觸角隨水流輕輕探測環境。', '🦞'],
];

type CompactPlantTuple = [
  string, // nameZh
  string, // nameEn
  string, // nameJa
  string, // scientificName
  string, // region
  string, // habitat
  string, // habits
  string, // story
  string  // emoji
];

const PLANTS_RAW: CompactPlantTuple[] = [
  ['巨藻 (加州/寒帶巨藻)', 'Giant Kelp', 'ジャイアントケルプ', 'Macrocystis pyrifera', '日本', '寒流岩礁區 5-30m', '氣囊支撐葉片直達水面，日長可達 50 公分', '形成宛如水中大教堂般的森林，孕育豐富溫寒帶魚群。', '🌿'],
  ['真昆布', 'Makombu Kelp', 'マコンブ', 'Saccharina japonica', '日本', '北海道、東北冷流岩岸', '兩年生大型褐藻，葉片寬厚富含麩胺酸', '不僅是日本高湯靈魂，水下成片昆布林更是海膽與鮑魚的天堂。', '🌿'],
  ['裙帶菜 (海帶芽)', 'Wakame', 'ワカメ', 'Undaria pinnatifida', '台灣・日本', '東北角、伊豆冷溫岩礁', '冬春盛長，具波浪狀褶皺孢子葉', '潛水員春季在東北角能見到大片隨浪翻湧的嫩綠裙帶菜海。', '🌿'],
  ['泰來草 (龜草)', 'Turtle Grass', 'リュウキュウスガモ', 'Thalassia hemprichii', '台灣・日本', '小琉球、澎湖、沖繩淺沙床', '真正的海底開花植物，擁有地下根莖穩固海沙', '台灣小琉球與綠蠵龜最重要的主食牧場。', '🌱'],
  ['大葉藻 (鰻草)', 'Eelgrass', 'アマモ', 'Zostera marina', '日本・台灣', '內灣泥沙地 1-10m', '形成水下「海草床搖籃」，為幼魚與海馬提供庇護', '吸收二氧化碳效率為陸地森林的數倍，是重要藍碳生態系。', '🌱'],
  ['馬尾藻 (大葉馬尾藻)', 'Sargassum Seaweed', 'ホンダワラ', 'Sargassum horneri', '台灣・日本', '東北角、本州岩礁區', '頂端具圓形小氣囊漂浮水中，春季形成「藻林」', '隨流漂散的「流藻」成為太平洋幼魚跨海遷徙的天然木筏。', '🌿'],
  ['仙掌藻 (硬幣藻)', 'Money Plant Algae', 'サボテングサ', 'Halimeda opuntia', '台灣・日本', '珊瑚礁沙地與陰影縫隙', '體內沉積碳酸鈣形成一片片綠色小扇餅', '死後鈣質節片分解，直接變成熱帶海灘閃亮白沙的來源之一！', '🍀'],
  ['團扇藻 (海扇藻)', 'Peacock’s Tail Algae', 'ウミウチワ', 'Padina arborescens', '台灣・日本', '淺層岩礁與潮池', '扇形葉片帶有同心圓鈣化白環，如迷你孔雀開屏', '微弱的鈣質外層能防止小魚啃食並反射過強紫外線。', '🪭'],
  ['葡萄藻 (長莖葡萄蕨藻)', 'Sea Grapes', 'クビレズタ (海ぶどう)', 'Caulerpa lentillifera', '台灣・日本', '沖繩、墾丁、澎湖淺沙礁', '其實整個蔓狀植物體由「單一巨大多核細胞」構成！', '沖繩著名的「海葡萄」生吃帶有魚子醬般的爽脆海味。', '🍇'],
  ['石蓴 (海萵苣)', 'Sea Lettuce', 'アオサ', 'Ulva lactuca', '台灣・日本', '潮間帶與淺水岩礁', '薄如翡翠紙張的兩層細胞綠藻，吸光率極高', '常隨富營養水體大量繁殖，也是海龜與倒吊魚的點心。', '🥬'],
  ['紫菜 (條斑紫菜)', 'Nori / Laver', 'スサビノリ', 'Pyropia yezoensis', '台灣・日本', '冬季浪花拍打的岩礁', '耐乾旱與低溫，退潮曝曬數小時仍能存活', '水下看似深紫薄膜，烘乾後即成為壽司不可或缺的海苔。', '🌿'],
  ['石花菜 (天草)', 'Gelidium Agar Weed', 'テングサ', 'Gelidium amansii', '台灣・日本', '東北角、伊豆亞潮帶岩面', '深紅細分枝紅藻，含豐富洋菜膠質', '台灣東北角海女阿嬤數百年來徒手潛水採集製作石花凍的珍寶。', '🌺'],
  ['殼狀珊瑚藻', 'Crustose Coralline Algae', '無節サンゴモ', 'Porolithon onkodes', '台灣・日本', '珊瑚礁表面與海浪帶', '分泌石灰質如粉紅水泥般將碎裂珊瑚礁黏合起來', '珊瑚幼蟲必須嗅到殼狀珊瑚藻的化學信號才會附著定居！', '🪨'],
  ['節狀珊瑚藻', 'Articulated Coralline Algae', '有節サンゴモ', 'Corallina officinalis', '台灣・日本', '溫熱帶岩礁潮下帶', '紫粉紅色硬質羽狀小藻，不易被海膽啃食', '堅固的石灰質關節讓牠能承受強大碎浪衝擊。', '🌸'],
  ['齒葉藻 / 羊栖菜 (鹿尾菜)', 'Hijiki Seaweed', 'ヒジキ', 'Sargassum fusiforme', '台灣・日本', '浪強的岩岸礁石區', '黑色棒狀多肉分枝，富含鐵質與膳食纖維', '日本傳統長壽飲食中不可或缺的海藻食材。', '🌿'],
  ['海葡萄近親 / 總狀蕨藻', 'Sea Cactus / Grape Caulerpa', 'センナリヅタ', 'Caulerpa racemosa', '台灣・日本', '珊瑚礁平台 1-15m', '球狀突起較大且排列緊密，綠色晶瑩', '對熱帶魚而言是鮮美多汁的牧草，常被成群倒吊啃食。', '🟢'],
  ['法囊藻 (水手眼球)', 'Sailor’s Eyeball', 'バロニア', 'Valonia ventricosa', '台灣・日本', '珊瑚礁陰影縫隙 2-20m', '地球上體積最大的「單細胞生物」之一，大如彈珠！', '深綠玻璃球外觀在手電筒照射下會閃耀出迷人銀藍反光。', '🔮'],
  ['傘藻 (人魚酒杯)', 'Mermaid’s Wineglass', 'カサノリ', 'Acetabularia acetabulum', '台灣・日本', '淺礁石與貝殼表面', '整株僅由單一細胞組成，頂端撐開精緻小綠傘', '生物學家曾用傘藻進行著名的「細胞核控制形態」經典實驗。', '☂️'],
  ['剛毛藻', 'Green Hair Algae', 'シオグサ', 'Cladophora', '台灣・日本', '岩礁淺水區', '細絲狀鮮綠絨毛覆蓋岩石表面', '為眾多迷你海蛞蝓與端足類小蝦提供庇護所。', '🌿'],
  ['海門冬 (紅毛藻)', 'Red Sea Plume', 'カギケノリ', 'Asparagopsis taxiformis', '台灣・日本', '熱帶礁坪水流區', '羽毛狀紫紅叢生，含天然溴仿化合物抵禦草食魚', '研究發現添加極少量海門冬於牛隻飼料可減少 80% 甲烷排放！', '🪶'],
  ['粉紅扇藻 / 網地藻', 'Dictyota Brown Algae', 'アミジグサ', 'Dictyota dichotoma', '台灣・日本', '礁石斜坡 2-25m', '水下照射時表面常散發出虹彩藍綠色螢光', '規律的二叉分枝造型宛如幾何分形藝術。', '💠'],
  ['喇叭藻 (海喇叭)', 'Turbinaria Funnel Weed', 'ラッパモク', 'Turbinaria ornata', '台灣・日本', '受浪拍打的礁緣', '三角漏斗狀厚實葉片圍繞主莖螺旋排列', '內部藏有氣室，折斷後可隨海流漂流遠方繁殖。', '🎺'],
  ['鐵釘菜', 'Ishige', 'イシゲ', 'Ishige okamurae', '台灣・日本', '東北角、本州中潮帶岩壁', '深褐色堅韌扁平叉狀分枝', '常與石蓴共同構成岩岸豐富的潮間帶色帶。', '🌿'],
  ['甘紫菜 (海苔)', 'Laver', 'アサクサノリ', 'Pyropia tenera', '日本・台灣', '靜水內灣岩石與竹枝', '江戶時期東京淺草地區特產，因而得名淺草海苔', '隨著海灣水質變化，野生族群在許多地區已變得十分珍貴。', '🌿'],
  ['粗枝軟骨藻 / 麒麟菜', 'Eucheuma Seaweed', 'キリンサイ', 'Eucheuma serra', '台灣・日本', '澎湖、墾丁、琉球礁岩', '肉質肥厚多刺，是提煉卡拉膠的重要紅藻', '水下呈半透明紅褐色或金黃色，質感宛如脆嫩果凍。', '🪸'],
  ['紅藻門・蜈蚣藻', 'Grateloupia', 'ムカデノリ', 'Grateloupia filicina', '台灣・日本', '港灣岩礁與防波堤', '羽狀軟滑紫紅藻體隨水流輕擺', '外觀極似水下小蜈蚣，卻是無害且富含多醣體的紅藻。', '🌿'],
  ['長葉海帶 (利尻昆布)', 'Rishiri Kelp', 'リシリコンブ', 'Saccharina ochotensis', '日本', '北海道利尻島冷水岩床', '葉片較窄厚且湯色清澈甘甜，是京都料亭最高級食材', '海底昆布林宛如隨波搖曳的綠色絨毯。', '🌿'],
  ['羅臼昆布', 'Rausu Kelp', 'ラウスコンブ', 'Saccharina diabolica', '日本', '知床半島羅臼海域', '葉幅寬大如黑色緞帶，風味濃郁', '知床冷海潛水時能見到虎頭海獅或海鳥在昆布林上空巡獵。', '🌿'],
  ['日高昆布 (三石昆布)', 'Hidaka Kelp', 'ヒダカコンブ', 'Saccharina angustata', '日本', '北海道日高沿岸', '葉長可達數公尺且柔軟易煮', '生長於太平洋寒流沖刷區，為寒帶貝類的重要食源。', '🌿'],
  ['荒布 (黑海帶)', 'Arame Kelp', 'アラメ', 'Eisenia bicyclis', '日本', '千葉館山、伊豆半島岩礁', '強韌木質莖頂端分岔兩片大羽葉形成水下森林', '伊豆與館山潛水時，常見石鯛與伊薩基魚群穿梭荒布林間。', '🌳'],
  ['梶芽昆布 (黑菜)', 'Kajime Kelp', 'カジメ', 'Ecklonia cava', '日本・台灣', '本州太平洋側 5-25m', '日本溫帶水域最關鍵的「藻場」核心建構者', '一旦水溫異常升高導致「磯燒」，荒布與梶芽林消退將衝擊漁業。', '🌳'],
  ['海蘊 (水雲)', 'Mozuku', 'オキナワモズク', 'Cladosiphon okamuranus', '日本・台灣', '沖繩淺海沙礁 1-8m', '細滑褐藻絲覆滿岩礁，富含褐藻醣膠 (Fucoidan)', '沖繩為日本最大產地，是當地長壽食譜中的開胃珍味。', '🍜'],
  ['線枝藻 / 海索麵', 'Sea Noodles', 'ウミゾウメン', 'Nemalion vermiculare', '台灣・日本', '波浪強勁的礁石斜坡', '軟滑粉紅圓柱狀叢生，宛如粉紅細麵條', '退潮曝曬於岩石上時滑溜極易使人滑倒。', '🍜'],
  ['水松 (海松)', 'Dead Man’s Fingers', 'ミル', 'Codium fragile', '台灣・日本', '東北角、本州淺岩礁', '深綠絨毛感圓柱叉狀分枝，質感猶如天鵝絨', '小囊狀葉綠體使其外觀立體蓬鬆，極受海蛞蝓喜愛。', '💚'],
  ['扁平海松', 'Flat Codium', 'ヒラミル', 'Codium', '台灣・日本', '溫帶至亞熱帶岩面', '扇形扁平絨毛綠藻', '常作為葉羊類海蛞蝓進食與躲藏的綠色舞台。', '💚'],
  ['二藥藻 (單脈二藥藻)', 'Shoal Grass', 'ウミジグサ', 'Halodule uninervis', '台灣・日本', '淺灣細沙地 1-12m', '細長草葉成片生長，為儒艮與綠蠵龜喜愛啃食', '細密的根系網絡能有效抵禦颱風大浪掏空海底沙床。', '🌱'],
  ['卵葉鹽草 (小喜鹽草)', 'Spoon Seagrass', 'ウミヒルモ', 'Halophila ovalis', '台灣・日本', '澎湖、琉球潔淨沙地', '橢圓對生小葉貼沙蔓延，是儒艮的夢幻主食', '葉片嬌小柔嫩，常與花園鰻棲息地重疊出現。', '🌱'],
  ['甘藻 (針葉草)', 'Syringodium', 'ボウバアマモ', 'Syringodium isoetifolium', '台灣・日本', '熱帶潟湖與沙質斜坡', '圓柱形針狀葉片隨水流擺盪', '與海星、海參共同構成熱帶海草床生態系。', '🌱'],
  ['羽葉藻 (松藻)', 'Bryopsis', 'ハネモ', 'Bryopsis plumosa', '台灣・日本', '礁洞陰影與碎石間', '翠綠精緻如羽毛筆般柔美', '許多極小型的囊舌目海蛞蝓專門吸食其細胞汁液維生。', '🪶'],
  ['鈣扇藻 (白扇藻)', 'Calcified Fan', 'ハイオウギ', 'Udotea', '台灣・日本', '白沙海床 5-25m', '立挺的小綠扇矗立於潔白珊瑚沙中', '在強光沙地一眼即可辨識其精巧如扇的輪廓。', '🪭'],
  ['紅羽毛藻 (鳳尾藻)', 'Plocamium Red Algae', 'ユカリ', 'Plocamium', '日本・台灣', '深礁陰影岩壁 10-35m', '鮮紅纖細梳齒狀分枝，在手電筒下顯現驚豔緋紅', '常與紅海扇共同點綴著陰暗岩壁與沈船船舷。', '🌺'],
  ['大葉石花菜 (平石花)', 'Broad Agar Weed', 'ヒラクサ', 'Gelidium', '台灣・日本', '海流強勁的岩石斜坡', '深紅扁平分枝，膠質含量豐富', '台灣北部沿岸夏季潛水可見海女採集與曬乾石花菜的海岸文化。', '🌺'],
  ['海髮菜 (龍鬚菜)', 'Gracilaria Red Algae', 'オゴノリ', 'Gracilaria', '台灣・日本', '平緩內灣砂泥礁', '紫紅或黃褐細長圓絲狀分枝', '常作為九孔與鮑魚養殖的重要天然飼料。', '🌿'],
  ['紫球藻 / 紅皮藻', 'Dulse', 'ダルス', 'Palmaria palmata', '日本', '北海道與東北冷流淺礁', '紅紫色皮革質感掌狀葉片', '富含蛋白質與維生素，在歐美與日本北部皆為傳統海藻食物。', '🌿'],
  ['褐茸藻 / 繩藻', 'Sea Whip Cord Weed', 'ツルモ', 'Chorda filum', '日本', '溫寒帶內灣礫石底', '細長無分枝單根褐藻可長達 4 公尺直指水面', '表面覆蓋細毛如水中長繩，伴隨水流成群搖擺。', '🪢'],
  ['海帶花 (黑紫菜/海蘿)', 'Glueweed', 'フノリ', 'Gloiopeltis furcata', '台灣・日本', '高潮線岩壁', '金黃褐色小簇分枝，煮沸後具天然黏膠特性', '日本古代曾用於和紙與紡織品上漿。', '🌿'],
  ['海木耳 (紫木耳)', 'Sarcodia Red Algae', 'アツバノリ', 'Sarcodia', '台灣', '恆春半島、蘭嶼強浪礁石', '暗紫紅厚實肉質波浪葉片，口感脆嫩', '為屏東恆春半島特有的珍貴食用海藻之一。', '🍄'],
  ['紅藻・海頭冠 (海木耳近親)', 'Asparagopsis / Bonnemaisonia', 'カギノリ', 'Bonnemaisonia hamifera', '日本・台灣', '溫帶海藻附生枝條', '細緻粉紅羽絲常攀附在馬尾藻上', '其絲狀孢子體階段在顯微鏡下呈現完全不同的形態。', '🌸'],
  ['水雲近親 / 絲狀褐藻', 'Ectocarpus', 'シオミドロ', 'Ectocarpus siliculosus', '台灣・日本', '岩礁與船舶外殼附生', '纖細金褐絲狀群落，為科學界研究褐藻基因組的模式生物', '常隨著海水波動呈現柔順的金色流蘇光影。', '✨'],
  ['海韭菜 (海絲菜)', 'Noodle Seaweed', 'マツモ', 'Analipus japonicus', '日本', '北海道、東北沿岸岩礁', '褐色粗短圓柱分枝如迷你松針', '在北日本潮間帶與淺海為極具季節特色的春令海藻。', '🌲'],
];

export const ENCYCLOPEDIA_ENTRIES: EncyclopediaEntry[] = [
  ...ANIMALS_RAW.map((a, idx) => ({
    id: `animal-${idx + 1}`,
    nameZh: a[0],
    nameEn: a[1],
    nameJa: a[2],
    scientificName: a[3],
    category: a[4],
    region: a[5],
    habitat: a[6],
    habits: a[7],
    story: a[8],
    emoji: a[9],
    colorHex: a[4] === 'vertebrate' ? '#0284c7' : '#db2777',
  })),
  ...PLANTS_RAW.map((p, idx) => ({
    id: `plant-${idx + 1}`,
    nameZh: p[0],
    nameEn: p[1],
    nameJa: p[2],
    scientificName: p[3],
    category: 'plant' as const,
    region: p[4],
    habitat: p[5],
    habits: p[6],
    story: p[7],
    emoji: p[8],
    colorHex: '#16a34a',
  })),
];
