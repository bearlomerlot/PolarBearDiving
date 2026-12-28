import React, { useEffect, useMemo, useState } from 'react';
import { Camera, CheckCircle2, Flashlight, Sparkles, X } from 'lucide-react';
import { FlashlightMode, SpawnedSpeciesInstance } from '../types/dive';
import { audioHaptics } from '../engine/audioHaptics';
import { Translations, formatSpeciesForT, getExtraUiForT } from '../i18n/translations';
import { resolveLocalSpeciesPhoto } from './SpeciesPortrait';

interface PhotoMiniGameModalProps {
  t: Translations;
  instance: SpawnedSpeciesInstance;
  distanceM: number;
  ambientLight: number;
  flashlightMode: FlashlightMode;
  lowVisibilityActive: boolean;
  onCaptureScore: (points: number, instance: SpawnedSpeciesInstance) => void;
  onClose: () => void;
}

export const PhotoMiniGameModal: React.FC<PhotoMiniGameModalProps> = ({
  t,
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
  const [imgStage, setImgStage] = useState<'primary' | 'local' | 'fallback'>('primary');
  const [capturedResult, setCapturedResult] = useState<{
    points: number;
    blockedByNoLight: boolean;
  } | null>(null);

  useEffect(() => {
    setImgStage('primary');
  }, [instance.species.id]);

  const localFallbackUrl = useMemo(
    () =>
      resolveLocalSpeciesPhoto(
        instance.species.commonName,
        instance.species.scientificName,
        false
      ),
    [instance.species]
  );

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
    <div className="modal-backdrop" style={{ zIndex: 90 }} onClick={onClose}>
      <div className="modal-card photo-game-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Camera size={18} color="#38bdf8" />
            <h3 style={{ margin: 0 }}>{getExtraUiForT(t).photoModalTitle}</h3>
          </div>
          <button type="button" className="icon-close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="photo-species-bar">
          <div>
            <strong>{formatSpeciesForT(instance.species.commonName, t)}</strong>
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
          {imgStage !== 'fallback' ? (
            <img
              src={imgStage === 'primary' ? instance.species.photoUrl : localFallbackUrl || ''}
              alt={formatSpeciesForT(instance.species.commonName, t)}
              onError={() =>
                setImgStage((prev) =>
                  prev === 'primary' && localFallbackUrl ? 'local' : 'fallback'
                )
              }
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
              <span>{formatSpeciesForT(instance.species.commonName, t)}</span>
            </div>
          )}
          <div className="viewfinder-reticle" />
          <div
            style={{
              position: 'absolute',
              bottom: 6,
              left: 8,
              right: 8,
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '0.68rem',
              fontFamily: 'monospace',
              color: focusDiff <= 12 && lightDiff <= 15 ? '#6ee7b7' : '#e2e8f0',
              background: 'rgba(2, 6, 23, 0.62)',
              padding: '2px 7px',
              borderRadius: 6,
              pointerEvents: 'none',
            }}
          >
            <span>f/5.6 · 1/125s · ISO {Math.round(100 + exposure * 15)}</span>
            <span>{focusDiff <= 12 ? 'AF-LOCK' : 'AF-SEEK'} · {distanceM.toFixed(1)}m</span>
          </div>
        </div>

        {blockedByNoLight && (
          <div className="warning-banner">
            <Flashlight size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            {lowVisibilityActive
              ? getExtraUiForT(t).photoLowVisWarn
              : getExtraUiForT(t).photoDarkWarn}
          </div>
        )}

        <div className="slider-row">
          <div className="slider-label">
            <span>{getExtraUiForT(t).photoExposure}</span>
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
            <span>{getExtraUiForT(t).photoFocus}</span>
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
                ? getExtraUiForT(t).photoZeroPts
                : `${getExtraUiForT(t).photoCapturedPrefix} +${capturedResult.points} pts`}
            </span>
          </div>
        ) : (
          <button type="button" className="primary-dive-btn" onClick={handleSnap}>
            <Camera size={18} />
            <span>{getExtraUiForT(t).photoCaptureBtn}</span>
          </button>
        )}
      </div>
    </div>
  );
};
