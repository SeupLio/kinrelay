import React, { useRef, useState } from 'react';
import { Camera, Check, Upload, X } from 'lucide-react';
import { CHILD_AVATAR_PRESETS, ELDER_AVATAR_PRESETS, UserAvatar } from './Avatar';
import { api } from '../lib/api';
import type { AppState } from '../types';

interface Props {
  open: boolean;
  role: 'elder' | 'child';
  currentValue: string;
  onClose: () => void;
  onStateChange: (next: AppState) => void;
}

function cropImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 192;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas unavailable'));
        const minDim = Math.min(img.width, img.height);
        const sx = (img.width - minDim) / 2;
        const sy = (img.height - minDim) / 2;
        ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.86));
      };
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export const AvatarPickerModal: React.FC<Props> = ({ open, role, currentValue, onClose, onStateChange }) => {
  const [selected, setSelected] = useState(currentValue);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const presets = role === 'child' ? CHILD_AVATAR_PRESETS : ELDER_AVATAR_PRESETS;

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await cropImageToDataUrl(file);
      setSelected(dataUrl);
    } catch {
      // ignore invalid image
    }
  }

  async function handleSave() {
    setSaving(true);
    try {
      const res = await api.updateAvatar(role, selected);
      onStateChange(res.state);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#15201D]/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-3xl bg-[#FFFDF8] shadow-2xl ring-1 ring-[#E4DAC7] animate-fade-up">
        <div className="flex items-center justify-between border-b border-[#EAE2D3] bg-[#F7F3EA] px-5 py-4">
          <div className="flex items-center gap-2">
            <Camera className="h-5 w-5 text-[#185B50]" />
            <h2 className="text-base font-black text-[#1D2521]">
              设置{role === 'elder' ? '父母' : '亲人/子女'}专属头像
            </h2>
          </div>
          <button onClick={onClose} className="rounded-full p-1.5 text-[#606B65] hover:bg-[#EAE2D3]">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Live Preview */}
          <div className="flex flex-col items-center gap-2">
            <UserAvatar value={selected} role={role} size="xl" className="ring-4 ring-[#E5F1EC]" />
            <div className="text-xs font-bold text-[#535E58]">实时预览 · 对话气泡与守护档案同步更新</div>
          </div>

          {/* Preset Editorial Portraits */}
          <div>
            <div className="mb-2 text-xs font-extrabold text-[#6E7872]">精选暖心默认头像</div>
            <div className="grid grid-cols-4 gap-2.5">
              {presets.map((p) => {
                const active = selected === p.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => setSelected(p.id)}
                    className={`flex flex-col items-center gap-1.5 rounded-2xl p-2.5 transition ${
                      active
                        ? 'bg-[#E5F1EC] ring-2 ring-[#185B50]'
                        : 'bg-[#F5EFE3] hover:bg-[#EAE0CE]'
                    }`}
                  >
                    <UserAvatar value={p.id} role={role} size="md" />
                    <span className="text-[11px] font-bold text-[#1D2521]">{p.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Local Photo Upload */}
          <div>
            <input ref={fileRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
            <button
              onClick={() => fileRef.current?.click()}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#D3C7B2] bg-[#FAF7F0] py-3 text-xs font-extrabold text-[#154D44] transition hover:border-[#185B50] hover:bg-[#EDF5F1]"
            >
              <Upload className="h-4 w-4" />
              上传真实家庭照片作为自定义头像（自动居中裁剪）
            </button>
          </div>

          <button
            onClick={handleSave}
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#185B50] py-3 text-sm font-extrabold text-white shadow-sm hover:bg-[#134940] disabled:opacity-50"
          >
            <Check className="h-4 w-4" />
            {saving ? '保存同步中...' : '确认应用头像（双端实时生效）'}
          </button>
        </div>
      </div>
    </div>
  );
};
