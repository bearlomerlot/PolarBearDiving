import { CylinderSpec, ExposureSuitSpec } from '../types/dive';

export const EXPOSURE_SUITS: Record<string, ExposureSuitSpec> = {
  'wetsuit-3mm': {
    id: 'wetsuit-3mm',
    name: '3mm Tropical Wetsuit',
    description:
      'Lightweight neoprene for warm reefs. Moderate positive buoyancy at surface that compresses gently with depth.',
    surfaceBuoyancyKg: 2.2,
    compressibleFraction: 0.78,
    isDrysuit: false,
    maxInternalAirLiters: 0,
    recommendedTempC: [23, 31],
  },
  'wetsuit-5mm': {
    id: 'wetsuit-5mm',
    name: '5mm Full Wetsuit',
    description:
      'Thicker neoprene for temperate walls and kelp forests. Higher surface lift and noticeable buoyancy loss as you descend.',
    surfaceBuoyancyKg: 4.1,
    compressibleFraction: 0.85,
    isDrysuit: false,
    maxInternalAirLiters: 0,
    recommendedTempC: [15, 24],
  },
  drysuit: {
    id: 'drysuit',
    name: 'Trilaminate Drysuit',
    description:
      'Sealed thermal suit with thick fleece undergarments. High surface lift requiring heavier ballast; chest inflate/deflate also couples into BCD buoyancy control.',
    surfaceBuoyancyKg: 6.8,
    compressibleFraction: 0.35,
    isDrysuit: true,
    maxInternalAirLiters: 8.0,
    recommendedTempC: [2, 16],
  },
};

export const CYLINDERS: Record<string, CylinderSpec> = {
  al80: {
    id: 'al80',
    name: 'Aluminum AL80 (11.1L)',
    description:
      'Standard tropical rental tank. Slightly negative when full (-0.8 kg), turns positive (+1.9 kg) as air is consumed.',
    internalVolumeLiters: 11.1,
    maxPressureBar: 207,
    fullBuoyancyKg: -0.8,
    emptyBuoyancyKg: 1.9,
  },
  'steel-hp100': {
    id: 'steel-hp100',
    name: 'Steel HP100 (12.9L)',
    description:
      'High-pressure steel cylinder. Heavy when full (-3.1 kg) and stays slightly negative (-0.4 kg) even near empty.',
    internalVolumeLiters: 12.9,
    maxPressureBar: 237,
    fullBuoyancyKg: -3.1,
    emptyBuoyancyKg: -0.4,
  },
};
