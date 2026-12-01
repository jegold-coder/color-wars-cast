// @vitest-environment node
import { describe, expect, it } from "vitest";
import { describeUpdate } from "@/lib/cast/describe";
import {
  ENERGY_TAGS,
  postgameUpdate,
  pregameUpdate,
  stateAt,
  summarizeSince,
} from "@/lib/cast/events";
import { sampleGameData } from "@/lib/cast/game";

const words = (text: string) => text.split(/\s+/).filter(Boolean).length;
const SPOILER = /\bwins?\b|\bwon\b|\bfinal\b|\bbeats?\b/i;

describe("describeUpdate", () => {
  const game = sampleGameData();
  const last = game.turns.length - 1;

  // A walk through the real sample game, about 150 turns per update.
  const updates = () => {
    const out = [{ update: pregameUpdate(game), i: 0 }];
    let from = 0;
    let line = 2;
    for (let to = 0; to < last; to = Math.min(last, to + 150)) {
      if (to === 0) {
        out.push({ update: summarizeSince(game, 0, 0, line++), i: 0 });
        continue;
      }
      out.push({ update: summarizeSince(game, from, to, line++), i: to });
      from = to;
    }
    out.push({ update: summarizeSince(game, from, last, line++), i: last });
    out.push({ update: postgameUpdate(game, line), i: last });
    return out;
  };

  it("starts with the energy tag, names both players and stays short", () => {
    for (const { update, i } of updates()) {
      const state = stateAt(game, i);
      const text = describeUpdate(update, state);
      expect(text.startsWith(ENERGY_TAGS[update.energy] + " ")).toBe(true);
      expect(words(text)).toBeLessThanOrEqual(60);
      expect(text).toContain(game.red);
      expect(text).toContain(game.blue);
      expect(text.replace(/^\[[^\]]*\]/, "")).not.toMatch(/[{}[\]]/);
      if (update.showScore) {
        expect(text).toContain(String(state.score.red));
        expect(text).toContain(String(state.score.blue));
      }
      if (update.swing) expect(text).toContain(String(update.swing.amount));
    }
  });

  it("says who won only in the final and the wrap-up", () => {
    for (const { update, i } of updates()) {
      if (update.kind === "final" || update.kind === "postgame") continue;
      expect(describeUpdate(update, stateAt(game, i))).not.toMatch(SPOILER);
    }
  });

  it("gives records before the game and a result at the end", () => {
    const state = stateAt(game, 0);
    const pre = describeUpdate(pregameUpdate(game), state);
    for (const s of [state.stakes.red, state.stakes.blue])
      if (s) expect(pre).toContain(`${s.w}-${s.d}-${s.l}`);
    const end = describeUpdate(
      summarizeSince(game, last - 10, last, 8),
      stateAt(game, last),
    );
    expect(end).toMatch(/\bwins?\b|\bbeats?\b|\bover\b|\blevel\b/i);
  });

  it("changes its opening on the next line", () => {
    const opening = (text: string) =>
      text
        .replace(/^\[[^\]]*\]\s*/, "")
        .split(/\s+/)
        .slice(0, 3)
        .join(" ");
    for (const [from, to] of [
      [130, 200],
      [200, 260],
      [600, 900],
    ]) {
      const a = describeUpdate(
        summarizeSince(game, from, to, 10),
        stateAt(game, to),
      );
      const b = describeUpdate(
        summarizeSince(game, from, to, 11),
        stateAt(game, to),
      );
      expect(opening(a)).not.toBe(opening(b));
    }
  });
});
