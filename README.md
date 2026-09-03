# Runner Mate

Your running journey, gamified. Convert real race medals into pixel art, build a
chibi runner to wear them, log activities, and get coaching from Gemini.

Vite + React 19 + Tailwind 4 on the front, a small Express/Bun server (`server.ts`)
proxying Gemini calls on the back. All runner data lives in the browser's
`localStorage` — there is no database.

## Getting started

```bash
npm install
cp .env.example .env     # then fill in the values you have
npm run dev              # tsx server.ts — app + API on http://localhost:3000
```

Other scripts:

| Script | What it does |
| --- | --- |
| `npm run build` | Vite client build plus an esbuild bundle of the server |
| `npm run start` | Run the built server from `dist/` |
| `npm run preview` | Serve the built client only |
| `npm run lint` | `tsc --noEmit` type check |

## Environment

| Variable | Used by | Notes |
| --- | --- | --- |
| `GEMINI_API_KEY` | `server.ts` | Medal conversion, AI coach, performance analysis |
| `APP_URL` | `server.ts` | Public URL of the deployment |
| `PIXELLAB_SECRET` | `.mcp.json` | PixelLab API token — see below |

## PixelLab MCP

`.mcp.json` declares [PixelLab.ai](https://www.pixellab.ai/)'s hosted MCP server so
an MCP-aware coding agent (Claude Code, Cursor, and friends) can generate and
animate pixel art directly while working in this repo — useful for authoring new
sprite assets, medal art, or trophy-room decor.

The server exposes:

- `create_character` — pixel art characters with 4 or 8 directional views
- `animate_character` — walk / run / idle animations for an existing character
- `create_tileset` — Wang tilesets for seamless environments
- `create_isometric_tile` — single isometric tiles

### Setting it up

1. Create a PixelLab account and copy your API token from
   <https://www.pixellab.ai/> (account settings). The token is billed per
   generation, so treat it like any other secret.
2. Export it before launching your agent, so the `${PIXELLAB_SECRET}` placeholder
   in `.mcp.json` resolves:

   ```bash
   export PIXELLAB_SECRET="pixellab_..."   # or put it in your shell profile
   ```

   `.env` is git-ignored and is **not** read by the MCP client — the variable has
   to be in the agent process's environment.
3. Start your agent from the repo root. In Claude Code, approve the project MCP
   server when prompted (`/mcp` lists its status; `claude mcp list` from the CLI
   also works).

If you would rather register it globally instead of per-project:

```bash
claude mcp add pixellab https://api.pixellab.ai/mcp -t http \
  -H "Authorization: Bearer $PIXELLAB_SECRET"
```

PixelLab is a **build-time authoring tool** here, not a runtime dependency:
generate parts once, commit them, composite them in the browser. See
[docs/sprite-pipeline.md](docs/sprite-pipeline.md) for the canvas, the colour
ramp key and the alignment workflow that keeps generated parts registered to
each other. The in-app medal conversion is separately procedural
(`src/utils/pixelEngine.ts`) and never calls PixelLab.

## Project layout

```
server.ts                  Express server + Gemini endpoints
src/App.tsx                Shell: navigation, persistence, tab routing
src/components/
  ui.tsx                   Shared panel / tile / swatch / button primitives
  ChibiAvatar.tsx          The sprite renderer — every option in types.ts draws here
  AvatarCreator.tsx        Avatar editor: presets, undo/redo, shuffle, export
  MedalConverter.tsx       Photo → pixel medal pipeline
  TrophyRoom.tsx           Pegboard wall of earned medals
  RunTracker.tsx           Activity log and file import
  PerformanceAnalysis.tsx  AI coach screen
src/data/
  avatarOptions.ts         Catalogue of every avatar variant, palette and preset
  initialData.ts           Seed medals, activities, themes, milestones
src/utils/
  spriteCompositor.ts      Paper-doll compositor + palette swapping
  palette.ts               Colour ramps shared by both renderers
  pixelEngine.ts           Procedural medal sprites
  fileParser.ts, audio.ts  GPX/TCX import, 8-bit sound
public/sprites/            Avatar part library + manifest.json
scripts/                   Asset generation tooling
docs/sprite-pipeline.md    How the sprite library is authored and swapped in
```

### The two avatar renderers

`ChibiAvatar` can draw from either the hand-written SVG in the component
(`renderer="vector"`, the default) or the composited part library
(`renderer="sprite"`). The avatar editor has a switch to compare them. The
sprite path currently uses placeholder art; replacing it is a per-file job that
needs no code changes, and switching the whole app over is one constant in
`ChibiAvatar.tsx`. Full details in [docs/sprite-pipeline.md](docs/sprite-pipeline.md).

### Adding an avatar option

1. Add the variant to the relevant union in `src/types.ts`.
2. Add a catalogue entry (label, description, optional `unlockKm`) in
   `src/data/avatarOptions.ts`.
3. Draw it for both renderers: on the 32×44 grid in
   `src/components/ChibiAvatar.tsx`, and as a 32×64 part registered in
   `public/sprites/manifest.json`.

The creator UI, the randomiser and the unlock gating all read the catalogue, so
no changes are needed in `AvatarCreator.tsx`.
