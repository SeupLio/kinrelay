import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, '../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = process.env.KINRELAY_DB_PATH || path.join(dataDir, 'kinrelay.sqlite');
export const db = new DatabaseSync(dbPath);

db.exec(`
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS elder_profile (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    name TEXT NOT NULL,
    age INTEGER NOT NULL,
    gender TEXT NOT NULL,
    region_id TEXT NOT NULL,
    city_name TEXT NOT NULL,
    address TEXT NOT NULL,
    living_status TEXT NOT NULL,
    blood_type TEXT NOT NULL,
    allergies_json TEXT NOT NULL,
    chronic_conditions_json TEXT NOT NULL,
    child_name TEXT NOT NULL,
    child_phone TEXT NOT NULL,
    elder_title TEXT NOT NULL,
    community_grid_contact TEXT NOT NULL,
    door_access_note TEXT NOT NULL,
    voice_style TEXT NOT NULL,
    dialect_id TEXT NOT NULL DEFAULT 'dongbei',
    elder_avatar TEXT NOT NULL DEFAULT 'preset:elder_grandpa',
    child_avatar TEXT NOT NULL DEFAULT 'preset:child_son',
    elder_points INTEGER NOT NULL DEFAULT 145,
    child_points INTEGER NOT NULL DEFAULT 130,
    last_child_contact_at TEXT NOT NULL DEFAULT '',
    child_contact_threshold_hours INTEGER NOT NULL DEFAULT 48,
    silent_threshold_hours INTEGER NOT NULL DEFAULT 18,
    last_active_at TEXT NOT NULL,
    last_active_source TEXT NOT NULL,
    simulated_weather_mode TEXT NOT NULL DEFAULT 'live'
  );

  CREATE TABLE IF NOT EXISTS medications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    brand_name TEXT NOT NULL,
    generic_ingredient TEXT NOT NULL,
    category TEXT NOT NULL,
    dosage TEXT NOT NULL,
    schedule TEXT NOT NULL,
    remaining_days INTEGER NOT NULL DEFAULT 14,
    storage_rule TEXT NOT NULL,
    taken_today INTEGER NOT NULL DEFAULT 0,
    notes TEXT DEFAULT '',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sender TEXT NOT NULL,
    original_text TEXT NOT NULL,
    display_text TEXT NOT NULL,
    child_summary_json TEXT,
    polished_from_text TEXT,
    agent_type TEXT NOT NULL,
    risk_level TEXT NOT NULL DEFAULT 'safe',
    ai_trace_json TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS alerts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category TEXT NOT NULL,
    severity TEXT NOT NULL,
    title TEXT NOT NULL,
    summary TEXT NOT NULL,
    elder_quote TEXT DEFAULT '',
    sop_steps_json TEXT NOT NULL,
    emotional_gap TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'open',
    ai_trace_json TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS signals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    signal_type TEXT NOT NULL,
    title TEXT NOT NULL,
    evidence TEXT NOT NULL,
    occurrence_count INTEGER NOT NULL DEFAULT 1,
    suggested_call_script TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'active',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS scam_checks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    input_text TEXT NOT NULL,
    scam_type TEXT NOT NULL,
    risk_score INTEGER NOT NULL,
    risk_level TEXT NOT NULL,
    tactics_json TEXT NOT NULL,
    gentle_reply TEXT NOT NULL,
    emotional_gap_insight TEXT NOT NULL,
    child_alert_sent INTEGER NOT NULL DEFAULT 0,
    ai_trace_json TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS lab_reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    report_date TEXT NOT NULL,
    title TEXT NOT NULL,
    systolic_bp INTEGER,
    diastolic_bp INTEGER,
    fasting_glucose REAL,
    uric_acid INTEGER,
    findings_json TEXT NOT NULL,
    plain_summary TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS pulse_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    source TEXT NOT NULL,
    detail TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS point_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    role TEXT NOT NULL,
    delta INTEGER NOT NULL,
    reason TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
`);

// Safe column migrations for existing SQLite files
const migrations = [
  `ALTER TABLE elder_profile ADD COLUMN dialect_id TEXT NOT NULL DEFAULT 'dongbei'`,
  `ALTER TABLE elder_profile ADD COLUMN elder_avatar TEXT NOT NULL DEFAULT 'preset:elder_grandpa'`,
  `ALTER TABLE elder_profile ADD COLUMN child_avatar TEXT NOT NULL DEFAULT 'preset:child_son'`,
  `ALTER TABLE elder_profile ADD COLUMN elder_points INTEGER NOT NULL DEFAULT 145`,
  `ALTER TABLE elder_profile ADD COLUMN child_points INTEGER NOT NULL DEFAULT 130`,
  `ALTER TABLE elder_profile ADD COLUMN last_child_contact_at TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE elder_profile ADD COLUMN child_contact_threshold_hours INTEGER NOT NULL DEFAULT 48`
];
for (const sql of migrations) {
  try {
    db.exec(sql);
  } catch {
    // column already exists
  }
}

function hoursAgoIso(hours) {
  return new Date(Date.now() - hours * 3600 * 1000).toISOString();
}

function daysAgoDate(days) {
  const d = new Date(Date.now() - days * 86400 * 1000);
  return `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function seedIfEmpty() {
  const existing = db.prepare('SELECT id FROM elder_profile WHERE id = 1').get();
  if (existing) return;

  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO elder_profile (
      id, name, age, gender, region_id, city_name, address, living_status,
      blood_type, allergies_json, chronic_conditions_json,
      child_name, child_phone, elder_title, community_grid_contact, door_access_note,
      voice_style, dialect_id, elder_avatar, child_avatar, elder_points, child_points,
      last_child_contact_at, child_contact_threshold_hours,
      silent_threshold_hours, last_active_at, last_active_source, simulated_weather_mode
    ) VALUES (
      1, '林建国', 74, '男', 'harbin', '哈尔滨',
      '黑龙江省哈尔滨市南岗区松花江社区3号楼2单元401室', '独居（老伴三年前离世）',
      'A型 Rh+', ?, ?,
      '林明（儿子 · 上海工作）', '138-0013-8800', '爸',
      '松花江社区第三微网格 · 王社工 0451-8220-1199',
      '独居老人提前签署应急协防授权：若无感平安脉搏失联超24小时且经子女林明电话/视频复核无应答，同意社区微网格员协同民警依法开锁排查；备用钥匙托管于物业值班室密码盒。',
      'warm_child', 'dongbei', 'preset:elder_grandpa', 'preset:child_son', 145, 130,
      ?, 48,
      18, ?, '早晨收听地域天气健康播报', 'live'
    )
  `).run(
    JSON.stringify(['青霉素类抗生素（严重皮疹）', '磺胺类药物']),
    JSON.stringify(['高血压（2级 · 冬季晨峰明显）', '2型糖尿病', '左膝轻度骨关节炎']),
    hoursAgoIso(19.5),
    hoursAgoIso(1.2)
  );

  const insertMed = db.prepare(`
    INSERT INTO medications (name, brand_name, generic_ingredient, category, dosage, schedule, remaining_days, storage_rule, taken_today, notes, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertMed.run('苯磺酸氨氯地平片', '络活喜', '氨氯地平', 'prescription', '5mg 每日1次 每次1片', '早晨起床后', 4, '遮光、密封，阴凉干燥处（低于25°C）保存', 1, '长效降压药，不可擅自停药或与柚子大量同服', now);
  insertMed.run('盐酸二甲双胍片', '格华止', '二甲双胍', 'prescription', '500mg 每日2次 每次1片', '早晚随餐服用', 15, '密封防潮保存，避免受潮结块', 1, '随餐服用可减少胃部不适', now);
  insertMed.run('阿司匹林肠溶片', '拜阿司匹林', '阿司匹林', 'prescription', '100mg 每日1次 每次1片', '晚餐前空腹/睡前', 22, '干燥避光处保存，防潮（潮湿易水解失效并刺激胃黏膜）', 0, '抗血小板药物，若发生外伤跌倒或手术须主动告知120医生', now);
  insertMed.run('复方氨酚烷胺胶囊', '感康', '对乙酰氨基酚', 'otc', '每日2次 每次1粒', '感冒流涕时饭后', 7, '阴凉干燥处保存', 0, '含对乙酰氨基酚（扑热息痛），切忌与其他复方感冒药叠加服用', now);

  const insertSignal = db.prepare(`
    INSERT INTO signals (signal_type, title, evidence, occurrence_count, suggested_call_script, status, created_at)
    VALUES (?, ?, ?, ?, ?, 'active', ?)
  `);

  insertSignal.run(
    'health_chronic',
    '本周3次提及夜间小腿抽筋与左膝发凉',
    '周二早聊：“昨晚后半夜腿又抽筋了”；周四语音：“阴天膝盖发沉，上楼费劲”；今早：“别跟小明说，省得他操心”。',
    3,
    '爸，我这几天看哈尔滨降温了，突然想起来您冬天老容易腿抽筋，最近晚上睡觉膝盖凉不凉？我给您挑了护膝和钙片，咱顺便查下维生素D哈。',
    hoursAgoIso(5)
  );
  insertSignal.run(
    'grooming_scam',
    '情感围猎早期前兆：小区推销员高频示好',
    '近5天2次提到“楼下新开理疗馆的小陈天天帮我拎菜，比亲闺女还贴心，说周末请我免费听北京专家健康课还送两板鸡蛋”。',
    2,
    '爸，听说楼下新开了家理疗馆还送鸡蛋？您去领鸡蛋顺便逛逛挺好，要是里头让您掏钱办卡或买几千块床垫，千万先拍给我帮您把把关，咱别让大伙儿花冤枉钱。',
    hoursAgoIso(14)
  );
  insertSignal.run(
    'cognitive_forget',
    '守“忘”轻度提示：本周2次不确定降压药是否已吃',
    '周三上午重复询问两次“我今早吃过白色小药片没有”；建议子女下次视频时顺手教使用大字服药打卡。',
    2,
    '爸，最近降温记性容易打岔，您每天吃完早药就在咱手机大绿按钮上点一下，它帮您记着，省得咱俩老琢磨吃没吃过。',
    hoursAgoIso(26)
  );

  const insertLab = db.prepare(`
    INSERT INTO lab_reports (report_date, title, systolic_bp, diastolic_bp, fasting_glucose, uric_acid, findings_json, plain_summary, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertLab.run(daysAgoDate(45), '社区卫生站月度复查', 136, 82, 6.4, 385, JSON.stringify([{ metric: '血压', value: '136/82 mmHg', status: '控制良好' }, { metric: '空腹血糖', value: '6.4 mmol/L', status: '略高' }]), '血压控制很稳，空腹血糖稍微高了一点点，晚饭主食少两口就行。', hoursAgoIso(45 * 24));
  insertLab.run(daysAgoDate(30), '居家晨起自测汇总', 142, 86, 6.8, 398, JSON.stringify([{ metric: '晨起血压', value: '142/86 mmHg', status: '轻度偏高' }]), '天冷了早晨血压稍微抬头，起床前在被窝慢醒3分钟再下地。', hoursAgoIso(30 * 24));
  insertLab.run(daysAgoDate(15), '三甲医院慢病随访', 146, 88, 7.1, 412, JSON.stringify([{ metric: '空腹血糖', value: '7.1 mmol/L', status: '偏高' }, { metric: '血尿酸', value: '412 μmol/L', status: '临界' }]), '血糖和尿酸都在临界线边缘，少喝浓肉汤，按时吃格华止。', hoursAgoIso(15 * 24));
  insertLab.run(daysAgoDate(3), '本周居家复测记录', 149, 89, 6.9, 418, JSON.stringify([{ metric: '晨起收缩压', value: '149 mmHg', status: '偏高(受寒潮影响)' }]), '近期大幅降温导致早晨血压偏高，注意头部颈部保暖、减少咸菜腌菜。', hoursAgoIso(72));

  const insertMsg = db.prepare(`
    INSERT INTO messages (sender, original_text, display_text, child_summary_json, polished_from_text, agent_type, risk_level, ai_trace_json, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertMsg.run(
    'elder',
    '小护啊，今天外头看着太阳挺好，我待会儿想去早市买点酸菜和冻梨，顺便去楼下小陈那儿领盒鸡蛋。昨晚膝盖有点发酸，别告诉小明啊，他在上海忙着呢。',
    '小护啊，今天外头看着太阳挺好，我待会儿想去早市买点酸菜和冻梨，顺便去楼下小陈那儿领盒鸡蛋。昨晚膝盖有点发酸，别告诉小明啊，他在上海忙着呢。',
    JSON.stringify({
      headline: '爸爸打算去早市买酸菜，并顺路去推销员处领鸡蛋；隐瞒了膝盖发酸',
      mood: '想出门透透气 · 怕麻烦子女',
      keyPoints: ['准备买腌酸菜（高钠，需温和提醒血压）', '提及“楼下小陈领鸡蛋”（情感围猎早期留意）', '昨晚左膝发酸但不让告诉您'],
      suggestedReply: '爸，早市风大您戴好护膝和帽子，酸菜少买点咱换新鲜白菜炒肉丝更香！晚上我给您视频。'
    }),
    null,
    'SilentSignal+GeoClimate',
    'low',
    JSON.stringify([
      { step: '意图与情绪识别', detail: '日常闲聊 + 隐藏身体不适（去病耻感委婉表达）' },
      { step: '地域饮食匹配', detail: '东北腌酸菜高钠 × 患者高血压(2级) → 触发温和控盐建议' },
      { step: '防坑早期哨兵', detail: '捕获“小陈领鸡蛋”情感围猎前兆 → 写入子女隐性信号库，不惊动老人自尊' }
    ]),
    hoursAgoIso(3)
  );

  insertMsg.run(
    'ai',
    '叔，外头太阳看着暖和但风可硬呢，出门一定戴上厚帽子和护膝！早市酸菜解馋咱少夹两筷子，您这阵子早起血压有点偏高，配点鲜白菜豆腐汤更舒坦。领鸡蛋咱只领免费的，要是屋里让掏钱买床垫保健品，随时拍给我帮您掌眼！',
    '叔，外头太阳看着暖和但风可硬呢，出门一定戴上厚帽子和护膝！早市酸菜解馋咱少夹两筷子，您这阵子早起血压有点偏高，配点鲜白菜豆腐汤更舒坦。领鸡蛋咱只领免费的，要是屋里让掏钱买床垫保健品，随时拍给我帮您掌眼！',
    null,
    null,
    'GeoClimate+EmpathyShield',
    'safe',
    null,
    hoursAgoIso(2.98)
  );

  const insertPulse = db.prepare(`INSERT INTO pulse_logs (source, detail, created_at) VALUES (?, ?, ?)`);
  insertPulse.run('服药打卡', '完成晨间【络活喜 + 格华止】服药确认', hoursAgoIso(6.5));
  insertPulse.run('日常语音唠叨', '语音聊起早市买菜与天气（情绪平稳）', hoursAgoIso(3));
  insertPulse.run('听地域早报', '完整收听今日哈尔滨寒潮护心播报', hoursAgoIso(1.2));

  const insertPt = db.prepare(`INSERT INTO point_logs (role, delta, reason, created_at) VALUES (?, ?, ?, ?)`);
  insertPt.run('elder', 35, '主动拍药盒核对新买感冒药', hoursAgoIso(38));
  insertPt.run('elder', 30, '识别并拒点陌生补贴短信链接', hoursAgoIso(22));
  insertPt.run('elder', 15, '早晨按时服药并收听寒潮健康播报', hoursAgoIso(6.5));
  insertPt.run('child', 25, '使用「温柔润色」发去暖心晚安问候', hoursAgoIso(19.5));
  insertPt.run('child', 20, '主动关注爸爸冬季血压波动并预约复查', hoursAgoIso(44));
}

export function resetDemoData() {
  db.exec(`
    DELETE FROM elder_profile;
    DELETE FROM medications;
    DELETE FROM messages;
    DELETE FROM alerts;
    DELETE FROM signals;
    DELETE FROM scam_checks;
    DELETE FROM lab_reports;
    DELETE FROM pulse_logs;
    DELETE FROM point_logs;
  `);
  seedIfEmpty();
}

export function getProfile() {
  const row = db.prepare('SELECT * FROM elder_profile WHERE id = 1').get();
  if (!row) return null;
  return {
    ...row,
    dialect_id: row.dialect_id || 'mandarin',
    elder_avatar: row.elder_avatar || 'preset:elder_grandpa',
    child_avatar: row.child_avatar || 'preset:child_son',
    elder_points: Number(row.elder_points ?? 145),
    child_points: Number(row.child_points ?? 130),
    last_child_contact_at: row.last_child_contact_at || hoursAgoIso(19.5),
    child_contact_threshold_hours: Number(row.child_contact_threshold_hours ?? 48),
    allergies: JSON.parse(row.allergies_json || '[]'),
    chronic_conditions: JSON.parse(row.chronic_conditions_json || '[]')
  };
}

export function awardPoints(role, delta, reason) {
  const now = new Date().toISOString();
  const col = role === 'child' ? 'child_points' : 'elder_points';
  db.prepare(`UPDATE elder_profile SET ${col} = ${col} + ? WHERE id = 1`).run(delta);
  db.prepare('INSERT INTO point_logs (role, delta, reason, created_at) VALUES (?, ?, ?, ?)').run(role, delta, reason, now);
  return { role, delta, reason, created_at: now };
}

export function recordChildContact() {
  const now = new Date().toISOString();
  db.prepare('UPDATE elder_profile SET last_child_contact_at = ? WHERE id = 1').run(now);
  db.prepare("UPDATE alerts SET status = 'resolved' WHERE category = 'contact_gap' AND status = 'open'").run();
  return now;
}

export function touchPulse(source, detail) {
  const now = new Date().toISOString();
  db.prepare('UPDATE elder_profile SET last_active_at = ?, last_active_source = ? WHERE id = 1').run(now, source);
  db.prepare('INSERT INTO pulse_logs (source, detail, created_at) VALUES (?, ?, ?)').run(source, detail, now);
  return { last_active_at: now, last_active_source: source };
}

seedIfEmpty();
