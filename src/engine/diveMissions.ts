import { LanguageCode } from '../i18n/translations';
import { DiveSite } from '../types/dive';

export interface DiveMission {
  id: string;
  title: string;
  target: number;
  progress: number;
  rewardPts: number;
  completed: boolean;
}

const MISSION_TEXT: Record<
  LanguageCode,
  { photos: string; neutral: string; christ: string; teddy: string }
> = {
  'zh-TW': {
    photos: '📸 即時拍攝 3 張海洋生物或海底美景',
    neutral: '⚖️ 累積維持中性浮力 20 秒',
    christ: '✝️ 探索深淵耶穌聖像並拍照留念',
    teddy: '🧸 尋找海底巨型泰迪熊並拍下照片',
  },
  'zh-CN': {
    photos: '📸 实时拍摄 3 张海洋生物或海底美景',
    neutral: '⚖️ 累计维持中性浮力 20 秒',
    christ: '✝️ 探索深渊耶稣圣像并拍照留念',
    teddy: '🧸 寻找海底巨型泰迪熊并拍下照片',
  },
  ja: {
    photos: '📸 海洋生物や海中風景を3枚撮影する',
    neutral: '⚖️ 中性浮力を累計20秒維持する',
    christ: '✝️ 深淵のキリスト像を探索して撮影する',
    teddy: '🧸 海底の巨大テディベアを見つけて撮影する',
  },
  en: {
    photos: '📸 Capture 3 underwater marine life or reef photos',
    neutral: '⚖️ Hold Neutral Buoyancy for 20 cumulative seconds',
    christ: '✝️ Explore & photograph the Christ of the Abyss statue',
    teddy: '🧸 Find & photograph the Giant Underwater Teddy Bear',
  },
  fr: {
    photos: '📸 Prendre 3 photos de faune ou de récif sous-marin',
    neutral: '⚖️ Maintenir la flottabilité neutre 20s cumulées',
    christ: '✝️ Explorer et photographier le Christ des Abysses',
    teddy: '🧸 Trouver et photographier l’Ours Géant sous-marin',
  },
};

export function generateDiveMissions(
  site: DiveSite,
  lang: LanguageCode = 'zh-TW'
): DiveMission[] {
  const txt = MISSION_TEXT[lang] || MISSION_TEXT.en;
  const missions: DiveMission[] = [
    {
      id: 'mission-photos',
      title: txt.photos,
      target: 3,
      progress: 0,
      rewardPts: 120,
      completed: false,
    },
    {
      id: 'mission-neutral',
      title: txt.neutral,
      target: 20,
      progress: 0,
      rewardPts: 100,
      completed: false,
    },
  ];

  if (site.id === 'christ-of-the-abyss') {
    missions.push({
      id: 'mission-landmark',
      title: txt.christ,
      target: 1,
      progress: 0,
      rewardPts: 150,
      completed: false,
    });
  } else {
    missions.push({
      id: 'mission-teddy',
      title: txt.teddy,
      target: 1,
      progress: 0,
      rewardPts: 150,
      completed: false,
    });
  }

  return missions;
}
