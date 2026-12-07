# DutchDeck design system

One system across all keys (5H, 7D, Tasks). All primitives live in `src/ds.ts`; no key draws its own colors or type.

## Canvas
- 144×144 key, `#0E0E0F` base, inner tile `#18181A` with 22px radius and 1px `#262629` hairline. This gives the "physical keycap" look from the reference.
- 12px safe margin. Everything aligns to a 4px grid.

## Type
- One family: system sans (`Inter, SF Pro, Segoe UI, Arial`). Numerals are heavy (800) and tight (-1 tracking).
- 3 sizes only: **Hero 40** (the one number that matters), **Label 13 / 700** (5H, 7D, TASKS), **Meta 11 / 600** (countdowns, folder names).
- Units (`%`) render at 45% of hero size and sit on the baseline, like the reference.

## Color = meaning, never decoration
| Token | Hex | Meaning |
|---|---|---|
| `ok` | `#34D27B` | under 70% · task done |
| `warn` | `#FFC53D` | 70–89% · task waiting on you |
| `hot` | `#FF8A3D` | 90–99% |
| `max` | `#FF4D4F` | 100% · task error |
| `claude` | `#D97757` | brand accent: labels, working tasks |
| `ask` | `#FF3EA5` | **reserved**: an agent is waiting on you. Used for nothing else, so it always means "look now". |
| `ink` / `ink2` / `ink3` | `#F4F4F5` / `#A1A1AA` / `#5B5B63` | text tiers |
| `track` | `#2A2A2E` | empty gauge/bar track |

## Signature element: the 270° arc
Every key is built on the same open-bottom arc (gap at 6 o'clock, round caps, 9px stroke):
- **Usage keys:** the arc fills with % used. Hero % in the center; label (5H / 7D) in `claude` orange at the gap; reset countdown below it.
- **Tasks key:** the same arc, split into **segments, one per task**, each colored by its status. Working segments breathe (opacity pulses). The hero number is the count of active tasks. Below it, up to 3 status rows: dot + folder name + to-do progress (`3/7`).

So at a glance the three keys read as one family: same ring, same hero, same label slot, same color meanings.

## Attention mode
When any task is waiting on Dutch, the Tasks key gets a magenta tile edge and inner glow (`key(body, alert)`) pulsing about every 3s. Waiting ring segments go bright, every other segment drops to 25%, the hero becomes the waiting count with the label NEEDS YOU, and waiting rows sort first with a `?`. The detail view shows the question itself. Any future key that represents something waiting on Dutch uses the same mode.

## States
- **No data:** arc is all `track`, hero shows `--`, and the meta line says what to do in `warn` (*set up feed*, *send a prompt*, *open claude once*). Old data is never dimmed, because it stays correct offline (countdowns tick, resets show 0%).
- **Press:** usage keys force a refresh (meta line shows *updating…*). Tasks key cycles: overview, then each task in detail (folder, status, elapsed, to-dos).
