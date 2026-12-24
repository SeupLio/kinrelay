// 双向正向激励（积分 + 荣誉头衔）、亲情久未联系预警 & 五维家庭守护力数据可视化计算引擎

export const ELDER_TITLES = [
  { level: 1, min: 0, title: '居家养生新秀', badge: '🌿', color: '#185B50', desc: '迈出科学智慧居家养老的第一步' },
  { level: 2, min: 120, title: '防骗机灵星', badge: '🛡️', color: '#1F7A68', desc: '火眼金睛不轻信，守牢咱家养老钱' },
  { level: 3, min: 260, title: '社区银发智多星', badge: '⭐', color: '#C96B28', desc: '懂药理、辨谣言，邻里都夸您明白' },
  { level: 4, min: 480, title: '家族健康定海神针', badge: '🏆', color: '#B45309', desc: '科学控慢病、从容避风险的家族榜样' },
  { level: 5, min: 800, title: '百岁安康守护大师', badge: '👑', color: '#9A3412', desc: '身心舒畅、安康长寿的最高荣誉' }
];

export const CHILD_TITLES = [
  { level: 1, min: 0, title: '暖心联络员', badge: '💌', color: '#185B50', desc: '再忙也记得给家里留一盏心灯' },
  { level: 2, min: 120, title: '细心云端守护者', badge: '🌤️', color: '#1F7A68', desc: '跨越千里关注父母用药与冷暖' },
  { level: 3, min: 260, title: '贴心孝道践行官', badge: '🏡', color: '#C96B28', desc: '善用温柔沟通，把关心落到实处' },
  { level: 4, min: 480, title: '家族亲情定盘星', badge: '🌟', color: '#B45309', desc: '凝聚家族合力，父母最踏实的靠山' },
  { level: 5, min: 800, title: '全能五星护航家人', badge: '👑', color: '#9A3412', desc: '科技赋能亲情的最高荣誉勋章' }
];

export function getRankProgress(points = 0, role = 'elder') {
  const ladder = role === 'child' ? CHILD_TITLES : ELDER_TITLES;
  let current = ladder[0];
  let next = ladder[1] || null;
  for (let i = 0; i < ladder.length; i++) {
    if (points >= ladder[i].min) {
      current = ladder[i];
      next = ladder[i + 1] || null;
    }
  }
  const span = next ? next.min - current.min : 1;
  const gained = next ? points - current.min : span;
  const progressPct = next ? Math.min(100, Math.max(0, Math.round((gained / span) * 100))) : 100;
  return {
    points,
    level: current.level,
    title: current.title,
    badge: current.badge,
    color: current.color,
    desc: current.desc,
    nextTitle: next ? next.title : '已达最高荣誉',
    nextBadge: next ? next.badge : '👑',
    nextThreshold: next ? next.min : current.min,
    pointsToNext: next ? Math.max(0, next.min - points) : 0,
    progressPct,
    ladder
  };
}

export function computeContactStatus(profile) {
  const lastAt = profile.last_child_contact_at || new Date(Date.now() - 19.5 * 3600 * 1000).toISOString();
  const threshold = Number(profile.child_contact_threshold_hours) || 48;
  const hoursSince = Number(((Date.now() - new Date(lastAt).getTime()) / (3600 * 1000)).toFixed(1));
  const daysSince = Number((hoursSince / 24).toFixed(1));
  const overdue = hoursSince >= threshold;
  const warning = !overdue && hoursSince >= threshold * 0.72;
  const status = overdue ? 'overdue' : warning ? 'warning' : 'warm';
  return {
    lastContactAt: lastAt,
    thresholdHours: threshold,
    hoursSince,
    daysSince,
    status,
    overdue,
    progressPct: Math.min(100, Math.round((hoursSince / threshold) * 100))
  };
}

export function computeAnalytics({ profile, medications, scamChecks, alerts, pulse, contact, climateInsight, pointLogs }) {
  const takenCount = medications.filter((m) => m.taken_today).length;
  const medAdherence = medications.length ? Math.round((takenCount / medications.length) * 100) : 100;
  const lowStockCount = medications.filter((m) => m.remaining_days <= 5).length;

  const openCritical = alerts.filter((a) => a.status === 'open' && a.severity === 'critical').length;

  // Five-dimension Family Guardian Radar (0-100)
  const medScore = Math.max(40, Math.min(100, Math.round(medAdherence * 0.7 + 30 - lowStockCount * 8)));
  const scamScore = Math.min(100, 74 + Math.min(26, scamChecks.length * 9 + Math.floor((profile.elder_points || 0) / 40)));
  const safetyScore = pulse.status === 'overdue' ? 35 : openCritical > 0 ? 58 : 94;
  const climateAdaptScore = Math.max(55, Math.min(98, 108 - Math.round((climateInsight.riskScore || 50) * 0.45)));
  const kinshipScore = contact.overdue
    ? Math.max(25, 62 - Math.round((contact.hoursSince - contact.thresholdHours) * 0.8))
    : contact.status === 'warning'
    ? 72
    : Math.min(100, 86 + Math.min(14, Math.floor((profile.child_points || 0) / 50)));

  const radarData = [
    { subject: '用药安全', score: medScore, fullMark: 100 },
    { subject: '防诈免疫', score: scamScore, fullMark: 100 },
    { subject: '居家平安', score: safetyScore, fullMark: 100 },
    { subject: '气候适配', score: climateAdaptScore, fullMark: 100 },
    { subject: '亲情陪伴', score: kinshipScore, fullMark: 100 }
  ];

  // Apple Fitness-style 3 concentric rings
  const rings = {
    safetyPct: safetyScore,
    medPct: medAdherence,
    kinshipPct: kinshipScore,
    overallScore: Math.round((medScore + scamScore + safetyScore + climateAdaptScore + kinshipScore) / 5)
  };

  // 7-day Elder Activity vs Child Contact Chart
  const dayNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const todayIdx = new Date().getDay();
  const basePattern = [
    { elder: 82, child: 2 },
    { elder: 76, child: 1 },
    { elder: 88, child: 3 },
    { elder: 71, child: 1 },
    { elder: 84, child: 2 },
    { elder: 79, child: contact.overdue ? 0 : 1 },
    { elder: pulse.status === 'overdue' ? 20 : Math.min(100, 74 + Math.min(26, (pulse.logs?.length || 0) * 5)), child: contact.overdue ? 0 : Math.min(5, 1 + (pointLogs || []).filter((l) => l.role === 'child').length) }
  ];

  const weeklyActivity = basePattern.map((item, offset) => {
    const dIdx = (todayIdx - (6 - offset) + 7) % 7;
    return {
      day: offset === 6 ? '今天' : dayNames[dIdx],
      父母活跃度: item.elder,
      亲人联络分: Math.min(100, item.child * 25)
    };
  });

  // Risk Defense Breakdown for Donut Chart
  const scamCount = scamChecks.length;
  const medAlertCount = alerts.filter((a) => a.category === 'medication').length;
  const emergencyCount = alerts.filter((a) => ['sos', 'fall', 'red_flag', 'inactivity'].includes(a.category)).length;
  const defenseBreakdown = [
    { name: '日常平安守望', value: Math.max(4, pulse.logs?.length || 3), color: '#185B50' },
    { name: '防坑护盾拦截', value: Math.max(1, scamCount), color: '#C96B28' },
    { name: '用药风险审计', value: Math.max(1, medAlertCount + takenCount), color: '#2F855A' },
    { name: '突发急症协同', value: Math.max(0, emergencyCount), color: '#C63830' }
  ].filter((x) => x.value > 0);

  return {
    rings,
    radarData,
    weeklyActivity,
    defenseBreakdown
  };
}
