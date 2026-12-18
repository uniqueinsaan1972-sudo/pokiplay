import type { Player } from "@/types";

/** The contract every game module implements. A module renders ONE turn and calls finishTurn(). */
export type GameCtx = {
  player: Player;
  players: Player[];
  round: number;
  rounds: number;
  turn: number;
  totalTurns: number;
  scores: Record<string, number>;
  paused: boolean;
  /** persists across turns of the same game session (e.g. word chain) */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  memory: Record<string, any>;
  award: (playerId: string, pts: number, note?: string) => void;
  finishTurn: () => void;
  setHudTimer: (n: number | null) => void;
};
