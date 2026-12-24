import express from 'express';
import { awardPoints, db, getProfile, recordChildContact, resetDemoData, touchPulse } from '../db.mjs';
import { REGIONS, listRegions } from '../data/regions.mjs';
import { DIALECTS, REGION_DEFAULT_DIALECT, listDialects } from '../data/dialects.mjs';
import { SCAN_PRESETS } from '../data/clinicalDb.mjs';
import { SCAM_PRESETS } from '../data/scamPatterns.mjs';
import { computeAnalytics, computeContactStatus, getRankProgress } from '../data/gamification.mjs';
import { getRegionWeather } from '../services/weatherService.mjs';
import { getLlmStatus, updateLlmConfig } from '../services/llmClient.mjs';
import {
  analyzeMedicalScan,
  evaluateRegionalClimate,
  evaluateScamCheck,
  polishChildReply,
  processElderChat
} from '../services/agentEngine.mjs';

export function createApiRouter({ broadcast, getServerNetworkInfo }) {
  const router = express.Router();

  async function buildStateSnapshot() {
    const profile = getProfile();
    const weather = await getRegionWeather(profile.region_id, profile.simulated_weather_mode);
    const climateInsight = evaluateRegionalClimate({ profile, weather });
    const medications = db.prepare('SELECT * FROM medications ORDER BY remaining_days ASC, id ASC').all();
    const messages = db.prepare('SELECT * FROM messages ORDER BY id DESC LIMIT 30').all().reverse().map((m) => ({
      ...m,
      child_summary: m.child_summary_json ? JSON.parse(m.child_summary_json) : null,
      ai_trace: m.ai_trace_json ? JSON.parse(m.ai_trace_json) : []
    }));
    const alerts = db.prepare('SELECT * FROM alerts ORDER BY id DESC LIMIT 25').all().map((a) => ({
      ...a,
      sop_steps: JSON.parse(a.sop_steps_json || '[]'),
      ai_trace: a.ai_trace_json ? JSON.parse(a.ai_trace_json) : []
    }));
    const signals = db.prepare('SELECT * FROM signals ORDER BY id DESC LIMIT 20').all();
    const scamChecks = db.prepare('SELECT * FROM scam_checks ORDER BY id DESC LIMIT 15').all().map((s) => ({
      ...s,
      tactics: JSON.parse(s.tactics_json || '[]'),
      ai_trace: s.ai_trace_json ? JSON.parse(s.ai_trace_json) : []
    }));
    const labReports = db.prepare('SELECT * FROM lab_reports ORDER BY id ASC').all().map((r) => ({
      ...r,
      findings: JSON.parse(r.findings_json || '[]')
    }));
    const pulseLogs = db.prepare('SELECT * FROM pulse_logs ORDER BY id DESC LIMIT 20').all();
    const pointLogs = db.prepare('SELECT * FROM point_logs ORDER BY id DESC LIMIT 25').all();

    const hoursSinceActive = Number(
      ((Date.now() - new Date(profile.last_active_at).getTime()) / (3600 * 1000)).toFixed(1)
    );
    const pulseStatus =
      hoursSinceActive >= profile.silent_threshold_hours
        ? 'overdue'
        : hoursSinceActive >= profile.silent_threshold_hours * 0.7
        ? 'attention'
        : 'healthy';

    const pulse = {
      hoursSinceActive,
      thresholdHours: profile.silent_threshold_hours,
      status: pulseStatus,
      lastActiveAt: profile.last_active_at,
      lastActiveSource: profile.last_active_source,
      logs: pulseLogs
    };
    const contact = computeContactStatus(profile);
    const gamification = {
      elder: getRankProgress(profile.elder_points, 'elder'),
      child: getRankProgress(profile.child_points, 'child'),
      logs: pointLogs
    };
    const analytics = computeAnalytics({
      profile,
      medications,
      scamChecks,
      alerts,
      pulse,
      contact,
      climateInsight,
      pointLogs
    });

    return {
      profile,
      pulse,
      contact,
      gamification,
      analytics,
      climateInsight,
      regions: listRegions(),
      dialects: listDialects(),
      activeDialect: DIALECTS[profile.dialect_id] || DIALECTS.mandarin,
      medications,
      messages,
      alerts,
      signals,
      scamChecks,
      labReports,
      presets: {
        scans: Object.values(SCAN_PRESETS),
        scams: SCAM_PRESETS
      },
      llmStatus: getLlmStatus(),
      network: getServerNetworkInfo()
    };
  }

  function insertAlert(alert, aiTrace = []) {
    const now = new Date().toISOString();
    const res = db
      .prepare(
        `INSERT INTO alerts (category, severity, title, summary, elder_quote, sop_steps_json, emotional_gap, status, ai_trace_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'open', ?, ?)`
      )
      .run(
        alert.category,
        alert.severity,
        alert.title,
        alert.summary,
        alert.elder_quote || '',
        JSON.stringify(alert.sop_steps || []),
        alert.emotional_gap || '',
        JSON.stringify(aiTrace),
        now
      );
    const created = db.prepare('SELECT * FROM alerts WHERE id = ?').get(res.lastInsertRowid);
    return {
      ...created,
      sop_steps: JSON.parse(created.sop_steps_json || '[]'),
      ai_trace: aiTrace
    };
  }

  // Full state bootstrap
  router.get('/state', async (_req, res) => {
    try {
      const state = await buildStateSnapshot();
      res.json(state);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Switch region, dialect, or extreme weather simulation
  router.post('/profile/region', async (req, res) => {
    try {
      const { regionId, simulatedWeatherMode, dialectId, syncDialect = true } = req.body || {};
      const profile = getProfile();
      const nextRegionId = regionId && REGIONS[regionId] ? regionId : profile.region_id;
      const nextRegion = REGIONS[nextRegionId];
      const nextSim = simulatedWeatherMode || profile.simulated_weather_mode;
      const nextDialect =
        dialectId && DIALECTS[dialectId]
          ? dialectId
          : regionId && syncDialect && REGION_DEFAULT_DIALECT[nextRegionId]
          ? REGION_DEFAULT_DIALECT[nextRegionId]
          : profile.dialect_id;

      db.prepare('UPDATE elder_profile SET region_id = ?, city_name = ?, dialect_id = ?, simulated_weather_mode = ? WHERE id = 1').run(
        nextRegion.id,
        nextRegion.city,
        nextDialect,
        nextSim
      );

      const state = await buildStateSnapshot();
      broadcast('state_updated', { reason: 'region_or_dialect_changed', climateInsight: state.climateInsight });
      res.json(state);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.post('/profile/dialect', async (req, res) => {
    try {
      const { dialectId } = req.body || {};
      if (!dialectId || !DIALECTS[dialectId]) {
        return res.status(400).json({ error: '不支持的方言类型' });
      }
      db.prepare('UPDATE elder_profile SET dialect_id = ? WHERE id = 1').run(dialectId);
      const state = await buildStateSnapshot();
      broadcast('state_updated', { reason: 'dialect_changed', aiTrace: state.climateInsight.aiTrace });
      res.json(state);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Update LLM API settings at runtime
  router.post('/settings/llm', (req, res) => {
    const status = updateLlmConfig(req.body || {});
    broadcast('llm_updated', status);
    res.json(status);
  });

  // Elder Chat (Voice / Text) — triggers RedFlagTriage, SilentSignal, GeoClimate & KinTranslator
  router.post('/elder/chat', async (req, res) => {
    try {
      const { text } = req.body || {};
      if (!text || !text.trim()) {
        return res.status(400).json({ error: '请先说一句话或输入内容' });
      }
      const profile = getProfile();
      const region = REGIONS[profile.region_id] || REGIONS.harbin;
      const weather = await getRegionWeather(profile.region_id, profile.simulated_weather_mode);
      const existingMeds = db.prepare('SELECT * FROM medications').all();

      touchPulse('语音/对话互动', `老人发来语音/消息：“${text.trim().slice(0, 26)}”`);

      const out = await processElderChat({
        text: text.trim(),
        profile,
        region,
        weather,
        existingMeds
      });

      const now = new Date().toISOString();
      db.prepare(
        `INSERT INTO messages (sender, original_text, display_text, child_summary_json, agent_type, risk_level, ai_trace_json, created_at)
         VALUES ('elder', ?, ?, ?, ?, ?, ?, ?)`
      ).run(text.trim(), text.trim(), JSON.stringify(out.childSummary), out.agentType, out.riskLevel, JSON.stringify(out.aiTrace), now);

      db.prepare(
        `INSERT INTO messages (sender, original_text, display_text, agent_type, risk_level, ai_trace_json, created_at)
         VALUES ('ai', ?, ?, ?, ?, ?, ?)`
      ).run(out.elderReply, out.elderReply, out.agentType, out.riskLevel, JSON.stringify(out.aiTrace), new Date(Date.now() + 20).toISOString());

      for (const sig of out.newSignals || []) {
        db.prepare(
          `INSERT INTO signals (signal_type, title, evidence, occurrence_count, suggested_call_script, status, created_at)
           VALUES (?, ?, ?, 1, ?, 'active', ?)`
        ).run(sig.signal_type, sig.title, sig.evidence, sig.suggested_call_script, now);
      }

      let createdAlert = null;
      if (out.alertToCreate) {
        createdAlert = insertAlert(out.alertToCreate, out.aiTrace);
        broadcast('emergency_alert', createdAlert);
      }

      const state = await buildStateSnapshot();
      broadcast('state_updated', { reason: 'elder_chat', aiTrace: out.aiTrace });
      res.json({ result: out, createdAlert, state });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Child Polish & Send Warm Message back to Elder
  router.post('/child/polish', async (req, res) => {
    try {
      const { text } = req.body || {};
      if (!text || !text.trim()) return res.status(400).json({ error: '请输入要润色的话' });
      const profile = getProfile();
      const result = await polishChildReply({ rawReply: text.trim(), profile });
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.post('/child/message', async (req, res) => {
    try {
      const { text, polishedFromText = null } = req.body || {};
      if (!text || !text.trim()) return res.status(400).json({ error: '消息不能为空' });
      const now = new Date().toISOString();
      db.prepare(
        `INSERT INTO messages (sender, original_text, display_text, polished_from_text, agent_type, risk_level, created_at)
         VALUES ('child', ?, ?, ?, 'KinTranslator', 'safe', ?)`
      ).run(polishedFromText || text.trim(), text.trim(), polishedFromText, now);

      const pts = polishedFromText ? 25 : 15;
      const reason = polishedFromText ? '使用AI温柔润色主动暖心问候父母' : '主动给父母发去日常关照消息';
      const before = getRankProgress(getProfile().child_points, 'child');
      awardPoints('child', pts, reason);
      recordChildContact();
      const after = getRankProgress(getProfile().child_points, 'child');
      const reward = { role: 'child', delta: pts, reason, leveledUp: after.level > before.level, newTitle: after.title };

      const state = await buildStateSnapshot();
      broadcast('child_message', { text: text.trim(), polishedFromText, created_at: now });
      broadcast('points_awarded', reward);
      broadcast('state_updated', { reason: 'child_message' });
      res.json({ reward, state });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Anti-Scam EmpathyShield Verification
  router.post('/scam/check', async (req, res) => {
    try {
      const { text } = req.body || {};
      if (!text || !text.trim()) return res.status(400).json({ error: '请粘贴或输入需要核验的内容' });
      const profile = getProfile();
      const region = REGIONS[profile.region_id] || REGIONS.harbin;

      touchPulse('防坑核验', '主动发起养生/防骗信息核查');

      const out = await evaluateScamCheck({ text: text.trim(), profile, region });
      const now = new Date().toISOString();
      db.prepare(
        `INSERT INTO scam_checks (input_text, scam_type, risk_score, risk_level, tactics_json, gentle_reply, emotional_gap_insight, child_alert_sent, ai_trace_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        text.trim(),
        out.scamType,
        out.riskScore,
        out.riskLevel,
        JSON.stringify(out.tactics),
        out.gentleReply,
        out.emotionalGapInsight,
        out.shouldAlertChild ? 1 : 0,
        JSON.stringify(out.aiTrace),
        now
      );

      let createdAlert = null;
      if (out.shouldAlertChild) {
        createdAlert = insertAlert(
          {
            category: 'scam',
            severity: out.riskLevel === 'critical' ? 'critical' : 'high',
            title: `防坑拦截：${out.scamType}（风险分 ${out.riskScore}）`,
            summary: `AI已用“护自尊顺毛版”语音温和劝阻父母，避免直接冲突。请留意父母背后的情感/健康缺口并择机温暖补位。`,
            elder_quote: text.trim().slice(0, 160),
            sop_steps: [
              '不要指责父母“怎么老信骗子”，先夸父母“先发给AI核实太明智了”',
              `关注情绪根因：${out.emotionalGapInsight}`,
              out.riskScore >= 95 ? '若涉及银行卡/验证码，立即电话确认未点击链接并帮开启银行转账限额' : '今晚5分钟电话顺口安抚并解决父母关心的健康问题'
            ],
            emotional_gap: out.emotionalGapInsight
          },
          out.aiTrace
        );
        broadcast('emergency_alert', createdAlert);
      }

      const scamPts = out.shouldAlertChild ? 50 : 30;
      const scamReason = out.shouldAlertChild ? `主动核验并成功规避高危骗局（${out.scamType.slice(0, 12)}）` : '主动发起防坑信息核查，安全意识满分';
      const beforeRank = getRankProgress(getProfile().elder_points, 'elder');
      awardPoints('elder', scamPts, scamReason);
      const afterRank = getRankProgress(getProfile().elder_points, 'elder');
      const reward = { role: 'elder', delta: scamPts, reason: scamReason, leveledUp: afterRank.level > beforeRank.level, newTitle: afterRank.title };

      const state = await buildStateSnapshot();
      broadcast('points_awarded', reward);
      broadcast('state_updated', { reason: 'scam_checked', aiTrace: out.aiTrace });
      res.json({ result: out, createdAlert, reward, state });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Pillbox & Lab Report Multimodal Audit
  router.post('/meds/scan', async (req, res) => {
    try {
      const { scanType = 'medication', presetId = null, rawText = '', imageDataUrl = null, addToCabinet = false } = req.body || {};
      const profile = getProfile();
      const region = REGIONS[profile.region_id] || REGIONS.harbin;
      const weather = await getRegionWeather(profile.region_id, profile.simulated_weather_mode);
      const existingMeds = db.prepare('SELECT * FROM medications').all();

      touchPulse(scanType === 'lab' ? '拍化验单解读' : '拍药盒安全核查', '主动拍照核查用药或体检报告');

      const out = await analyzeMedicalScan({
        scanType,
        presetId,
        rawText,
        imageDataUrl,
        existingMeds,
        profile,
        region,
        weather
      });

      const now = new Date().toISOString();
      if (out.scanType === 'lab') {
        const d = new Date();
        const reportDate = `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        db.prepare(
          `INSERT INTO lab_reports (report_date, title, systolic_bp, diastolic_bp, fasting_glucose, uric_acid, findings_json, plain_summary, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(
          reportDate,
          out.title,
          out.metrics.systolic,
          out.metrics.diastolic,
          out.metrics.fastingGlucose,
          out.metrics.uricAcid,
          JSON.stringify(out.findings),
          out.plainSummary,
          now
        );
      } else if (addToCabinet && out.incomingDrugs?.length) {
        const d = out.incomingDrugs[0];
        db.prepare(
          `INSERT INTO medications (name, brand_name, generic_ingredient, category, dosage, schedule, remaining_days, storage_rule, taken_today, notes, created_at)
           VALUES (?, ?, ?, ?, ?, ?, 14, ?, 0, ?, ?)`
        ).run(d.name, d.brand_name, d.generic_ingredient, d.category, d.dosage, d.schedule, d.storage_rule, d.warningNote || '', now);
      }

      let createdAlert = null;
      if (out.childAlert) {
        createdAlert = insertAlert(out.childAlert, out.aiTrace);
        broadcast('emergency_alert', createdAlert);
      }

      const medPts = out.conflicts?.length > 0 ? 45 : 30;
      const medReason = out.conflicts?.length > 0 ? '吃药前主动拍照核查，成功避开高危用药冲突！' : '主动拍药盒/化验单归档管理慢病健康';
      const beforeMed = getRankProgress(getProfile().elder_points, 'elder');
      awardPoints('elder', medPts, medReason);
      const afterMed = getRankProgress(getProfile().elder_points, 'elder');
      const reward = { role: 'elder', delta: medPts, reason: medReason, leveledUp: afterMed.level > beforeMed.level, newTitle: afterMed.title };

      const state = await buildStateSnapshot();
      broadcast('points_awarded', reward);
      broadcast('state_updated', { reason: 'medical_scan', aiTrace: out.aiTrace });
      res.json({ result: out, createdAlert, reward, state });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Medication check-off (also naturally renews passive safety pulse!)
  router.post('/meds/:id/toggle', async (req, res) => {
    try {
      const med = db.prepare('SELECT * FROM medications WHERE id = ?').get(req.params.id);
      if (!med) return res.status(404).json({ error: '药物不存在' });
      const nextTaken = med.taken_today ? 0 : 1;
      db.prepare('UPDATE medications SET taken_today = ? WHERE id = ?').run(nextTaken, med.id);
      let reward = null;
      if (nextTaken === 1) {
        touchPulse('服药打卡', `已按时服用【${med.brand_name}】(${med.dosage})`);
        const before = getRankProgress(getProfile().elder_points, 'elder');
        awardPoints('elder', 10, `按时服药打卡【${med.brand_name}】防漏服重服`);
        const after = getRankProgress(getProfile().elder_points, 'elder');
        reward = { role: 'elder', delta: 10, reason: `按时服药打卡【${med.brand_name}】`, leveledUp: after.level > before.level, newTitle: after.title };
        broadcast('points_awarded', reward);
      }
      const state = await buildStateSnapshot();
      broadcast('state_updated', { reason: 'med_toggled' });
      res.json({ reward, state });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Refill medication (Child one-click restock)
  router.post('/meds/:id/refill', async (req, res) => {
    try {
      const med = db.prepare('SELECT * FROM medications WHERE id = ?').get(req.params.id);
      if (!med) return res.status(404).json({ error: '药物不存在' });
      db.prepare('UPDATE medications SET remaining_days = remaining_days + 30 WHERE id = ?').run(med.id);
      const before = getRankProgress(getProfile().child_points, 'child');
      awardPoints('child', 15, `及时为父母代购补货【${med.brand_name}】防断药`);
      const after = getRankProgress(getProfile().child_points, 'child');
      const reward = { role: 'child', delta: 15, reason: `及时补货【${med.brand_name}】防断药`, leveledUp: after.level > before.level, newTitle: after.title };
      const state = await buildStateSnapshot();
      broadcast('points_awarded', reward);
      broadcast('state_updated', { reason: 'med_refilled' });
      res.json({ reward, state });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Emergency SOS / Fall Detection / Inactivity Simulation
  router.post('/safety/trigger', async (req, res) => {
    try {
      const { type = 'sos', detail = '', coords = null } = req.body || {};
      const profile = getProfile();
      const trace = [
        { agent: 'SafetySentinel', step: `触发独居安全哨兵 (${type})`, detail: detail || '紧急主动/自动触发' },
        { agent: 'SafetySentinel', step: '打包120电子保命卡与社区网格授权', detail: `血型${profile.blood_type}｜过敏[${profile.allergies.join('、')}]｜含抗血小板药物提示` }
      ];

      let alertPayload;
      if (type === 'fall') {
        alertPayload = {
          category: 'fall',
          severity: 'critical',
          title: '【高危】手机传感器检测到疑似居家跌倒且30秒未响应！',
          summary: `${detail || '加速度冲击+静止特征触发跌倒警报，语音倒计时询问无应答'}。${coords ? `当前定位：${coords}。` : ''}因老人长期服用拜阿司匹林，需高度警惕跌倒外伤出血！`,
          elder_quote: '跌倒传感器自动呼救',
          sop_steps: [
            '立即拨打父母电话/微信视频确认意识与外伤情况',
            `若2分钟无应答，立刻联系社区微网格员（${profile.community_grid_contact}）凭应急协防授权协同民警上门`,
            '呼叫120时直接出示【电子保命卡】（A型血 / 青霉素过敏 / 在服拜阿司匹林）'
          ],
          emotional_gap: '独居跌倒最怕陷入无助恐慌，接通电话后请第一时间稳定父母情绪，切勿催促强行爬起。'
        };
      } else if (type === 'inactivity') {
        const overdueIso = new Date(Date.now() - (profile.silent_threshold_hours + 3.5) * 3600 * 1000).toISOString();
        db.prepare('UPDATE elder_profile SET last_active_at = ?, last_active_source = ? WHERE id = 1').run(
          overdueIso,
          '昨日晚间收听播报（已超时未活跃）'
        );
        alertPayload = {
          category: 'inactivity',
          severity: 'critical',
          title: `无感平安脉搏超时预警：已超过 ${profile.silent_threshold_hours + 3} 小时无任何活跃痕迹！`,
          summary: `系统已于30分钟前自动发起温柔AI语音问候试探，但未收到老人回应。已自动升级至子女端与社区微网格协同预案。`,
          elder_quote: '无感平安脉搏超时分级唤醒',
          sop_steps: [
            '第1级（已完成）：AI 温和语音唤醒与响铃试探未应答',
            '第2级（当前）：请子女立即拨打老人电话或联系隔壁熟识邻居敲门确认',
            `第3级（法治破冰通道）：如仍失联，出示【电子保命卡】中的提前签署应急授权，联动 ${profile.community_grid_contact} 依法上门排查`
          ],
          emotional_gap: '无感脉搏不安装侵犯隐私的摄像头，既守住老人居家尊严，又彻底杜绝“独居意外无人知”的悲剧。'
        };
      } else {
        touchPulse('紧急SOS呼救', '老人按下大字红色一键急救按钮');
        alertPayload = {
          category: 'sos',
          severity: 'critical',
          title: '【最高紧急】父母主动按下大字一键 SOS 急救呼救！',
          summary: `老人位于【${profile.address}】触发一键呼救${coords ? `（GPS: ${coords}）` : ''}。${detail || '请第一时间电话联系确认安全！'}`,
          elder_quote: detail || '父母主动按下红色SOS急救键',
          sop_steps: [
            `立即一键拨打父母电话或发起视频通话`,
            '若无法接通，立刻点击下方【120电子保命卡】向急救中心报送过敏史与在服药物',
            `同步呼叫社区应急微网格：${profile.community_grid_contact}`
          ],
          emotional_gap: '老人主动按SOS说明情况非常紧急，请立刻放下手头工作响应！'
        };
      }

      const createdAlert = insertAlert(alertPayload, trace);
      const state = await buildStateSnapshot();
      broadcast('emergency_alert', createdAlert);
      broadcast('state_updated', { reason: `safety_${type}`, aiTrace: trace });
      res.json({ createdAlert, state });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Renew passive pulse ("报平安")
  router.post('/safety/checkin', async (req, res) => {
    try {
      const { source = '一键报平安', detail = '老人点击确认当前平安舒心' } = req.body || {};
      touchPulse(source, detail);
      db.prepare("UPDATE alerts SET status = 'resolved' WHERE category = 'inactivity' AND status = 'open'").run();
      const before = getRankProgress(getProfile().elder_points, 'elder');
      awardPoints('elder', 15, `${source} · 科学避险报平安`);
      const after = getRankProgress(getProfile().elder_points, 'elder');
      const reward = { role: 'elder', delta: 15, reason: `${source} · 科学避险报平安`, leveledUp: after.level > before.level, newTitle: after.title };
      const state = await buildStateSnapshot();
      broadcast('points_awarded', reward);
      broadcast('state_updated', { reason: 'pulse_renewed' });
      res.json({ reward, state });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Acknowledge / resolve alerts & signals
  router.post('/alerts/:id/status', async (req, res) => {
    try {
      const { status = 'resolved' } = req.body || {};
      db.prepare('UPDATE alerts SET status = ? WHERE id = ?').run(status, req.params.id);
      let reward = null;
      if (status === 'resolved') {
        recordChildContact();
        const before = getRankProgress(getProfile().child_points, 'child');
        awardPoints('child', 25, '及时响应并妥善处置父母风险告警');
        const after = getRankProgress(getProfile().child_points, 'child');
        reward = { role: 'child', delta: 25, reason: '及时响应并处置父母风险告警', leveledUp: after.level > before.level, newTitle: after.title };
        broadcast('points_awarded', reward);
      }
      const state = await buildStateSnapshot();
      broadcast('state_updated', { reason: 'alert_updated' });
      res.json({ reward, state });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.post('/signals/:id/done', async (req, res) => {
    try {
      db.prepare("UPDATE signals SET status = 'done' WHERE id = ?").run(req.params.id);
      recordChildContact();
      const before = getRankProgress(getProfile().child_points, 'child');
      awardPoints('child', 20, '主动跟进《亲情行动卡》电话关心父母');
      const after = getRankProgress(getProfile().child_points, 'child');
      const reward = { role: 'child', delta: 20, reason: '主动跟进《亲情行动卡》关心父母', leveledUp: after.level > before.level, newTitle: after.title };
      const state = await buildStateSnapshot();
      broadcast('points_awarded', reward);
      broadcast('state_updated', { reason: 'signal_done' });
      res.json({ reward, state });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Reset hackathon demo data cleanly
  router.post('/demo/reset', async (_req, res) => {
    try {
      resetDemoData();
      const state = await buildStateSnapshot();
      broadcast('state_updated', { reason: 'demo_reset' });
      res.json({ state });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Update elder profile (Child perspective: real editable profile, allergies, chronic diseases, threshold & community grid)
  router.post('/profile/update', async (req, res) => {
    try {
      const p = req.body || {};
      const cur = getProfile();
      db.prepare(`
        UPDATE elder_profile
        SET name = ?, age = ?, elder_title = ?, blood_type = ?, address = ?,
            allergies_json = ?, chronic_conditions_json = ?, child_name = ?,
            child_phone = ?, community_grid_contact = ?, silent_threshold_hours = ?,
            child_contact_threshold_hours = ?
        WHERE id = 1
      `).run(
        p.name?.trim() || cur.name,
        Number(p.age) || cur.age,
        p.elder_title?.trim() || cur.elder_title,
        p.blood_type?.trim() || cur.blood_type,
        p.address?.trim() || cur.address,
        JSON.stringify(Array.isArray(p.allergies) ? p.allergies : cur.allergies),
        JSON.stringify(Array.isArray(p.chronic_conditions) ? p.chronic_conditions : cur.chronic_conditions),
        p.child_name?.trim() || cur.child_name,
        p.child_phone?.trim() || cur.child_phone,
        p.community_grid_contact?.trim() || cur.community_grid_contact,
        Number(p.silent_threshold_hours) || cur.silent_threshold_hours,
        Number(p.child_contact_threshold_hours) || cur.child_contact_threshold_hours
      );
      const state = await buildStateSnapshot();
      broadcast('state_updated', { reason: 'profile_updated' });
      res.json({ state });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Custom / Preset Avatar update for Elder or Child
  router.post('/profile/avatar', async (req, res) => {
    try {
      const { role, avatar } = req.body || {};
      if (!avatar || (role !== 'elder' && role !== 'child')) {
        return res.status(400).json({ error: '无效的头像参数' });
      }
      const col = role === 'child' ? 'child_avatar' : 'elder_avatar';
      db.prepare(`UPDATE elder_profile SET ${col} = ? WHERE id = 1`).run(avatar);
      const state = await buildStateSnapshot();
      broadcast('state_updated', { reason: 'avatar_updated' });
      res.json({ state });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Child logs active call / video check-in (resets contact gap + awards points)
  router.post('/contact/log', async (req, res) => {
    try {
      const { channel = '电话/视频问候' } = req.body || {};
      recordChildContact();
      const before = getRankProgress(getProfile().child_points, 'child');
      awardPoints('child', 20, `主动向父母发起【${channel}】温暖陪伴`);
      const after = getRankProgress(getProfile().child_points, 'child');
      const reward = { role: 'child', delta: 20, reason: `主动发起【${channel}】陪伴父母`, leveledUp: after.level > before.level, newTitle: after.title };
      const state = await buildStateSnapshot();
      broadcast('points_awarded', reward);
      broadcast('state_updated', { reason: 'child_contact_logged' });
      res.json({ reward, state });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Simulate long contact gap (e.g. 74 hours without child contacting elder)
  router.post('/contact/simulate-gap', async (_req, res) => {
    try {
      const profile = getProfile();
      const overdueAt = new Date(Date.now() - 74 * 3600 * 1000).toISOString();
      db.prepare('UPDATE elder_profile SET last_child_contact_at = ? WHERE id = 1').run(overdueAt);
      const createdAlert = insertAlert(
        {
          category: 'contact_gap',
          severity: 'high',
          title: `⏳ 亲情久未联系提醒：您已超过 3 天未主动联络${profile.elder_title}了`,
          summary: `距离您上次主动给${profile.name}发消息或通话已过去 74 小时（超出预设 ${profile.child_contact_threshold_hours} 小时亲情陪伴阈值）。老人常报喜不报忧，今天抽 3 分钟问一声好吧！`,
          elder_quote: 'AI 亲情陪伴监测提醒',
          sop_steps: [
            '点击上方“记一次暖心通话”或用“温柔润色”发去一句30字问候（立刻获得 +20 亲情积分）',
            '顺口聊聊父母最近关注的膝盖保暖或天气变化，让老人感受到被惦记'
          ],
          emotional_gap: '独居老人最容易陷入“怕打扰孩子”的沉默，子女哪怕 2 分钟的主动问候，就能极大降低情感诈骗风险。'
        },
        [{ agent: 'KinshipGuard', step: '亲情联络断档检测', detail: `距上次主动联系 74h ≥ 阈值 ${profile.child_contact_threshold_hours}h → 触发温和提醒` }]
      );
      const state = await buildStateSnapshot();
      broadcast('emergency_alert', createdAlert);
      broadcast('state_updated', { reason: 'contact_gap_simulated' });
      res.json({ createdAlert, state });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Award points when child shares weekly report to family group
  router.post('/rewards/weekly-share', async (_req, res) => {
    try {
      const before = getRankProgress(getProfile().child_points, 'child');
      awardPoints('child', 15, '分享《本周亲情守护周报》动员家族协同');
      const after = getRankProgress(getProfile().child_points, 'child');
      const reward = { role: 'child', delta: 15, reason: '分享家族守护周报，凝聚亲情合力', leveledUp: after.level > before.level, newTitle: after.title };
      const state = await buildStateSnapshot();
      broadcast('points_awarded', reward);
      broadcast('state_updated', { reason: 'weekly_shared' });
      res.json({ reward, state });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  return router;
}
