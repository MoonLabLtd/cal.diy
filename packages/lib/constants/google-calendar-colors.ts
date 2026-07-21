export const GOOGLE_CALENDAR_COLORS = {
  '1': { name: 'Lavender', light: '#a4bdfc', dark: '#7a5af5', colorId: '1' },
  '2': { name: 'Sage', light: '#7ae7bf', dark: '#00be61', colorId: '2' },
  '3': { name: 'Grape', light: '#dbadff', dark: '#9c51e0', colorId: '3' },
  '4': { name: 'Flamingo', light: '#ff887c', dark: '#ff6e6e', colorId: '4' },
  '5': { name: 'Banana', light: '#fbd75b', dark: '#fbd75b', colorId: '5' },
  '6': { name: 'Tangerine', light: '#ffb878', dark: '#ff9e5a', colorId: '6' },
  '7': { name: 'Peacock', light: '#46d6db', dark: '#00acc8', colorId: '7' },
  '8': { name: 'Graphite', light: '#e1e1e1', dark: '#9e9e9e', colorId: '8' },
  '9': { name: 'Blueberry', light: '#5484ed', dark: '#5e97f6', colorId: '9' },
  '10': { name: 'Basil', light: '#51b749', dark: '#4caf50', colorId: '10' },
  '11': { name: 'Tomato', light: '#dc2127', dark: '#ff5a5a', colorId: '11' },
} as const;

export function getThemeAwareColor(colorId: string | null, theme: 'light' | 'dark') {
  if (!colorId) return undefined;
  const color = GOOGLE_CALENDAR_COLORS[colorId as keyof typeof GOOGLE_CALENDAR_COLORS];
  return theme === 'dark' ? color.dark : color.light;
}
