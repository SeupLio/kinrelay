import React from 'react';
import { Award, CheckCircle2, Sparkles, Trophy, X } from 'lucide-react';
import type { AppState } from '../types';
import { UserAvatar } from './Avatar';

interface Props {
  open: boolean;
  onClose: () => void;
  state: AppState;
}

export const RewardsModal: React.FC<Props> = ({ open, onClose, state }) => {
  if (!open) return null;
  const { gamification, profile } = state;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#15201D]/70 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-[#FFFDF8] shadow-2xl ring-1 ring-[#E4DAC7] animate-fade-up">
        <div className="flex items-center justify-between border-b border-[#EAE2D3] bg-[#F7F3EA] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#C96B28] text-white shadow-sm">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-[#1D2521]">亲情守护荣耀勋章墙 · 双端正向激励体系</h2>
              <p className="text-xs text-[#606B65]">父母主动避险核查、子女主动关照问候皆有积分与专属尊严头衔奖励</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-full p-2 text-[#606B65] hover:bg-[#EAE2D3]">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Two Side-by-side Rank Progress Cards */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {[
              { label: `${profile.name}（父母银发守护值）`, rank: gamification.elder, avatar: profile.elder_avatar, role: 'elder' as const, tip: '拍药盒查冲突 +45 · 识破骗局 +50 · 按时服药 +10 · 报平安/答题 +15' },
              { label: `${profile.child_name}（亲人孝心守护值）`, rank: gamification.child, avatar: profile.child_avatar, role: 'child' as const, tip: '温柔润色问候 +25 · 主动通话 +20 · 处置告警 +25 · 补药/周报 +15' }
            ].map((card) => (
              <div key={card.role} className="rounded-3xl bg-[#FAF7F0] p-4 ring-1 ring-[#E8DFCF] space-y-3">
                <div className="flex items-center gap-3">
                  <UserAvatar value={card.avatar} role={card.role} size="lg" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-[#6E7872]">{card.label}</div>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      <span className="text-xl">{card.rank.badge}</span>
                      <span className="text-lg font-black text-[#1D2521]">{card.rank.title}</span>
                    </div>
                    <div className="text-xs font-extrabold text-[#185B50]">当前累计 {card.rank.points} 分 · Lv.{card.rank.level}</div>
                  </div>
                </div>

                {/* Progress Bar */}
                <div>
                  <div className="mb-1 flex justify-between text-[11px] font-bold text-[#535E58]">
                    <span>晋升进度 {card.rank.progressPct}%</span>
                    <span>
                      {card.rank.pointsToNext > 0
                        ? `距「${card.rank.nextBadge} ${card.rank.nextTitle}」还差 ${card.rank.pointsToNext} 分`
                        : '已解锁最高荣耀！'}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E6DDD0]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#185B50] to-[#C96B28] transition-all duration-700"
                      style={{ width: `${card.rank.progressPct}%` }}
                    />
                  </div>
                </div>

                {/* Milestone Ladder */}
                <div className="space-y-1.5 pt-1">
                  {card.rank.ladder.map((step) => {
                    const unlocked = card.rank.points >= step.min;
                    return (
                      <div
                        key={step.level}
                        className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs ${
                          unlocked ? 'bg-white ring-1 ring-[#D4E6DD]' : 'bg-[#F2ECE0]/60 opacity-65'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-base">{step.badge}</span>
                          <div>
                            <div className="font-extrabold text-[#1D2521]">{step.title}</div>
                            <div className="text-[10px] text-[#6E7872]">{step.desc}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 font-extrabold">
                          {unlocked ? (
                            <span className="inline-flex items-center gap-1 text-[#185B50]"><CheckCircle2 className="h-3.5 w-3.5" /> 已获</span>
                          ) : (
                            <span className="text-[#7A847E]">{step.min} 分</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="rounded-xl bg-[#EDF5F1] px-3 py-2 text-[11px] font-semibold text-[#154D44]">
                  <Sparkles className="mr-1 inline h-3.5 w-3.5 text-[#C96B28]" />
                  {card.tip}
                </div>
              </div>
            ))}
          </div>

          {/* Recent Points History */}
          <div className="rounded-2xl bg-[#FAF7F0] p-4 ring-1 ring-[#E8DFCF]">
            <div className="mb-2.5 flex items-center gap-1.5 text-sm font-black text-[#1D2521]">
              <Award className="h-4 w-4 text-[#C96B28]" />
              近期家庭守护积分明细
            </div>
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {gamification.logs.map((log) => (
                <div key={log.id} className="flex items-center justify-between rounded-xl bg-white px-3 py-2 text-xs ring-1 ring-[#ECE4D6]">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                        log.role === 'elder' ? 'bg-[#E5F1EC] text-[#154D44]' : 'bg-[#FAF2E5] text-[#9A531E]'
                      }`}
                    >
                      {log.role === 'elder' ? '父母避险' : '亲人关照'}
                    </span>
                    <span className="font-semibold text-[#1D2521]">{log.reason}</span>
                  </div>
                  <span className="shrink-0 font-black text-[#C96B28]">+{log.delta} 分</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
