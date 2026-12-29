export function fleetTitle(count: number): string {
  if (count === 0) return 'Frota';
  return count === 1 ? 'Frota com 1 veículo' : `Frota com ${count} veículos`;
}
