import { describe, it, expect } from "vitest";

import {
  mapHexColorToGoogleCalendarColorId,
  mapEventTypeColorToGoogleCalendarColorId,
} from "../colorMapping";

describe("colorMapping", () => {
  describe("mapHexColorToGoogleCalendarColorId", () => {
    it("should return undefined for null input", () => {
      expect(mapHexColorToGoogleCalendarColorId(null)).toBeUndefined();
    });

    it("should return undefined for undefined input", () => {
      expect(mapHexColorToGoogleCalendarColorId(undefined)).toBeUndefined();
    });

    it("should return undefined for empty string", () => {
      expect(mapHexColorToGoogleCalendarColorId("")).toBeUndefined();
    });

    it("should return undefined for invalid hex color", () => {
      expect(mapHexColorToGoogleCalendarColorId("not-a-color")).toBeUndefined();
    });

    it("should map lavender-like color to colorId 1", () => {
      // Google's lavender: #a4bdfc
      expect(mapHexColorToGoogleCalendarColorId("#a4bdfc")).toBe("1");
      expect(mapHexColorToGoogleCalendarColorId("#b4c8fd")).toBe("1"); // Similar lavender
    });

    it("should map sage-like color to colorId 2", () => {
      // Google's sage: #7ae7bf
      expect(mapHexColorToGoogleCalendarColorId("#7ae7bf")).toBe("2");
      expect(mapHexColorToGoogleCalendarColorId("#6dd4ad")).toBe("2"); // Similar green
    });

    it("should map grape-like color to colorId 3", () => {
      // Google's grape: #dbadff
      expect(mapHexColorToGoogleCalendarColorId("#dbadff")).toBe("3");
      expect(mapHexColorToGoogleCalendarColorId("#c89df0")).toBe("3"); // Similar purple
    });

    it("should map flamingo-like color to colorId 4", () => {
      // Google's flamingo: #ff887c
      expect(mapHexColorToGoogleCalendarColorId("#ff887c")).toBe("4");
      expect(mapHexColorToGoogleCalendarColorId("#ff9988")).toBe("4"); // Similar coral
    });

    it("should map banana-like color to colorId 5", () => {
      // Google's banana: #fbd75b
      expect(mapHexColorToGoogleCalendarColorId("#fbd75b")).toBe("5");
      expect(mapHexColorToGoogleCalendarColorId("#eac54a")).toBe("5"); // Similar yellow
    });

    it("should map tangerine-like color to colorId 6", () => {
      // Google's tangerine: #ffb878
      expect(mapHexColorToGoogleCalendarColorId("#ffb878")).toBe("6");
      expect(mapHexColorToGoogleCalendarColorId("#ffa868")).toBe("6"); // Similar orange
    });

    it("should map peacock-like color to colorId 7", () => {
      // Google's peacock: #46d6db
      expect(mapHexColorToGoogleCalendarColorId("#46d6db")).toBe("7");
      expect(mapHexColorToGoogleCalendarColorId("#55c5cc")).toBe("7"); // Similar cyan
    });

    it("should map graphite-like color to colorId 8", () => {
      // Google's graphite: #e1e1e1
      expect(mapHexColorToGoogleCalendarColorId("#e1e1e1")).toBe("8");
      expect(mapHexColorToGoogleCalendarColorId("#d8d8d8")).toBe("8"); // Similar gray
    });

    it("should map blueberry-like color to colorId 9", () => {
      // Google's blueberry: #5484ed
      expect(mapHexColorToGoogleCalendarColorId("#5484ed")).toBe("9");
      expect(mapHexColorToGoogleCalendarColorId("#6490f0")).toBe("9"); // Similar blue
    });

    it("should map basil-like color to colorId 10", () => {
      // Google's basil: #51b749
      expect(mapHexColorToGoogleCalendarColorId("#51b749")).toBe("10");
      expect(mapHexColorToGoogleCalendarColorId("#60c050")).toBe("10"); // Similar green
    });

    it("should map tomato-like color to colorId 11", () => {
      // Google's tomato: #dc2127
      expect(mapHexColorToGoogleCalendarColorId("#dc2127")).toBe("11");
      expect(mapHexColorToGoogleCalendarColorId("#e03030")).toBe("11"); // Similar red
    });

    it("should handle hex colors without hash prefix", () => {
      expect(mapHexColorToGoogleCalendarColorId("a4bdfc")).toBe("1");
    });
  });

  describe("mapEventTypeColorToGoogleCalendarColorId", () => {
    it("should return undefined for undefined input", () => {
      expect(mapEventTypeColorToGoogleCalendarColorId(undefined)).toBeUndefined();
    });

    it("should return undefined for null input", () => {
      expect(mapEventTypeColorToGoogleCalendarColorId(null)).toBeUndefined();
    });

    it("should use light color by default", () => {
      const result = mapEventTypeColorToGoogleCalendarColorId({
        lightEventTypeColor: "#a4bdfc",
        darkEventTypeColor: "#7ae7bf",
      });
      expect(result).toBe("1"); // Lavender (from light color)
    });

    it("should fallback to dark color if light color is invalid", () => {
      const result = mapEventTypeColorToGoogleCalendarColorId({
        lightEventTypeColor: "invalid",
        darkEventTypeColor: "#7ae7bf",
      });
      expect(result).toBe("2"); // Sage (from dark color)
    });
  });
});
