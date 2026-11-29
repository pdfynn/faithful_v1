import { describe, it, expect } from "vitest";
import { parseReflectionText } from "../reflection-format";

describe("parseReflectionText", () => {
  it("extracts all four fields from a well-formed response", () => {
    const raw = [
      "REFLECTION: God sees the weight you're carrying.",
      "VERSE: Cast all your anxiety on him because he cares for you.",
      "VERSE_REF: 1 Peter 5:7",
      "QUESTION: What do you sense God inviting you to release?",
    ].join("\n");

    expect(parseReflectionText(raw)).toEqual({
      text: "God sees the weight you're carrying.",
      verse: "Cast all your anxiety on him because he cares for you.",
      verseRef: "1 Peter 5:7",
      question: "What do you sense God inviting you to release?",
    });
  });

  it("returns all-empty fields for an empty string", () => {
    expect(parseReflectionText("")).toEqual({ text: "", verse: "", verseRef: "", question: "" });
  });

  // The same parser renders a live preview while Claude's response is still
  // streaming in, so a cut-off response (no later labels yet) must not
  // throw -- it should just treat "everything to the end" as that field.
  describe("partial / in-progress streaming text", () => {
    it("captures an in-progress REFLECTION with no other labels yet", () => {
      const result = parseReflectionText("REFLECTION: Still writing this thou");
      expect(result.text).toBe("Still writing this thou");
      expect(result.verse).toBe("");
      expect(result.verseRef).toBe("");
      expect(result.question).toBe("");
    });

    it("captures an in-progress VERSE once REFLECTION is complete", () => {
      const raw = "REFLECTION: Complete thought.\nVERSE: Be still and kno";
      const result = parseReflectionText(raw);
      expect(result.text).toBe("Complete thought.");
      expect(result.verse).toBe("Be still and kno");
      expect(result.verseRef).toBe("");
    });
  });

  describe("quote stripping", () => {
    it("strips a matching pair of straight double quotes around the verse", () => {
      const raw = 'REFLECTION: x\nVERSE: "Be still, and know that I am God."\nVERSE_REF: Psalm 46:10\nQUESTION: x';
      expect(parseReflectionText(raw).verse).toBe("Be still, and know that I am God.");
    });

    it("strips a matching pair of curly quotes around the verse", () => {
      const raw = "REFLECTION: x\nVERSE: “Be still, and know that I am God.”\nVERSE_REF: Psalm 46:10\nQUESTION: x";
      expect(parseReflectionText(raw).verse).toBe("Be still, and know that I am God.");
    });

    it("leaves the verse alone when quotes don't actually wrap the whole thing", () => {
      const raw = 'REFLECTION: x\nVERSE: He said "peace" to them\nVERSE_REF: John 14:27\nQUESTION: x';
      expect(parseReflectionText(raw).verse).toBe('He said "peace" to them');
    });
  });

  describe("trailing reference stripping", () => {
    it("strips a trailing hyphen-attributed reference that matches VERSE_REF", () => {
      const raw = "REFLECTION: x\nVERSE: He will make your paths straight. - Proverbs 3:5-6\nVERSE_REF: Proverbs 3:5-6\nQUESTION: x";
      expect(parseReflectionText(raw).verse).toBe("He will make your paths straight.");
    });

    it("strips a trailing em-dash-attributed reference that matches VERSE_REF", () => {
      const raw = "REFLECTION: x\nVERSE: He will make your paths straight. — Proverbs 3:5-6\nVERSE_REF: Proverbs 3:5-6\nQUESTION: x";
      expect(parseReflectionText(raw).verse).toBe("He will make your paths straight.");
    });

    it("does not strip a trailing suffix that doesn't match VERSE_REF", () => {
      const raw = "REFLECTION: x\nVERSE: He will make your paths straight. - some note\nVERSE_REF: Proverbs 3:5-6\nQUESTION: x";
      expect(parseReflectionText(raw).verse).toBe("He will make your paths straight. - some note");
    });

    it("safely handles a VERSE_REF containing regex-special characters", () => {
      // Parentheses in the reference would break a naive `new RegExp(verseRef)`
      // if they weren't escaped first -- this confirms they are.
      const raw = "REFLECTION: x\nVERSE: For God so loved the world. - John 3:16 (NIV)\nVERSE_REF: John 3:16 (NIV)\nQUESTION: x";
      expect(parseReflectionText(raw).verse).toBe("For God so loved the world.");
    });
  });
});
