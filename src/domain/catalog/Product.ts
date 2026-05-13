export interface PerishabilityProfile {
  maxTransitHours: number;
  idealTransitHours: number;
  baseSpoilageRatePerHour: number;
  unrefrigeratedPenalty: number;
  targetMinTempC?: number;
  targetMaxTempC?: number;
}

export interface Product {
  id: string;
  name: string;
  unit: 'kg';
  zeroRatedVat: boolean;
  perishability: PerishabilityProfile;
}

export const tomatoProduct: Product = {
  id: 'tomatoes',
  name: 'Tomatoes',
  unit: 'kg',
  zeroRatedVat: true,
  perishability: {
    maxTransitHours: 36,
    idealTransitHours: 24,
    baseSpoilageRatePerHour: 0.006,
    unrefrigeratedPenalty: 0.08,
    targetMinTempC: 10,
    targetMaxTempC: 15
  }
};
