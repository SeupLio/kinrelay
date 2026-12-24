import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { AlertTriangle, HeartPulse, Phone, ShieldCheck, X } from 'lucide-react';
import type { AppState } from '../types';

interface Props {
  open: boolean;
  onClose: () => void;
  state: AppState;
}

export const EmergencyCardModal: React.FC<Props> = ({ open, onClose, state }) => {
  if (!open) return null;
  const { profile, medications } = state;
  const criticalMeds = medications.filter((m) => m.category === 'prescription');

  const qrPayload = `120急救档案|姓名:${profile.name}(${profile.age}岁)|血型:${profile.blood_type}|过敏:${profile.allergies.join(',')}|慢病:${profile.chronic_conditions.join(',')}|在服药:${criticalMeds.map((m) => m.brand_name).join(',')}|紧急联系人:${profile.child_name} ${profile.child_phone}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <div className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl border-4 border-red-600 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between bg-red-600 px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <HeartPulse className="h-7 w-7" />
            <div>
              <h2 className="text-xl font-black tracking-wide">120 &amp; 社区应急电子保命卡</h2>
              <p className="text-xs text-red-100">急救医生 / 民警 / 网格员可直接查阅 · 无需解锁密码</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full bg-white/20 p-2 text-white hover:bg-white/30"
            aria-label="关闭保命卡"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {/* Basic Identity + Blood Type */}
          <div className="flex items-center justify-between rounded-2xl bg-red-50 p-4 border border-red-200">
            <div>
              <div className="text-2xl font-black text-slate-900">
                {profile.name} <span className="text-base font-bold text-slate-600">{profile.gender} · {profile.age}岁</span>
              </div>
              <div className="mt-1 text-sm font-medium text-slate-700">{profile.living_status}</div>
              <div className="mt-1 text-xs text-slate-600">住址：{profile.address}</div>
            </div>
            <div className="shrink-0 rounded-2xl bg-red-600 px-4 py-3 text-center text-white shadow">
              <div className="text-xs font-medium opacity-90">血型</div>
              <div className="text-xl font-black">{profile.blood_type}</div>
            </div>
          </div>

          {/* High-priority Allergies */}
          <div className="rounded-2xl border-2 border-amber-400 bg-amber-50 p-4">
            <div className="flex items-center gap-2 text-base font-extrabold text-amber-900">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
              药物过敏史（急救用药严禁使用！）
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {profile.allergies.map((a, idx) => (
                <span key={idx} className="rounded-xl bg-amber-600 px-3 py-1.5 text-sm font-bold text-white">
                  {a}
                </span>
              ))}
            </div>
          </div>

          {/* Chronic Conditions + Active Prescription Meds */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">既往基础慢病</div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {profile.chronic_conditions.map((c, idx) => (
                  <span key={idx} className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-semibold text-white">
                    {c}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">当前在服关键处方药（含抗血小板/降压提示）</div>
              <ul className="mt-1.5 space-y-1.5">
                {criticalMeds.map((m) => (
                  <li key={m.id} className="rounded-xl bg-white p-2.5 border border-slate-200 text-sm">
                    <span className="font-bold text-slate-900">{m.brand_name}（{m.generic_ingredient}）</span>
                    <span className="ml-2 text-xs text-slate-600">{m.dosage}</span>
                    {m.generic_ingredient.includes('阿司匹林') && (
                      <span className="ml-2 inline-block rounded bg-red-100 px-1.5 py-0.5 text-xs font-bold text-red-700">
                        抗血小板·外伤防出血
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Contacts + Community Legal Door Access Note */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <a
              href={`tel:${profile.child_phone}`}
              className="flex items-center gap-3 rounded-2xl bg-teal-700 p-3.5 text-white hover:bg-teal-800"
            >
              <Phone className="h-6 w-6 shrink-0" />
              <div>
                <div className="text-xs text-teal-100">第一紧急联系人（一键拨打）</div>
                <div className="font-bold">{profile.child_name}</div>
                <div className="text-sm font-black tracking-wide">{profile.child_phone}</div>
              </div>
            </a>
            <div className="rounded-2xl border border-teal-200 bg-teal-50 p-3.5 text-teal-950">
              <div className="text-xs font-bold text-teal-700">基层微网格联动联络</div>
              <div className="mt-1 text-sm font-bold">{profile.community_grid_contact}</div>
            </div>
          </div>

          {/* Legal Door Access Authorization + QR */}
          <div className="flex flex-col sm:flex-row items-center gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
            <div className="shrink-0 rounded-xl bg-white p-2 shadow-sm border border-emerald-200">
              <QRCodeSVG value={qrPayload} size={96} />
            </div>
            <div className="text-xs leading-relaxed text-slate-700">
              <div className="mb-1 flex items-center gap-1.5 font-extrabold text-emerald-900">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                独居老人应急开门法治协同授权说明
              </div>
              {profile.door_access_note}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
