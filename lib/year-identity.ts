const yearColors: Record<number, string> = {
  2023: '#6931CC',
  2024: '#007858',
  2025: '#D9361C',
  2026: '#2448E8',
};

const futureColors = ['#A52C68', '#176C83', '#77432B', '#3C6E20'];

export function yearIdentity(year: number) {
  return {
    mark: '’' + String(year).slice(-2).padStart(2, '0'),
    color: yearColors[year] ?? futureColors[((year - 2027) % futureColors.length + futureColors.length) % futureColors.length],
  };
}
