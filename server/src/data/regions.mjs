// 中国六大典型气候带银发健康、药品保存、生活隐患与高发骗局差异化知识库

export const REGIONS = {
  harbin: {
    id: 'harbin',
    city: '哈尔滨',
    province: '黑龙江',
    zoneName: '东北严寒供暖区',
    lat: 45.8038,
    lon: 126.5349,
    dialectStyle: '东北暖心大白话（慢速、亲切）',
    fallbackWeather: {
      tempC: -14,
      apparentTempC: -20,
      humidity: 42,
      windKmh: 19,
      uvIndex: 1.5,
      tempSwingC: 12,
      condition: '严寒晴冷',
      aqiLabel: '良'
    },
    diseaseRisks: [
      { name: '清晨高血压骤升与心脑卒中', trigger: '低温/室外冷风刺激血管骤缩', severity: 'high', advice: '醒来先在被窝平躺舒展3分钟再坐起穿衣，早7点前别顶风去早市。' },
      { name: '冰雪路面滑倒致髋部骨折', trigger: '路面暗冰/鞋底打滑', severity: 'high', advice: '出门穿防滑齿鞋、企鹅步小步慢走，两手别插兜以防摔倒无缓冲。' },
      { name: '暖气干燥与慢阻肺急性加重', trigger: '室内暖气低湿 + 室内外40°C温差', severity: 'medium', advice: '室内放一盆清水或加湿器，每天中午开窗通风10分钟；出门戴围巾护住口鼻。' }
    ],
    dietNotes: [
      '东北酸菜、大酱、咸鸭蛋隐性盐分极高，高血压老人每天食盐务必控制在5克内，吃酸菜前多淘洗两遍。',
      '冬天宅家少出汗也别忘了小口温水勤喝，防止血液黏稠诱发血栓。'
    ],
    drugStorageAlert: '室内暖气片旁温度过高易使降压药与阿司匹林变质；外出随身带药勿长期暴露在零下严寒中（胰岛素切忌结冰失效）。',
    localScams: [
      '冬季“玉石温热理疗床”免费体验后高价兜售',
      '小区“免费领鸡蛋+高价羊奶粉”温情推销',
      '低价“南方温泉康养旅居团”隐性消费陷阱'
    ]
  },
  haikou: {
    id: 'haikou',
    city: '海口',
    province: '海南',
    zoneName: '华南热带海岛区',
    lat: 20.044,
    lon: 110.1999,
    dialectStyle: '粤语/华南温和慢语（亲切舒缓）',
    fallbackWeather: {
      tempC: 31,
      apparentTempC: 36,
      humidity: 86,
      windKmh: 12,
      uvIndex: 9.2,
      tempSwingC: 6,
      condition: '湿热多云',
      aqiLabel: '优'
    },
    diseaseRisks: [
      { name: '高尿酸与急性痛风发作', trigger: '老火靓汤/海鲜高嘌呤 + 出汗脱水浓缩尿酸', severity: 'high', advice: '煲汤时间别超1.5小时、少喝浓肉汤和海鲜头汤，每天温开水喝够1800毫升。' },
      { name: '隐性中暑与电解质紊乱', trigger: '高湿闷热 + 老人舍不得开空调', severity: 'high', advice: '中午11点至下午3点务必开空调除湿（26-27°C不费电），出汗多可喝淡盐水或椰子水补钾。' },
      { name: '回南天地面凝水滑倒与真菌感染', trigger: '相对湿度>85% 瓷砖打滑', severity: 'medium', advice: '回南天紧闭朝南门窗，卫生间和厨房铺防滑垫，脚趾缝洗完擦干防感染。' }
    ],
    dietNotes: [
      '痛风与糖尿病老人慎喝久煲老火汤、少吃动物内脏与带壳海鲜；热带高糖水果（荔枝/芒果/榴莲）浅尝辄止。',
      '湿热天气剩饭剩菜极易滋生细菌，隔夜绿叶菜和海鲜坚决不吃。'
    ],
    drugStorageAlert: '【热带高湿重点警示】相对湿度常超80%且室温高，阿司匹林、硝酸甘油片、二甲双胍极易吸潮水解失效！务必原瓶拧紧加干燥剂，切勿放在阳台或厨房；胰岛素未开封需冷藏。',
    localScams: [
      '“祖传祛湿排毒神茶”包治百病（常非法掺泻药或西药）',
      '贴牌“深海海参/东阿假阿胶”电话回访诈骗',
      '“候鸟养老康养公寓”高息返租集资陷阱'
    ]
  },
  guangzhou: {
    id: 'guangzhou',
    city: '广州',
    province: '广东',
    zoneName: '岭南湿热粤语区',
    lat: 23.1291,
    lon: 113.2644,
    dialectStyle: '广府粤语白话（亲切柔和）',
    fallbackWeather: {
      tempC: 24,
      apparentTempC: 26,
      humidity: 85,
      windKmh: 10,
      uvIndex: 6.4,
      tempSwingC: 7,
      condition: '暖湿微闷',
      aqiLabel: '优'
    },
    diseaseRisks: [
      { name: '高尿酸与急性痛风（老火靓汤诱发）', trigger: '广式久煲老火汤/早茶虾饺内脏高嘌呤', severity: 'high', advice: '煲汤改用滚汤不超45分钟，痛风期间避开海鲜浓汤，饮早茶多点清蒸时蔬与清茶。' },
      { name: '回南天防滑与风湿关节痛', trigger: '岭南回南天地板渗水 + 高湿寒气', severity: 'high', advice: '瓷砖渗水及时拖干开除湿机，去饮茶或买菜穿防滑软底鞋，护好双膝。' },
      { name: '湿热环境药品受潮降解', trigger: '常年相对湿度>80%', severity: 'medium', advice: '阿司匹林与降压药拧紧瓶盖放阴凉干燥柜，闻到醋酸味立刻停用换新。' }
    ],
    dietNotes: [
      '广式老火汤鲜美但嘌呤和油脂极高，改喝清润滚汤（冬瓜瘦肉/番茄蛋花）对三高老人更友好。',
      '岭南凉茶并非人人适合，正在吃处方慢病药的老人切忌盲目喝成分不明的凉茶防伤脾胃或药性冲突。'
    ],
    drugStorageAlert: '【岭南高湿存药提醒】广州湿度高，肠溶片与硝酸甘油片极易吸潮结块失效，切忌裸放分药盒超过3天。',
    localScams: [
      '粤语电销“香港老字号海味/冬虫夏草内部补贴”',
      '社区免费艾灸理疗馆情感围猎推销高价祛湿床垫',
      '冒充“港澳亲友/医保局”粤语电话诈骗'
    ]
  },
  shanghai: {
    id: 'shanghai',
    city: '上海',
    province: '上海',
    zoneName: '沪上江南湿冷区',
    lat: 31.2304,
    lon: 121.4737,
    dialectStyle: '上海话吴侬软语（温和细致）',
    fallbackWeather: {
      tempC: 7,
      apparentTempC: 3,
      humidity: 82,
      windKmh: 15,
      uvIndex: 2.3,
      tempSwingC: 7,
      condition: '阴冷微湿',
      aqiLabel: '良'
    },
    diseaseRisks: [
      { name: '无暖气湿冷致夜间血压飙升与老寒腿', trigger: '室内外同样阴冷 + 被窝冰凉刺激血管', severity: 'high', advice: '睡前提前暖被窝但上床务必拔掉电热毯电源，早晨先暖身再出被窝防血压骤升。' },
      { name: '本帮偏甜浓油饮食致餐后血糖波动', trigger: '红烧菜加糖多、汤圆年糕升糖快', severity: 'medium', advice: '点心糕团浅尝即止，先吃绿叶菜再吃主食稳血糖。' },
      { name: '梅雨霉菌过敏与独居老房防滑', trigger: '老弄堂/楼梯阴湿打滑', severity: 'medium', advice: '梅雨天开除湿机防霉菌诱发哮喘，卫生间加装防滑垫与扶手。' }
    ],
    dietNotes: [
      '老上海爱吃的红烧菜、八宝饭、腌笃鲜同时偏甜偏咸，三高老人浅尝解馋多配清炒时蔬。',
      '梅雨季干货坚果受潮立刻丢弃，切忌省钱吃进黄曲霉素。'
    ],
    drugStorageAlert: '江南梅雨及冬雨季潮气重，阿司匹林和胶囊类药物取完立即旋紧防潮盖。',
    localScams: [
      '“外贸原单进口保健品/石墨烯护膝”社区会销骗局',
      '冒充银行客户经理推销“稳赚养老信托/高息理财”',
      '“免费沪郊一日游”实为封闭式天价理疗仪洗脑课'
    ]
  },
  hangzhou: {
    id: 'hangzhou',
    city: '杭州',
    province: '浙江',
    zoneName: '江南梅雨湿冷区',
    lat: 30.2741,
    lon: 120.1551,
    dialectStyle: '江南软语慢速（温和耐心）',
    fallbackWeather: {
      tempC: 8,
      apparentTempC: 4,
      humidity: 84,
      windKmh: 14,
      uvIndex: 2.5,
      tempSwingC: 7,
      condition: '阴雨湿冷',
      aqiLabel: '良'
    },
    diseaseRisks: [
      { name: '无暖气湿冷致夜间血压飙升与老寒腿', trigger: '室内外同样湿冷 + 睡前被窝冰凉血管收缩', severity: 'high', advice: '睡前提前30分钟暖被窝，但切记上床前关闭电热毯电源，严防低温烫伤与电路火灾。' },
      { name: '梅雨季霉菌过敏与慢阻肺/哮喘', trigger: '高湿霉变 + 室内通风差', severity: 'medium', advice: '定期清洗空调滤网、开启除湿模式，墙角衣物发霉及时清理勿用鼻近嗅。' },
      { name: '浓油赤酱偏甜饮食致血糖波动', trigger: '本帮/浙菜放糖多、糯米糕点升糖快', severity: 'medium', advice: '汤圆、年糕、红烧菜浅尝即止，先吃绿叶菜再吃主食稳住餐后血糖。' }
    ],
    dietNotes: [
      '梅雨季坚果、大米、木耳发潮有异味立刻丢弃，切勿省钱凑合吃（黄曲霉素强致癌伤肝）。',
      '冬季湿冷易诱发关节僵硬，早晚用40°C温水泡脚15分钟（糖尿病老人务必先用手试水温防烫伤）。'
    ],
    drugStorageAlert: '江南梅雨季潮气重，胶囊类与肠溶片容易粘连变软；每次取完药立刻盖紧防潮盖，不要提前一周把药裸倒在普通分药盒里。',
    localScams: [
      '“航天石墨烯发热护膝/磁疗被”会销高价骗局',
      '微信群“外贸尾单保健品”限时秒杀套路',
      '冒充银行理财经理推销“稳赚养老信托/高息理财”'
    ]
  },
  chengdu: {
    id: 'chengdu',
    city: '成都',
    province: '四川',
    zoneName: '西南盆地少日照区',
    lat: 30.5728,
    lon: 104.0668,
    dialectStyle: '川渝巴适大白话（松弛幽默）',
    fallbackWeather: {
      tempC: 11,
      apparentTempC: 9,
      humidity: 79,
      windKmh: 7,
      uvIndex: 2.0,
      tempSwingC: 6,
      condition: '阴天微潮',
      aqiLabel: '良'
    },
    diseaseRisks: [
      { name: '常年少日照致维生素D缺乏与骨质疏松', trigger: '年日照时长全国偏低，钙吸收不足', severity: 'high', advice: '一遇出太阳抓紧晒20分钟后背和手臂；定期查维生素D，夜间抽筋及时遵医嘱补钙+VD。' },
      { name: '潮湿阴冷与膝骨关节劳损', trigger: '盆地高湿 + 爬楼梯/逛菜场久站', severity: 'medium', advice: '上下楼梯扶好扶手，少蹲着择菜洗衣，准备一把矮凳保护膝盖软骨。' },
      { name: '重油辣与腊肉腊肠隐性高盐伤血压', trigger: '冬季熏制腊味钠含量极高', severity: 'medium', advice: '腊肉腊肠先焯水去盐再切薄片配青菜炒，吃火锅/串串蘸清油蒜泥少喝红汤底。' }
    ],
    dietNotes: [
      '麻辣重口虽下饭，但正在服阿司匹林或有老胃病的老人务必减辣，防止诱发消化道出血。',
      '每周安排2次富含维生素D的鱼类/蛋黄/菌菇，配合温和抗阻运动护骨骼。'
    ],
    drugStorageAlert: '盆地空气湿度常年偏高，中药饮片与西药片剂均需密封防潮；切忌轻信无正规批号的“秘制风湿药酒”与处方药同服。',
    localScams: [
      '“百年苗药/藏药秘方”号称一贴根治老寒腿风湿（常违法掺激素止痛）',
      '社区广场“免费查骨密度”随后推销万元高钙理疗仪',
      '茶馆熟人拉拢的“康养基地投资分红”骗局'
    ]
  },
  beijing: {
    id: 'beijing',
    city: '北京',
    province: '北京',
    zoneName: '华北干冷雾霾区',
    lat: 39.9042,
    lon: 116.4074,
    dialectStyle: '京味爽朗家常话（透亮实在）',
    fallbackWeather: {
      tempC: 1,
      apparentTempC: -4,
      humidity: 29,
      windKmh: 18,
      uvIndex: 2.8,
      tempSwingC: 11,
      condition: '干冷大风',
      aqiLabel: '轻度污染'
    },
    diseaseRisks: [
      { name: '冬季大风雾霾诱发慢阻肺与心血管急症', trigger: 'PM2.5与干冷北风双重刺激气道', severity: 'high', advice: '雾霾天或大风降温暂停清晨公园太极，改在太阳出来后或室内做八段锦；出门戴KN95口罩。' },
      { name: '干燥致鼻腔出血与皮肤瘙痒感染', trigger: '冬季相对湿度常低于30%', severity: 'medium', advice: '卧室保持湿度45%-55%，洗澡水温别太烫、洗完3分钟内涂润肤乳防抓破感染。' },
      { name: '高精制面食致餐后血糖骤升', trigger: '大白馒头/油条/炸酱面碳水占比高', severity: 'medium', advice: '主食掺1/3杂粮玉米面，喝粥别熬太烂，配足蔬菜和鸡蛋稳血糖。' }
    ],
    dietNotes: [
      '炸酱、腐乳、酱豆腐含盐量惊人，高血压老人换用葱姜蒜醋提味。',
      '气候干燥，早起先喝半杯温白开，稀释夜间浓缩的血液。'
    ],
    drugStorageAlert: '北方供暖季室内干燥闷热，勿将药箱紧贴暖气罩或飘窗暴晒；眼药水开封超4周及时弃用。',
    localScams: [
      '短视频“AI换脸北京三甲知名院士/主任”直播卖神药',
      '“限量版纪念币/字画收藏”高价回购养老骗局',
      '冒充医保局/公检法称“医保卡涉案需转入安全账户”'
    ]
  },
  urumqi: {
    id: 'urumqi',
    city: '乌鲁木齐',
    province: '新疆',
    zoneName: '西北干旱强紫外区',
    lat: 43.8256,
    lon: 87.6168,
    dialectStyle: '西北朴实暖语（真诚舒缓）',
    fallbackWeather: {
      tempC: -6,
      apparentTempC: -11,
      humidity: 26,
      windKmh: 13,
      uvIndex: 6.8,
      tempSwingC: 16,
      condition: '晴干昼夜温差大',
      aqiLabel: '良'
    },
    diseaseRisks: [
      { name: '昼夜温差15°C+诱发血压剧烈波动', trigger: '早穿棉袄午穿纱，血管反复舒缩', severity: 'high', advice: '采用“洋葱式穿衣法”随时增减，早晚各测一次血压，避免忽冷忽热引发头晕心悸。' },
      { name: '强紫外线加速老年白内障与眼底损伤', trigger: '高原/西北紫外线强烈', severity: 'medium', advice: '晴天外出务必佩戴合格防紫外线太阳镜和宽檐帽，减少强光直射眼睛。' },
      { name: '极度干燥致慢性支气管炎与干咳', trigger: '空气湿度长期低于30%', severity: 'medium', advice: '全天分次饮水，室内科学加湿，风沙天紧闭门窗减少外出。' }
    ],
    dietNotes: [
      '牛羊肉与奶茶（咸奶茶）搭配时注意控盐控油，每天保证一盘新鲜绿叶菜防便秘与血脂升高。',
      '独居地广就医路远，常备慢病药务必至少提前7天补货不断档。'
    ],
    drugStorageAlert: '极端温差环境下切勿将慢病药物遗留在无温控阳台或车内，防止冻结或过热失效。',
    localScams: [
      '号称“喝了就化血栓”的清血脂神茶/骆驼奶高价套路',
      '“特效明目眼贴”宣称不用手术治好白内障',
      '短信链接“高龄/社保补贴即将过期，点击填写银行卡领取”'
    ]
  }
};

export const WEATHER_SIMULATIONS = {
  cold_wave: {
    label: '极端模拟：寒潮骤降 -19°C',
    tempC: -19,
    apparentTempC: -27,
    humidity: 35,
    windKmh: 32,
    uvIndex: 1.4,
    tempSwingC: 17,
    condition: '寒潮暴雪预警',
    aqiLabel: '良'
  },
  humid_backflow: {
    label: '极端模拟：华南回南天 96%高湿',
    tempC: 24,
    apparentTempC: 27,
    humidity: 96,
    windKmh: 6,
    uvIndex: 3.1,
    tempSwingC: 4,
    condition: '严重回南天/地面渗水',
    aqiLabel: '优'
  },
  heatwave: {
    label: '极端模拟：39°C 高温热浪',
    tempC: 39,
    apparentTempC: 44,
    humidity: 72,
    windKmh: 9,
    uvIndex: 11.2,
    tempSwingC: 9,
    condition: '高温红色预警',
    aqiLabel: '良'
  },
  smog: {
    label: '极端模拟：干冷重度雾霾',
    tempC: -2,
    apparentTempC: -7,
    humidity: 24,
    windKmh: 5,
    uvIndex: 1.8,
    tempSwingC: 10,
    condition: '重度霾 AQI 265',
    aqiLabel: '重度污染'
  }
};

export function listRegions() {
  return Object.values(REGIONS).map((r) => ({
    id: r.id,
    city: r.city,
    province: r.province,
    zoneName: r.zoneName
  }));
}
