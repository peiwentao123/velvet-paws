# VELVET PAWS — *The Midnight Museum Heist*

**VELVET PAWS** (`《天鹅绒怪盗猫》`) is an original daily clockwork stealth-heist game built natively for Reddit with **Devvit Web**.

Every midnight at `00:00 UTC`, gentleman phantom-thief cat **Arsène "Velvet" Lupaw** drops down a skylight rope into a new miniature `6×6` museum wing. Players outsmart patrolling kepi guards and swiveling spotlights, duck behind velvet alcoves, toss a crimson yarn ball, or intentionally smash priceless Ming vases to make guards BONK heads (`💫`)—snatching tonight's **Daily Relic** (and an optional risky **Golden Anchovy**) before vanishing back up the skylight rope.

## Why VELVET PAWS Stands Out

- **Dynamic Systemic Stealth & Emergent Comedy**: Every step advances a 100% deterministic clockwork museum with *Into the Breach*-style telegraphed guard footsteps, 2-tile amber flashlight cones, brass pressure plates, crimson laser gates, noise lures, and head-on guard collisions.
- **Four Distinct Playstyles & Calling-Card Badges (Built for Reddit Comments)**:
  - **👻 Phantom**: Escape with zero noise made and zero guards ever alerted.
  - **⚡ Speedpaw**: Escape at or under optimal BFS `PAR` turns.
  - **🐟 Gourmet**: Steal both the Daily Relic and the guarded Golden Anchovy.
  - **💥 Trickster**: Smash a Ming vase or bonk guards together and escape cleanly.
- **Picture-Book Visual Craft (Zero AI Slop)**: Warm Wes Anderson / French *bande dessinée* museum floorplan (`#F7F1E5` gallery cream, honeyed oak parquet, burgundy velvet, antique brass), expressive custom SVG characters & props, and procedural Web Audio heist foley (pawsteps, porcelain shatter, cartoon bonk, police whistle, jazzy vibraphone getaway).
- **Mathematically Verified Daily Content**: All 24 handcrafted museum wings and procedural **Practice Vault** wings are solved and verified by an exact state-space Breadth-First Search (BFS) solver (`solveHeistSeed`), which also powers live dynamic mid-heist hints (`getLiveHintAction`).
- **Native Reddit Community Ledger**: Sequential `Thief #001, #002...` wax-seal numbers via Devvit Redis (`INCR`), community playstyle breakdown & turn distribution, 1-click spoiler-free **Thief's Calling Card** story trail in the post comments, and earned Thief Streak user flair.

## Local Development & Verification

```powershell
# Run exact BFS state-space solver across all 24 museum wings, 365 calendar days, and 20 Practice Vaults
node --experimental-strip-types --no-warnings scripts/verify-heists.ts

# Typecheck, lint, and build Devvit Web client + server bundles
npm.cmd run test:types
npm.cmd run lint
npm.cmd run build

# Playtest live in a Reddit test subreddit
npx.cmd devvit login
npx.cmd devvit playtest r/<your-test-subreddit>
```
