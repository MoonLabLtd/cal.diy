/**
 * Google Calendar event color IDs and their corresponding hex colors.
 * Google Calendar uses predefined color IDs (1-11) for events.
 * @see https://developers.google.com/calendar/api/v3/reference/colors
 */
export const GOOGLE_CALENDAR_COLORS: Record<string, { hex: string; name: string }> = {
  "1": { hex: "#a4bdfc", name: "Lavender" },
  "2": { hex: "#7ae7bf", name: "Sage" },
  "3": { hex: "#dbadff", name: "Grape" },
  "4": { hex: "#ff887c", name: "Flamingo" },
  "5": { hex: "#fbd75b", name: "Banana" },
  "6": { hex: "#ffb878", name: "Tangerine" },
  "7": { hex: "#46d6db", name: "Peacock" },
  "8": { hex: "#e1e1e1", name: "Graphite" },
  "9": { hex: "#5484ed", name: "Blueberry" },
  "10": { hex: "#51b749", name: "Basil" },
  "11": { hex: "#dc2127", name: "Tomato" },
};

/**
 * Calculate the perceptual distance between two hex colors.
 * Uses a weighted Euclidean distance in RGB space.
 */
function colorDistance(hex1: string, hex2: string): number {
  const rgb1 = hexToRgb(hex1);
  const rgb2 = hexToRgb(hex2);
  
  if (!rgb1 || !rgb2) return Infinity;
  
  // Weighted distance for better perceptual matching
  // Based on human eye sensitivity to different colors
  const rMean = (rgb1.r + rgb2.r) / 2;
  const deltaR = rgb1.r - rgb2.r;
  const deltaG = rgb1.g - rgb2.g;
  const deltaB = rgb1.b - rgb2.b;
  
  return Math.sqrt(
    (2 + rMean / 256) * deltaR * deltaR +
    4 * deltaG * deltaG +
    (2 + (255 - rMean) / 256) * deltaB * deltaB
  );
}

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
 * Map a hex color to the nearest Google Calendar color ID.
 * Returns null if the input color is invalid or empty.
 */
export function hexToGoogleCalendarColorId(hexColor: string | null | undefined): string | null {
  if (!hexColor) return null;
  
  let minDistance = Infinity;
  let nearestColorId: string | null = null;
  
  for (const [colorId, colorData] of Object.entries(GOOGLE_CALENDAR_COLORS)) {
    const distance = colorDistance(hexColor, colorData.hex);
    if (distance < minDistance) {
      minDistance = distance;
      nearestColorId = colorId;
    }
  }
  
  return nearestColorId;
}

/**
 * Get the Google Calendar color ID for an event type.
 * Takes both light and dark mode colors and returns the most appropriate color ID.
 * Uses the light mode color as primary (more common in calendar apps).
 */
export function getGoogleCalendarColorIdForEventType(eventTypeColor: {
  lightEventTypeColor: string;
  darkEventTypeColor: string;
} | null | undefined): string | null {
  if (!eventTypeColor) return null;
  
  // Prefer light mode color as it's more commonly used in calendar apps
  return hexToGoogleCalendarColorId(eventTypeColor.lightEventTypeColor);
}
