// @ts-nocheck
// Zero-backend HTTPS Static Mode Engine (used automatically on GitHub Pages so the live public demo works 24/7 with zero server sleep!)
// Reuses the exact same pure-JS domain knowledge & 5-Agent modules from server/src — zero duplicated clinical or dialect logic.

import { REGIONS, listRegions } from '../../../server/src/data/regions.mjs';
import { DIALECTS, REGION_DEFAULT_DIALECT, listDialects } from '../../../server/src/data/dialects.mjs';
import { SCAN_PRESETS } from '../../../server/src/data/clinicalDb.mjs';
import { SCAM_PRESETS } from '../../../server/src/data/scamPatterns.mjs';
import { getRegionWeather } from '../../../server/src/services/weatherService.mjs';
import { getLlmStatus, updateLlmConfig } from '../../../server/src/services/llmClient.mjs';
import {
  analyzeMedicalScan,
  evaluateRegionalClimate,
  evaluateScamCheck,
  polishChildReply,
  processElderChat
} from '../../../server/src/services/agentEngine.mjs';

const STORAGE_KEY = 'kinrelay_static_state_v2';
const CHANNEL_NAME = 'kinrelay_sync_bus';
const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(CHANNEL_NAME) : null;

function hoursAgoIso(hours: number) {
  return new Date(Date.now() - hours * 3600 * 1000).toISOString();
}

function daysAgoDate(days: number) {
  const d = new Date(Date.now() - days * 86400 * 1000);
  return `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function createInitialStore() {
  const now = new Date().toISOString();
  return {
    nextId: 100,
    profile: {
      id: 1,
      name: '林建国',
      age: 74,
      gender: '男',
      region_id: 'harbin',
      city_name: '哈尔滨',
      address: '黑龙江省哈尔滨市南岗区松花江社区3号楼2单元401室',
      living_status: '独居（老伴三年前离世）',
      blood_type: 'A型 Rh+',
      allergies: ['青霉素类抗生素（严重皮疹）', '磺胺类药物'],
      chronic_conditions: ['高血压（2级 · 冬季晨峰明显）', '2型糖尿病', '左膝轻度骨关节炎'],
      child_name: '林明（儿子 · 上海工作）',
      child_phone: '138-0013-8800',
      elder_title: '爸',
      community_grid_contact: '松花江社区第三微网格 · 王社工 0451-8220-1199',
      door_access_note:
        '独居老人提前签署应急协防授权：若无感平安脉搏失联超24小时且经子女林明电话/视频复核无应答，同意社区微网格员协同民警依法开锁排查；备用钥匙托管于物业值班室密码盒。',
      voice_style: 'warm_child',
      dialect_id: 'dongbei',
      silent_threshold_hours: 18,
      last_active_at: hoursAgoIso(1.2),
      last_active_source: '早晨收听地域天气健康播报',
      simulated_weather_mode: 'live'
    },
    medications: [
      { id: 1, name: '苯磺酸氨氯地平片', brand_name: '络活喜', generic_ingredient: '氨氯地平', category: 'prescription', dosage: '5mg 每日1次 每次1片', schedule: '早晨起床后', remaining_days: 4, storage_rule: '遮光、密封，低于25°C保存', taken_today: 1, notes: '长效降压药', created_at: now },
      { id: 2, name: '盐酸二甲双胍片', brand_name: '格华止', generic_ingredient: '二甲双胍', category: 'prescription', dosage: '500mg 每日2次 每次1片', schedule: '早晚随餐服用', remaining_days: 15, storage_rule: '密封防潮保存', taken_today: 1, notes: '随餐服用', created_at: now },
      { id: 3, name: '阿司匹林肠溶片', brand_name: '拜阿司匹林', generic_ingredient: '阿司匹林', category: 'prescription', dosage: '100mg 每日1次 每次1片', schedule: '晚餐前空腹/睡前', remaining_days: 22, storage_rule: '干燥避光严防受潮', taken_today: 0, notes: '抗血小板药物', created_at: now },
      { id: 4, name: '复方氨酚烷胺胶囊', brand_name: '感康', generic_ingredient: '对乙酰氨基酚', category: 'otc', dosage: '每日2次 每次1粒', schedule: '感冒流涕时饭后', remaining_days: 7, storage_rule: '阴凉干燥处保存', taken_today: 0, notes: '含对乙酰氨基酚，勿与其他感冒药叠加', created_at: now }
    ],
    signals: [
      {
        id: 1,
        signal_type: 'health_chronic',
        title: '本周3次提及夜间小腿抽筋与左膝发凉',
        evidence: '周二早聊：“昨晚后半夜腿又抽筋了”；周四语音：“阴天膝盖发沉，上楼费劲”；今早：“别跟小明说，省得他操心”。',
        occurrence_count: 3,
        suggested_call_script: '爸，我这几天看哈尔滨降温了，突然想起来您冬天老容易腿抽筋，最近晚上睡觉膝盖凉不凉？我给您挑了护膝和钙片，咱顺便查下维生素D哈。',
        status: 'active',
        created_at: hoursAgoIso(5)
      },
      {
        id: 2,
        signal_type: 'grooming_scam',
        title: '情感围猎早期前兆：小区推销员高频示好',
        evidence: '近5天2次提到“楼下新开理疗馆的小陈天天帮我拎菜，比亲闺女还贴心，说周末请我免费听北京专家健康课还送两板鸡蛋”。',
        occurrence_count: 2,
        suggested_call_script: '爸，听说楼下新开了家理疗馆还送鸡蛋？您去领鸡蛋顺便逛逛挺好，要是里头让您掏钱办卡或买几千块床垫，千万先拍给我帮您把把关。',
        status: 'active',
        created_at: hoursAgoIso(14)
      },
      {
        id: 3,
        signal_type: 'cognitive_forget',
        title: '守“忘”轻度提示：本周2次不确定降压药是否已吃',
        evidence: '周三上午重复询问两次“我今早吃过白色小药片没有”；建议下次视频顺手教使用大字服药打卡。',
        occurrence_count: 2,
        suggested_call_script: '爸，最近降温记性容易打岔，您每天吃完早药就在咱手机大绿按钮上点一下，它帮您记着，省得咱俩老琢磨吃没吃过。',
        status: 'active',
        created_at: hoursAgoIso(26)
      }
    ],
    labReports: [
      { id: 1, report_date: daysAgoDate(45), title: '社区卫生站月度复查', systolic_bp: 136, diastolic_bp: 82, fasting_glucose: 6.4, uric_acid: 385, findings: [{ metric: '血压', value: '136/82 mmHg', status: '控制良好' }], plain_summary: '血压控制很稳。', created_at: hoursAgoIso(45 * 24) },
      { id: 2, report_date: daysAgoDate(30), title: '居家晨起自测汇总', systolic_bp: 142, diastolic_bp: 86, fasting_glucose: 6.8, uric_acid: 398, findings: [{ metric: '晨起血压', value: '142/86 mmHg', status: '轻度偏高' }], plain_summary: '天冷早晨血压稍微抬头。', created_at: hoursAgoIso(30 * 24) },
      { id: 3, report_date: daysAgoDate(15), title: '三甲医院慢病随访', systolic_bp: 146, diastolic_bp: 88, fasting_glucose: 7.1, uric_acid: 412, findings: [{ metric: '空腹血糖', value: '7.1 mmol/L', status: '偏高' }], plain_summary: '少喝浓肉汤，按时吃格华止。', created_at: hoursAgoIso(15 * 24) },
      { id: 4, report_date: daysAgoDate(3), title: '本周居家复测记录', systolic_bp: 149, diastolic_bp: 89, fasting_glucose: 6.9, uric_acid: 418, findings: [{ metric: '晨起收缩压', value: '149 mmHg', status: '偏高(寒潮)' }], plain_summary: '注意头部颈部保暖、减少咸菜腌菜。', created_at: hoursAgoIso(72) }
    ],
    messages: [
      {
        id: 1,
        sender: 'elder',
        original_text: '小护啊，今天外头看着太阳挺好，我待会儿想去早市买点酸菜和冻梨，顺便去楼下小陈那儿领盒鸡蛋。昨晚膝盖有点发酸，别告诉小明啊，他在上海忙着呢。',
        display_text: '小护啊，今天外头看着太阳挺好，我待会儿想去早市买点酸菜和冻梨，顺便去楼下小陈那儿领盒鸡蛋。昨晚膝盖有点发酸，别告诉小明啊，他在上海忙着呢。',
        child_summary: {
          headline: '爸爸打算去早市买酸菜，并顺路去推销员处领鸡蛋；隐瞒了膝盖发酸',
          mood: '想出门透透气 · 怕麻烦子女',
          keyPoints: ['准备买腌酸菜（高钠，需温和提醒血压）', '提及“楼下小陈领鸡蛋”（情感围猎早期留意）', '昨晚左膝发酸但不让告诉您'],
          suggestedReply: '爸，早市风大您戴好护膝和帽子，酸菜少买点咱换新鲜白菜炒肉丝更香！晚上我给您视频。'
        },
        polished_from_text: null,
        agent_type: 'SilentSignal+GeoClimate',
        risk_level: 'low',
        ai_trace: [],
        created_at: hoursAgoIso(3)
      },
      {
        id: 2,
        sender: 'ai',
        original_text: '叔，外头太阳看着暖和但风可硬呢，出门一定戴上厚帽子和护膝！早市酸菜解馋咱少夹两筷子，领鸡蛋咱只领免费的，要是屋里让掏钱买床垫保健品，随时拍给我帮您掌眼哈！',
        display_text: '叔，外头太阳看着暖和但风可硬呢，出门一定戴上厚帽子和护膝！早市酸菜解馋咱少夹两筷子，领鸡蛋咱只领免费的，要是屋里让掏钱买床垫保健品，随时拍给我帮您掌眼哈！',
        child_summary: null,
        polished_from_text: null,
        agent_type: 'GeoClimate+EmpathyShield',
        risk_level: 'safe',
        ai_trace: [],
        created_at: hoursAgoIso(2.98)
      }
    ],
    alerts: [],
    scamChecks: [],
    pulseLogs: [
      { id: 3, source: '听地域早报', detail: '完整收听今日哈尔滨寒潮护心播报', created_at: hoursAgoIso(1.2) },
      { id: 2, source: '日常语音唠叨', detail: '语音聊起早市买菜与天气（情绪平稳）', created_at: hoursAgoIso(3) },
      { id: 1, source: '服药打卡', detail: '完成晨间【络活喜 + 格华止】服药确认', created_at: hoursAgoIso(6.5) }
    ]
  };
}

function loadStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  const init = createInitialStore();
  saveStore(init);
  return init;
}

function saveStore(store) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore quota
  }
}

function emitSync(type: string, payload?: unknown) {
  try {
    channel?.postMessage({ type, payload, ts: new Date().toISOString() });
  } catch {
    // ignore
  }
}

function touchPulseStore(store, source: string, detail: string) {
  const now = new Date().toISOString();
  store.profile.last_active_at = now;
  store.profile.last_active_source = source;
  store.pulseLogs.unshift({ id: store.nextId++, source, detail, created_at: now });
  store.pulseLogs = store.pulseLogs.slice(0, 20);
}

function pushAlertStore(store, alert, aiTrace = []) {
  const created = {
    id: store.nextId++,
    ...alert,
    sop_steps: alert.sop_steps || [],
    status: 'open',
    ai_trace: aiTrace,
    created_at: new Date().toISOString()
  };
  store.alerts.unshift(created);
  store.alerts = store.alerts.slice(0, 25);
  return created;
}

async function buildSnapshot(store) {
  const profile = store.profile;
  const weather = await getRegionWeather(profile.region_id, profile.simulated_weather_mode);
  const climateInsight = evaluateRegionalClimate({ profile, weather });
  const hoursSinceActive = Number(((Date.now() - new Date(profile.last_active_at).getTime()) / (3600 * 1000)).toFixed(1));
  const pulseStatus =
    hoursSinceActive >= profile.silent_threshold_hours
      ? 'overdue'
      : hoursSinceActive >= profile.silent_threshold_hours * 0.7
      ? 'attention'
      : 'healthy';

  const baseUrl = `${window.location.origin}${window.location.pathname}`;
  return {
    profile,
    pulse: {
      hoursSinceActive,
      thresholdHours: profile.silent_threshold_hours,
      status: pulseStatus,
      lastActiveAt: profile.last_active_at,
      lastActiveSource: profile.last_active_source,
      logs: store.pulseLogs
    },
    climateInsight,
    regions: listRegions(),
    dialects: listDialects(),
    activeDialect: DIALECTS[profile.dialect_id] || DIALECTS.mandarin,
    medications: [...store.medications].sort((a, b) => a.remaining_days - b.remaining_days),
    messages: store.messages.slice(-30),
    alerts: store.alerts,
    signals: store.signals,
    scamChecks: store.scamChecks,
    labReports: store.labReports,
    presets: {
      scans: Object.values(SCAN_PRESETS),
      scams: SCAM_PRESETS
    },
    llmStatus: getLlmStatus(),
    network: {
      port: Number(window.location.port) || 443,
      lanIp: window.location.hostname,
      elderMobileUrl: `${baseUrl}?mode=elder`,
      childUrl: `${baseUrl}?mode=child`,
      demoUrl: `${baseUrl}?mode=demo`
    }
  };
}

export const staticApi = {
  getState: async () => buildSnapshot(loadStore()),

  setRegionOrWeather: async ({ regionId, simulatedWeatherMode, dialectId, syncDialect = true }: { regionId?: string; simulatedWeatherMode?: string; dialectId?: string; syncDialect?: boolean }) => {
    const store = loadStore();
    const nextRegionId = regionId && REGIONS[regionId] ? regionId : store.profile.region_id;
    store.profile.region_id = nextRegionId;
    store.profile.city_name = REGIONS[nextRegionId].city;
    if (simulatedWeatherMode) store.profile.simulated_weather_mode = simulatedWeatherMode;
    if (dialectId && DIALECTS[dialectId]) {
      store.profile.dialect_id = dialectId;
    } else if (regionId && syncDialect && REGION_DEFAULT_DIALECT[nextRegionId]) {
      store.profile.dialect_id = REGION_DEFAULT_DIALECT[nextRegionId];
    }
    saveStore(store);
    const snap = await buildSnapshot(store);
    emitSync('state_updated', { reason: 'region_or_dialect_changed', aiTrace: snap.climateInsight.aiTrace });
    return snap;
  },

  setDialect: async (dialectId: string) => {
    const store = loadStore();
    if (DIALECTS[dialectId]) store.profile.dialect_id = dialectId;
    saveStore(store);
    const snap = await buildSnapshot(store);
    emitSync('state_updated', { reason: 'dialect_changed', aiTrace: snap.climateInsight.aiTrace });
    return snap;
  },

  updateProfile: async (patch) => {
    const store = loadStore();
    store.profile = { ...store.profile, ...patch };
    saveStore(store);
    const state = await buildSnapshot(store);
    emitSync('state_updated', { reason: 'profile_updated' });
    return { state };
  },

  updateLlmSettings: async (cfg) => {
    const status = updateLlmConfig(cfg || {});
    emitSync('llm_updated', status);
    return status;
  },

  elderChat: async (text: string) => {
    const store = loadStore();
    const region = REGIONS[store.profile.region_id] || REGIONS.harbin;
    const weather = await getRegionWeather(store.profile.region_id, store.profile.simulated_weather_mode);
    touchPulseStore(store, '语音/对话互动', `老人发来消息：“${text.slice(0, 26)}”`);
    const out = await processElderChat({
      text,
      profile: store.profile,
      region,
      weather,
      existingMeds: store.medications
    });
    const now = new Date().toISOString();
    store.messages.push({
      id: store.nextId++,
      sender: 'elder',
      original_text: text,
      display_text: text,
      child_summary: out.childSummary,
      polished_from_text: null,
      agent_type: out.agentType,
      risk_level: out.riskLevel,
      ai_trace: out.aiTrace,
      created_at: now
    });
    store.messages.push({
      id: store.nextId++,
      sender: 'ai',
      original_text: out.elderReply,
      display_text: out.elderReply,
      child_summary: null,
      polished_from_text: null,
      agent_type: out.agentType,
      risk_level: out.riskLevel,
      ai_trace: out.aiTrace,
      created_at: new Date(Date.now() + 20).toISOString()
    });
    for (const sig of out.newSignals || []) {
      store.signals.unshift({ id: store.nextId++, ...sig, occurrence_count: 1, status: 'active', created_at: now });
    }
    let createdAlert = null;
    if (out.alertToCreate) {
      createdAlert = pushAlertStore(store, out.alertToCreate, out.aiTrace);
      emitSync('emergency_alert', createdAlert);
    }
    saveStore(store);
    const state = await buildSnapshot(store);
    emitSync('state_updated', { reason: 'elder_chat', aiTrace: out.aiTrace });
    return { result: out, createdAlert, state };
  },

  polishChildReply: async (text: string) => {
    const store = loadStore();
    return polishChildReply({ rawReply: text, profile: store.profile });
  },

  sendChildMessage: async (text: string, polishedFromText: string | null = null) => {
    const store = loadStore();
    const now = new Date().toISOString();
    store.messages.push({
      id: store.nextId++,
      sender: 'child',
      original_text: polishedFromText || text,
      display_text: text,
      child_summary: null,
      polished_from_text: polishedFromText,
      agent_type: 'KinTranslator',
      risk_level: 'safe',
      ai_trace: [],
      created_at: now
    });
    saveStore(store);
    const state = await buildSnapshot(store);
    emitSync('child_message', { text, polishedFromText, created_at: now });
    emitSync('state_updated', { reason: 'child_message' });
    return { state };
  },

  checkScam: async (text: string) => {
    const store = loadStore();
    const region = REGIONS[store.profile.region_id] || REGIONS.harbin;
    touchPulseStore(store, '防坑核验', '主动发起养生/防骗信息核查');
    const out = await evaluateScamCheck({ text, profile: store.profile, region });
    store.scamChecks.unshift({
      id: store.nextId++,
      input_text: text,
      scam_type: out.scamType,
      risk_score: out.riskScore,
      risk_level: out.riskLevel,
      tactics: out.tactics,
      gentle_reply: out.gentleReply,
      emotional_gap_insight: out.emotionalGapInsight,
      child_alert_sent: out.shouldAlertChild ? 1 : 0,
      ai_trace: out.aiTrace,
      created_at: new Date().toISOString()
    });
    let createdAlert = null;
    if (out.shouldAlertChild) {
      createdAlert = pushAlertStore(
        store,
        {
          category: 'scam',
          severity: out.riskLevel === 'critical' ? 'critical' : 'high',
          title: `防坑拦截：${out.scamType}（风险分 ${out.riskScore}）`,
          summary: 'AI已用“护自尊顺毛版”语音温和劝阻父母，请留意父母背后的情感/健康缺口并择机温暖补位。',
          elder_quote: text.slice(0, 160),
          sop_steps: [
            '不要指责父母“怎么老信骗子”，先夸父母“先发给AI核实太明智了”',
            `关注情绪根因：${out.emotionalGapInsight}`,
            '今晚5分钟电话顺口安抚并解决父母关心的健康问题'
          ],
          emotional_gap: out.emotionalGapInsight
        },
        out.aiTrace
      );
      emitSync('emergency_alert', createdAlert);
    }
    saveStore(store);
    const state = await buildSnapshot(store);
    emitSync('state_updated', { reason: 'scam_checked', aiTrace: out.aiTrace });
    return { result: out, createdAlert, state };
  },

  scanMedical: async (payload) => {
    const store = loadStore();
    const region = REGIONS[store.profile.region_id] || REGIONS.harbin;
    const weather = await getRegionWeather(store.profile.region_id, store.profile.simulated_weather_mode);
    touchPulseStore(store, payload.scanType === 'lab' ? '拍化验单解读' : '拍药盒安全核查', '主动拍照核查用药或体检报告');
    const out = await analyzeMedicalScan({
      ...payload,
      existingMeds: store.medications,
      profile: store.profile,
      region,
      weather
    });
    if (out.scanType === 'lab') {
      const d = new Date();
      store.labReports.push({
        id: store.nextId++,
        report_date: `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
        title: out.title,
        systolic_bp: out.metrics.systolic,
        diastolic_bp: out.metrics.diastolic,
        fasting_glucose: out.metrics.fastingGlucose,
        uric_acid: out.metrics.uricAcid,
        findings: out.findings,
        plain_summary: out.plainSummary,
        created_at: new Date().toISOString()
      });
    }
    let createdAlert = null;
    if (out.childAlert) {
      createdAlert = pushAlertStore(store, out.childAlert, out.aiTrace);
      emitSync('emergency_alert', createdAlert);
    }
    saveStore(store);
    const state = await buildSnapshot(store);
    emitSync('state_updated', { reason: 'medical_scan', aiTrace: out.aiTrace });
    return { result: out, createdAlert, state };
  },

  toggleMed: async (id: number) => {
    const store = loadStore();
    const med = store.medications.find((m) => m.id === id);
    if (med) {
      med.taken_today = med.taken_today ? 0 : 1;
      if (med.taken_today) touchPulseStore(store, '服药打卡', `已按时服用【${med.brand_name}】`);
    }
    saveStore(store);
    const state = await buildSnapshot(store);
    emitSync('state_updated', { reason: 'med_toggled' });
    return { state };
  },

  refillMed: async (id: number) => {
    const store = loadStore();
    const med = store.medications.find((m) => m.id === id);
    if (med) med.remaining_days += 30;
    saveStore(store);
    const state = await buildSnapshot(store);
    emitSync('state_updated', { reason: 'med_refilled' });
    return { state };
  },

  triggerSafety: async (type: 'sos' | 'fall' | 'inactivity', detail = '', coords: string | null = null) => {
    const store = loadStore();
    const p = store.profile;
    const trace = [
      { agent: 'SafetySentinel', step: `触发独居安全哨兵 (${type})`, detail: detail || '紧急触发' },
      { agent: 'SafetySentinel', step: '打包120电子保命卡与社区微网格授权', detail: `血型${p.blood_type}｜过敏[${p.allergies.join('、')}]` }
    ];
    let alertPayload;
    if (type === 'fall') {
      alertPayload = {
        category: 'fall',
        severity: 'critical',
        title: '【高危】手机传感器检测到疑似居家跌倒且倒计时未响应！',
        summary: `${detail || '跌倒感知触发紧急呼救'}。因老人长期服用拜阿司匹林，需高度警惕外伤出血！`,
        elder_quote: '跌倒传感器自动呼救',
        sop_steps: ['立即拨打父母电话/视频确认意识与外伤情况', `若无应答立即联系社区微网格（${p.community_grid_contact}）上门`, '呼叫120出示【电子保命卡】'],
        emotional_gap: '独居跌倒最怕无助恐慌，接通后请先稳定父母情绪，切勿催促猛起身。'
      };
    } else if (type === 'inactivity') {
      p.last_active_at = hoursAgoIso(p.silent_threshold_hours + 3.5);
      p.last_active_source = '昨日晚间收听播报（已超时未活跃）';
      alertPayload = {
        category: 'inactivity',
        severity: 'critical',
        title: `无感平安脉搏超时预警：已超过 ${p.silent_threshold_hours + 3} 小时无活跃痕迹！`,
        summary: '系统已发起温柔AI语音试探未应答，已升级至子女与社区微网格协同预案。',
        elder_quote: '无感平安脉搏超时分级唤醒',
        sop_steps: ['第1级（已完成）：AI 温和语音唤醒未应答', '第2级（当前）：子女立刻回拨或请熟识邻居敲门', `第3级：凭应急授权联动 ${p.community_grid_contact} 依法上门排查`],
        emotional_gap: '不装监控摄像头护尊严，同时彻底消除“独居意外无人知”的盲区。'
      };
    } else {
      touchPulseStore(store, '紧急SOS呼救', '老人按下红色一键急救按钮');
      alertPayload = {
        category: 'sos',
        severity: 'critical',
        title: '【最高紧急】父母主动按下大字一键 SOS 急救呼救！',
        summary: `老人位于【${p.address}】触发一键呼救${coords ? `（GPS: ${coords}）` : ''}。${detail || '请第一时间电话联系确认安全！'}`,
        elder_quote: detail || '父母主动按下红色SOS急救键',
        sop_steps: ['立即一键拨打父母电话或视频通话', '点击【120保命卡】向急救中心报送过敏史与在服药物', `同步呼叫社区微网格：${p.community_grid_contact}`],
        emotional_gap: '老人主动按SOS说明情况非常紧急，请立刻放下手头工作响应！'
      };
    }
    const createdAlert = pushAlertStore(store, alertPayload, trace);
    saveStore(store);
    const state = await buildSnapshot(store);
    emitSync('emergency_alert', createdAlert);
    emitSync('state_updated', { reason: `safety_${type}`, aiTrace: trace });
    return { createdAlert, state };
  },

  checkinSafety: async (source = '一键报平安', detail = '老人点击确认平安') => {
    const store = loadStore();
    touchPulseStore(store, source, detail);
    store.alerts.forEach((a) => {
      if (a.category === 'inactivity' && a.status === 'open') a.status = 'resolved';
    });
    saveStore(store);
    const state = await buildSnapshot(store);
    emitSync('state_updated', { reason: 'pulse_renewed' });
    return { state };
  },

  updateAlertStatus: async (id: number, status: 'acknowledged' | 'resolved') => {
    const store = loadStore();
    const found = store.alerts.find((a) => a.id === id);
    if (found) found.status = status;
    saveStore(store);
    const state = await buildSnapshot(store);
    emitSync('state_updated', { reason: 'alert_updated' });
    return { state };
  },

  markSignalDone: async (id: number) => {
    const store = loadStore();
    const found = store.signals.find((s) => s.id === id);
    if (found) found.status = 'done';
    saveStore(store);
    const state = await buildSnapshot(store);
    emitSync('state_updated', { reason: 'signal_done' });
    return { state };
  },

  resetDemo: async () => {
    const fresh = createInitialStore();
    saveStore(fresh);
    const state = await buildSnapshot(fresh);
    emitSync('state_updated', { reason: 'demo_reset' });
    return { state };
  }
};

export function subscribeStaticSync(onEvent: (msg: { type: string; payload?: unknown; ts?: string }) => void) {
  if (!channel) return () => {};
  const handler = (ev: MessageEvent) => onEvent(ev.data);
  channel.addEventListener('message', handler);
  return () => channel.removeEventListener('message', handler);
}
