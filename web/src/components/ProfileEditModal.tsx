import React, { useState } from 'react';
import { Check, UserCog, X } from 'lucide-react';
import type { AppState } from '../types';
import { api } from '../lib/api';

interface Props {
  open: boolean;
  onClose: () => void;
  state: AppState;
  onStateChange: (next: AppState) => void;
}

export const ProfileEditModal: React.FC<Props> = ({ open, onClose, state, onStateChange }) => {
  const p = state.profile;
  const [name, setName] = useState(p.name);
  const [age, setAge] = useState(String(p.age));
  const [elderTitle, setElderTitle] = useState(p.elder_title);
  const [bloodType, setBloodType] = useState(p.blood_type);
  const [allergies, setAllergies] = useState(p.allergies.join('、'));
  const [chronic, setChronic] = useState(p.chronic_conditions.join('、'));
  const [childName, setChildName] = useState(p.child_name);
  const [childPhone, setChildPhone] = useState(p.child_phone);
  const [communityGrid, setCommunityGrid] = useState(p.community_grid_contact);
  const [thresholdHours, setThresholdHours] = useState(String(p.silent_threshold_hours));
  const [contactThresholdHours, setContactThresholdHours] = useState(String(p.child_contact_threshold_hours || 48));
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.updateProfile({
        name,
        age: Number(age) || p.age,
        elder_title: elderTitle,
        blood_type: bloodType,
        allergies: allergies.split(/[、,，]/).map((s) => s.trim()).filter(Boolean),
        chronic_conditions: chronic.split(/[、,，]/).map((s) => s.trim()).filter(Boolean),
        child_name: childName,
        child_phone: childPhone,
        community_grid_contact: communityGrid,
        silent_threshold_hours: Number(thresholdHours) || 18,
        child_contact_threshold_hours: Number(contactThresholdHours) || 48
      });
      onStateChange(res.state);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#15201D]/70 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-[#FFFDF8] shadow-2xl ring-1 ring-[#E4DAC7] animate-fade-up">
        <div className="flex items-center justify-between border-b border-[#EAE2D3] bg-[#F7F3EA] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#185B50] text-white">
              <UserCog className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-[#1D2521]">编辑父母健康档案与应急协防设置</h2>
              <p className="text-xs text-[#606B65]">修改后实时同步至 120 电子保命卡、AI 药事禁忌审计与语音称呼</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-full p-2 text-[#606B65] hover:bg-[#EAE2D3]">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-3.5 text-xs">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="font-bold text-[#47514B]">老人姓名</label>
              <input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-xl bg-[#F5EFE3] px-3 py-2 text-sm font-semibold ring-1 ring-[#E2D8C5]" />
            </div>
            <div>
              <label className="font-bold text-[#47514B]">年龄</label>
              <input type="number" value={age} onChange={(e) => setAge(e.target.value)} className="mt-1 w-full rounded-xl bg-[#F5EFE3] px-3 py-2 text-sm font-semibold ring-1 ring-[#E2D8C5]" />
            </div>
            <div>
              <label className="font-bold text-[#47514B]">AI 亲声称呼</label>
              <input value={elderTitle} onChange={(e) => setElderTitle(e.target.value)} placeholder="爸 / 妈 / 外婆" className="mt-1 w-full rounded-xl bg-[#F5EFE3] px-3 py-2 text-sm font-semibold ring-1 ring-[#E2D8C5]" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="font-bold text-[#47514B]">血型（同步120保命卡）</label>
              <input value={bloodType} onChange={(e) => setBloodType(e.target.value)} className="mt-1 w-full rounded-xl bg-[#F5EFE3] px-3 py-2 text-sm font-semibold ring-1 ring-[#E2D8C5]" />
            </div>
            <div>
              <label className="font-bold text-[#47514B]">老人失联脉搏阈值</label>
              <select value={thresholdHours} onChange={(e) => setThresholdHours(e.target.value)} className="mt-1 w-full rounded-xl bg-[#F5EFE3] px-3 py-2 text-sm font-semibold ring-1 ring-[#E2D8C5]">
                <option value="12">12 小时（高敏）</option>
                <option value="18">18 小时（标准）</option>
                <option value="24">24 小时（宽松）</option>
              </select>
            </div>
            <div>
              <label className="font-bold text-[#47514B]">亲人久未联系预警</label>
              <select value={contactThresholdHours} onChange={(e) => setContactThresholdHours(e.target.value)} className="mt-1 w-full rounded-xl bg-[#F5EFE3] px-3 py-2 text-sm font-semibold ring-1 ring-[#E2D8C5]">
                <option value="24">超 24 小时提醒</option>
                <option value="48">超 48 小时提醒</option>
                <option value="72">超 72 小时提醒</option>
              </select>
            </div>
          </div>

          <div>
            <label className="font-bold text-[#47514B]">药物过敏史（用顿号分隔）</label>
            <input value={allergies} onChange={(e) => setAllergies(e.target.value)} className="mt-1 w-full rounded-xl bg-[#F5EFE3] px-3 py-2 text-sm font-semibold ring-1 ring-[#E2D8C5]" />
          </div>

          <div>
            <label className="font-bold text-[#47514B]">基础慢病档案（参与气候预警与用药禁忌推理）</label>
            <input value={chronic} onChange={(e) => setChronic(e.target.value)} className="mt-1 w-full rounded-xl bg-[#F5EFE3] px-3 py-2 text-sm font-semibold ring-1 ring-[#E2D8C5]" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-[#47514B]">紧急联系人</label>
              <input value={childName} onChange={(e) => setChildName(e.target.value)} className="mt-1 w-full rounded-xl bg-[#F5EFE3] px-3 py-2 text-sm font-semibold ring-1 ring-[#E2D8C5]" />
            </div>
            <div>
              <label className="font-bold text-[#47514B]">紧急联系电话</label>
              <input value={childPhone} onChange={(e) => setChildPhone(e.target.value)} className="mt-1 w-full rounded-xl bg-[#F5EFE3] px-3 py-2 text-sm font-semibold ring-1 ring-[#E2D8C5]" />
            </div>
          </div>

          <div>
            <label className="font-bold text-[#47514B]">基层社区微网格联动联络人</label>
            <input value={communityGrid} onChange={(e) => setCommunityGrid(e.target.value)} className="mt-1 w-full rounded-xl bg-[#F5EFE3] px-3 py-2 text-sm font-semibold ring-1 ring-[#E2D8C5]" />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#185B50] py-3 text-sm font-extrabold text-white shadow-sm hover:bg-[#134940]"
          >
            <Check className="h-4 w-4" />
            {saving ? '保存同步中...' : '保存并立即同步双端与 120 保命卡'}
          </button>
        </form>
      </div>
    </div>
  );
};
