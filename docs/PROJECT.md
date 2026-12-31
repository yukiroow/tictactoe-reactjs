# React Client Project Guide

## Purpose

This repository contains the browser client for the multiplayer Tic Tac Toe system. It replaces the legacy vanilla JavaScript UI while using the companion `tictactoe-springboot` repository as its only game backend. The game has two player slots, optional spectators, lobby-scoped live updates, rematches, history browsing, and move replay.

## Technology and source layout

- React 19 and TypeScript for screens, interaction state, and typed API/event models.
- Vite for local development and production bundling.
- Tailwind CSS utilities plus focused CSS files for themes, backgrounds, game board, history, and animations.
- `@stomp/stompjs` for WebSocket/STOMP subscriptions.
- No client-side router; `src/App.tsx` coordinates screen state and shared lobby/session behavior.

```text
src/
  App.tsx                 Screen, lobby session, and cross-feature coordination
  components/             Board, dialogs, replay, scoreboard, toast, spinner, theme controls
  features/
    entry/                Title, menu, and player/lobby entry
    lobby/                Lobby UI, reducers, and REST lobby workflows
    game/                 Game UI and board/game helpers
    history/              Paginated history navigation and replay selection
  hooks/                  REST request and transport error handling
  services/               REST API and STOMP socket clients
  styles/                 Feature-specific styles
  types/                  API, game, session, and screen models
  util/                   Code/name normalization, session storage, and theme helpers
```

`src/services/api.ts` is the typed REST boundary. `src/services/lobbySocket.ts` owns the STOMP connection, topic subscription, parsing, heartbeats, and disconnect detection. Feature components should use these boundaries rather than construct requests or STOMP frames directly.

## Configuration and local run

Set both Vite variables in a local `.env` file. The client reads these values directly and has no URL fallback:

```dotenv
VITE_API_URL=http://localhost:8080/tictactoe-springboot/api/v1
VITE_WS_URL=ws://localhost:8080/tictactoe-springboot/ws/v1
```

The backend's default CORS allowlist includes `http://localhost:5173` and `http://127.0.0.1:5173`. Update the backend allowlist if Vite uses another origin.

```shell
npm install
npm run dev
```

Available checks and build commands:

```shell
npm run build
npm run lint
npm run format
npm run preview
```

`npm run build` runs TypeScript project checks and creates the Vite production bundle. This repository currently has no automated test script or frontend test suite.

## Screen and game flow

1. A user enters a username. The client normalizes/validates it and calls `POST /game/player`.
2. Create flow calls `POST /game/lobby`. The response already includes the creator's role, slot, and lobby snapshot. The creator subscribes and installs that response without calling join.
3. Join flow calls `POST /game/lobby/{lobbycode}/join`, then connects and subscribes using the normalized lobby code and player ID. The server assigns the second player slot to the first new participant and spectator roles to later participants. A creator or existing member cannot join a second time.
4. Players use REST to ready, submit moves, and vote for a rematch. The backend validates game rules and returns a full snapshot; STOMP broadcasts changes to subscribers. Leaving as a player closes the lobby; there is no end-game vote action.
5. A completed round can be replayed from saved move history. History uses paginated REST endpoints.
6. Leave requires confirmation. If an API transport/server error or STOMP disconnect is detected during a lobby, the client clears its local lobby session and returns to the menu.

## Backend contract

REST base URL is `VITE_API_URL`; the base includes `/api/v1`. The routes used by the client are:

| Method | Path | Use |
|---|---|---|
| GET | `/health` | Actuator health check |
| POST | `/game/player` | Create player record, if absent |
| POST | `/game/lobby` | Reserve lobby for creator |
| POST | `/game/lobby/{lobbycode}/join` | Join as second player or spectator |
| POST | `/game/lobby/{lobbycode}/leave` | Leave; player departure closes lobby, spectator departure removes spectator |
| POST | `/game/lobby/{lobbycode}/ready` | Mark player ready |
| POST | `/game/lobby/{lobbycode}/move` | Submit row-major board location `0`–`8` for a round |
| POST | `/game/lobby/{lobbycode}/play-again` | Vote for a rematch |
| GET | `/history/players` | Browse players with recorded participation |
| GET | `/history/players/{username}/lobbies` | Browse a player's recorded lobbies |
| GET | `/history/lobbies` | Browse recorded lobbies |
| GET | `/history/lobbies/{lobbycode}/rounds` | Browse a lobby's recorded rounds |
| GET | `/history/rounds/{roundid}` | Read the round's moves |

The history endpoints accept `page` and `limit`. The API response shape is `{ list, msg, page, total }`. Backend move history is ordered by ascending `datesave`; the client uses the returned sequence for replay.

The STOMP URL is `VITE_WS_URL`. The client sends its `playerid` in the STOMP CONNECT headers and subscribes to `/topic/lobbies/{UPPERCASE_LOBBY_CODE}`. The server validates membership before accepting the subscription. The client sends no game commands over STOMP. Event types currently modeled by the client are `PLAYER_JOINED`, `PLAYER_READY`, `ROUND_STARTED`, `MOVE_RECORDED`, `ROUND_ENDED`, `PLAY_AGAIN_VOTE`, and `LOBBY_CLOSED`.

### Client models

- Roles: `PLAYER` and `SPECTATOR`; player slots: `CREATOR` and `SECOND_PLAYER`.
- Lobby states: `WAITING`, `READY`, `PLAYING`, `ROUND_ENDED`, and `CLOSED`.
- A board contains nine nullable `X`/`O` cells. Move locations are row-major integers from 0 through 8.
- A snapshot contains state, players, round ID, board, turn, round state, winner, and draw status.
- Session storage stores player ID and lobby code for the current browser tab. It does not restore the full server state after reload.


## Companion project

See the backend's [`docs/PROJECT.md`](../../tictactoe-springboot/docs/PROJECT.md) for server architecture, storage format, deployment, and server-side constraints. The current cross-project audit reports are in the sibling `tictactoe-testing` repository.
