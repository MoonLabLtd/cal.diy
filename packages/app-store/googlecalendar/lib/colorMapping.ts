/**
 * Maps event type colors to Google Calendar colorId values.
 * Google Calendar uses a predefined set of colors (IDs 1-11) rather than accepting hex colors directly.
 * This utility maps hex colors to the closest Google Calendar color.
 */

/**
 * Standard Google Calendar event colors as of 2024.
 * Source: https://developers.google.com/calendar/api/v3/reference/colors
 * These are the default colors available in Google Calendar.
 */
const GOOGLE_CALENDAR_COLORS: Record<string, { background: string; foreground: string }> = {
  "1": { background: "#a4bdfc", foreground: "#1d1d1d" }, // Lavender
  "2": { background: "#7ae7bf", foreground: "#1d1d1d" }, // Sage
  "3": { background: "#dbadff", foreground: "#1d1d1d" }, // Grape
  "4": { background: "#ff887c", foreground: "#1d1d1d" }, // Flamingo
  "5": { background: "#fbd75b", foreground: "#1d1d1d" }, // Banana
  "6": { background: "#ffb878", foreground: "#1d1d1d" }, // Tangerine
  "7": { background: "#46d6db", foreground: "#1d1d1d" }, // Peacock
  "8": { background: "#e1e1e1", foreground: "#1d1d1d" }, // Graphite
  "9": { background: "#5484ed", foreground: "#ffffff" }, // Blueberry
  "10": { background: "#51b749", foreground: "#1d1d1d" }, // Basil
  "11": { background: "#dc2127", foreground: "#ffffff" }, // Tomato
};

/**
 * Converts a hex color to RGB values.
 */
function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : null;
}

/**
 * Calculates the Euclidean distance between two RGB colors.
 * Lower values indicate more similar colors.
 */
function colorDistance(
  color1: { r: number; g: number; b: number },
  color2: { r: number; g: number; b: number }
): number {
  const dr = color1.r - color2.r;
  const dg = color1.g - color2.g;
  const db = color1.b - color2.b;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

/**
 * Maps a hex color to the closest Google Calendar colorId.
 * @param hexColor - The hex color to map (e.g., "#ff887c")
 * @returns The Google Calendar colorId (1-11) or undefined if no valid color
 */
export function mapHexColorToGoogleCalendarColorId(hexColor: string | null | undefined): string | undefined {
  if (!hexColor) {
    return undefined;
  }

  const targetRgb = hexToRgb(hexColor);
  if (!targetRgb) {
    return undefined;
  }

  let closestColorId: string | undefined;
  let minDistance = Infinity;

  for (const [colorId, colors] of Object.entries(GOOGLE_CALENDAR_COLORS)) {
    const googleRgb = hexToRgb(colors.background);
    if (!googleRgb) continue;

    const distance = colorDistance(targetRgb, googleRgb);
    if (distance < minDistance) {
      minDistance = distance;
      closestColorId = colorId;
    }
  }

  return closestColorId;
}

/**
 * Maps eventTypeColor (with light/dark variants) to Google Calendar colorId.
 * Uses the light color by default, as it's more commonly used in calendar views.
 * @param eventTypeColor - The event type color object with light and dark variants
 * @returns The Google Calendar colorId (1-11) or undefined if no valid color
 */
export function mapEventTypeColorToGoogleCalendarColorId(
  eventTypeColor?: { lightEventTypeColor: string; darkEventTypeColor: string } | null
): string | undefined {
  if (!eventTypeColor) {
    return undefined;
  }

  // Prefer light color as it's more commonly used in calendar views
  const lightColorId = mapHexColorToGoogleCalendarColorId(eventTypeColor.lightEventTypeColor);
  if (lightColorId) {
    return lightColorId;
  }

  // Fallback to dark color if light color is invalid
  return mapHexColorToGoogleCalendarColorId(eventTypeColor.darkEventTypeColor);
}
