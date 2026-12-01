// Module 6, Step 2: what the live commentator is told. Each time it finishes
// a line, the app sums up what happened since (lib/cast/events.ts) and sends
// your text to the commentator, who answers it out loud.
//
// Plain rules, no AI. Only `update` and `state` are read, so nothing here can
// spoil the result: just "final" and "postgame" say who won.
import {
  ENERGY_TAGS,
  type LiveState,
  type LiveUpdate,
} from "@/lib/cast/events";
import type { Side, Standing } from "@/lib/cast/types";

/** The commentator gets at most this many words, tag included. */
const MAX_WORDS = 60;

const other = (side: Side): Side => (side === "red" ? "blue" : "red");
const rotate = <T>(options: T[], line: number): T =>
  options[Math.abs(line) % options.length];
const squares = (n: number) => `${n} square${n === 1 ? "" : "s"}`;
const countWords = (text: string) => text.split(/\s+/).filter(Boolean).length;

/** "rank 3, 7-0-2, 21 points", or a note when the record is not known. */
function record(who: string, s: Standing | null): string {
  if (!s) return `${who} has no record yet.`;
  return `${who} is ranked ${s.rank} at ${s.w}-${s.d}-${s.l} with ${s.points} points.`;
}

function pregame(state: LiveState, line: number): string[] {
  const { red, blue } = state;
  const open = rotate(
    [
      `Welcome in! ${red} takes red against ${blue} on blue.`,
      `Here we go: ${red} plays red and ${blue} plays blue.`,
      `Tonight, red is ${red} and blue is ${blue}.`,
    ],
    line,
  );
  return [open, record(red, state.stakes.red), record(blue, state.stakes.blue)];
}

function start(state: LiveState, line: number): string[] {
  const { red, blue } = state;
  return [
    rotate(
      [
        `The game is on! ${red} and ${blue} start painting.`,
        `And we are underway, ${red} against ${blue}.`,
      ],
      line,
    ),
  ];
}

/** Who won, from the official result. Only used by "final" and "postgame". */
function outcome(state: LiveState, kind: "final" | "postgame", line: number) {
  const { red, blue } = state;
  const winner = state.result?.winner ?? null;
  if (winner === "red" || winner === "blue") {
    const w = state[winner];
    const l = state[other(winner)];
    return kind === "final"
      ? rotate(
          [
            `That is the game! ${w} wins over ${l}.`,
            `It is over, and ${w} beats ${l}!`,
          ],
          line,
        )
      : rotate(
          [
            `That is the wrap: ${w} won, ${l} came up short.`,
            `Final word: ${w} beat ${l}.`,
          ],
          line,
        );
  }
  if (winner === "draw")
    return `It is over, and ${red} and ${blue} finish level.`;
  return `The game is over between ${red} and ${blue}.`;
}

/** One fact about how the game went, for the wrap-up. */
function lookBack(state: LiveState, line: number): string {
  const options = [
    `The lead changed hands ${state.leadChanges} time${state.leadChanges === 1 ? "" : "s"}.`,
  ];
  if (state.biggestSwing)
    options.push(
      `The biggest swing was ${squares(state.biggestSwing.amount)}, for ${state[state.biggestSwing.side]}.`,
    );
  if (state.longestLead)
    options.push(
      `${state[state.longestLead.side]} held the lead longest, ${state.longestLead.turns} turns.`,
    );
  return rotate(options, line);
}

/** Stories from the running stats, for a stretch with nothing new. */
function story(state: LiveState, line: number): string {
  const { red, blue } = state;
  const options: string[] = [];
  if (state.stalled)
    options.push(
      `${state[state.stalled.side]} has not added a square in ${state.stalled.turns} turns.`,
    );
  const m = state.momentum;
  if (m.red !== m.blue) {
    const ahead: Side = m.red > m.blue ? "red" : "blue";
    options.push(
      `Lately ${state[ahead]} has the momentum, ${m[ahead]} squares to ${m[other(ahead)]}.`,
    );
  }
  if (state.longestLead)
    options.push(
      `${state[state.longestLead.side]} has held the lead for ${state.longestLead.turns} turns at best.`,
    );
  if (state.biggestSwing)
    options.push(
      `The biggest swing so far is ${squares(state.biggestSwing.amount)}, for ${state[state.biggestSwing.side]}.`,
    );
  if (state.leadChanges > 0)
    options.push(
      `The lead has changed hands ${state.leadChanges} time${state.leadChanges === 1 ? "" : "s"}.`,
    );
  options.push(`${state.painted} percent of the open board is painted.`);
  options.push(
    `${red} and ${blue} have ${state.lastTurn - state.turn} turns to go.`,
  );
  return rotate(options, line);
}

/** What happened since the last update, best facts first. */
function playFacts(
  update: LiveUpdate,
  state: LiveState,
  line: number,
): string[] {
  const { red, blue } = state;
  const facts: string[] = [];
  let swingFact: string | null = null;

  if (update.comeback) {
    const c = update.comeback;
    facts.push(
      rotate(
        [
          `${state[c.side]} was ${squares(c.behind)} behind and now leads!`,
          `What a comeback: ${state[c.side]} trailed by ${c.behind} and is in front.`,
        ],
        line,
      ),
    );
  }
  if (update.leadChanges.length > 0) {
    const last = update.leadChanges[update.leadChanges.length - 1];
    facts.push(
      rotate(
        [
          `${state[last.side]} takes the lead.`,
          `The lead flips, and ${state[last.side]} is out in front.`,
        ],
        line,
      ),
    );
  }
  if (update.swing) {
    const s = update.swing;
    swingFact = rotate(
      [
        `${state[s.side]} moved the gap by ${s.amount} squares in a few turns.`,
        `A ${s.amount} square swing, all for ${state[s.side]}.`,
      ],
      line,
    );
    facts.push(swingFact);
  }
  if (update.bombs > 0)
    facts.push(
      `${update.bombs} bomb${update.bombs === 1 ? "" : "s"} went off, and ${update.flipped} squares changed color.`,
    );
  else if (update.flipped >= 5)
    facts.push(`${squares(update.flipped)} changed color.`);

  const g = update.gained;
  if (g.red + g.blue >= 8) {
    const gapNow = state.score.red - state.score.blue;
    facts.push(
      rotate(
        [
          `${red} gained ${g.red}, ${blue} gained ${g.blue}. The gap went from ${update.gapThen} to ${gapNow}.`,
          `In this stretch ${red} added ${g.red} and ${blue} added ${g.blue}.`,
        ],
        line,
      ),
    );
  }

  if (facts.length === 0) return [story(state, line)];
  // The swing number is always said: keep it in the top two.
  const top = facts.slice(0, 2);
  if (swingFact && !top.includes(swingFact)) top[1] = swingFact;
  return top;
}

/**
 * One short update about `update`, in plain English, starting with its
 * energy tag. Uses only `update` and `state` (what has happened so far).
 */
export function describeUpdate(update: LiveUpdate, state: LiveState): string {
  const { red, blue } = state;
  const line = update.line;
  let facts: string[];

  if (update.kind === "pregame") facts = pregame(state, line);
  else if (update.kind === "start")
    facts = [
      ...start(state, line),
      ...(update.swing ? playFacts(update, state, line) : []),
    ];
  else if (update.kind === "final")
    facts = [
      outcome(state, "final", line),
      ...playFacts(update, state, line).slice(0, update.swing ? 2 : 1),
    ];
  else if (update.kind === "postgame")
    facts = [outcome(state, "postgame", line), lookBack(state, line)];
  else facts = playFacts(update, state, line);

  // The score goes second, so it stays when a long update is cut short.
  const sentences = [...facts];
  if (update.showScore) {
    const score = rotate(
      [
        `It is ${red} ${state.score.red}, ${blue} ${state.score.blue}.`,
        `The score: ${red} ${state.score.red}, ${blue} ${state.score.blue}.`,
      ],
      line,
    );
    sentences.splice(1, 0, score);
  }

  // Both names are always in: add them when no sentence has said them.
  if (!sentences.some((s) => s.includes(red) && s.includes(blue)))
    sentences.push(`${red} against ${blue}.`);

  let text = ENERGY_TAGS[update.energy];
  for (const sentence of sentences) {
    const next = `${text} ${sentence}`;
    if (countWords(next) > MAX_WORDS) {
      if (text === ENERGY_TAGS[update.energy]) text = next;
      continue;
    }
    text = next;
  }
  return text;
}
