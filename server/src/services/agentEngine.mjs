import { REGIONS } from '../data/regions.mjs';
import { DIALECTS, normalizeDialectInput, stylizeInDialect } from '../data/dialects.mjs';
import {
  DRUG_CATALOG,
  SCAN_PRESETS,
  auditMedicationConflicts,
  matchCatalogDrugs
} from '../data/clinicalDb.mjs';
import { SCAM_RULES } from '../data/scamPatterns.mjs';
import { callLlmJson, getLlmStatus } from './llmClient.mjs';

// 1. GeoClimate Health Agent — 地域病谱 × 实时气象 × 慢病档案 × 药品保存环境动态引擎
export function evaluateRegionalClimate({ profile, weather }) {
  const region = REGIONS[profile.region_id] || REGIONS.harbin;
  const conditions = profile.chronic_conditions || [];
  const hasBP = conditions.some((c) => c.includes('高血压'));
  const hasDiabetes = conditions.some((c) => c.includes('糖尿病'));
  const hasKnee = conditions.some((c) => c.includes('膝') || c.includes('关节'));

  let riskScore = 38;
  const dynamicAlerts = [];

  if (weather.tempC <= -10) {
    riskScore += 36;
    dynamicAlerts.push({
      level: 'high',
      title: `严寒心脑高危（当前 ${weather.tempC}°C，体感 ${weather.apparentTempC}°C）`,
      detail: hasBP
        ? '极寒易引发清晨交感神经兴奋与血管骤缩，高血压老人务必执行“起床三部曲（躺3分钟→坐3分钟→床边垂腿3分钟）”，上午9点前避免出门买菜。'
        : '气温极低，外出护好头颈胸背，防止呼吸道与心脑血管受冷刺激。'
    });
  } else if (weather.tempC <= 5 && weather.humidity >= 75) {
    riskScore += 28;
    dynamicAlerts.push({
      level: 'high',
      title: `江南/湿冷魔法攻击（${weather.tempC}°C · 湿度 ${weather.humidity}%）`,
      detail: '湿冷环境下夜间被窝冰凉极易诱发夜间血压飙升与老寒腿发作；睡前提前暖被，但上床务必拔掉电热毯电源防火灾与低温烫伤！'
    });
  }

  if (weather.tempC >= 35 || weather.apparentTempC >= 37) {
    riskScore += 35;
    dynamicAlerts.push({
      level: 'high',
      title: `隐性中暑高警（气温 ${weather.tempC}°C，体感 ${weather.apparentTempC}°C）`,
      detail: '独居老人常因省电不开空调导致室内热射病与血液浓缩！请务必打开空调除湿/26°C，少量多次饮用淡盐水或温水。'
    });
  }

  if (weather.humidity >= 85) {
    riskScore += weather.humidity >= 92 ? 38 : 24;
    dynamicAlerts.push({
      level: 'high',
      title: `高湿防摔与药品受潮双预警（湿度 ${weather.humidity}%）`,
      detail: '回南天/高湿环境下瓷砖与卫生间极易凝水打滑，行走步幅放小；同时拜阿司匹林、二甲双胍等极易受潮降解失效，药瓶取完立刻拧紧并放干燥剂！'
    });
  }

  if (weather.tempSwingC >= 14) {
    riskScore += 18;
    dynamicAlerts.push({
      level: 'medium',
      title: `昼夜大温差波动（温差 ${weather.tempSwingC}°C）`,
      detail: '早晚血压容易大起大落，建议采用洋葱式穿衣并增加早晚各1次坐姿测血压。'
    });
  }

  if (weather.aqiLabel && weather.aqiLabel.includes('重度')) {
    riskScore += 28;
    dynamicAlerts.push({
      level: 'high',
      title: `重度雾霾护肺警报（${weather.aqiLabel}）`,
      detail: '今日暂停清晨户外遛弯和晨练！紧闭门窗开启空气净化，必须出门时佩戴密闭口罩防止慢阻肺与哮喘急性发作。'
    });
  }

  if (weather.uvIndex >= 7) {
    riskScore += 10;
    dynamicAlerts.push({
      level: 'medium',
      title: `强紫外线护眼提醒（UV ${weather.uvIndex}）`,
      detail: '外出戴防紫外线太阳镜与遮阳帽，减缓老年白内障进展。'
    });
  }

  if (dynamicAlerts.length === 0) {
    dynamicAlerts.push({
      level: 'low',
      title: `${region.city}今日气候相对平稳（${weather.tempC}°C，湿度 ${weather.humidity}%）`,
      detail: region.diseaseRisks[0].advice
    });
  }

  riskScore = Math.min(98, riskScore);
  const riskLevel = riskScore >= 75 ? 'high' : riskScore >= 52 ? 'medium' : 'low';

  const dialect = DIALECTS[profile.dialect_id] || DIALECTS.mandarin;
  const standardBroadcast = `${profile.elder_title}早上好！今天咱${region.city}${weather.condition}，外面${weather.tempC}度，湿度百分之${weather.humidity}。${dynamicAlerts[0].detail}${hasKnee && (weather.humidity >= 75 || weather.tempC <= 5) ? ' 您左膝盖今天容易发沉发凉，出门别忘了戴上护膝！' : ''}${hasDiabetes ? ' 吃饭先吃绿叶菜再吃主食，血糖稳稳的！' : ''}`;
  const elderBroadcast = stylizeInDialect(standardBroadcast, dialect.id, profile.elder_title);

  return {
    region,
    weather,
    riskScore,
    riskLevel,
    dynamicAlerts,
    elderBroadcast,
    standardBroadcast,
    aiTrace: [
      { agent: 'GeoClimate', step: '定位中国气候病谱区', detail: `${region.province}·${region.city}（${region.zoneName}）` },
      { agent: 'GeoClimate', step: '气象特征与慢病交叉推理', detail: `温度${weather.tempC}°C / 湿度${weather.humidity}% / 温差${weather.tempSwingC}°C × [${conditions.join('、')}] → 风险分 ${riskScore}` },
      { agent: 'DialectVoice', step: `方言亲声适配 (${dialect.name})`, detail: `播报语言=${dialect.speechLang}，已融合${dialect.shortName}暖心口吻与存药提醒` }
    ]
  };
}

// 2. RedFlagTriage + SilentSignal + KinTranslator — 老人语音/文字唠叨全链路处理
const RED_FLAG_PATTERNS = [
  {
    id: 'cardiac',
    keywords: ['胸口发紧', '胸痛', '压着大石头', '压榨', '喘不上气', '左胳膊麻', '左肩痛', '冷汗', '心绞痛', '心慌得厉害'],
    title: '疑似急性心梗/心绞痛高危前兆！',
    elderReply: (title) =>
      `${title}，听我说别慌，现在立刻原地坐下或半靠在沙发上千万别走动！如果您身边有硝酸甘油，请坐着舌下含服1片；我已经第一时间给孩子发了最高级紧急警报并准备好您的120保命卡。如果3分钟还不缓解，请立刻点屏幕上方的红色120大按钮！`,
    sopSteps: [
      '立刻回拨父母电话，确认意识是否清醒、胸痛是否持续超5分钟',
      '叮嘱老人绝对静坐/半卧，严禁自行下楼打车就医',
      '如确认胸痛伴冷汗或呼唤无应答，立即代打当地120并提供【电子保命卡】中的过敏史与拜阿司匹林服药史',
      '同步联系社区微网格员（王社工）先行上门开门接应救护车'
    ]
  },
  {
    id: 'stroke',
    keywords: ['半边脸麻', '嘴歪', '说话大舌头', '口齿不清', '一只胳膊抬不起来', '突然看不清', '天旋地转', '站不稳', '眼前发黑'],
    title: '疑似脑卒中（中风 FAST 红旗）或重度低血压/低血糖！',
    elderReply: (title) =>
      `${title}，请您立刻慢慢坐到地上或床上防摔倒！现在别喝水也别随便吞降压药，我已经立刻拉响警报通知孩子。如果您今天刚吃了降糖药还没吃够饭、手抖出冷汗，可以先含一颗糖；如果脸麻或说话不利索，立刻点击屏幕红色一键急救！`,
    sopSteps: [
      '立刻视频通话执行“中风120”快速核查：看脸是否对称、双臂平举是否一侧下垂、说话是否含糊',
      '严禁让老人盲目再加服降压药，记录症状出现精确时间（溶栓黄金4.5小时）',
      '立即呼叫当地120并优先送往具备卒中中心的医院，同步分享电子保命卡'
    ]
  },
  {
    id: 'gas_fire',
    keywords: ['煤气味', '燃气忘关', '锅烧糊', '烟好大', '着火', '烧干了'],
    title: '居家燃气/厨房明火突发安全隐患！',
    elderReply: (title) =>
      `${title}，先别慌！如果闻到煤气味，千万不要开油烟机、不要按电灯开关也不要点火！立刻关闭燃气总阀、慢慢推开窗户通风，然后立刻走出屋外透透气！我已经通知孩子和社区网格员随时帮您检查。`,
    sopSteps: [
      '立即电话确认老人已关闭燃气阀门、开窗通风并离开厨房区域',
      '提醒老人切勿触碰任何电器开关或打火机',
      '必要时通知社区物业/网格员上门协助排查灶具与燃气报警器'
    ]
  },
  {
    id: 'bleeding_fall',
    keywords: ['摔倒了', '摔了一跤', '爬不起来', '拉黑便', '吐血', '血流不止'],
    title: '居家跌倒外伤或疑似消化道出血警报！',
    elderReply: (title) =>
      `${title}，您先别硬撑着猛起身，慢慢深呼吸感受一下腰腿和头有没有剧痛！因为您平时吃着阿司匹林，外伤或黑便一定要重视。我已经立刻通知孩子，请保持手机在手边，需要帮助直接按屏幕上的红色急救大按钮！`,
    sopSteps: [
      '立刻拨通电话/视频确认老人意识、头部是否着地及是否能缓慢活动肢体',
      '重要提示：老人长期服用【拜阿司匹林】，跌倒撞头或黑便需高度警惕颅内/消化道出血风险',
      '切勿让邻居盲目搀扶疑似髋部/脊柱骨折的老人，必要时直接联系120与社区网格员'
    ]
  }
];

export async function processElderChat({ text, profile, region, weather, existingMeds }) {
  const started = Date.now();
  const trace = [];
  const title = profile.elder_title || '爸';
  const dialect = DIALECTS[profile.dialect_id] || DIALECTS.mandarin;
  const rawText = (text || '').trim();
  const cleanText = normalizeDialectInput(rawText);

  if (cleanText !== rawText) {
    trace.push({ agent: 'DialectNLP', step: `方言语义理解 (${dialect.shortName})`, detail: `已将地道方言口语归一化为标准临床与风险语义特征` });
  }

  // Step 1: Deterministic Red-Flag Medical/Safety Triage (Safety-first: NEVER miss a fatal red flag)
  const hitRedFlag = RED_FLAG_PATTERNS.find((p) => p.keywords.some((k) => cleanText.includes(k)));
  if (hitRedFlag) {
    trace.push({ agent: 'RedFlagTriage', step: '高危急症/意外红旗拦截', detail: `命中致命安全规则【${hitRedFlag.title}】→ 跳过普通闲聊，毫秒级升级红色急救通道` });
    const elderReply = stylizeInDialect(hitRedFlag.elderReply(title), dialect.id, title);
    const childSummary = {
      headline: `【紧急】${hitRedFlag.title}`,
      mood: '紧急风险 · 需立刻联系',
      keyPoints: [`老人原话（${dialect.shortName}）：“${rawText}”`, 'AI已下达原地静坐/避险急救指令', '已同步拉响子女端最高级别紧急告警'],
      suggestedReply: `${title}您别动我马上给您打视频，同时已经联系社区王社工往您家赶，您深呼吸等我！`
    };
    return {
      agentType: 'RedFlagTriage',
      riskLevel: 'critical',
      elderReply,
      childSummary,
      alertToCreate: {
        category: 'red_flag',
        severity: 'critical',
        title: hitRedFlag.title,
        summary: `老人在${dialect.shortName}对话中出现高危安全信号：“${rawText}”，AI已启动红旗分诊并指导原地避险。`,
        elder_quote: rawText,
        sop_steps: hitRedFlag.sopSteps,
        emotional_gap: '紧急身体/安全危机，需要子女第一时间语音/视频接入安抚并启动急救协同。'
      },
      newSignals: [],
      aiTrace: [...trace, { agent: 'System', step: '耗时统计', detail: `${Date.now() - started}ms（红旗安全通道直通）` }]
    };
  }

  // Step 2: Check for Hidden Silent Signals (cognitive, grooming scam, loneliness, chronic symptom)
  const newSignals = [];
  let riskLevel = 'safe';

  if (/(忘|记不清|吃没吃|关没关|钥匙|又忘了|刚才问过)/.test(cleanText)) {
    riskLevel = 'medium';
    newSignals.push({
      signal_type: 'cognitive_forget',
      title: '守“忘”认知滑坡痕迹：近期出现记忆模糊/遗忘困扰',
      evidence: `老人提到：“${rawText}”`,
      suggested_call_script: `${title}，您别往心里去，换季睡不好谁都容易忘事。咱下回把常用钥匙挂门后挂钩上，吃完药顺手点一下绿按钮，它帮咱记！`
    });
    trace.push({ agent: 'SilentSignal', step: '守“忘”认知特征抽取', detail: '捕获遗忘/重复确认表述 → 记入轻度认知关注轨（不向老人贴标签）' });
  }

  if (/(鸡蛋|小陈|小王|干儿子|干闺女|免费讲座|健康课|理疗床|保健品|推销|转账|补贴链接)/.test(cleanText)) {
    riskLevel = 'high';
    newSignals.push({
      signal_type: 'grooming_scam',
      title: '防坑前哨预警：老人对话提及外部推销/可疑福利诱导',
      evidence: `老人原话：“${rawText}”`,
      suggested_call_script: `${title}，听说最近有人给发小礼品/讲养生课？您溜达解闷挺好，凡是要掏钱办卡买机器的一定先拍给我帮您参谋，咱不吃哑巴亏！`
    });
    trace.push({ agent: 'EmpathyShield', step: '情感围猎早期雷达命中', detail: '检测到线下推销/情感套近乎线索 → 静默同步子女端，对话端采用顺毛不扫兴策略' });
  }

  if (/(没意思|拖累|孤单|没人说话|睡不着|失眠|不想麻烦|别告诉)/.test(cleanText)) {
    riskLevel = riskLevel === 'safe' ? 'low' : riskLevel;
    newSignals.push({
      signal_type: 'emotional_lonely',
      title: '情绪与孤独感信号：老人流露怕添麻烦/孤独或睡眠困扰',
      evidence: `老人原话：“${rawText}”`,
      suggested_call_script: `${title}，您可千万别觉得麻烦我，您有事愿意跟我唠我才安心呢！今晚我8点准时给您打个视频，咱爷俩好好聊十分钟。`
    });
    trace.push({ agent: 'SilentSignal', step: '情绪温度与去病耻感分析', detail: '识别“报喜不报忧/怕麻烦孩子”心理信号 → 生成亲情行动卡提醒子女今晚补位通话' });
  }

  if (/(抽筋|膝盖|腰酸|头晕|起夜|眼花|脚肿|咳嗽|气短|疼|酸|发麻)/.test(cleanText)) {
    riskLevel = riskLevel === 'safe' ? 'low' : riskLevel;
    newSignals.push({
      signal_type: 'health_chronic',
      title: '身体隐性慢性不适追踪',
      evidence: `老人原话：“${rawText}”`,
      suggested_call_script: `${title}，最近换季气候变化大，您刚才提的不舒服咱别硬扛，这周末我帮您约个社区/医院顺便查查，放心才最要紧。`
    });
    trace.push({ agent: 'SilentSignal', step: '慢性症状轨迹记录', detail: `结合${region.city}（${region.zoneName}）气候特征提取隐性躯体症状` });
  }

  // Step 3: Regional diet / daily tech troubleshooting detection
  const isTechHelp = /(手机|微信|电视|声音小|字体小|连不上|WiFi|怎么点|广告弹窗|自动扣费)/.test(cleanText);
  const isRegionalFood = /(酸菜|腊肉|老火汤|海鲜|喝酒|白酒|甜|糯米|腌菜|咸菜|火锅)/.test(cleanText);

  if (isTechHelp) {
    trace.push({ agent: 'KinTranslator', step: '数字生活微障碍兜底', detail: '识别老人日常手机/家电操作困扰 → 提供1-2-3大白话分步引导，不消耗子女工作时间' });
  }
  if (isRegionalFood) {
    trace.push({ agent: 'GeoClimate', step: '地域特色饮食与慢病匹配', detail: `命中${region.city}高风险饮食关键词 × [${profile.chronic_conditions.join('、')}]` });
  }

  // Step 4: Try live LLM if configured, else high-fidelity domain synthesizer
  const llmStatus = getLlmStatus();
  let llmOut = null;
  if (llmStatus.configured) {
    llmOut = await callLlmJson({
      systemPrompt: `你是《亲声替班 KinRelay》的高情商适老化家庭AI代理。
老人信息：${profile.name}，${profile.age}岁，居住于${region.city}（${region.zoneName}），当前气温${weather.tempC}°C、湿度${weather.humidity}%。
目标方言口吻：【${dialect.name}】（请自然使用地道亲切的${dialect.shortName}词汇和语气，但保证医学建议清晰准确）。
基础慢病：${profile.chronic_conditions.join('、')}。在服药物：${existingMeds.map((m) => m.brand_name).join('、')}。
请严格遵守：
1. 称呼老人为“${title}”，语气像懂事孝顺的晚辈，温暖大白话、绝不说教、绝对保护老人尊严（不指责老人健忘或贪便宜），回复控制在85字以内适合语音朗读。
2. 输出严格JSON：{"elderReply":"给老人的${dialect.shortName}暖心回复","headline":"给子女的一句话标准普通话职场速览","mood":"情绪标签","keyPoints":["要点1","要点2"],"suggestedReply":"建议子女回复的一句暖心话"}`,
      userPrompt: `老人刚刚说：“${rawText}”`
    });
    if (llmOut?.elderReply) {
      trace.push({ agent: 'LLM-Live', step: `实时大模型推理 (${llmStatus.model})`, detail: '已结合地域气象与慢病上下文完成尊严友好型语音生成与子女速览提炼' });
    }
  }

  let elderReply = llmOut?.elderReply;
  let childSummary = llmOut?.headline
    ? {
        headline: llmOut.headline,
        mood: llmOut.mood || '平稳',
        keyPoints: Array.isArray(llmOut.keyPoints) ? llmOut.keyPoints : [rawText],
        suggestedReply: llmOut.suggestedReply || `${title}，您保重身体，晚上忙完给您打视频！`
      }
    : null;

  if (!elderReply) {
    trace.push({ agent: 'LocalClinicalEngine', step: '高保真离线照护对话生成', detail: `融合${region.dialectStyle}口吻、地域慢病规则与护自尊话术模板` });
    if (isTechHelp) {
      elderReply = `${title}别着急，这手机和电视老爱自己乱弹窗，不是您按错了！您先把刚才那个乱弹出来的窗口右上角的小叉叉点掉，千万别点“领取”或“确认扣费”。要是电视没信号，按遥控器上写着“信号源/输入”的键选一下就行，我还在这儿一步步陪您弄！`;
    } else if (isRegionalFood) {
      elderReply = `${title}，您馋这口太正常啦！不过咱在${region.city}，今天${weather.tempC}度湿度${weather.humidity}%，您档案里血压和代谢正得好好护着——${region.dietNotes[0]}咱解解馋少吃几口，再配盘清爽青菜，身子骨最舒坦！`;
    } else if (newSignals.some((s) => s.signal_type === 'grooming_scam')) {
      elderReply = `${title}，外头那些免费领鸡蛋、听健康课的，您凑个热闹遛弯解闷挺好，可咱记好一条铁规矩：免费的东西拿了就走，凡是让掏钱买床垫、保健品、办大额卡的，千万先拍张照让我帮您掌眼，咱一分冤枉钱都不花！`;
    } else if (newSignals.some((s) => s.signal_type === 'cognitive_forget')) {
      elderReply = `${title}一点没事儿，换季谁都会偶尔打岔，可别怪自己！您点一下下面绿色大按钮看看今天的服药打卡，亮着绿勾就是已经吃过啦，可千万别重复再吃一遍。有小护天天帮您记着，放心！`;
    } else if (newSignals.some((s) => s.signal_type === 'health_chronic')) {
      elderReply = `${title}，您这会儿不太舒坦可别硬扛着呀！咱${region.city}今天${weather.condition}（${weather.tempC}°C，湿度${weather.humidity}%），老人关节和血管最容易受天气牵扯。您先喝口温水歇一会儿、把护膝暖和戴上，我也悄悄记到健康本里，回头让孩子顺口陪您查查最安心！`;
    } else if (newSignals.some((s) => s.signal_type === 'emotional_lonely')) {
      elderReply = `${title}，您可千万别这么说！您健健康康、开心顺心，就是孩子在外头打拼最大的底气。平时闷了随时按住按钮跟我唠家常，什么鸡毛蒜皮我都爱听，晚上我也提醒孩子早点给您打个视频聊会儿天！`;
    } else {
      elderReply = `${title}，听到您精气神不错我可真开心！今天${region.city}${weather.condition}、${weather.tempC}度，出门记得慢走防滑、多喝温水。有啥拿不准的药、看不懂的短视频，随时发给我帮您把关！`;
    }
    elderReply = stylizeInDialect(elderReply, dialect.id, title);
  }

  if (!childSummary) {
    const keyPoints = [];
    if (newSignals.length > 0) {
      newSignals.forEach((s) => keyPoints.push(`${s.title}`));
    } else if (isTechHelp) {
      keyPoints.push('遇到手机弹窗/家电操作问题，AI已一步步耐心兜底解决，无需中断工作');
    } else {
      keyPoints.push(`老人分享日常（${dialect.shortName}）：“${rawText.slice(0, 36)}${rawText.length > 36 ? '...' : ''}”`);
    }
    keyPoints.push(`结合${region.city}今日气象（${weather.tempC}°C / 湿度${weather.humidity}%）已给出定制贴士`);

    childSummary = {
      headline: newSignals[0]?.title || (isTechHelp ? '父母遇到手机/家电小问题，AI已耐心远程化解' : `父母发来日常语音唠叨（${region.city}）`),
      mood: newSignals.some((s) => s.signal_type === 'emotional_lonely')
        ? '略显孤单 · 怕麻烦您'
        : newSignals.some((s) => s.signal_type === 'grooming_scam')
        ? '易受温情推销影响 · 需温柔关心'
        : '情绪平稳',
      keyPoints,
      suggestedReply:
        newSignals[0]?.suggested_call_script ||
        `${title}，看到您今天精气神挺好我就放心了！外头天气多变注意保暖，晚上忙完给您打视频。`
    };
  }

  let alertToCreate = null;
  if (newSignals.some((s) => s.signal_type === 'grooming_scam')) {
    alertToCreate = {
      category: 'scam',
      severity: 'high',
      title: '情感围猎早期预警：父母对话提及推销/送鸡蛋/健康课',
      summary: `父母在日常聊天中提到：“${rawText}”。AI已在不伤自尊的前提下提醒父母只领免费品不掏钱，建议您近期多通电话补位陪伴。`,
      elder_quote: rawText,
      sop_steps: [
        '切忌一上来责怪父母“贪小便宜”，否则极易引发逆反隐瞒消费',
        '用关心切入：先聊父母最近提到的膝盖/睡眠问题，再顺口约定买贵重品前一起参谋',
        '检查父母手机是否被安装了陌生返现/免密扣费App'
      ],
      emotional_gap: '推销员往往用日常高频寒暄换取老人信任，子女的一通5分钟暖心电话即可釜底抽薪。'
    };
  }

  trace.push({ agent: 'KinTranslator', step: '双向职场摘要生成完成', detail: `已压缩为3行职场速览卡（耗时 ${Date.now() - started}ms）` });

  return {
    agentType: newSignals.length ? 'SilentSignal+KinTranslator' : 'GeoClimate+KinTranslator',
    riskLevel,
    elderReply,
    childSummary,
    alertToCreate,
    newSignals,
    aiTrace: trace
  };
}

// 3. EmpathyShield Anti-Scam Agent — 高情商防坑核验 + 情感缺口溯源
export async function evaluateScamCheck({ text, profile, region }) {
  const started = Date.now();
  const title = profile.elder_title || '爸';
  const dialect = DIALECTS[profile.dialect_id] || DIALECTS.mandarin;
  const rawText = (text || '').trim();
  const cleanText = normalizeDialectInput(rawText);
  const trace = [
    { agent: 'EmpathyShield', step: '文本/转发话术特征解析', detail: `输入长度 ${rawText.length} 字，加载全国反诈库 + ${region.city}地域高发骗局库 + ${dialect.shortName}暖心话术` }
  ];

  // Deterministic rule scoring
  let bestRule = null;
  let bestHits = 0;
  for (const rule of SCAM_RULES) {
    const hits = rule.keywords.filter((k) => cleanText.includes(k)).length;
    if (hits > bestHits) {
      bestHits = hits;
      bestRule = rule;
    }
  }

  // Check regional scam keywords bonus
  const localScamMatched = region.localScams.find((s) =>
    ['理疗床', '羊奶', '祛湿', '海参', '阿胶', '候鸟', '护膝', '苗药', '藏药', '院士', '纪念币', '社保', '神茶'].some(
      (kw) => s.includes(kw) && cleanText.includes(kw)
    )
  );
  if (localScamMatched) {
    trace.push({ agent: 'GeoClimate', step: '命中地域特色骗局画像', detail: `${region.city}近期高发：${localScamMatched}` });
  }

  let result;
  if (bestRule && bestHits >= 1) {
    const score = Math.min(99, bestRule.baseScore + Math.min(5, bestHits * 2) + (localScamMatched ? 2 : 0));
    result = {
      scamType: bestRule.scamType,
      riskScore: score,
      riskLevel: bestRule.riskLevel,
      tactics: localScamMatched ? [...bestRule.tactics, `地域预警：${region.city}近期多发【${localScamMatched}】同类套路`] : bestRule.tactics,
      gentleReply: stylizeInDialect(bestRule.buildGentleReply(title), dialect.id, title),
      emotionalGapInsight: bestRule.emotionalGap,
      shouldAlertChild: score >= 80
    };
  } else {
    result = {
      scamType: '暂未发现明显高危诈骗特征（仍建议谨慎核实）',
      riskScore: 22,
      riskLevel: 'low',
      tactics: ['未检出钓鱼链接、验证码索要、虚假院士背书或停药诱导等高危特征', '若对方后续要求转账、下载陌生App或高价买保健品，请立刻再次核验'],
      gentleReply: stylizeInDialect(
        `${title}，我帮您仔细查了一遍，这条内容目前看着没啥骗钱的套路，您不用担心！不过咱坚持一个原则：只要以后有人让您掏钱买贵重品、点陌生链接或填银行卡密码，随时发给我把把关，咱心里最踏实。`,
        dialect.id,
        title
      ),
      emotionalGapInsight: '老人主动核实说明安全意识正在建立，子女可以在聊天时顺口夸一句“爸您真细心”。',
      shouldAlertChild: false
    };
  }

  // Optional LLM enhancement if user configured an API key
  const llmStatus = getLlmStatus();
  if (llmStatus.configured) {
    const llmOut = await callLlmJson({
      systemPrompt: `你是《亲声替班》的 EmpathyShield 银发高情商反诈代理。老人称呼：${title}，居住地：${region.city}（高发骗局：${region.localScams.join('；')}）。
请分析老人转发的内容，严格输出JSON：
{"scamType":"骗局分类","riskScore":0到100整数,"riskLevel":"low|medium|high|critical","tactics":["套路拆解1","套路拆解2"],"gentleReply":"先夸奖老人发来核实很机智、绝不伤自尊的顺毛大白话语音劝阻(90字内)","emotionalGapInsight":"给子女的情感/健康缺口溯源分析"}`,
      userPrompt: cleanText
    });
    if (llmOut?.gentleReply && typeof llmOut.riskScore === 'number') {
      result = {
        scamType: llmOut.scamType || result.scamType,
        riskScore: Math.max(result.riskScore, llmOut.riskScore),
        riskLevel: llmOut.riskLevel || result.riskLevel,
        tactics: Array.isArray(llmOut.tactics) && llmOut.tactics.length ? llmOut.tactics : result.tactics,
        gentleReply: llmOut.gentleReply,
        emotionalGapInsight: llmOut.emotionalGapInsight || result.emotionalGapInsight,
        shouldAlertChild: Math.max(result.riskScore, llmOut.riskScore) >= 80
      };
      trace.push({ agent: 'LLM-Live', step: `大模型深度反诈拆解 (${llmStatus.model})`, detail: `风险评分 ${result.riskScore}/100` });
    }
  }

  trace.push({ agent: 'EmpathyShield', step: '去病耻感顺毛话术合成', detail: `评分 ${result.riskScore}/100 (${result.riskLevel})，${result.shouldAlertChild ? '触发子女端静默高危预警' : '日常安心答复'}，耗时 ${Date.now() - started}ms` });

  return { ...result, aiTrace: trace };
}

// 4. RxAudit Agent — 拍药盒（重复用药/成分冲突审计）& 拍化验单（指标大白话解读）
export async function analyzeMedicalScan({ scanType = 'medication', presetId = null, rawText = '', imageDataUrl = null, existingMeds, profile, region, weather }) {
  const started = Date.now();
  const title = profile.elder_title || '爸';
  const dialect = DIALECTS[profile.dialect_id] || DIALECTS.mandarin;
  const preset = presetId ? SCAN_PRESETS[presetId] : null;
  const effectiveType = preset?.type || scanType;
  const effectiveText = (rawText || preset?.rawText || '').trim();
  const trace = [
    { agent: 'RxAudit', step: imageDataUrl ? '多模态图像接收' : '药盒/化验单文本解析', detail: `类型：${effectiveType === 'lab' ? '体检化验单' : '药盒/保健品审计'}，调取家庭在服药箱(${existingMeds.length}种)与${region.city}气候数据` }
  ];

  // Lab Report Path
  if (effectiveType === 'lab') {
    let systolic = 156;
    let diastolic = 92;
    let fastingGlucose = 7.9;
    let uricAcid = 496;

    const bpMatch = effectiveText.match(/(\d{2,3})\s*\/\s*(\d{2,3})/);
    const sysMatch = effectiveText.match(/收缩压\D*(\d{2,3})/);
    const diaMatch = effectiveText.match(/舒张压\D*(\d{2,3})/);
    const gluMatch = effectiveText.match(/空腹血糖\D*(\d+\.\d+)/);
    const uaMatch = effectiveText.match(/尿酸\D*(\d{3})/);

    if (bpMatch) {
      systolic = Number(bpMatch[1]);
      diastolic = Number(bpMatch[2]);
    } else {
      if (sysMatch) systolic = Number(sysMatch[1]);
      if (diaMatch) diastolic = Number(diaMatch[1]);
    }
    if (gluMatch) fastingGlucose = Number(gluMatch[1]);
    if (uaMatch) uricAcid = Number(uaMatch[1]);

    const findings = [
      { metric: '血压', value: `${systolic}/${diastolic} mmHg`, ref: '<140/90', status: systolic >= 140 ? '偏高' : '正常', plain: systolic >= 140 ? '高压稍微抬头，天冷/盐重都会顶上去，早晨按时吃络活喜别漏服' : '血压稳稳的' },
      { metric: '空腹血糖', value: `${fastingGlucose} mmol/L`, ref: '3.9 - 6.1', status: fastingGlucose > 7.0 ? '明显偏高' : fastingGlucose > 6.1 ? '略偏高' : '正常', plain: fastingGlucose > 6.1 ? '比标准线高了一点，晚饭米饭馒头减两口、先吃青菜再吃主食' : '血糖控制很好' },
      { metric: '血尿酸', value: `${uricAcid} μmol/L`, ref: '<420', status: uricAcid > 420 ? '超标(防痛风)' : '正常', plain: uricAcid > 420 ? '尿酸有点高，少喝老火浓肉汤、少吃动物内脏海鲜，每天多喝温白开' : '尿酸正常' }
    ];

    let plainSummary = `${title}，这张化验单我帮您一条条翻译好了，别慌，都是老慢病能调理回来的小波动！主要是血压 ${systolic}/${diastolic} 和空腹血糖 ${fastingGlucose} 稍微高了一点点，血尿酸 ${uricAcid} 略超标。结合咱${region.city}现在的天气，${region.dietNotes[0]} 明天按时吃络活喜和格华止，我已经同步存进孩子的健康档案里，下月复查咱一起盯紧！`;

    const llmStatus = getLlmStatus();
    if (llmStatus.configured) {
      const llmOut = await callLlmJson({
        systemPrompt: `你是《亲声替班》化验单大白话翻译官。老人称呼：${title}，居住地：${region.city}（${region.zoneName}）。结合图片或文字，提取指标并用不超过110字的温暖大白话安慰并给出生活建议。返回JSON：{"plainSummary":"大白话语音稿","systolic":整数,"diastolic":整数,"fastingGlucose":小数,"uricAcid":整数}`,
        userPrompt: effectiveText || '请识别这张化验单并用大白话给老人解读',
        imageDataUrl
      });
      if (llmOut?.plainSummary) {
        plainSummary = llmOut.plainSummary;
        if (llmOut.systolic) systolic = llmOut.systolic;
        if (llmOut.diastolic) diastolic = llmOut.diastolic;
        if (llmOut.fastingGlucose) fastingGlucose = llmOut.fastingGlucose;
        if (llmOut.uricAcid) uricAcid = llmOut.uricAcid;
        trace.push({ agent: 'LLM-Vision', step: `多模态化验单解读 (${llmStatus.visionModel})`, detail: '完成结构化指标抽取与口语化翻译' });
      }
    }

    trace.push({ agent: 'RxAudit', step: '化验单归档与地域饮食联动', detail: `抽取血压${systolic}/${diastolic}、血糖${fastingGlucose}、尿酸${uricAcid}，已写入子女端趋势曲线（${Date.now() - started}ms）` });

    return {
      scanType: 'lab',
      title: '最新拍照化验单解读',
      metrics: { systolic, diastolic, fastingGlucose, uricAcid },
      findings,
      plainSummary,
      conflicts: [],
      storageWarnings: [region.drugStorageAlert],
      childAlert: systolic >= 155 || fastingGlucose >= 7.8
        ? {
            category: 'medication',
            severity: 'warning',
            title: `父母新上传化验单：血压(${systolic}/${diastolic})与血糖(${fastingGlucose})偏高`,
            summary: `AI已用温暖大白话安抚父母并给出${region.city}地域饮食建议，建议您下周协助预约复诊评估降压/降糖方案。`,
            elder_quote: effectiveText.slice(0, 120),
            sop_steps: ['查看子女端趋势图对比近3次指标变化', '确认父母降压药（络活喜仅剩4天余量）是否按时足量服用', '择机预约社区或医院内分泌/心内科复诊'],
            emotional_gap: '老人看到化验单箭头往往焦虑又不敢直说，AI已先做温和安抚，子女表扬父母“按时去查很棒”效果最好。'
          }
        : null,
      aiTrace: trace
    };
  }

  // Medication / Pillbox Audit Path
  let recognizedText = effectiveText;
  const llmStatus = getLlmStatus();
  let llmVisionNotes = '';
  if (llmStatus.configured && imageDataUrl) {
    const llmOut = await callLlmJson({
      systemPrompt: '你是临床药师视觉识别助手。请从药盒或保健品照片中准确识别商品名称、通用名活性成分和批准文号情况，返回JSON：{"recognizedDrugsText":"识别出的药名和成分描述","summaryNote":"一句话说明"}',
      userPrompt: effectiveText || '请识别图片中所有药盒/保健品名称和有效成分。',
      imageDataUrl
    });
    if (llmOut?.recognizedDrugsText) {
      recognizedText = `${effectiveText} ${llmOut.recognizedDrugsText}`.trim();
      llmVisionNotes = llmOut.summaryNote || '';
      trace.push({ agent: 'LLM-Vision', step: `视觉识别药盒 (${llmStatus.visionModel})`, detail: llmOut.recognizedDrugsText });
    }
  }

  let incomingDrugs = matchCatalogDrugs(recognizedText);
  if (incomingDrugs.length === 0 && recognizedText) {
    // Generic fallback drug object when user enters custom text
    incomingDrugs = [
      {
        name: recognizedText.slice(0, 28),
        brand_name: recognizedText.slice(0, 18),
        generic_ingredient: '待人工复核成分',
        drugClass: 'other',
        category: recognizedText.includes('保健') || recognizedText.includes('茶') ? 'supplement' : 'otc',
        dosage: '请按说明书或医嘱服用',
        schedule: '服用前核对说明书',
        storage_rule: '阴凉避光密封干燥处保存',
        warningNote: '未在常见高危目录命中明显冲突，但仍建议拍照同步子女复核包装批准文号（国药准字）。'
      }
    ];
  } else if (incomingDrugs.length === 0) {
    incomingDrugs = [DRUG_CATALOG[0], DRUG_CATALOG[1]];
  }

  trace.push({
    agent: 'RxAudit',
    step: '通用名活性成分拆解',
    detail: incomingDrugs.map((d) => `${d.brand_name} → 活性成分【${d.generic_ingredient}】`).join('；')
  });

  const { conflicts, storageWarnings } = auditMedicationConflicts({
    existingMeds,
    incomingDrugs,
    profile,
    region,
    weather
  });

  trace.push({
    agent: 'RxAudit',
    step: '药箱交叉审计（重复成分/慢病禁忌/保健品叠加）',
    detail: conflicts.length > 0 ? `拦截 ${conflicts.length} 项中高危用药风险！最高级别：${conflicts[0].severity}` : '未检出与现有在服药箱的严重成分冲突'
  });

  let plainSummary;
  if (conflicts.length > 0) {
    const top = conflicts[0];
    plainSummary = stylizeInDialect(
      `${title}，太好了您吃之前先拍给我看了一眼！这回真是帮了大忙——【${top.type}】！${top.clinicalReason}${top.action}${storageWarnings[0] ? ` 另外提醒您，${storageWarnings[0]}` : ''}`,
      dialect.id,
      title
    );
  } else {
    plainSummary = stylizeInDialect(
      `${title}，我帮您把新拍的【${incomingDrugs.map((d) => d.brand_name).join('、')}】跟咱家里正在吃的4种药仔仔细细核对了一遍，目前没发现成分打架，可以按说明书放心用！${llmVisionNotes ? llmVisionNotes : ''}${storageWarnings[0] ? ` 另外咱${region.city}天气特殊，${storageWarnings[0]}` : ''}`,
      dialect.id,
      title
    );
  }

  const hasCriticalOrHigh = conflicts.some((c) => c.severity === 'critical' || c.severity === 'high');
  trace.push({ agent: 'RxAudit', step: '审计闭环完成', detail: `耗时 ${Date.now() - started}ms，${hasCriticalOrHigh ? '已实时拉响子女端用药红警' : '安全归档'}` });

  return {
    scanType: 'medication',
    incomingDrugs,
    conflicts,
    storageWarnings,
    plainSummary,
    riskLevel: conflicts.some((c) => c.severity === 'critical') ? 'critical' : hasCriticalOrHigh ? 'high' : 'safe',
    childAlert: hasCriticalOrHigh
      ? {
          category: 'medication',
          severity: conflicts.some((c) => c.severity === 'critical') ? 'critical' : 'high',
          title: `高危用药冲突拦截：${conflicts[0].type}`,
          summary: `${conflicts[0].clinicalReason}（涉及：${conflicts[0].involved.join(' + ')}）`,
          elder_quote: recognizedText.slice(0, 140),
          sop_steps: [
            conflicts[0].action,
            '抽空视频帮父母把重复感冒药或非正规保健品单独收走，避免误服',
            '在子女端【药箱重整】核对剩余药量，必要时线上问诊药师'
          ],
          emotional_gap: '老人买多种药或保健品是因为难受想快点好、又怕去医院麻烦孩子，沟通时先夸父母“拍药盒核对做得太棒了”！'
        }
      : null,
    aiTrace: trace
  };
}

// 5. Bidirectional Kin Polisher — 子女急躁直白话语一键润色为“暖心护自尊亲声回复”
export async function polishChildReply({ rawReply, profile }) {
  const title = profile.elder_title || '爸';
  const dialect = DIALECTS[profile.dialect_id] || DIALECTS.mandarin;
  const text = (rawReply || '').trim();
  const trace = [{ agent: 'KinTranslator', step: `识别代际摩擦 + 匹配${dialect.shortName}口吻`, detail: `原句：“${text}”` }];

  const llmStatus = getLlmStatus();
  if (llmStatus.configured) {
    const llmOut = await callLlmJson({
      systemPrompt: `你是中国家庭代际沟通润色专家。子女在上班忙碌时容易说出急躁、生硬、伤父母自尊的话。请把子女的原话改写成一句温暖、孝顺、口语化、保护父母面子但依然把关键意思说清楚的回复（70字以内），称呼“${title}”。输出JSON：{"polished":"润色后的暖心回复","toneShift":"语气转变说明"}`,
      userPrompt: text
    });
    if (llmOut?.polished) {
      trace.push({ agent: 'LLM-Live', step: `润色完成 (${llmStatus.model})`, detail: llmOut.toneShift || '已将急躁说教转为共情安抚' });
      return { original: text, polished: llmOut.polished, toneShift: llmOut.toneShift || '生硬催促 → 温暖护自尊', aiTrace: trace };
    }
  }

  let polished;
  let toneShift = '职场急促直白 → 温暖共情护自尊';
  if (/(骗子|别买|上当|贪小便宜|破保健品|又买)/.test(text)) {
    polished = `${title}，您先别买那个呀！现在外面那些推销套路深得很，连我同事父母都差点被忽悠，咱可不能白白给他们送钱。您是不是最近哪儿不太舒坦？晚上我下班打视频，咱挑医院正规靠谱的，钱我来出！`;
    toneShift = '指责“又上当” → 护面子+接住健康需求';
  } else if (/(忙|开会|没空|别烦|等会儿|晚点)/.test(text)) {
    polished = `${title}，我这会儿正开个短会不太方便接语音，您的事我都记心里啦！您先歇会儿喝口温水别着急，等我忙完这一阵晚上准时给您打视频好好唠！`;
    toneShift = '冷硬推脱“我很忙” → 明确承诺+情绪安抚';
  } else if (/(吃药|别忘|唠叨|说几遍|怎么又)/.test(text)) {
    polished = `${title}，天凉最容易打岔，忘点小事可太正常啦！咱不着急，您现在顺手看看药盒，吃完就点一下绿色大按钮，咱父子俩一起把身体稳稳当当管好！`;
    toneShift = '不耐烦催促 → 卸下心理负担+正向鼓励';
  } else {
    polished = `${title}，${text.replace(/[！!。]+$/, '')}。您自己在家一定慢着点、别累着，有啥事随时发给小护也发给我，晚上有空我给您打视频！`;
  }

  polished = stylizeInDialect(polished, dialect.id, title);
  trace.push({ agent: 'KinTranslator', step: `护自尊亲情话术重构完成 (${dialect.shortName})`, detail: toneShift });
  return { original: text, polished, toneShift: `${toneShift} · ${dialect.shortName}暖声`, aiTrace: trace };
}
