# TicTacToe Project

This repository contains the React and TypeScript version of my TicTacToe project for the React/Spring Boot training module. It reimplements the original two-player game and visual style, including its history and move replay features.

## Getting Started

### 1. Start the backend

Start the Spring Boot backend in its own project. The frontend expects the REST API at `http://localhost:8080/tictactoe-springboot/api/v1` and the STOMP WebSocket endpoint at `ws://localhost:8080/tictactoe-springboot/ws/v1` by default.

To use different URLs, set `VITE_API_URL` and `VITE_WS_URL` in a local `.env` file in this repository.

### 2. Install frontend dependencies

```shell
npm install
```

### 3. Run the application

```shell
npm run dev
```

Open the local URL printed by Vite, usually [http://localhost:5173](http://localhost:5173). To play locally, create a lobby in one tab and join it from another tab or browser with a different player name and the six-character lobby code.

## Changes from the Vanilla JavaScript Version

| Area                | Original project                                                                | React version                                                                                                                                                                          |
| ------------------- | ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend stack      | JavaScript, HTML, and CSS served as static files                                | React, TypeScript, and Vite                                                                                                                                                            |
| UI rendering        | Page and component classes created and updated DOM elements directly            | React components render the title, entry, lobby, game, and history screens from state                                                                                                  |
| Code organization   | `js/pages`, `js/components`, `js/service`, `js/util`, and `style`               | Feature code is grouped under `src/features`; shared components, services, types, utilities, and styles live under `src`                                                               |
| Lobby updates       | The game manager polled REST endpoints every second for lobby and board changes | REST handles player actions; STOMP lobby events deliver live state changes                                                                                                             |
| API and domain code | JavaScript services and runtime-shaped response data                            | A typed REST service and TypeScript game, session, and API models                                                                                                                      |
| Styling             | Page styles and shared CSS classes                                              | Tailwind utilities handle most layout and component styling; dedicated CSS remains for backgrounds, board appearance, and animation                                                    |
| Lobby lifecycle     | Create or join a lobby, ready up, rematch, spectate, and leave                  | The same flows are reimplemented in the feature-based React UI. Leaving and server-side lobby closure now clear the client session, and an end-lobby vote closes the lobby immediately |
| History and replay  | History lists and a replay board were implemented with imperative DOM updates   | History and replay are React features. Replay still runs in the frontend from the move list fetched from the backend                                                                   |
| Local development   | Serve the repository directly with a static web server                          | Install dependencies and use Vite with `npm run dev`; configure REST and WebSocket URLs with `VITE_API_URL` and `VITE_WS_URL`                                                          |

The original game behavior and visual identity remain: two-player TicTacToe, lobby codes, spectators, rematches, score tracking, history, replay, light and dark themes, dialogs, and responsive layouts.

## Available Commands

```shell
npm run dev      # Start the Vite development server
npm run build    # Type-check and build the production app
npm run lint     # Run ESLint
npm run format   # Format supported project files with Prettier
npm run preview  # Preview the production build
```

The format command ignores `node_modules` and `dist`.

## Original Specification

The objective is to develop a responsive, browser-based TicTacToe game where two players compete on a 3×3 grid. The system enforces turn order and valid moves, and detects wins and draws. Players create or join games with a unique key, can rematch with the same opponent, and end the session by leaving. The interface uses overlays and pop-ups instead of browser alerts and works on desktop and mobile browsers.

### Game Requirements

1. The goal is to be the first player to get three matching symbols in a row on a 3×3 grid.
2. A game has two players, using X and O to distinguish their moves.
3. A round starts after both players are available and ready.
4. Players alternate valid moves until one gets three in a horizontal, vertical, or diagonal line, or the board fills without a winner.
5. A full board without a winning line is a draw.
6. Players can create a lobby or join another lobby with its code.
7. Players can start another round with the same opponent.
8. Leaving ends the lobby for both players.
9. The interface is responsive on mobile and desktop and uses overlays for in-game messages.
10. Optional features include spectator access and tracking scores across rounds.
