// Claude is asked to respond in this exact tagged format (see src/lib/claude.ts).
// This parser is deliberately tolerant of a partial/in-progress string — the
// last field with no closing tag yet just captures "everything to the end" —
// so the same function works both to parse the final saved reflection and to
// render a live, growing preview while the response is still streaming in.
export type ParsedReflection = {
  text: string;
  verse: string;
  verseRef: string;
  question: string;
};

function extract(source: string, label: string, nextLabel?: string): string {
  const pattern = nextLabel
    ? new RegExp(`${label}:([\\s\\S]*?)(?:\\n${nextLabel}:|$)`)
    : new RegExp(`${label}:([\\s\\S]*)$`);
  const match = source.match(pattern);
  return match ? match[1].trim() : "";
}

// The UI wraps the verse in its own curly quotes, but Claude sometimes
// quotes it too ("quoted directly" in the prompt) — strip a matching
// leading/trailing quote pair so they don't double up.
function stripWrappingQuotes(value: string): string {
  return value.replace(/^["“]([\s\S]*)["”]$/, "$1");
}

// Claude sometimes tacks the reference onto the end of the verse itself
// (`"...paths straight." - Proverbs 3:5-6`) even though it's asked for
// separately as VERSE_REF — the UI would then show it twice. Strip a
// trailing "- <ref>" / "— <ref>" if it matches the reference we already got.
function stripTrailingReference(verse: string, verseRef: string): string {
  if (!verseRef) return verse;
  const escaped = verseRef.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return verse.replace(new RegExp(`\\s*[-—]\\s*${escaped}\\s*$`), "");
}

export function parseReflectionText(raw: string): ParsedReflection {
  const verseRef = extract(raw, "VERSE_REF", "QUESTION");
  const verse = stripWrappingQuotes(
    stripTrailingReference(extract(raw, "VERSE", "VERSE_REF"), verseRef)
  );

  return {
    text: extract(raw, "REFLECTION", "VERSE"),
    verse,
    verseRef,
    question: extract(raw, "QUESTION"),
  };
}
