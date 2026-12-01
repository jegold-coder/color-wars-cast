# Color Wars Cast: economics

<!--
Copy this file to ECONOMICS.md in the root of your repo, then fill it.
Use your own numbers from Langfuse. Do not make up numbers.
Replace every ___ and every line in angle brackets < >.
Short sentences are fine. A TA grades it (ECONOMICS, 10 points).
-->

## 1. What one viewer costs

Where the numbers come from: Langfuse project `Module 6`, session (broadcast) ids `601373ab-8d77-43a4-b145-a96339bed4aa` (Fenrir) and `af83d549-0c61-4c98-bd24-62cf40f43975` (Charon).
Game: `r01-s01` (red `Bot 4` vs blue `Bot 1`). Voice: `Fenrir`. Persona: `Bot Broad`.

| Number                                   | Value   | Where I found it                                                                 |
| ---------------------------------------- | ------- | -------------------------------------------------------------------------------- |
| Lines in the broadcast                   | 11      | Langfuse: `commentary-line` generations in the trace                             |
| Cost per line (average)                  | $0.0072 | Langfuse: trace cost $0.0792 / 11 lines                                          |
| Cost per game (one 2-minute broadcast)   | $0.0792 | Langfuse: the trace's total cost ($0.0792)                                       |
| Latency (update to first audio, average) | 879 ms  | Langfuse: the generations' latency (metadata `latencyMs`)                        |
| Audio seconds per game                   | 86.2 s  | Langfuse metadata `audioSeconds`, summed over the 11 lines                       |
| Cost per viewer-hour                     | $2.78   | $0.0792 x (3600 s / 102.4 s). The broadcast ran 102.4 s, first line to last line |

Which part costs the most: text in, audio in, text out (thinking) or audio out?
Input audio costs the most: $0.0389 of the $0.0792 (49%), then output audio $0.0267 (34%), input text $0.0088 (11%) and thinking $0.0048 (6%). Input audio is the model hearing its own past lines again, so it grows every line (949 input tokens on line 1, 3,524 on line 11).

## 2. Two voices or two personas

I compared: two voices, Fenrir and Charon, on the same game (`r01-s01`) with the same persona.

|                               | Option A: Fenrir                    | Option B: Charon |
| ----------------------------- | ----------------------------------- | ---------------- |
| Lines                         | 11                                  | 18               |
| Cost per game                 | $0.0792                             | $0.1718          |
| Cost per line                 | $0.0072                             | $0.0095          |
| Audio seconds per game        | 86.2                                | 145.9            |
| Latency (average)             | 879 ms                              | 853 ms           |
| Cost per viewer-hour          | $2.78                               | $4.13            |
| Which sounded better, and why | Better: more hype and funnier jokes | Not as good      |

Which is cheaper? Which is better? Is the better one worth its cost?
Fenrir is cheaper: $0.0792 a game against $0.1718, about 54% less. Fenrir is also better, because it was more hype and told funnier jokes, which suits a loud, joke-telling persona. Charon talked for 146 seconds of audio against 86 and said 18 lines against 11, so it cost more per line and per game. Latency was about the same (879 ms and 853 ms). Fenrir is the better one and the cheaper one, so I keep Fenrir.

## 3. My price

Model: subscription (a monthly pass, with no limit on hours).

|                                       | Value         |
| ------------------------------------- | ------------- |
| Price                                 | $15 per month |
| Cost to serve that unit               | $11.14        |
| Gross margin = (price - cost) / price | 25.7%         |

How I worked out the cost of one unit:
I assume a subscriber watches 4 hours a month, so 4 x $2.785 per viewer-hour (Fenrir, from section 1) = $11.14. The break-even is 5.4 hours a month ($15 / $2.785). A viewer who watches more than that costs more than they pay.

Why a customer would pay this price:
A customer would pay $15 a month because these are games you can't miss, broadcast by a great voice that is hype and makes funny jokes. This is must-see content that a silent replay won't give you.

## 4. One residual risk

The risk is that if someone watches more than 5.4 hours a month, the gross margin is negative, because the pass has no hour limit and each viewer-hour costs $2.785. I accept this risk, because a viewer would have to watch a lot of game replays to get there. If needed, I can make a cheaper voice or persona.

## 5. What the viewer sees on the pricing page

Pay $15 a month for unlimited voice-over content for Color Wars.
