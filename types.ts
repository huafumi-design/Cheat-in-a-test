export enum GameState {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  GAME_OVER = 'GAME_OVER',
  VICTORY = 'VICTORY' // Time up safely
}

export enum TeacherState {
  IDLE = 'IDLE',      // Creating ambient noise
  WARNING = 'WARNING', // About to look
  SCANNING = 'SCANNING', // Looking at class
  COOLDOWN = 'COOLDOWN'
}

export enum CheatAction {
  NONE = 'NONE',
  CHEAT_SHEET = 'CHEAT_SHEET', // Looking down + Hand
  NEIGHBOR = 'NEIGHBOR'        // Looking right
}

export interface PlayerStats {
  score: number;
  cheatCount: number;
  suspicion: number;
}

export interface DetectionResult {
  isLookingDown: boolean;
  isLookingRight: boolean;
  isHandOpen: boolean;
  isHandVisible: boolean;
}