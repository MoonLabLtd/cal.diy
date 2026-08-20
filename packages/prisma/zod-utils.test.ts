import { describe, it, expect } from "vitest";
import z from "zod";

import {
  EventTypeMetaDataSchema,
  excludeOrRequireEmailSchema,
  userMetadata,
} from "./zod-utils";

describe("excludeOrRequireEmailSchema", () => {
  const parse = (input: string) => z.object({ v: excludeOrRequireEmailSchema }).safeParse({ v: input });

  describe("valid inputs", () => {
    it("accepts single TLD domains", () => {
      expect(parse("gmail.com").success).toBe(true);
    });

    it("accepts uppercase domains", () => {
      expect(parse("GMAIL.COM").success).toBe(true);
    });

    it("accepts multi-level TLD domains (co.uk)", () => {
      expect(parse("hotmail.co.uk").success).toBe(true);
    });

    it("accepts multi-level TLD domains (k12.us)", () => {
      expect(parse("mail.school.k12.us").success).toBe(true);
    });

    it("accepts full email addresses", () => {
      expect(parse("user@example.co.uk").success).toBe(true);
    });

    it("accepts @domain format", () => {
      expect(parse("@example.co.uk").success).toBe(true);
    });

    it("accepts multiple comma-separated entries", () => {
      expect(parse("gmail.com, @example.com, user@example.co.uk").success).toBe(true);
    });

    it("accepts domains with trailing comma (ignores empty entry)", () => {
      expect(parse("gmail.com, hotmail.co.uk,").success).toBe(true);
    });

    it("accepts domains with extra spaces", () => {
      expect(parse("  gmail.com  ,  hotmail.co.uk  ").success).toBe(true);
    });

    it("accepts domains with numbers and hyphens", () => {
      expect(parse("example123.com").success).toBe(true);
      expect(parse("my-domain.com").success).toBe(true);
    });

    it("accepts very short domains (min 2-char TLD)", () => {
      expect(parse("a.co").success).toBe(true);
    });

    it("accepts long multi-level domains", () => {
      expect(parse("example.co.uk.test.com").success).toBe(true);
    });

    it("accepts single-label domains and missing dots", () => {
      expect(parse("example").success).toBe(true);
      expect(parse("@example").success).toBe(true);
    });
  });

  describe("invalid inputs", () => {
    it("rejects invalid TLD lengths", () => {
      expect(parse("example.c").success).toBe(false);
    });

    it("rejects leading/trailing hyphens in labels", () => {
      expect(parse("-bad.com").success).toBe(false);
      expect(parse("bad-.com").success).toBe(false);
    });

    it("rejects leading/trailing dots and consecutive dots", () => {
      expect(parse(".bad.com").success).toBe(false);
      expect(parse("bad.com.").success).toBe(false);
      expect(parse("ex..ample.com").success).toBe(false);
    });

    it("allows empty input but rejects commas-only", () => {
      expect(parse("").success).toBe(true);
      expect(parse("   ").success).toBe(true);
      expect(parse(",,,").success).toBe(false);
    });

    it("rejects Unicode domains (ASCII-only)", () => {
      expect(parse("münchen.de").success).toBe(false);
    });
  });
});

describe("EventTypeMetaDataSchema.ignoreAllDayEvents", () => {
  it("accepts the three valid override values", () => {
    expect(EventTypeMetaDataSchema.parse({ ignoreAllDayEvents: "global" })).toMatchObject({
      ignoreAllDayEvents: "global",
    });
    expect(EventTypeMetaDataSchema.parse({ ignoreAllDayEvents: "ignore" })).toMatchObject({
      ignoreAllDayEvents: "ignore",
    });
    expect(EventTypeMetaDataSchema.parse({ ignoreAllDayEvents: "include" })).toMatchObject({
      ignoreAllDayEvents: "include",
    });
  });

  it("rejects invalid override values", () => {
    expect(() => EventTypeMetaDataSchema.parse({ ignoreAllDayEvents: "invalid" })).toThrow();
  });

  it("treats the field as optional", () => {
    expect(EventTypeMetaDataSchema.parse({})).toMatchObject({});
  });

  it("allows null metadata", () => {
    expect(EventTypeMetaDataSchema.parse(null)).toBeNull();
  });
});

describe("userMetadata.ignoreAllDayEvents", () => {
  it("accepts a boolean value", () => {
    expect(userMetadata.parse({ ignoreAllDayEvents: true })).toMatchObject({
      ignoreAllDayEvents: true,
    });
    expect(userMetadata.parse({ ignoreAllDayEvents: false })).toMatchObject({
      ignoreAllDayEvents: false,
    });
  });

  it("treats the field as optional", () => {
    expect(userMetadata.parse({})).toMatchObject({});
  });

  it("defaults to null when metadata is null", () => {
    expect(userMetadata.parse(null)).toBeNull();
  });
});
