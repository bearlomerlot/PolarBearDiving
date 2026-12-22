import React, { useMemo, useState } from 'react';
import { Camera, CheckCircle2, Flashlight, Sparkles, X } from 'lucide-react';
import { FlashlightMode, SpawnedSpeciesInstance } from '../types/dive';
import { audioHaptics } from '../engine/audioHaptics';

interface PhotoMiniGameModalProps {
  instance: SpawnedSpeciesInstance;
  distanceM: number;
  ambientLight: number;
  flashlightMode: FlashlightMode;
  lowVisibilityActive: boolean;
  onCaptureScore: (points: number, instance: SpawnedSpeciesInstance) => void;
  onClose: () => void;
}

export const PhotoMiniGameModal: React.FC<PhotoMiniGameModalProps> = ({
  instance,
  distanceM,
  ambientLight,
  flashlightMode,
  lowVisibilityActive,
  onCaptureScore,
  onClose,
}) => {
  const [exposure, setExposure] = useState<number>(50);
  const [focus, setFocus] = useState<number>(35);
  const [imgError, setImgError] = useState(false);
  const [capturedResult, setCapturedResult] = useState<{
    points: number;
    blockedByNoLight: boolean;
  } | null>(null);

  // Target ideal focus (0..100) derived from distance (2m..25m)
  const targetFocus = useMemo(
    () => Math.round(Math.max(10, Math.min(92, (distanceM / 22) * 85 + 10))),
    [distanceM]
  );

  // Target ideal exposure (0..100) derived from ambient light + flashlight boost
  const torchBoost = flashlightMode === 'high' ? 0.45 : flashlightMode === 'low' ? 0.25 : 0;
  const effectiveSceneLight = Math.min(1, ambientLight + torchBoost);
  const targetExposure = useMemo(
    () => Math.round(Math.max(15, Math.min(90, 95 - effectiveSceneLight * 65))),
    [effectiveSceneLight]
  );

  const focusDiff = Math.abs(focus - targetFocus);
  const lightDiff = Math.abs(exposure - targetExposure);

  const blurPx = Math.min(10, focusDiff * 0.18);
  const brightnessPct = Math.max(35, Math.min(175, 55 + exposure * 0.95));

  const blockedByNoLight =
    (lowVisibilityActive || instance.species.requiresFlashlight) &&
    flashlightMode === 'off';

  const handleSnap = () => {
    audioHaptics.playFlashlightClick();
    if (lowVisibilityActive && flashlightMode === 'off') {
      setCapturedResult({ points: 0, blockedByNoLight: true });
      onCaptureScore(0, instance);
      return;
    }

    const focusScore = Math.max(0.2, 1 - focusDiff / 60);
    const lightScore = Math.max(0.2, 1 - lightDiff / 65);
    const torchPenalty =
      instance.species.requiresFlashlight && flashlightMode === 'off' ? 0.35 : 1.0;

    const points = Math.round(
      instance.species.baseScore * focusScore * lightScore * torchPenalty
    );
    audioHaptics.playDiscoveryChime();
    setCapturedResult({ points, blockedByNoLight: false });
    onCaptureScore(points, instance);
  };

  const rarityColors: Record<string, string> = {
    common: '#94a3b8',
    uncommon: '#34d399',
    rare: '#38bdf8',
    legendary: '#fbbf24',
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card photo-game-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Camera size={18} color="#38bdf8" />
            <h3 style={{ margin: 0 }}>水下攝影挑戰 / Underwater Photo</h3>
          </div>
          <button type="button" className="icon-close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="photo-species-bar">
          <div>
            <strong>{instance.species.commonName}</strong>
            <div style={{ fontSize: '0.74rem', color: '#94a3b8' }}>
              {instance.species.scientificName} · {distanceM.toFixed(1)}m
            </div>
          </div>
          <span
            className="rarity-pill"
            style={{
              borderColor: rarityColors[instance.species.rarity],
              color: rarityColors[instance.species.rarity],
            }}
          >
            <Sparkles size={12} /> {instance.species.rarity.toUpperCase()} · {instance.species.baseScore} pts
          </span>
        </div>

        {/* Viewfinder Preview with real-time blur (focus) & brightness (light) */}
        <div className="viewfinder-frame">
          {!imgError ? (
            <img
              src={instance.species.photoUrl}
              alt={instance.species.commonName}
              onError={() => setImgError(true)}
              style={{
                filter: `blur(${blurPx.toFixed(1)}px) brightness(${brightnessPct}%)`,
                opacity: lowVisibilityActive && flashlightMode === 'off' ? 0.25 : 1,
              }}
            />
          ) : (
            <div
              className="viewfinder-fallback"
              style={{
                background: `radial-gradient(circle, ${instance.species.accentHex}, ${instance.species.colorHex})`,
                filter: `blur(${blurPx.toFixed(1)}px) brightness(${brightnessPct}%)`,
              }}
            >
              <span>{instance.species.commonName}</span>
            </div>
          )}
          <div className="viewfinder-reticle" />
        </div>

        {blockedByNoLight && (
          <div className="warning-banner">
            <Flashlight size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            {lowVisibilityActive
              ? '能見度驟降！請先開啟右側手電筒，否則拍照將得 0 分！'
              : '此生物躲在暗處，建議開啟手電筒補光以獲得高分！'}
          </div>
        )}

        <div className="slider-row">
          <div className="slider-label">
            <span>☀️ 光線 / Strobe Exposure</span>
            <strong>{exposure}%</strong>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={exposure}
            onChange={(e) => setExposure(Number(e.target.value))}
          />
        </div>

        <div className="slider-row">
          <div className="slider-label">
            <span>🎯 對焦 / Macro Focus</span>
            <strong>{focus}%</strong>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={focus}
            onChange={(e) => setFocus(Number(e.target.value))}
          />
        </div>

        {capturedResult ? (
          <div className="capture-result-box">
            <CheckCircle2 size={18} color={capturedResult.points > 0 ? '#34d399' : '#fb7185'} />
            <span>
              {capturedResult.blockedByNoLight
                ? '能見度太低且未開手電筒：0 分！'
                : `拍攝成功！獲得 +${capturedResult.points} 分`}
            </span>
          </div>
        ) : (
          <button type="button" className="primary-dive-btn" onClick={handleSnap}>
            <Camera size={18} />
            <span>按下快門拍攝 / Capture Photo</span>
          </button>
        )}
      </div>
    </div>
  );
};
