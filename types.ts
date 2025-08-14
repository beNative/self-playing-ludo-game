
export enum PlayerColor {
  RED = 'RED',
  GREEN = 'GREEN',
  YELLOW = 'YELLOW',
  BLUE = 'BLUE',
}

export enum TokenState {
  BASE = 'BASE',
  ACTIVE = 'ACTIVE',
  HOME_PATH = 'HOME_PATH',
  FINISHED = 'FINISHED',
}

export interface Token {
  id: number; // 0-3 for each player
  color: PlayerColor;
  state: TokenState;
  position: number; // -1 for base, 0-51 for main path, 100-105 for home path etc.
  stepsMoved: number;
  nextRequiredRollForHome: number | null; // For sequential home path movement (1-6)
}

export interface Player {
  color: PlayerColor;
  tokens: Token[];
  hasWon: boolean;
}

export interface AnimationPathDetails {
  playerColor: PlayerColor;
  tokenId: number;
  pathCells: number[]; // Sequence of logical positions for animation
  currentStep: number;
  finalGameState: LudoGameState; // State after animation completes
  turnMessageForLog: string;
  bonusTurnAfterAnimation: boolean;
  diceValue: number; // Dice value that triggered this move
}

export interface AnimatedTokenVisualData {
  playerColor: PlayerColor;
  tokenId: number;
  visualPosition: number; // Current logical position for display during animation
}

export interface LudoGameState {
  players: Player[];
  currentPlayerIndex: number;
  diceValue: number | null; // Current dice roll, or null
  winner: PlayerColor | null;
  gameMessage: string;
  isRollingDice: boolean;
  turnMessages: string[];
  animationPathDetails: AnimationPathDetails | null; // Details for ongoing animation
  animatedTokenVisualData: AnimatedTokenVisualData | null; // Visual data for the token being animated
  currentStartPositions: Record<PlayerColor, number>; // Dynamically calculated start positions
  startPositionOffset: number; // Offset from BASE_PLAYER_START_POSITIONS (-5 to +5)
}

export interface ValidMove {
  tokenId: number;
  newPosition: number;
  newState: TokenState;
  description: string;
  isCapture?: boolean;
  isEnteringHome?: boolean;
  isFinishing?: boolean;
  isAdvancingHomeSequentially?: boolean; // True if move is part of 1-6 home sequence
  nextRequiredRollForHomeUpdate?: number | null; // Value to set for token.nextRequiredRollForHome
  willInitializeHomePathSequence?: boolean; // True if token enters home path and sequence should start
}

export interface BoardCellConfig {
  id: string;
  logicalPosition: number;
  displayLabel?: string;
  row: number;
  col: number;
  type: 'base' | 'path' | 'start' | 'safe' | 'home-entry' | 'home-path' | 'final-home' | 'decorative-base-area' | 'decorative-empty';
  playerColor?: PlayerColor;
}
