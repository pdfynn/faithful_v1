import { describe, it, expect, vi, beforeEach } from "vitest";

// `new Anthropic()` runs at module load time in claude.ts, and the real SDK
// throws immediately if it can't find an API key -- so the whole module
// must be mocked before claude.ts is imported.
const mockStream = vi.hoisted(() => vi.fn());
vi.mock("@anthropic-ai/sdk", () => ({
  default: class {
    messages = { stream: mockStream };
  },
}));

import { streamReflection } from "../claude";

const baseInput = { title: "Morning prayer", body: "Lord, thank you for today.", tags: ["Thanksgiving"], tone: "gentle" as const };

describe("streamReflection", () => {
  beforeEach(() => {
    mockStream.mockReset();
  });

  it("calls the Haiku model with a fixed, low token budget", () => {
    streamReflection(baseInput);

    expect(mockStream).toHaveBeenCalledTimes(1);
    const call = mockStream.mock.calls[0][0];
    expect(call.model).toBe("claude-haiku-4-5");
    expect(call.max_tokens).toBe(500);
  });

  it("passes through whatever the SDK's stream() call returns", () => {
    const fakeStream = { fake: "stream" };
    mockStream.mockReturnValue(fakeStream);

    expect(streamReflection(baseInput)).toBe(fakeStream);
  });

  it("uses the gentle-tone system instructions when tone is 'gentle'", () => {
    streamReflection({ ...baseInput, tone: "gentle" });
    const call = mockStream.mock.calls[0][0];
    expect(call.system).toMatch(/gentle, pastoral tone/);
    expect(call.system).not.toMatch(/direct, simple tone/);
  });

  it("uses the direct-tone system instructions when tone is 'direct'", () => {
    streamReflection({ ...baseInput, tone: "direct" });
    const call = mockStream.mock.calls[0][0];
    expect(call.system).toMatch(/direct, simple tone/);
    expect(call.system).not.toMatch(/gentle, pastoral tone/);
  });

  it("includes the title, body, and comma-joined tags in the user message", () => {
    streamReflection({ ...baseInput, tags: ["Thanksgiving", "Petition"] });
    const call = mockStream.mock.calls[0][0];
    expect(call.messages).toEqual([
      { role: "user", content: "Title: Morning prayer\nTags: Thanksgiving, Petition\n\nPrayer:\nLord, thank you for today." },
    ]);
  });

  it("shows 'none' for tags when the prayer has no tags", () => {
    streamReflection({ ...baseInput, tags: [] });
    const call = mockStream.mock.calls[0][0];
    expect(call.messages[0].content).toContain("Tags: none");
  });
});
