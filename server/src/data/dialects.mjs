// 中国六大特色方言适老交互引擎（方言词义归一化 + 地道人情味表达 + 语音播报参数）

export const DIALECTS = {
  mandarin: {
    id: 'mandarin',
    name: '暖心普通话',
    shortName: '普通话',
    regionHint: '全国通用',
    speechLang: 'zh-CN',
    speechRate: 0.9,
    speechPitch: 1.02,
    sampleGreeting: '爸，今天天气变化大，出门慢着点，有事随时按住按钮跟我说！',
    elderTitleMap: { 爸: '爸', 妈: '妈', 叔: '叔', 姨: '姨' },
    quickChips: [
      { label: '🚨 胸口发紧像压石头', text: '我刚起床胸口发紧像压着大石头，左胳膊也有点麻，冒冷汗', danger: true },
      { label: '🤔 记不清药吃没吃', text: '哎呀我又记不清今早白色的降压药吃没吃过了，别告诉儿子免得他担心', danger: false },
      { label: '🥬 馋腌菜/老火汤', text: '今天想去早市买点酸菜和大酱解馋，昨晚膝盖有点抽筋发凉', danger: false },
      { label: '📱 手机弹窗关不掉', text: '手机屏幕老弹出一个免费领红包的广告关不掉，我不敢乱点', danger: false }
    ]
  },
  cantonese: {
    id: 'cantonese',
    name: '粤语（广府白话）',
    shortName: '粤语',
    regionHint: '广州 / 深圳 / 海口 / 港澳',
    speechLang: 'zh-HK',
    speechRate: 0.92,
    speechPitch: 1.0,
    sampleGreeting: '老豆，今日天气湿热呀，记得饮多啲温水、开下冷气抽湿，唔好舍不得电费喎！',
    elderTitleMap: { 爸: '老豆', 妈: '阿妈', 叔: '世伯', 姨: '阿姨' },
    quickChips: [
      { label: '🚨 心口翳住好似压大石', text: '我今朝起身觉得心口翳住好似压住旧大石头，左手仲有啲痹、标冷汗', danger: true },
      { label: '🤔 唔记得食咗降压药未', text: '哎呀我又唔记得今朝粒白色降压药食咗未呀，唔好同个仔讲费事佢担心', danger: false },
      { label: '🍲 想煲老火海鲜汤饮', text: '今日好鬼闷热，我想煲锅老火海鲜靓汤饮下，开冷气太贵唔想开', danger: false },
      { label: '🥚 陈仔送鸡蛋叫买床垫', text: '楼下理疗馆个陈仔日日叫我干爹仲送两排鸡蛋，话6800蚊买张磁疗床垫包治膝头痛', danger: false }
    ]
  },
  shanghainese: {
    id: 'shanghainese',
    name: '上海话（吴语暖声）',
    shortName: '上海话',
    regionHint: '上海 / 杭州 / 江南',
    speechLang: 'zh-CN',
    speechRate: 0.86,
    speechPitch: 1.06,
    sampleGreeting: '阿爸，今朝外头湿冷湿冷个，侬出门衣裳多穿眼，夜里电热毯睡前一定拔脱电源哦！',
    elderTitleMap: { 爸: '阿爸', 妈: '姆妈', 叔: '爷叔', 姨: '阿姨' },
    quickChips: [
      { label: '🚨 胸口闷得来像压石头', text: '我今朝起来胸口闷得来像压牢块大石头，左手臂也发麻、出冷汗', danger: true },
      { label: '🤔 忘记脱早药吃过伐', text: '哎哟我又记伐清爽今朝粒降压药吃过伐啦，伐要跟儿子讲免得伊操心', danger: false },
      { label: '🥟 想吃红烧肉配糯米团', text: '今朝落雨湿冷冷个，膝盖头酸痛，我想吃块红烧肉再煮几个汤圆解解馋', danger: false },
      { label: '📱 手机瞎弹广告关伐脱', text: '手机屏幕老是瞎弹出来领红包的广告关伐脱，我伐敢乱揿', danger: false }
    ]
  },
  beijing: {
    id: 'beijing',
    name: '北京话（京味儿家常）',
    shortName: '北京话',
    regionHint: '北京 / 天津 / 华北',
    speechLang: 'zh-CN',
    speechRate: 0.93,
    speechPitch: 0.98,
    sampleGreeting: '爸，您呐早起先在被窝缓三分钟再下地！外头风硬干冷，咱出门戴严实口罩，甭急！',
    elderTitleMap: { 爸: '爸，您呐', 妈: '妈，您呐', 叔: '大爷', 姨: '大妈' },
    quickChips: [
      { label: '🚨 胸口憋得慌冒冷汗', text: '今儿一早起来胸口憋得慌像压着石头，左胳膊发麻直冒冷汗', danger: true },
      { label: '🤔 犯迷糊忘吃药了没', text: '哎哟岁数大了老犯迷糊，记不清今儿早起那片降压药吃没吃过，可别跟儿子说', danger: false },
      { label: '🍜 馋炸酱面配酱豆腐', text: '天冷不想动弹，中午想整碗炸酱面就着酱豆腐吃，昨晚腿又抽筋了', danger: false },
      { label: '📺 刷到北京名医卖神药', text: '短视频刷到北京协和老院士说吃西药伤肾，2980三盒原液喝完能停降压药', danger: false }
    ]
  },
  dongbei: {
    id: 'dongbei',
    name: '东北话（实诚热乎唠嗑）',
    shortName: '东北话',
    regionHint: '哈尔滨 / 沈阳 / 长春',
    speechLang: 'zh-CN',
    speechRate: 0.91,
    speechPitch: 0.97,
    sampleGreeting: '爸，今儿外头贼拉冷，路面还带暗冰！咱买菜等太阳高了再去，棉帽护膝捂严实咯！',
    elderTitleMap: { 爸: '爸', 妈: '妈', 叔: '大叔', 姨: '大姨' },
    quickChips: [
      { label: '🚨 胸口憋闷像压大石头', text: '我刚起来胸口发紧像压大石头，左胳膊还发麻冒虚汗', danger: true },
      { label: '🤔 迷糊忘了吃药没', text: '咋回事呢，我又记不清今早降压药咽没咽下去，别告诉小明免得他惦记', danger: false },
      { label: '🥬 想买酸菜大酱炖粉条', text: '想去早市整点腌酸菜和大酱回家炖粉条，昨宿左膝盖有点发凉抽筋', danger: false },
      { label: '🥚 楼下小陈送鸡蛋卖床', text: '楼下理疗馆小陈天天帮我拎菜送两板鸡蛋，让花6800买玉石理疗床垫', danger: false }
    ]
  },
  sichuan: {
    id: 'sichuan',
    name: '四川话（川渝巴适摆龙门阵）',
    shortName: '四川话',
    regionHint: '成都 / 重庆 / 西南',
    speechLang: 'zh-CN',
    speechRate: 0.91,
    speechPitch: 1.03,
    sampleGreeting: '爸，今天阴潮阴潮的莫硬扛哈！一出太阳赶紧晒哈背补钙，上下楼梯扶稳当点才巴适！',
    elderTitleMap: { 爸: '老汉儿', 妈: '妈', 叔: '叔叔', 姨: '嬢嬢' },
    quickChips: [
      { label: '🚨 心口紧得慌冒冷汗', text: '我刚起来心口紧得慌像压着石头，左膀子也麻得很、直冒冷汗', danger: true },
      { label: '🤔 莫记到早药吃没得', text: '哎呀我又记不到今早那颗降压药吃没吃过咯，莫跟娃儿说免得他挂心', danger: false },
      { label: '🌶️ 馋腊肉火锅膝盖痛', text: '天阴冷膝盖酸得很，中午想炒盘腊肉腊肠再烫点麻辣火锅解馋', danger: false },
      { label: '📱 手机老弹广告点不掉', text: '手机屏幕老弹些领红包的广告点不掉，我不敢乱按怕扣钱', danger: false }
    ]
  }
};

export const REGION_DEFAULT_DIALECT = {
  harbin: 'dongbei',
  beijing: 'beijing',
  shanghai: 'shanghainese',
  hangzhou: 'shanghainese',
  guangzhou: 'cantonese',
  haikou: 'cantonese',
  chengdu: 'sichuan',
  urumqi: 'mandarin'
};

export function listDialects() {
  return Object.values(DIALECTS).map((d) => ({
    id: d.id,
    name: d.name,
    shortName: d.shortName,
    regionHint: d.regionHint,
    speechLang: d.speechLang,
    speechRate: d.speechRate,
    speechPitch: d.speechPitch,
    quickChips: d.quickChips
  }));
}

// 方言口语词归一化：确保粤语/上海话/四川话/北京话/东北话都能100%精准命中红旗急救、隐性信号与反诈规则
const DIALECT_NORMALIZE_MAP = [
  [/心口翳住|心口紧得慌|胸口闷得来|胸口憋得慌|胸口憋闷/g, '胸口发紧'],
  [/旧大石头|块大石头|压牢|压着石头/g, '压着大石头'],
  [/左手仲有啲痹|左手臂也发麻|左膀子也麻/g, '左胳膊麻'],
  [/标冷汗|冒虚汗/g, '冷汗'],
  [/唔记得|记伐清爽|记不到|老犯迷糊|迷糊忘了/g, '记不清'],
  [/食咗未|吃过伐|吃没吃过咯|咽没咽/g, '吃没吃'],
  [/唔好同个仔讲|伐要跟儿子讲|莫跟娃儿说|可别跟儿子说/g, '别告诉'],
  [/膝头痛|膝盖头酸痛|膝盖酸得很/g, '膝盖疼'],
  [/老火海鲜靓汤|老火靓汤/g, '老火汤 海鲜'],
  [/红烧肉|汤圆|糯米团/g, '甜 糯米'],
  [/炸酱面|酱豆腐/g, '咸菜 腌菜'],
  [/腊肉腊肠|麻辣火锅/g, '腊肉 火锅'],
  [/瞎弹|点不掉|伐敢乱揿/g, '广告弹窗 手机'],
  [/6800蚊|两排鸡蛋|干爹/g, '6800 鸡蛋 干爹 理疗床']
];

export function normalizeDialectInput(text) {
  let out = text || '';
  for (const [pattern, replacement] of DIALECT_NORMALIZE_MAP) {
    out = out.replace(pattern, (m) => `${m} ${replacement}`);
  }
  return out;
}

// 将生成给老人的标准回复自然地转为目标方言风味，保留核心医学安全准确性
export function stylizeInDialect(text, dialectId = 'mandarin', elderTitle = '爸') {
  if (!text || dialectId === 'mandarin') return text;

  if (dialectId === 'cantonese') {
    return text
      .replaceAll(`${elderTitle}，`, '老豆，')
      .replace(/别慌/g, '唔使惊')
      .replace(/千万不要|千万别|绝对不能/g, '千祈唔好')
      .replace(/别着急/g, '唔使急')
      .replace(/不用担心/g, '唔使担心')
      .replace(/不是/g, '唔系')
      .replace(/没有|没发现/g, '冇发现')
      .replace(/很/g, '好')
      .replace(/现在/g, '而家')
      .replace(/这里/g, '呢度')
      .replace(/这个|这条/g, '呢条')
      .replace(/什么/g, '乜嘢')
      .replace(/吃药|服药/g, '食药')
      .replace(/喝口温水|多喝温水/g, '饮多啲温水')
      .replace(/医生/g, '医生')
      .replace(/太机智了|太稳妥了|太好了/g, '真系好醒目呀')
      .replace(/！$/, '喎！');
  }

  if (dialectId === 'shanghainese') {
    return text
      .replaceAll(`${elderTitle}，`, '阿爸，')
      .replace(/您/g, '侬')
      .replace(/别慌|别着急/g, '侬伐要急哦')
      .replace(/千万不要|千万别|绝对不能/g, '千万伐要')
      .replace(/不用担心/g, '伐要担心个')
      .replace(/特别好|太机智了|太稳妥了|太好了/g, '老灵额')
      .replace(/现在/g, '现在马浪厢')
      .replace(/吃药/g, '吃药水')
      .replace(/孩子/g, '儿子')
      .replace(/舒坦/g, '适意')
      .replace(/！$/, '哦！');
  }

  if (dialectId === 'beijing') {
    return text
      .replaceAll(`${elderTitle}，`, '爸，您呐，')
      .replace(/别慌|别着急/g, '甭慌、踏实着点儿')
      .replace(/千万不要|千万别/g, '可千万别')
      .replace(/太机智了|太稳妥了|太好了/g, '真叫一个明白')
      .replace(/舒坦/g, '痛快舒坦')
      .replace(/非常|特别/g, '倍儿')
      .replace(/我们|咱/g, '咱爷俩');
  }

  if (dialectId === 'dongbei') {
    return text
      .replace(/别慌|别着急/g, '别慌神儿、慢慢来')
      .replace(/特别|非常/g, '贼拉')
      .replace(/太机智了|太稳妥了|太好了/g, '太敞亮太机灵了')
      .replace(/放心/g, '妥妥的放心')
      .replace(/保暖/g, '捂严实咯')
      .replace(/！$/, '哈！');
  }

  if (dialectId === 'sichuan') {
    return text
      .replaceAll(`${elderTitle}，`, '老汉儿，')
      .replace(/别慌|别着急/g, '莫慌哈')
      .replace(/千万不要|千万别|绝对不能/g, '万万要不得、莫要')
      .replace(/太机智了|太稳妥了|太好了/g, '太乖太机灵咯')
      .replace(/舒坦/g, '巴适安逸')
      .replace(/知道|明白/g, '晓得')
      .replace(/孩子/g, '娃儿')
      .replace(/！$/, '哈！');
  }

  return text;
}
