# OpenCanvas Agent Guide

OpenCanvas is a local-first, agent-controllable pixel art editor. Its main goal is to let an external AI agent draw by sending explicit canvas commands, instead of generating an image through an app-side AI API.

If you are an agent entering this repo, read this file first. It is the shortest path to understanding where data lives, how to operate the canvas, and which files matter.

## Project Shape

- Frontend app: Vite + React + TypeScript
- App URL: `http://localhost:5175`
- Command bridge: `http://localhost:1972`
- Drawing model: command batches are sent to the local server, forwarded to the browser over SSE, then applied by the Canvas SDK.
- Persistence: workspace state is saved locally in browser storage, currently IndexedDB with legacy localStorage fallback.

The normal command flow is:

```text
AI agent / script
  -> POST http://localhost:1972/api/commands
  -> server/index.ts
  -> browser EventSource /api/events
  -> src/hooks/useCommandServer.ts
  -> Canvas SDK / Zustand store
  -> visible pixel canvas
```

## Start Here

Use these commands from the repo root:

```bash
npm run dev
npm run build
npm run lint
```

`npm run dev` starts both:

- Vite app on `5175`
- command server on `1972`

The browser page must be open at `http://localhost:5175` for command batches to appear on the canvas, because the page subscribes to the command server with SSE.

## Files Worth Reading

Read these first instead of scanning the whole project:

- `src/canvas-core/types.ts`: command schema, pixel/layer/frame types.
- `src/command-api/executor.ts`: how each command mutates the active project.
- `src/hooks/useCommandServer.ts`: what HTTP/SSE payloads the browser accepts.
- `src/stores/canvas-store.ts`: project tabs, persistence, undo/redo, playback, zoom, command execution.
- `src/canvas-core/project.ts`: project, frames, layers, shared background behavior.
- `src/components/Canvas.tsx`: canvas rendering, sampling, pointer behavior.
- `src/components/ProjectActions.tsx`: project save/open/export behavior.
- `CHANGELOG.md`: recent behavior changes and bug history.

Most agents that only need to draw should not edit React components. Prefer sending commands through the command bridge.

## Creating A Project

To open a new project in the running app:

```bash
curl -X POST http://localhost:1972/api/commands \
  -H 'Content-Type: application/json' \
  -d '{"type":"newProject","size":64,"name":"agent_sprite"}'
```

Supported canvas sizes are defined by `CanvasSize`: `16`, `32`, `64`, `128`.

## Sending Drawing Commands

Send command batches to `POST /api/commands`.

Minimal example:

```bash
curl -X POST http://localhost:1972/api/commands \
  -H 'Content-Type: application/json' \
  -d '{
    "id": "agent_example_001",
    "description": "Draw three red pixels",
    "commands": [
      { "type": "draw.pixel", "x": 10, "y": 10, "color": [255, 0, 0, 255] },
      { "type": "draw.pixel", "x": 11, "y": 10, "color": [255, 0, 0, 255] },
      { "type": "draw.pixel", "x": 12, "y": 10, "color": [255, 0, 0, 255] }
    ]
  }'
```

RGBA colors are always `[r, g, b, a]` with channel values from `0` to `255`.

Coordinates are zero-based: on a 64x64 canvas, valid coordinates are `0..63`.

## Command Types

Current command types live in `src/canvas-core/types.ts`.

Common drawing commands:

- `draw.pixel`: `{ x, y, color, layerId? }`
- `draw.line`: `{ from: {x,y}, to: {x,y}, color, layerId? }`
- `draw.rect`: `{ from: {x,y}, to: {x,y}, color, fill, layerId? }`
- `fill.region`: `{ x, y, color, layerId? }`
- `draw.eraser`: `{ x, y, layerId? }`

Layer commands:

- `layer.create`: `{ name? }`
- `layer.delete`: `{ layerId }`
- `layer.rename`: `{ layerId, name }`
- `layer.toggle`: `{ layerId, visible }`
- `layer.move`: `{ layerId, targetIndex }`

Palette commands:

- `palette.set`: `{ index, color }`
- `palette.add`: `{ color }`
- `palette.remove`: `{ index }`
- `palette.replace`: `{ colors }`

Frame commands:

- `frame.create`: `{ name? }`
- `frame.duplicate`: `{ frameId }`
- `frame.delete`: `{ frameId }`

Selection/move commands also exist, but direct drawing commands are usually more reliable for agent-generated art.

## Layers And Background

OpenCanvas has two layer scopes:

- Frame layers: normal layers that belong to the current frame.
- Shared background layer: one project-level background used by every frame.

To draw on the shared background, pass:

```json
{ "layerId": "background" }
```

or:

```json
{ "layerId": "shared-background" }
```

Render order is:

```text
shared background -> current frame layers
```

When creating animation art, put stable scenery or backdrop pixels on the shared background, and put moving character/effect pixels on frame layers.

## Project Files And Persistence

The app auto-saves the open workspace in browser storage. It should preserve:

- open project tabs
- active project
- frames
- layers
- shared background
- palette
- zoom

Manual project files are saved as JSON from the UI with names like:

```text
ProjectName.opencanvas.json
```

Project open/save/export logic is in `src/components/ProjectActions.tsx`.

There is currently no HTTP API for reading the full browser workspace state from outside the app. If an external agent needs exact active layer IDs, frame IDs, or current browser state, add a dedicated read endpoint or browser-side export command instead of guessing.

## Undo, History, And Command Batches

Commands sent in one batch are treated as one history entry. This is good for high-level operations, but bad if the user expects pixel-by-pixel undo.

Guidelines:

- Use one batch for one meaningful drawing step.
- Do not put an entire large illustration in the same batch if the user may want partial undo.
- Give each batch a clear `description`; it appears in command/history panels.
- Avoid hiding/deleting user layers unless explicitly asked.

## Agent Drawing Tips

- Prefer a small palette and intentional shapes. Pixel art looks better with fewer colors and sharper clusters.
- For animation, create one project with multiple frames, use the shared background for stable scenery, and draw frame-specific motion on frame layers.
- For large fills, use `fill.region` on an empty/contained layer. For precise silhouettes, use `draw.line` and `draw.rect` to block out shapes first.
- If the app looks unchanged after posting commands, confirm the page is open at `5175` and the command server is running on `1972`.
- If commands are accepted but art appears on the wrong project, switch to the intended project tab in the browser before posting commands. The command bridge currently applies batches to the active browser project.

## Editing The Codebase

When changing code:

- Keep edits scoped to the behavior requested by the user.
- Preserve local-first behavior and avoid adding external AI/API dependencies unless requested.
- Run `npm run build` and `npm run lint` after meaningful code changes.
- Update `CHANGELOG.md` for user-visible behavior changes.

