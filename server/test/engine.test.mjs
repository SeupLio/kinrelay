import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';

process.env.KINRELAY_DB_PATH = path.join(os.tmpdir(), `kinrelay-test-${Date.now()}.sqlite`);

const { db, getProfile, resetDemoData } = await import('../src/db.mjs');
const { REGIONS } = await import('../src/data/regions.mjs');
const { getRegionWeather } = await import('../src/services/weatherService.mjs');
const {
  analyzeMedicalScan,
  evaluateRegionalClimate,
  evaluateScamCheck,
  polishChildReply,
  processElderChat
} = await import('../src/services/agentEngine.mjs');

test('1. Regional Climate Engine adapts distinctly between Northern Winter (Harbin) & Southern Tropical (Haikou)', async () => {
  resetDemoData();
  const profile = getProfile();

  const harbinCold = await getRegionWeather('harbin', 'cold_wave');
  const harbinInsight = evaluateRegionalClimate({ profile: { ...profile, region_id: 'harbin' }, weather: harbinCold });
  assert.equal(harbinInsight.riskLevel, 'high');
  assert.match(harbinInsight.elderBroadcast, /起床三部曲|严寒|血压/);

  const haikouHumid = await getRegionWeather('haikou', 'humid_backflow');
  const haikouInsight = evaluateRegionalClimate({ profile: { ...profile, region_id: 'haikou' }, weather: haikouHumid });
  assert.equal(haikouInsight.riskLevel, 'high');
  assert.match(haikouInsight.dynamicAlerts.map((a) => a.detail).join(''), /受潮|打滑/);
  assert.match(haikouInsight.region.drugStorageAlert, /热带高湿/);
});

test('2. RxAudit Agent catches duplicate acetaminophen across different brand names + hypertension pseudoephedrine clash', async () => {
  resetDemoData();
  const profile = getProfile();
  const meds = db.prepare('SELECT * FROM medications').all();
  const weather = await getRegionWeather('harbin', 'cold_wave');

  const out = await analyzeMedicalScan({
    scanType: 'medication',
    presetId: 'duplicate_cold_med',
    existingMeds: meds,
    profile,
    region: REGIONS.harbin,
    weather
  });

  assert.equal(out.riskLevel, 'critical');
  assert.ok(out.conflicts.some((c) => c.type.includes('同成分不同商品名重复用药')));
  assert.ok(out.conflicts.some((c) => c.type.includes('高血压慎用含伪麻黄碱')));
  assert.ok(out.childAlert !== null);
});

test('3. RxAudit Agent catches suspect BP herbal tea vs prescription amlodipine & aspirin+herbal bleeding clash', async () => {
  const profile = getProfile();
  const meds = db.prepare('SELECT * FROM medications').all();
  const weather = await getRegionWeather('haikou', 'heatwave');

  const bpTea = await analyzeMedicalScan({
    scanType: 'medication',
    presetId: 'suspect_bp_tea',
    existingMeds: meds,
    profile,
    region: REGIONS.haikou,
    weather
  });
  assert.equal(bpTea.riskLevel, 'critical');
  assert.ok(bpTea.conflicts.some((c) => c.type.includes('非正规保健品')));
  assert.ok(bpTea.storageWarnings.length > 0);

  const herbal = await analyzeMedicalScan({
    scanType: 'medication',
    presetId: 'herbal_aspirin_clash',
    existingMeds: meds,
    profile,
    region: REGIONS.haikou,
    weather
  });
  assert.ok(herbal.conflicts.some((c) => c.type.includes('阿司匹林')));
  assert.ok(herbal.conflicts.some((c) => c.type.includes('双活血')));
});

test('4. EmpathyShield detects AI fake doctor & offline egg-grooming scams with dignity-preserving reply and emotional gap insight', async () => {
  const profile = getProfile();
  const res = await evaluateScamCheck({
    text: '楼下小陈每天管我叫干爹还送了两板鸡蛋，今天特批内部名额让我花6800元买量子玉石磁疗床垫包治膝盖疼。',
    profile,
    region: REGIONS.harbin
  });

  assert.ok(res.riskScore >= 85);
  assert.equal(res.shouldAlertChild, true);
  assert.match(res.gentleReply, /免费|护膝|不买/);
  assert.match(res.emotionalGapInsight, /膝盖|被重视感|补位/);
});

test('5. RedFlagTriage intercepts chest pressure immediately & SilentSignal captures forgetfulness and grooming', async () => {
  const profile = getProfile();
  const meds = db.prepare('SELECT * FROM medications').all();
  const weather = await getRegionWeather('harbin', 'live');

  const cardiac = await processElderChat({
    text: '我刚起床胸口发紧像压着大石头，左胳膊也有点麻，出了好多冷汗',
    profile,
    region: REGIONS.harbin,
    weather,
    existingMeds: meds
  });
  assert.equal(cardiac.riskLevel, 'critical');
  assert.equal(cardiac.agentType, 'RedFlagTriage');
  assert.ok(cardiac.alertToCreate?.category === 'red_flag');

  const forget = await processElderChat({
    text: '哎呀我又记不清刚才降压药吃没吃过了，不想麻烦儿子',
    profile,
    region: REGIONS.harbin,
    weather,
    existingMeds: meds
  });
  assert.ok(forget.newSignals.some((s) => s.signal_type === 'cognitive_forget'));
  assert.ok(forget.newSignals.some((s) => s.signal_type === 'emotional_lonely'));
});

test('6. KinTranslator polishes blunt hurried child text into warm dignity-preserving message', async () => {
  const profile = getProfile();
  const out = await polishChildReply({
    rawReply: '别买那些破保健品了全是骗子我正开会呢',
    profile
  });
  assert.ok(out.polished.includes('爸'));
  assert.ok(!out.polished.includes('破保健品'));
  assert.ok(out.aiTrace.length >= 2);
});

test('7. Dialect Engine understands Cantonese & Shanghainese red-flag symptoms and replies in authentic dialect', async () => {
  const profile = getProfile();
  const meds = db.prepare('SELECT * FROM medications').all();
  const weather = await getRegionWeather('guangzhou', 'live');

  const canto = await processElderChat({
    text: '我今朝起身觉得心口翳住好似压住旧大石头，左手仲有啲痹、标冷汗',
    profile: { ...profile, region_id: 'guangzhou', dialect_id: 'cantonese' },
    region: REGIONS.guangzhou,
    weather,
    existingMeds: meds
  });
  assert.equal(canto.riskLevel, 'critical');
  assert.equal(canto.agentType, 'RedFlagTriage');
  assert.match(canto.elderReply, /老豆|唔使惊|千祈唔好/);

  const shanghai = await processElderChat({
    text: '哎哟我又记伐清爽今朝粒降压药吃过伐啦，伐要跟儿子讲',
    profile: { ...profile, region_id: 'shanghai', dialect_id: 'shanghainese' },
    region: REGIONS.shanghai,
    weather: await getRegionWeather('shanghai', 'live'),
    existingMeds: meds
  });
  assert.ok(shanghai.newSignals.some((s) => s.signal_type === 'cognitive_forget'));
  assert.match(shanghai.elderReply, /阿爸|侬/);
});

test('8. Gamification title ladder, contact-gap overdue warning & 5-axis guardian radar compute accurately', async () => {
  const { computeAnalytics, computeContactStatus, getRankProgress } = await import('../src/data/gamification.mjs');
  const elderRank = getRankProgress(280, 'elder');
  assert.equal(elderRank.title, '社区银发智多星');
  assert.equal(elderRank.level, 3);

  const childRank = getRankProgress(520, 'child');
  assert.equal(childRank.title, '家族亲情定盘星');
  assert.equal(childRank.level, 4);

  const overdueContact = computeContactStatus({
    last_child_contact_at: new Date(Date.now() - 75 * 3600 * 1000).toISOString(),
    child_contact_threshold_hours: 48
  });
  assert.equal(overdueContact.overdue, true);
  assert.equal(overdueContact.status, 'overdue');

  const analytics = computeAnalytics({
    profile: { elder_points: 280, child_points: 520 },
    medications: [{ taken_today: 1, remaining_days: 15 }, { taken_today: 1, remaining_days: 20 }],
    scamChecks: [{ id: 1 }],
    alerts: [],
    pulse: { status: 'healthy', logs: [{ id: 1 }, { id: 2 }] },
    contact: overdueContact,
    climateInsight: { riskScore: 60 },
    pointLogs: []
  });
  assert.equal(analytics.radarData.length, 5);
  assert.equal(analytics.weeklyActivity.length, 7);
  assert.equal(analytics.rings.medPct, 100);
});
