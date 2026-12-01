// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TracedLine } from "@/lib/live/report";

// Fake Langfuse: records what is sent. No keys, no network.
type Body = Record<string, unknown>;
const sent: {
  name: string;
  body: Body;
  opts: Body;
  ended?: Date;
  trace: Body;
}[] = [];
let attrs: Body = {};
let configured = true;

vi.mock("@langfuse/tracing", () => ({
  propagateAttributes: <T>(params: Body, fn: () => T): T => {
    attrs = params;
    return fn();
  },
  startObservation: (name: string, body: Body, opts: Body) => {
    const item = { name, body, opts, trace: attrs } as (typeof sent)[number];
    sent.push(item);
    return { end: (date: Date) => void (item.ended = date) };
  },
}));
vi.mock("@/lib/ai/langfuse", () => ({
  isLangfuseConfigured: () => configured,
  traceParent: async (id: string) => ({ traceId: `trace-of-${id}` }),
}));

import { traceLine } from "@/lib/cast/trace";

const line = (n: number, extra: Partial<TracedLine> = {}) =>
  ({
    broadcastId: "b1",
    gameId: "g1",
    line: n,
    kind: "play",
    energy: "HUGE",
    update: "[HUGE MOMENT, go wild] Ada and Bo.",
    transcript: "What a swing!",
    usage: {},
    sentAt: "2026-01-01T00:00:00.000Z",
    firstAudioAt: "2026-01-01T00:00:00.800Z",
    endedAt: "2026-01-01T00:00:04.000Z",
    latencyMs: 800,
    audioSeconds: 3.2,
    model: "gemini-3.8-live",
    voice: "Fenrir",
    persona: "Bot Broad",
    tokens: { input: 100, output: 80, total: 180 },
    cost: { input: 0.001, output: 0.002, total: 0.003 },
    ...extra,
  }) as unknown as TracedLine;

beforeEach(() => {
  sent.length = 0;
  attrs = {};
  configured = true;
});

describe("traceLine", () => {
  it("sends nothing without Langfuse keys", async () => {
    configured = false;
    await traceLine(line(1));
    expect(sent).toHaveLength(0);
  });

  it("sends one commentary-line generation with tokens, cost, time and metadata", async () => {
    await traceLine(line(2));
    expect(sent).toHaveLength(1);
    const { name, body, opts, ended } = sent[0];
    expect(name).toBe("commentary-line");
    expect(opts.asType).toBe("generation");
    expect(opts.startTime).toEqual(new Date("2026-01-01T00:00:00.000Z"));
    expect(ended).toEqual(new Date("2026-01-01T00:00:04.000Z"));
    expect(body).toMatchObject({
      model: "gemini-3.8-live",
      input: "[HUGE MOMENT, go wild] Ada and Bo.",
      output: "What a swing!",
      completionStartTime: new Date("2026-01-01T00:00:00.800Z"),
      usageDetails: { input: 100, output: 80, total: 180 },
      costDetails: { input: 0.001, output: 0.002, total: 0.003 },
      metadata: {
        gameId: "g1",
        line: 2,
        energy: "HUGE",
        persona: "Bot Broad",
        voice: "Fenrir",
        latencyMs: 800,
        audioSeconds: 3.2,
      },
    });
  });

  it("puts every line of one broadcast in one trace and one session", async () => {
    await traceLine(line(1));
    await traceLine(line(2));
    expect(sent[0].opts.parentSpanContext).toEqual(
      sent[1].opts.parentSpanContext,
    );
    expect(sent[1].trace).toEqual({ sessionId: "b1", traceName: "broadcast" });
  });

  it("leaves out completionStartTime when no audio came", async () => {
    await traceLine(line(3, { firstAudioAt: null, latencyMs: null }));
    expect(sent[0].body).not.toHaveProperty("completionStartTime");
  });
});
