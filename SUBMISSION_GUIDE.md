# VELVET PAWS — Reddit Game of the Day Hackathon 2026 Submission Guide

Target Hackathon: **Reddit's Game of the Day Hackathon** (`https://redditgameofday2026.devpost.com/`, deadline Dec 8, 2026).

## 1. Playtest & Publish on Reddit

Inside `G:\AntigravityData\projects\velvet-paws`:

```powershell
npx.cmd devvit login
npm.cmd run test:types
npm.cmd run lint
npm.cmd run build
npx.cmd devvit playtest r/<your-test-subreddit>
```

Use the moderator menu item **"Launch Tonight's Velvet Paws Heist"** in your subreddit (or install the app to trigger `onAppInstall` automatically), then upload and publish:

```powershell
npx.cmd devvit upload
npx.cmd devvit publish
```

## 2. Recommended Demo Video Script (45–60s)

1. **Inline Heist Poster (`splash.html`)**: Show the warm picture-book Wanted/Exhibition poster in the Reddit feed and click **Drop Down the Rope**.
2. **Ghost vs. Trickster Gameplay (`game.html`)**:
   - Show Lupaw sneaking past amber flashlight cones and ducking into a Velvet Alcove (`H`).
   - Show smashing a Ming Vase (`🏺`) or tossing the Velvet Yarn Ball (`🧶`) to make two guards collide (`💫 BONK!`), snatching the Golden Anchovy + Daily Relic, and escaping up the Skylight Rope.
3. **Single Cohesive Calling Card & Subreddit Comments**: Show the single **Thief's Calling Card** (`Thief #001`, Curator's Morning Note, `Phantom / Gourmet / Trickster` badges, beat timeline `🐾🐾🧶💫🐟💎🪢`, turn histogram) and click **Leave Calling Card in Comments**.
