export interface AiTraceStep {
  agent: string;
  step: string;
  detail: string;
}

export interface ElderProfile {
  id: number;
  name: string;
  age: number;
  gender: string;
  region_id: string;
  city_name: string;
  address: string;
  living_status: string;
  blood_type: string;
  allergies: string[];
  chronic_conditions: string[];
  child_name: string;
  child_phone: string;
  elder_title: string;
  community_grid_contact: string;
  door_access_note: string;
  voice_style: string;
  dialect_id: string;
  elder_avatar: string;
  child_avatar: string;
  elder_points: number;
  child_points: number;
  last_child_contact_at: string;
  child_contact_threshold_hours: number;
  silent_threshold_hours: number;
  last_active_at: string;
  last_active_source: string;
  simulated_weather_mode: string;
}

export interface WeatherInfo {
  source: string;
  simulatedMode: string;
  simulationLabel: string;
  city: string;
  tempC: number;
  apparentTempC: number;
  humidity: number;
  windKmh: number;
  uvIndex: number;
  tempSwingC: number;
  condition: string;
  aqiLabel: string;
  updatedAt: string;
}

export interface RegionInfo {
  id: string;
  city: string;
  province: string;
  zoneName: string;
  dialectStyle: string;
  diseaseRisks: Array<{
    name: string;
    trigger: string;
    severity: string;
    advice: string;
  }>;
  dietNotes: string[];
  drugStorageAlert: string;
  localScams: string[];
}

export interface ClimateInsight {
  region: RegionInfo;
  weather: WeatherInfo;
  riskScore: number;
  riskLevel: 'low' | 'medium' | 'high';
  dynamicAlerts: Array<{
    level: string;
    title: string;
    detail: string;
  }>;
  elderBroadcast: string;
  standardBroadcast?: string;
  aiTrace: AiTraceStep[];
}

export interface Medication {
  id: number;
  name: string;
  brand_name: string;
  generic_ingredient: string;
  category: 'prescription' | 'otc' | 'supplement';
  dosage: string;
  schedule: string;
  remaining_days: number;
  storage_rule: string;
  taken_today: number;
  notes: string;
  created_at: string;
}

export interface ChildSummary {
  headline: string;
  mood: string;
  keyPoints: string[];
  suggestedReply: string;
}

export interface ChatMessage {
  id: number;
  sender: 'elder' | 'ai' | 'child';
  original_text: string;
  display_text: string;
  child_summary: ChildSummary | null;
  polished_from_text: string | null;
  agent_type: string;
  risk_level: string;
  ai_trace: AiTraceStep[];
  created_at: string;
}

export interface AlertItem {
  id: number;
  category: string;
  severity: 'info' | 'warning' | 'high' | 'critical';
  title: string;
  summary: string;
  elder_quote: string;
  sop_steps: string[];
  emotional_gap: string;
  status: 'open' | 'acknowledged' | 'resolved';
  ai_trace: AiTraceStep[];
  created_at: string;
}

export interface SignalItem {
  id: number;
  signal_type: 'health_chronic' | 'cognitive_forget' | 'emotional_lonely' | 'grooming_scam' | 'life_hazard';
  title: string;
  evidence: string;
  occurrence_count: number;
  suggested_call_script: string;
  status: 'active' | 'done';
  created_at: string;
}

export interface ScamCheckItem {
  id: number;
  input_text: string;
  scam_type: string;
  risk_score: number;
  risk_level: string;
  tactics: string[];
  gentle_reply: string;
  emotional_gap_insight: string;
  child_alert_sent: number;
  ai_trace: AiTraceStep[];
  created_at: string;
}

export interface LabReport {
  id: number;
  report_date: string;
  title: string;
  systolic_bp: number;
  diastolic_bp: number;
  fasting_glucose: number;
  uric_acid: number;
  findings: Array<{ metric: string; value: string; status: string; ref?: string; plain?: string }>;
  plain_summary: string;
  created_at: string;
}

export interface DialectInfo {
  id: string;
  name: string;
  shortName: string;
  regionHint: string;
  speechLang: string;
  speechRate: number;
  speechPitch: number;
  sampleGreeting?: string;
  quickChips: Array<{ label: string; text: string; danger: boolean }>;
}

export interface RankProgress {
  points: number;
  level: number;
  title: string;
  badge: string;
  color: string;
  desc: string;
  nextTitle: string;
  nextBadge: string;
  nextThreshold: number;
  pointsToNext: number;
  progressPct: number;
  ladder: Array<{ level: number; min: number; title: string; badge: string; color: string; desc: string }>;
}

export interface PointLog {
  id: number;
  role: 'elder' | 'child';
  delta: number;
  reason: string;
  created_at: string;
}

export interface RewardEvent {
  role: 'elder' | 'child';
  delta: number;
  reason: string;
  leveledUp?: boolean;
  newTitle?: string;
}

export interface ContactStatus {
  lastContactAt: string;
  thresholdHours: number;
  hoursSince: number;
  daysSince: number;
  status: 'warm' | 'warning' | 'overdue';
  overdue: boolean;
  progressPct: number;
}

export interface AnalyticsData {
  rings: {
    safetyPct: number;
    medPct: number;
    kinshipPct: number;
    overallScore: number;
  };
  radarData: Array<{ subject: string; score: number; fullMark: number }>;
  weeklyActivity: Array<{ day: string; 父母活跃度: number; 亲人联络分: number }>;
  defenseBreakdown: Array<{ name: string; value: number; color: string }>;
}

export interface AppState {
  profile: ElderProfile;
  pulse: {
    hoursSinceActive: number;
    thresholdHours: number;
    status: 'healthy' | 'attention' | 'overdue';
    lastActiveAt: string;
    lastActiveSource: string;
    logs: Array<{ id: number; source: string; detail: string; created_at: string }>;
  };
  contact: ContactStatus;
  gamification: {
    elder: RankProgress;
    child: RankProgress;
    logs: PointLog[];
  };
  analytics: AnalyticsData;
  climateInsight: ClimateInsight;
  regions: Array<{ id: string; city: string; province: string; zoneName: string }>;
  dialects: DialectInfo[];
  activeDialect: DialectInfo;
  medications: Medication[];
  messages: ChatMessage[];
  alerts: AlertItem[];
  signals: SignalItem[];
  scamChecks: ScamCheckItem[];
  labReports: LabReport[];
  presets: {
    scans: Array<{ id: string; type: string; label: string; subtitle: string; rawText: string }>;
    scams: Array<{ id: string; label: string; text: string }>;
  };
  llmStatus: {
    configured: boolean;
    baseUrl: string;
    model: string;
    visionModel: string;
    mode: string;
  };
  network: {
    port: number;
    lanIp: string;
    elderMobileUrl: string;
    childUrl: string;
    demoUrl: string;
  };
}
