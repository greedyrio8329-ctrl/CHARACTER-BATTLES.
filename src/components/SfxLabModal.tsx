import React, { useState } from 'react';
import { audio, SFX_SLOT_LABELS, type SfxSlot } from '../engine/audio';
import { PixelIcon } from './PixelIcon';

interface Props {
  onClose: () => void;
}

export const SfxLabModal: React.FC<Props> = ({ onClose }) => {
  const [, bump] = useState(0);
  const status = audio.getSampleStatus();

  const handleUpload = async (slot: SfxSlot, file?: File) => {
    if (!file) return;
    await audio.setCustomSample(slot, file);
    bump((n) => n + 1);
  };

  return (
    <div className="sfx-modal-backdrop" onClick={onClose}>
      <div className="sfx-modal pixel-box" onClick={(e) => e.stopPropagation()}>
        <div className="sfx-modal-header">
          <div>
            <div className="panel-title" style={{ marginBottom: 4 }}>
              <PixelIcon name="sound" size={14} color="#fde047" /> STUDIO SFX LAB
            </div>
            <div className="muted-sub">
              Real CC0 studio samples loaded: <strong style={{ color: '#4ade80' }}>{status.loaded}/{status.total}</strong> ·
              Drop your own .mp3 / .wav onto any slot to override live!
            </div>
          </div>
          <button className="px-btn sm" onClick={onClose}>
            CLOSE
          </button>
        </div>

        <div className="sfx-grid">
          {SFX_SLOT_LABELS.map(({ slot, label }) => {
            const custom = audio.hasCustomSample(slot);
            return (
              <div key={slot} className={`sfx-slot-card ${custom ? 'custom' : ''}`}>
                <div className="sfx-slot-top">
                  <span className="sfx-slot-name">{label}</span>
                  {custom && <span className="sfx-custom-badge">CUSTOM</span>}
                </div>
                <div className="sfx-slot-actions">
                  <button
                    className="px-btn sm active-cyan"
                    onClick={() => audio.previewSlot(slot)}
                  >
                    <PixelIcon name="play" size={10} />
                    <span>TEST</span>
                  </button>
                  <label className="px-btn sm sfx-upload-btn">
                    <span>LOAD</span>
                    <input
                      type="file"
                      accept="audio/*"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        void handleUpload(slot, e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  {custom && (
                    <button
                      className="px-btn sm twist-red"
                      onClick={() => {
                        audio.clearCustomSample(slot);
                        bump((n) => n + 1);
                      }}
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
