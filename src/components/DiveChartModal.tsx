import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { DiveSite, EntryMethod, PhysicsState } from '../types/dive';
import { getReefObstacles, getSeabedHeight } from '../engine/reefObstacles';
import { RemoteDiverState } from '../engine/multiplayerRoom';
import { getExtraUi } from '../i18n/translations';
import { UnitSystem, formatDepth } from '../engine/diveUnits';

export interface DiveTrailPoint {
  x: number;
  z: number;
  depthM: number;
  tSec: number;
}

interface DiveChartModalProps {
  open: boolean;
  title: string;
  closeLabel: string;
  site: DiveSite;
  entryMethod: EntryMethod;
  physics: PhysicsState;
  headingDeg: number;
  remotePeers: RemoteDiverState[];
  diveTrail?: DiveTrailPoint[];
  unitSystem?: UnitSystem;
  onClose: () => void;
}

export const DiveChartModal: React.FC<DiveChartModalProps> = ({
  open,
  title,
  closeLabel,
  site,
  entryMethod,
  physics,
  headingDeg,
  remotePeers,
  diveTrail = [],
  unitSystem = 'metric',
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const RANGE_M = 95; // ±95m detailed underwater map
    const toPx = (wx: number, wz: number): [number, number] => [
      ((wx + RANGE_M) / (RANGE_M * 2)) * W,
      ((wz + RANGE_M) / (RANGE_M * 2)) * H,
    ];

    // 1. Shaded Bathymetric Depth Heatmap (淺礁青綠 -> 中層海藍 -> 斷層深藍)
    const cellM = 4;
    const cellPx = (cellM / (RANGE_M * 2)) * W + 0.6;
    const floorDepth = -site.maxDepthM + 2;
    for (let wz = -RANGE_M; wz < RANGE_M; wz += cellM) {
      for (let wx = -RANGE_M; wx < RANGE_M; wx += cellM) {
        const h = getSeabedHeight(wx, wz, site, entryMethod);
        const absDepth = Math.max(1, -(floorDepth + h));
        const ratio = Math.min(1, absDepth / Math.max(12, site.maxDepthM));
        const [px, pz] = toPx(wx, wz);

        // Shallow reef ridge vs mid slope vs deep fault drop-off
        if (ratio < 0.42) {
          ctx.fillStyle = '#0e7490'; // Shallow reef plateau
        } else if (ratio < 0.68) {
          ctx.fillStyle = '#075985'; // Mid coral slope
        } else if (ratio < 0.86) {
          ctx.fillStyle = '#0c4a6e'; // Deep wall / basin
        } else {
          ctx.fillStyle = '#041b33'; // Abyssal drop-off
        }
        ctx.fillRect(px, pz, cellPx, cellPx);

        // Coral reef zone stippling on elevated reefs (non-subpolar)
        if (site.climate !== 'subpolar' && h > 0.8 && (Math.abs(wx + wz) % 12) < 4) {
          ctx.fillStyle = 'rgba(251, 113, 133, 0.28)';
          ctx.fillRect(px + 1, pz + 1, Math.max(2, cellPx * 0.55), Math.max(2, cellPx * 0.55));
        }
      }
    }

    // 2. Grid lines every 30m
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.16)';
    ctx.lineWidth = 1;
    for (let m = -60; m <= 60; m += 30) {
      const [gx] = toPx(m, 0);
      const [, gz] = toPx(0, m);
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, H);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, gz);
      ctx.lineTo(W, gz);
      ctx.stroke();
    }

    // 3. Bathymetric contour lines every 2.5m + labeled 5m isobath depth badges
    const step = 5;
    let contourLabelCount = 0;
    for (let wz = -RANGE_M; wz < RANGE_M; wz += step) {
      for (let wx = -RANGE_M; wx < RANGE_M; wx += step) {
        const h0 = getSeabedHeight(wx, wz, site, entryMethod);
        const hX = getSeabedHeight(wx + step, wz, site, entryMethod);
        const hZ = getSeabedHeight(wx, wz + step, site, entryMethod);
        const b0 = Math.floor(h0 / 2.5);
        if (b0 !== Math.floor(hX / 2.5) || b0 !== Math.floor(hZ / 2.5)) {
          const [px, pz] = toPx(wx, wz);
          const absD = Math.max(2, Math.round(-(floorDepth + h0)));
          const isMajor = absD % 5 === 0;
          ctx.strokeStyle = isMajor
            ? 'rgba(125, 211, 252, 0.72)'
            : h0 > 1.5
              ? 'rgba(103, 232, 249, 0.45)'
              : 'rgba(56, 189, 248, 0.28)';
          ctx.lineWidth = isMajor ? 1.6 : 1.0;
          ctx.beginPath();
          ctx.moveTo(px, pz);
          ctx.lineTo(px + 4.5, pz + 3.5);
          ctx.stroke();

          if (isMajor && contourLabelCount < 10 && Math.abs(wx) % 25 === 0 && Math.abs(wz) % 25 === 0) {
            contourLabelCount++;
            ctx.fillStyle = 'rgba(2, 16, 28, 0.65)';
            ctx.fillRect(px - 11, pz - 6, 22, 11);
            ctx.fillStyle = '#bae6fd';
            ctx.font = 'bold 8px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(unitSystem === 'imperial' ? `${Math.round(absD * 3.28084)}ft` : `${absD}m`, px, pz);
          }
        }
      }
    }

    // 4. Impassable reef bommies & mega-rock plateaus
    const obs = getReefObstacles(site, entryMethod);
    obs.forEach((o) => {
      if (Math.abs(o.x) > RANGE_M || Math.abs(o.z) > RANGE_M) return;
      const [ox, oz] = toPx(o.x, o.z);
      const pr = Math.max(2.5, (o.radius / (RANGE_M * 2)) * W);
      ctx.fillStyle =
        o.id === 'mega-rock-plateau' ? 'rgba(245, 158, 11, 0.24)' : 'rgba(148, 163, 184, 0.16)';
      ctx.strokeStyle = o.id === 'mega-rock-plateau' ? '#f59e0b' : 'rgba(203, 213, 225, 0.5)';
      ctx.lineWidth = o.id === 'mega-rock-plateau' ? 2 : 1;
      ctx.beginPath();
      ctx.arc(ox, oz, pr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // 5. Landmarks & Entry Point Markers with Labels
    const drawPin = (wx: number, wz: number, icon: string, label: string, color = '#f8fafc') => {
      const [px, pz] = toPx(wx, wz);
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(icon, px, pz);
      ctx.font = 'bold 9.5px sans-serif';
      ctx.fillStyle = color;
      ctx.fillText(label, px, pz + 12);
    };

    const langAttr = (document.documentElement.lang || 'en') as 'zh-TW' | 'zh-CN' | 'ja' | 'en' | 'fr';
    const ex = getExtraUi(langAttr in { 'zh-TW': 1, 'zh-CN': 1, ja: 1, en: 1, fr: 1 } ? langAttr : 'en');
    drawPin(0, entryMethod === 'shore' ? 22 : 0, entryMethod === 'shore' ? '🏖️' : '⛵', entryMethod === 'shore' ? ex.chartEntryShore : ex.chartEntryBoat, '#bae6fd');
    drawPin(6.5, -11.5, '🧸', ex.chartTeddy, '#fde68a');
    drawPin(-22, -26, '🕳️', `${ex.chartCave} A`, '#e2e8f0');
    drawPin(26, -34, '🕳️', `${ex.chartCave} B`, '#e2e8f0');
    if (site.topography === 'shipwreck') {
      drawPin(0, -32, '🚢', ex.chartWreck, '#fdba74');
    }
    if (site.id === 'christ-of-the-abyss') {
      drawPin(0, -14, '✝️', ex.chartChrist, '#fef08a');
    }

    // 6. Current Direction Indicator (top-right) & Compass N (top-left) & Scale Bar (bottom-left)
    ctx.fillStyle = 'rgba(2, 6, 23, 0.65)';
    ctx.fillRect(8, 8, 30, 24);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('N ▲', 23, 20);

    // Current vector arrow
    const curRad = (site.currentDirectionDeg * Math.PI) / 180;
    ctx.save();
    ctx.translate(W - 34, 28);
    ctx.fillStyle = 'rgba(2, 6, 23, 0.65)';
    ctx.fillRect(-26, -20, 52, 42);
    ctx.rotate(curRad);
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(0, -10);
    ctx.lineTo(-4, -5);
    ctx.moveTo(0, -10);
    ctx.lineTo(4, -5);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#67e8f9';
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${site.baseCurrentSpeedMs.toFixed(1)}m/s`, W - 34, 44);

    // Scale bar (30m)
    const barPx = (30 / (RANGE_M * 2)) * W;
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(12, H - 14);
    ctx.lineTo(12 + barPx, H - 14);
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '9px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(unitSystem === 'imperial' ? '98ft' : '30m', 12, H - 22);

    // Remote Multiplayer Friends
    remotePeers.forEach((p) => {
      const [rx, rz] = toPx(p.x, p.z);
      ctx.fillStyle = '#34d399';
      ctx.beginPath();
      ctx.arc(rx, rz, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // 6B. Diver Breadcrumb Trail (depth-colored segments)
    if (diveTrail.length >= 2) {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 1; i < diveTrail.length; i++) {
        const p0 = diveTrail[i - 1];
        const p1 = diveTrail[i];
        const [x0, z0] = toPx(p0.x, p0.z);
        const [x1, z1] = toPx(p1.x, p1.z);
        const dRatio = Math.min(1, p1.depthM / Math.max(12, site.maxDepthM));
        ctx.strokeStyle =
          dRatio < 0.38 ? '#38bdf8' : dRatio < 0.72 ? '#60a5fa' : '#a78bfa';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(x0, z0);
        ctx.lineTo(x1, z1);
        ctx.stroke();
      }
      const [sx, sz] = toPx(diveTrail[0].x, diveTrail[0].z);
      ctx.fillStyle = '#34d399';
      ctx.beginPath();
      ctx.arc(sx, sz, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // 7. Player Position + Sight FOV Cone + Heading Arrow
    const [dx, dz] = toPx(physics.posX, physics.posZ);
    const rad = (headingDeg * Math.PI) / 180;
    ctx.save();
    ctx.translate(dx, dz);
    ctx.rotate(rad);
    // Sight FOV cone
    ctx.fillStyle = 'rgba(250, 204, 21, 0.16)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 28, -Math.PI / 2 - 0.45, -Math.PI / 2 + 0.45);
    ctx.closePath();
    ctx.fill();
    // Diver arrow
    ctx.strokeStyle = '#fde047';
    ctx.fillStyle = '#fde047';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(6, 7);
    ctx.lineTo(0, 3);
    ctx.lineTo(-6, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }, [open, site, entryMethod, physics.posX, physics.posZ, headingDeg, remotePeers, diveTrail, unitSystem]);

  if (!open) return null;

  return (
    <div className="entry-modal-backdrop" onClick={onClose}>
      <div
        className="dive-computer-card"
        style={{ maxWidth: 400, width: '92vw' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="dc-header">
          <span>{title}</span>
          <button
            type="button"
            className="ghost-btn"
            style={{ padding: '4px 8px', display: 'flex', alignItems: 'center', gap: 4 }}
            onClick={onClose}
          >
            <X size={15} /> {closeLabel}
          </button>
        </div>

        <canvas
          ref={canvasRef}
          width={340}
          height={340}
          style={{
            width: '100%',
            height: 'auto',
            borderRadius: 12,
            border: '1px solid rgba(56, 189, 248, 0.35)',
          }}
        />

        {(() => {
          const langAttr = (typeof document !== 'undefined' ? document.documentElement.lang : 'en') as 'zh-TW' | 'zh-CN' | 'ja' | 'en' | 'fr';
          const ex = getExtraUi(langAttr in { 'zh-TW': 1, 'zh-CN': 1, ja: 1, en: 1, fr: 1 } ? langAttr : 'en');
          const maxProfileD = Math.max(
            10,
            site.maxDepthM,
            ...diveTrail.map((p) => p.depthM),
            physics.depthM
          );
          const pts =
            diveTrail.length >= 2
              ? diveTrail
              : [
                  { x: physics.posX, z: physics.posZ, depthM: physics.depthM, tSec: 0 },
                  { x: physics.posX, z: physics.posZ, depthM: physics.depthM, tSec: Math.max(1, physics.elapsedSeconds) },
                ];
          const maxT = Math.max(10, pts[pts.length - 1].tSec);
          const svgW = 340;
          const svgH = 74;
          const polyPts = pts
            .map((p) => {
              const x = (p.tSec / maxT) * (svgW - 12) + 6;
              const y = (p.depthM / maxProfileD) * (svgH - 16) + 8;
              return `${x.toFixed(1)},${y.toFixed(1)}`;
            })
            .join(' ');
          const areaPts = `6,8 ${polyPts} ${(svgW - 6).toFixed(1)},8`;
          const safetyY = (5 / maxProfileD) * (svgH - 16) + 8;
          const thermoY = (Math.min(maxProfileD, site.thermoclineDepthM) / maxProfileD) * (svgH - 16) + 8;
          const peakDepth = Math.max(physics.depthM, ...pts.map((p) => p.depthM));
          return (
            <>
              <div
                style={{
                  marginTop: 6,
                  padding: '6px 8px',
                  borderRadius: 10,
                  background: 'rgba(2, 16, 28, 0.72)',
                  border: '1px solid rgba(56, 189, 248, 0.28)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.7rem',
                    color: '#7dd3fc',
                    marginBottom: 4,
                    fontWeight: 700,
                  }}
                >
                  <span>📈 {ex.chartDepthProfileTitle}</span>
                  <span>
                    {formatDepth(physics.depthM, unitSystem)} / MAX {formatDepth(peakDepth, unitSystem)}
                  </span>
                </div>
                <svg
                  width="100%"
                  height={svgH}
                  viewBox={`0 0 ${svgW} ${svgH}`}
                  style={{ display: 'block', borderRadius: 6, background: '#020617' }}
                >
                  <line
                    x1="4"
                    y1={safetyY}
                    x2={svgW - 4}
                    y2={safetyY}
                    stroke="#34d399"
                    strokeDasharray="4 3"
                    strokeWidth="1"
                    opacity="0.7"
                  />
                  <text x="8" y={Math.max(10, safetyY - 2)} fill="#6ee7b7" fontSize="8" fontWeight="700">
                    {ex.chartSafetyStopLine}
                  </text>
                  <line
                    x1="4"
                    y1={thermoY}
                    x2={svgW - 4}
                    y2={thermoY}
                    stroke="#38bdf8"
                    strokeDasharray="2 4"
                    strokeWidth="0.9"
                    opacity="0.45"
                  />
                  <polygon points={areaPts} fill="rgba(56, 189, 248, 0.22)" />
                  <polyline points={polyPts} fill="none" stroke="#38bdf8" strokeWidth="2" />
                </svg>
              </div>
              <div style={{ fontSize: '0.74rem', color: '#cbd5e1', display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
                <span>🟨 {ex.chartDiver} ({physics.posX.toFixed(0)}m, {physics.posZ.toFixed(0)}m)</span>
                <span>〰️ {ex.chartTrailLegend} ({diveTrail.length})</span>
                <span>🟠 {ex.chartMegaRock}</span>
                <span>🕳️ {ex.chartCave}</span>
                <span>🧸 {ex.chartTeddy}</span>
              </div>
            </>
          );
        })()}
      </div>
    </div>
  );
};
