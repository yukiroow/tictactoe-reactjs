export type MoveSymbol = "X" | "O";
export type PlayerRole = "PLAYER" | "SPECTATOR";
export type PlayerSlot = "CREATOR" | "SECOND_PLAYER";
export type LobbyState =
    | "WAITING"
    | "READY"
    | "PLAYING"
    | "ROUND_ENDED"
    | "CLOSED";
export type RoundState = "ACTIVE" | "COMPLETED";
export type Cell = MoveSymbol | null;
export type Board = [Cell, Cell, Cell, Cell, Cell, Cell, Cell, Cell, Cell];

export type Move = {
    playerid: string;
    symbol: MoveSymbol;
    location: number;
    datesave: string;
};

export type PlayerSnapshot = {
    playerid: string;
    role: PlayerRole;
    slot: PlayerSlot | null;
    ready: boolean;
    playagainvote: boolean;
    endgamevote: boolean;
    symbol: MoveSymbol | null;
};

export type RoundPlayer = {
    playerid: string;
    symbol: MoveSymbol;
};

export type LobbySnapshot = {
    state: LobbyState;
    players: PlayerSnapshot[];
    roundid: string | null;
    board: Board | null;
    turn: MoveSymbol | null;
    roundstate: RoundState | null;
    winner: MoveSymbol | null;
    draw: boolean | null;
};

type LobbyEventBase = {
    lobbycode: string;
    roundid: string | null;
};

export type LobbyEvent =
    | (LobbyEventBase & {
          type: "PLAYER_JOINED";
          playerid: string;
          role: PlayerRole;
          slot: PlayerSlot | null;
      })
    | (LobbyEventBase & {
          type: "PLAYER_READY";
          playerid: string;
          ready: boolean;
      })
    | (LobbyEventBase & {
          type: "ROUND_STARTED";
          players: RoundPlayer[];
          board: Board;
          turn: MoveSymbol;
      })
    | (LobbyEventBase & {
          type: "MOVE_RECORDED";
          move: Move;
          board: Board;
          turn: MoveSymbol | null;
          roundstate: RoundState;
      })
    | (LobbyEventBase & {
          type: "ROUND_ENDED";
          winner: MoveSymbol | null;
          draw: boolean;
          board: Board;
      })
    | (LobbyEventBase & {
          type: "PLAY_AGAIN_VOTE" | "END_GAME_VOTE";
          playerid: string;
          voted: boolean;
      })
    | (LobbyEventBase & {
          type: "LOBBY_CLOSED";
          reason: "MUTUAL_AGREEMENT" | "PLAYER_LEFT";
      });
