export enum TileType {
  START = 'START',
  CITY = 'CITY',
  CHANCE = 'CHANCE',
  JAIL = 'JAIL', // Just a "Trip" or "Island" stop, no complex jail logic for lite version
  TAX = 'TAX'
}

export interface TileData {
  id: number;
  name: string;
  type: TileType;
  price?: number;
  rent?: number;
  color?: string; // Tailwind color class for header
  description?: string;
}

export interface Player {
  id: string;
  name: string;
  isAI: boolean;
  money: number;
  position: number;
  color: string; // Hex for avatar
  properties: number[]; // Array of Tile IDs
  isBankrupt: boolean;
  skipTurn: number;
}

export interface GameState {
  players: Player[];
  currentPlayerIndex: number;
  tiles: TileData[];
  gameLog: string[];
  isRolling: boolean;
  diceValue: number;
  winner: Player | null;
  turnCount: number;
}

export interface GameEvent {
  description: string;
  effectType: 'MONEY' | 'MOVE' | 'SKIP';
  value: number; // Amount of money, steps, or turns
}