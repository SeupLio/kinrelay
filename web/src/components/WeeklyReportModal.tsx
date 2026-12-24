import React, { useState } from 'react';
import { Check, Copy, FileHeart, Share2, X } from 'lucide-react';
import type { AppState, RewardEvent } from '../types';
import { api } from '../lib/api';

interface Props {
  open: boolean;
  onClose: () => void;
  state: AppState;
  onStateChange?: (next: AppState) => void;
  onReward?: (reward?: RewardEvent | null) => void;
}

export const WeeklyReportModal: React.FC<Props> = ({ open, onClose, state, onStateChange, onReward }) => {
  const [copied, setCopied] = useState(false);
  if (!open) return null;

  const { profile, medications, signals, scamChecks, labReports, climateInsight, pulse, alerts } = state;
  const takenCount = medications.filter((m) => m.taken_today).length;
  const adherencePct = medications.length ? Math.round((takenCount / medications.length) * 100) : 100;
  const latestLab = labReports[labReports.length - 1];
  const activeSignals = signals.filter((s) => s.status === 'active');
  const lowStock = medications.filter((m) => m.remaining_days <= 7);

  const shareText = [
    `【亲声替班 · 本周家庭守护周报】`,
    `守护对象：${profile.name}（${profile.age}岁 · ${climateInsight.region.city}）`,
    `━━━━━━━━━━━━━━━━━━`,
    `1. 平安脉搏：本周连续在线守望，最近活跃 ${pulse.hoursSinceActive} 小时前（${pulse.lastActiveSource}）`,
    `2. 服药与健康：今日服药打卡 ${takenCount}/${medications.length}（${adherencePct}%）${lowStock.length ? `；提醒：${lowStock.map((m) => `${m.brand_name}仅剩${m.remaining_days}天`).join('、')}需补购` : ''}`,
    latestLab ? `3. 体检指标趋势：最新血压 ${latestLab.systolic_bp}/${latestLab.diastolic_bp} mmHg，空腹血糖 ${latestLab.fasting_glucose} mmol/L，尿酸 ${latestLab.uric_acid} μmol/L` : '',
    `4. 防坑与安全拦截：共核查可疑信息 ${scamChecks.length} 次，处置紧急/高危预警 ${alerts.length} 条`,
    `5. 地域气候提醒：${climateInsight.region.city}（${climateInsight.weather.tempC}°C，湿${climateInsight.weather.humidity}%），${climateInsight.dynamicAlerts[0]?.title || '气候平稳'}`,
    `6. 建议家人本周打一通5分钟电话聊这几件事：`,
    ...activeSignals.slice(0, 3).map((s, idx) => `   ${idx + 1}) ${s.title} —— 话术参考：“${s.suggested_call_script}”`),
    `—— 由《亲声替班 · KinRelay》自动整理，方便转发兄弟姐妹协同守护`
  ]
    .filter(Boolean)
    .join('\n');

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      const res = await api.awardWeeklyShare();
      onStateChange?.(res.state);
      onReward?.(res.reward);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // fallback
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#15201D]/70 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-[#FFFDF8] shadow-2xl ring-1 ring-[#E4DAC7] animate-fade-up">
        <div className="flex items-center justify-between border-b border-[#EAE2D3] bg-[#F7F3EA] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#185B50] text-white">
              <FileHeart className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-[#1D2521]">本周《亲情守护周报》· 家族群协同分享</h2>
              <p className="text-xs text-[#606B65]">一键同步给兄弟姐妹或家族微信群，避免独生/异地照护单打独斗</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-full p-2 text-[#606B65] hover:bg-[#EAE2D3]">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Quick KPI strip */}
          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-2xl bg-[#E5F1EC] p-3">
              <div className="text-xs font-bold text-[#154D44]">今日服药打卡</div>
              <div className="mt-0.5 text-xl font-black text-[#154D44]">{adherencePct}%</div>
            </div>
            <div className="rounded-2xl bg-[#FAF2E5] p-3">
              <div className="text-xs font-bold text-[#9A531E]">待关心隐性信号</div>
              <div className="mt-0.5 text-xl font-black text-[#9A531E]">{activeSignals.length} 条</div>
            </div>
            <div className="rounded-2xl bg-[#FCECEB] p-3">
              <div className="text-xs font-bold text-[#A82A24]">防坑/风险拦截</div>
              <div className="mt-0.5 text-xl font-black text-[#A82A24]">{scamChecks.length + alerts.length} 次</div>
            </div>
          </div>

          <pre className="whitespace-pre-wrap rounded-2xl bg-[#F5EFE3] p-4 font-sans text-xs leading-relaxed text-[#242E29] ring-1 ring-[#E4DAC7]">
            {shareText}
          </pre>

          <div className="flex gap-2.5">
            <button
              onClick={handleCopy}
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#185B50] py-3 text-sm font-extrabold text-white shadow-sm hover:bg-[#134940]"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? '已复制到剪贴板，可直接粘贴到家族微信群！' : '一键复制周报发家族微信群'}
            </button>
            <button
              onClick={onClose}
              className="flex items-center gap-1 rounded-2xl bg-[#F3ECE0] px-4 py-3 text-sm font-bold text-[#4B5650] hover:bg-[#E7DEC9]"
            >
              <Share2 className="h-4 w-4" /> 关闭
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
