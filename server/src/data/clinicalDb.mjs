// 真实临床药物通用名映射、同成分重复用药矩阵、中西药/保健品冲突知识库 & 典型拍照演示样本

export const DRUG_CATALOG = [
  {
    aliases: ['999感冒灵', '三九感冒灵', '感冒灵颗粒'],
    name: '999感冒灵颗粒',
    brand_name: '999感冒灵',
    generic_ingredient: '对乙酰氨基酚',
    drugClass: 'acetaminophen_cold',
    category: 'otc',
    dosage: '一次1袋 一日3次',
    schedule: '感冒时温水冲服',
    storage_rule: '密封防潮保存',
    warningNote: '中西药复方感冒药，每袋含200mg对乙酰氨基酚（扑热息痛）及马来酸氯苯那敏（易嗜睡防跌倒）！'
  },
  {
    aliases: ['白加黑', '氨酚伪麻美芬', '泰诺', '酚麻美敏', '感康', '复方氨酚烷胺', '快克', '扑热息痛', '对乙酰氨基酚', '散利痛'],
    name: '白加黑（氨酚伪麻美芬片）',
    brand_name: '白加黑 / 复方感冒药',
    generic_ingredient: '对乙酰氨基酚',
    drugClass: 'acetaminophen_cold',
    category: 'otc',
    dosage: '日片早中各1片，夜片睡前1片',
    schedule: '感冒发热时',
    storage_rule: '遮光密封干燥保存',
    warningNote: '含对乙酰氨基酚且含伪麻黄碱（可能收缩血管导致高血压老人血压骤升！）。'
  },
  {
    aliases: ['布洛芬', '芬必得', '美林'],
    name: '布洛芬缓释胶囊',
    brand_name: '芬必得',
    generic_ingredient: '布洛芬',
    drugClass: 'nsaid',
    category: 'otc',
    dosage: '300mg 每日2次',
    schedule: '饭后吞服',
    storage_rule: '阴凉干燥处保存',
    warningNote: '非甾体抗炎止痛药（NSAID），与阿司匹林联用会削弱阿司匹林护心作用并大幅增加胃出血风险。'
  },
  {
    aliases: ['络活喜', '氨氯地平', '压氏达', '苯磺酸氨氯地平'],
    name: '苯磺酸氨氯地平片',
    brand_name: '络活喜',
    generic_ingredient: '氨氯地平',
    drugClass: 'ccb_antihypertensive',
    category: 'prescription',
    dosage: '5mg 每日1次',
    schedule: '早晨起床后',
    storage_rule: '遮光密封低于25°C',
    warningNote: '长效钙通道阻滞剂，不宜与西柚大量同服，不可擅自加倍服用。'
  },
  {
    aliases: ['拜新同', '硝苯地平', '硝苯地平控释片', '心痛定'],
    name: '硝苯地平控释片',
    brand_name: '拜新同',
    generic_ingredient: '硝苯地平',
    drugClass: 'ccb_antihypertensive',
    category: 'prescription',
    dosage: '30mg 每日1次',
    schedule: '早晨整片吞服（严禁掰开嚼碎！）',
    storage_rule: '避光防潮',
    warningNote: '与氨氯地平同属二氢吡啶类降压药，严禁叠加服用，且控释片绝不可掰开吃以免血压断崖式暴跌！'
  },
  {
    aliases: ['格华止', '二甲双胍'],
    name: '盐酸二甲双胍片',
    brand_name: '格华止',
    generic_ingredient: '二甲双胍',
    drugClass: 'metformin',
    category: 'prescription',
    dosage: '500mg 每日2次',
    schedule: '早晚随餐服用',
    storage_rule: '密封防潮',
    warningNote: '基础降糖药，造影检查前后需遵医嘱暂停。'
  },
  {
    aliases: ['阿司匹林', '拜阿司匹林'],
    name: '阿司匹林肠溶片',
    brand_name: '拜阿司匹林',
    generic_ingredient: '阿司匹林',
    drugClass: 'antiplatelet',
    category: 'prescription',
    dosage: '100mg 每日1次',
    schedule: '餐前空腹/睡前整片吞服',
    storage_rule: '严格防潮避光（潮湿分解出醋酸味即失效）',
    warningNote: '抗血小板药物，与三七/银杏叶/布洛芬联用易致出血。'
  },
  {
    aliases: ['降压神茶', '古法降压茶', '祖传降压宝', '纯天然降压胶囊', '降压保健茶'],
    name: '“古法纯天然降压神茶”',
    brand_name: '直播间无蓝帽保健品',
    generic_ingredient: '疑似非法添加降压西药/利尿成分',
    drugClass: 'suspect_bp_supplement',
    category: 'supplement',
    dosage: '宣称每日泡饮',
    schedule: '无正规国药准字',
    storage_rule: '来源不明，建议停用并请子女核查',
    warningNote: '多地市场监管抽检显示，宣称“三天停西药”的网购降压茶常违法添加利血平、氢氯噻嗪或氨氯地平！'
  },
  {
    aliases: ['降糖神茶', '消渴秘方', '苦瓜降糖胶囊', '纯中药降糖'],
    name: '“纯天然祖传降糖秘方胶囊”',
    brand_name: '非正规保健品',
    generic_ingredient: '疑似非法添加格列本脲（强效降糖西药）',
    drugClass: 'suspect_sugar_supplement',
    category: 'supplement',
    dosage: '宣称饭前吞服',
    schedule: '无国药准字',
    storage_rule: '高风险非正规产品，严禁与处方降糖药叠吃',
    warningNote: '与格华止叠加极易诱发半夜严重低血糖昏迷，独居老人夜间低血糖极其致命！'
  },
  {
    aliases: ['三七粉', '丹参片', '银杏叶片', '活血通络胶囊'],
    name: '三七粉 / 活血类保健品',
    brand_name: '活血通络保健品',
    generic_ingredient: '三七总皂苷 / 活血成分',
    drugClass: 'herbal_anticoag',
    category: 'supplement',
    dosage: '每日1-2次',
    schedule: '温水冲服',
    storage_rule: '阴凉防潮',
    warningNote: '具有抗血小板聚集作用，与阿司匹林或华法林叠加易导致牙龈出血、皮下淤青甚至消化道/脑出血！'
  },
  {
    aliases: ['硝酸甘油', '硝酸甘油片'],
    name: '硝酸甘油片',
    brand_name: '急救硝酸甘油',
    generic_ingredient: '硝酸甘油',
    drugClass: 'nitrate',
    category: 'prescription',
    dosage: '心绞痛突发时舌下含服1片（坐姿！）',
    schedule: '急救备用',
    storage_rule: '棕色玻璃瓶避光密封低于20°C，开封3-6个月须更换，严禁放贴身发热口袋！',
    warningNote: '高温高湿极易挥发失效；含服时必须坐下或半卧，防止体位性低血压摔倒。'
  }
];

export const SCAN_PRESETS = {
  duplicate_cold_med: {
    id: 'duplicate_cold_med',
    type: 'medication',
    label: '拍药盒演示①：感冒新买了「999感冒灵 + 白加黑」',
    subtitle: '模拟隐藏致命痛点：同成分不同商品名叠加伤肝 + 伪麻黄碱升压',
    rawText: '老人手拍两盒药盒：999感冒灵颗粒（华润三九）和白加黑氨酚伪麻美芬片。标签显示两者均含对乙酰氨基酚，白加黑另含盐酸伪麻黄碱。老人说“流鼻涕难受，听说两种一起吃好得快”。'
  },
  suspect_bp_tea: {
    id: 'suspect_bp_tea',
    type: 'medication',
    label: '拍保健品演示②：直播间买的「古法纯天然降压神茶」',
    subtitle: '模拟常见痛点：非正规保健品疑似掺西药 × 络活喜双重降压晕厥',
    rawText: '老人拍照：外包装印着“宫廷古法纯天然降压神茶，三天稳压替代西药”，无国药准字也无蓝帽子保健品标志。老人想配合每天早上的络活喜一起喝。'
  },
  herbal_aspirin_clash: {
    id: 'herbal_aspirin_clash',
    type: 'medication',
    label: '拍药盒演示③：邻居送的「云南三七粉」+ 止痛药「芬必得」',
    subtitle: '模拟中西药交叉冲突：与药箱中拜阿司匹林叠加引发消化道出血风险',
    rawText: '老人拍照：一罐三七粉（邻居推荐活血通血管）和一盒芬必得布洛芬缓释胶囊（最近膝盖酸痛想吃）。'
  },
  lab_report_check: {
    id: 'lab_report_check',
    type: 'lab',
    label: '拍化验单演示④：医院慢病复查化验单（血糖+尿酸+血压偏高）',
    subtitle: '多指标异常大白话语音翻译 + 自动写入子女端趋势曲线 + 地域饮食定制',
    rawText: '社区医院体检与生化单：收缩压 156 mmHg（偏高），舒张压 92 mmHg（偏高），空腹血糖 7.9 mmol/L（参考3.9-6.1 ↑），糖化血红蛋白 7.3%（↑），血尿酸 496 μmol/L（参考<420 ↑），低密度脂蛋白 LDL-C 3.6 mmol/L（偏高）。'
  }
};

export function matchCatalogDrugs(text) {
  const lower = (text || '').toLowerCase();
  const matched = [];
  for (const item of DRUG_CATALOG) {
    if (item.aliases.some((alias) => lower.includes(alias.toLowerCase()))) {
      matched.push(item);
    }
  }
  return matched;
}

export function auditMedicationConflicts({ existingMeds, incomingDrugs, profile, region, weather }) {
  const conflicts = [];
  const allCombined = [
    ...existingMeds.map((m) => ({
      source: '药箱在服',
      name: `${m.brand_name || m.name}（${m.name}）`,
      generic: m.generic_ingredient,
      category: m.category,
      drugClass: matchCatalogDrugs(`${m.name} ${m.brand_name} ${m.generic_ingredient}`)[0]?.drugClass || 'other'
    })),
    ...incomingDrugs.map((d) => ({
      source: '本次新拍',
      name: `${d.brand_name}（${d.name}）`,
      generic: d.generic_ingredient,
      category: d.category,
      drugClass: d.drugClass
    }))
  ];

  // 1. Exact duplicate generic ingredient across different brand names (THE hidden killer!)
  const byGeneric = new Map();
  for (const item of allCombined) {
    if (!item.generic || item.generic.startsWith('疑似')) continue;
    const arr = byGeneric.get(item.generic) || [];
    arr.push(item);
    byGeneric.set(item.generic, arr);
  }
  for (const [generic, items] of byGeneric.entries()) {
    if (items.length >= 2) {
      const hasNew = items.some((i) => i.source === '本次新拍');
      if (hasNew || items.length >= 2) {
        conflicts.push({
          severity: 'critical',
          type: '同成分不同商品名重复用药',
          involved: items.map((i) => `${i.source}:${i.name}`),
          ingredient: generic,
          clinicalReason: `检测到 ${items.length} 种药物均含有相同活性成分【${generic}】！${generic === '对乙酰氨基酚' ? '老年人肝肾代谢减慢，叠加服用极易超过安全上限导致急性药物性肝损伤！感冒药只能选一种吃。' : '同类有效成分重复叠加会导致血药浓度超标或严重不良反应。'}`,
          action: `立即停用多余品种，仅保留其中一种，且间隔至少4-6小时；如已叠加服用请多喝温水并告知子女或医生。`
        });
      }
    }
  }

  // 2. Same drug class duplication (e.g. 氨氯地平 + 硝苯地平)
  const ccbList = allCombined.filter((i) => i.drugClass === 'ccb_antihypertensive');
  if (ccbList.length >= 2 && new Set(ccbList.map((i) => i.generic)).size >= 2) {
    conflicts.push({
      severity: 'critical',
      type: '同类降压药叠加风险',
      involved: ccbList.map((i) => i.name),
      ingredient: '二氢吡啶类钙拮抗剂',
      clinicalReason: '两种降压药作用机制完全相同，同时服用会导致血压断崖式下降，起身时极易发生体位性低血压摔倒！',
      action: '严禁同时服用，联系开方医生或子女核对最新处方。'
    });
  }

  // 3. Hypertension + Cold medicine with pseudoephedrine (白加黑等)
  const hasHypertension = (profile?.chronic_conditions || []).some((c) => c.includes('高血压'));
  const hasColdPseudo = incomingDrugs.some((d) => d.name.includes('伪麻') || d.aliases?.includes('白加黑'));
  if (hasHypertension && hasColdPseudo) {
    conflicts.push({
      severity: 'high',
      type: '慢病禁忌冲突（高血压慎用含伪麻黄碱感冒药）',
      involved: ['档案慢病:高血压', ...incomingDrugs.filter((d) => d.name.includes('伪麻')).map((d) => d.name)],
      ingredient: '盐酸伪麻黄碱',
      clinicalReason: '白加黑/泰诺等复方感冒药中的伪麻黄碱会收缩血管，可能直接抵消降压药效果，导致血压骤升头晕甚至诱发心脑意外！',
      action: '高血压老人感冒应选用不含“麻”字的单一成分退热/止咳药，或咨询社区医生。'
    });
  }

  // 4. Suspect unverified BP/Sugar supplement + Prescription drug
  const hasSuspectBp = incomingDrugs.some((d) => d.drugClass === 'suspect_bp_supplement');
  const hasRealBp = allCombined.some((i) => i.drugClass === 'ccb_antihypertensive');
  if (hasSuspectBp && hasRealBp) {
    conflicts.push({
      severity: 'critical',
      type: '非正规保健品 × 处方降压药高危叠加',
      involved: ['药箱在服:络活喜(氨氯地平)', '本次新拍:古法纯天然降压神茶'],
      ingredient: '疑似非法添加西药成分',
      clinicalReason: '此类无“国药准字”且宣称替代西药的降压茶，常被检出违法添加利血平/降压西药；与正规络活喜同服极易引发重度低血压、眼前发黑甚至居家跌倒昏厥！',
      action: '坚决不要和降压药一起喝，更绝对不能停掉正规络活喜！系统已同步提醒子女帮您核查退货。'
    });
  }

  const hasSuspectSugar = incomingDrugs.some((d) => d.drugClass === 'suspect_sugar_supplement');
  const hasRealSugar = allCombined.some((i) => i.drugClass === 'metformin');
  if (hasSuspectSugar && hasRealSugar) {
    conflicts.push({
      severity: 'critical',
      type: '非正规降糖保健品 × 二甲双胍致命低血糖风险',
      involved: ['药箱在服:格华止(二甲双胍)', '本次新拍:非正规降糖产品'],
      ingredient: '疑似非法添加格列本脲',
      clinicalReason: '叠加后极易引发夜间无症状严重低血糖，独居老人在睡梦中发生低血糖昏迷极其危险！',
      action: '立即停用该保健品，家中常备糖块或葡萄糖水，已同步通知子女。'
    });
  }

  // 5. Aspirin + NSAID (Ibuprofen) or Herbal Anticoag (三七/银杏叶)
  const hasAspirin = allCombined.some((i) => i.drugClass === 'antiplatelet');
  const hasNsaid = allCombined.some((i) => i.drugClass === 'nsaid');
  const hasHerbalAnticoag = allCombined.some((i) => i.drugClass === 'herbal_anticoag');
  if (hasAspirin && hasNsaid) {
    conflicts.push({
      severity: 'high',
      type: '止痛药与阿司匹林拮抗及胃出血风险',
      involved: ['药箱在服:拜阿司匹林', '芬必得(布洛芬)'],
      ingredient: '阿司匹林 + 布洛芬',
      clinicalReason: '布洛芬会抢占阿司匹林的结合位点使其护心作用大打折扣，且两者叠加会成倍升高老年人胃溃疡及消化道出血风险！',
      action: '膝盖疼切勿自行叠加布洛芬，优先外用扶他林凝胶或热敷，并请子女陪诊评估护膝方案。'
    });
  }
  if (hasAspirin && hasHerbalAnticoag) {
    conflicts.push({
      severity: 'high',
      type: '中西药“双活血”叠加出血风险',
      involved: ['药箱在服:拜阿司匹林', '三七粉/活血类保健品'],
      ingredient: '抗血小板药 + 活血中草药',
      clinicalReason: '拜阿司匹林本身已是强效抗血小板药物，再叠吃三七粉/丹参/银杏叶易导致皮下瘀斑、牙龈流血不止，一旦摔倒颅内出血风险显著升高。',
      action: '暂停三七粉，若近期出现黑便、刷牙频繁出血请立刻告知子女就医。'
    });
  }

  // 6. Regional climate storage alert (e.g. high humidity/heat degrading aspirin/nitroglycerin)
  const storageWarnings = [];
  if (weather && (weather.humidity >= 75 || weather.tempC >= 30)) {
    storageWarnings.push(`当前${region.city}湿度 ${weather.humidity}%、气温 ${weather.tempC}°C：${region.drugStorageAlert}`);
  } else if (weather && weather.tempC <= -5) {
    storageWarnings.push(`当前${region.city}严寒 ${weather.tempC}°C：${region.drugStorageAlert}`);
  }

  return { conflicts, storageWarnings };
}
