export type RescueStage =
  | 'idle'
  | 'stage1-panic'
  | 'stage2-search'
  | 'stage2-ascend'
  | 'stage3-tow'
  | 'completed';

export interface RescueTrainingState {
  stage: RescueStage;
  elapsedSeconds: number;
  safeAscentViolations: number;
  breathsGiven: number;
  victimPos: [number, number, number];
  distanceToVictimM: number;
  rank: 'S' | 'A' | 'B' | null;
}

export function createInitialRescueState(): RescueTrainingState {
  return {
    stage: 'stage1-panic',
    elapsedSeconds: 0,
    safeAscentViolations: 0,
    breathsGiven: 0,
    victimPos: [5, -9, -12],
    distanceToVictimM: 10,
    rank: null,
  };
}

export function computeRescueRank(
  elapsedSeconds: number,
  violations: number,
  remainingBar: number
): 'S' | 'A' | 'B' {
  if (violations === 0 && elapsedSeconds <= 110 && remainingBar >= 90) return 'S';
  if (violations <= 2 && remainingBar >= 50) return 'A';
  return 'B';
}
