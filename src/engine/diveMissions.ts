import { DiveSite } from '../types/dive';

export interface DiveMission {
  id: string;
  title: string;
  target: number;
  progress: number;
  rewardPts: number;
  completed: boolean;
}

export function generateDiveMissions(site: DiveSite): DiveMission[] {
  const isBearSite = true; // Giant teddy bear spawns on every site
  const missions: DiveMission[] = [
    {
      id: 'mission-photos',
      title: '📸 即時拍攝 3 張海洋生物或海底美景',
      target: 3,
      progress: 0,
      rewardPts: 120,
      completed: false,
    },
    {
      id: 'mission-neutral',
      title: '⚖️ 累積維持中性浮力 20 秒',
      target: 20,
      progress: 0,
      rewardPts: 100,
      completed: false,
    },
  ];

  if (site.id === 'christ-of-the-abyss') {
    missions.push({
      id: 'mission-landmark',
      title: '✝️ 探索深淵耶穌聖像並拍照留念',
      target: 1,
      progress: 0,
      rewardPts: 150,
      completed: false,
    });
  } else if (isBearSite) {
    missions.push({
      id: 'mission-teddy',
      title: '🧸 尋找海底巨型泰迪熊並拍下照片',
      target: 1,
      progress: 0,
      rewardPts: 150,
      completed: false,
    });
  }

  return missions;
}
