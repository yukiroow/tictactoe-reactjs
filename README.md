# Tic Tac Toe React Client

A browser client for the multiplayer Tic Tac Toe system. It uses React, TypeScript, and Vite for the UI, REST for player and game actions, and STOMP over WebSocket for live lobby updates. Project architecture and API specifics are documented in [`docs/PROJECT.md`](docs/PROJECT.md).

## Requirements

- Node.js and npm
- The companion Spring Boot API, available at a configured REST URL and WebSocket URL

## Local development

1. Start the companion backend. Its default local endpoints are `http://localhost:8080/tictactoe-springboot/api/v1` and `ws://localhost:8080/tictactoe-springboot/ws/v1`.
2. Create a local `.env` file in this repository. Vite variables are read directly; the client does not supply fallback URLs.

```dotenv
VITE_API_URL=http://localhost:8080/tictactoe-springboot/api/v1
VITE_WS_URL=ws://localhost:8080/tictactoe-springboot/ws/v1
```

3. Install dependencies and start Vite:

```shell
npm install
npm run dev
```

Open the URL Vite prints, usually [http://localhost:5173](http://localhost:5173). Use separate browser tabs or browser profiles for two players. Create a lobby in one and join with its six-character code in the other. Additional users join as spectators.

## Commands

```shell
npm run dev      # Start the Vite development server
npm run build    # Type-check and build the production app
npm run lint     # Run ESLint
npm run format   # Format supported project files with Prettier
npm run preview  # Preview the production build
```

## Current behavior

- Lobby codes are entered, stored, and sent in uppercase.
- The lobby creator is initialized from the create response and does not call the join endpoint for their own lobby.
- REST requests perform game actions; STOMP delivers lobby-scoped events.
- Leaving uses a confirmation dialog. A detected server/API or socket outage clears the local lobby session and returns the client to the menu.
- History lists recorded players, lobbies, rounds, and moves; replay runs in the browser from the backend move list.

The current local Payara dataset contains 14 lobbies and 67 completed rounds across `yukiro`, `sakana`, `harry`, `jai`, `cazy`, and `katchy`. One closed spectator-test lobby also has an interrupted round record; see the sibling Spring Boot project guide for the exact counts.

The client currently has no automated test suite. Run build and lint before packaging or reviewing changes. See [`docs/PROJECT.md`](docs/PROJECT.md) for route shapes, state/event models, architecture, and known integration limits.
