
import { PlayerColor, BoardCellConfig } from './types';

export const PLAYER_COLORS_LIST: PlayerColor[] = [PlayerColor.RED, PlayerColor.GREEN, PlayerColor.YELLOW, PlayerColor.BLUE];
export const TOKENS_PER_PLAYER = 4;
export const MAIN_PATH_LENGTH = 56; // Updated from 52
export const HOME_PATH_LENGTH = 6; // 5 steps + 1 final home spot
export const ANIMATION_STEP_DELAY = 100; // Milliseconds for each step of token animation

// --- Main Path Reconstruction ---
const newMainPathCoordsRaw: {r: number, c: number}[] = [];

// Original path segment: LP 0-11 of old path
newMainPathCoordsRaw.push(...[
  {r:13,c:6}, {r:12,c:6}, {r:11,c:6}, {r:10,c:6}, {r:9,c:6}, {r:8,c:6}, 
  {r:8,c:5}, {r:8,c:4}, {r:8,c:3}, {r:8,c:2}, {r:8,c:1}, {r:8,c:0} // Ends at Green's Home Entry Square
]);

// Original path cell: LP 12 of old path (turn for Green)
newMainPathCoordsRaw.push({r:7,c:0});
// NEW GREEN START CELL
newMainPathCoordsRaw.push({r:6,c:0});

// Original path segment: LP 13-24 of old path
newMainPathCoordsRaw.push(...[
  {r:6,c:1}, {r:6,c:2}, {r:6,c:3}, {r:6,c:4}, {r:6,c:5}, {r:6,c:6},
  {r:5,c:6}, {r:4,c:6}, {r:3,c:6}, {r:2,c:6}, {r:1,c:6}, {r:0,c:6} // Ends at Yellow's Home Entry Square
]);

// Original path cell: LP 25 of old path (turn for Yellow)
newMainPathCoordsRaw.push({r:0,c:7});
// NEW YELLOW START CELL
newMainPathCoordsRaw.push({r:0,c:8});

// Original path segment: LP 26-37 of old path
newMainPathCoordsRaw.push(...[
  {r:1,c:8}, {r:2,c:8}, {r:3,c:8}, {r:4,c:8}, {r:5,c:8}, {r:6,c:8},
  {r:6,c:9}, {r:6,c:10}, {r:6,c:11}, {r:6,c:12}, {r:6,c:13}, {r:6,c:14} // Ends at Blue's Home Entry Square
]);

// Original path cell: LP 38 of old path (turn for Blue)
newMainPathCoordsRaw.push({r:7,c:14});
// NEW BLUE START CELL
newMainPathCoordsRaw.push({r:8,c:14});

// Original path segment: LP 39-50 of old path
newMainPathCoordsRaw.push(...[
  {r:8,c:13}, {r:8,c:12}, {r:8,c:11}, {r:8,c:10}, {r:8,c:9}, {r:8,c:8},
  {r:9,c:8}, {r:10,c:8}, {r:11,c:8}, {r:12,c:8}, {r:13,c:8}, {r:14,c:8} // Ends at Red's Home Entry Square
]);

// Original path cell: LP 51 of old path (turn for Red)
newMainPathCoordsRaw.push({r:14,c:7});
// NEW RED START CELL
newMainPathCoordsRaw.push({r:14,c:6}); // This cell logically precedes the original LP0

// Assign logical positions (lp)
export const mainPathCoords: {r: number, c: number, lp: number}[] = newMainPathCoordsRaw.map((coord, index) => ({
    ...coord,
    lp: index,
}));

if (mainPathCoords.length !== MAIN_PATH_LENGTH) {
    console.error(`CRITICAL ERROR: mainPathCoords length (${mainPathCoords.length}) does not match MAIN_PATH_LENGTH (${MAIN_PATH_LENGTH}).`);
}

// --- Updated constants based on the new mainPathCoords ---

export const BASE_PLAYER_START_POSITIONS: Record<PlayerColor, number> = {
  [PlayerColor.RED]: mainPathCoords.find(c => c.r === 14 && c.c === 6)!.lp,
  [PlayerColor.GREEN]: mainPathCoords.find(c => c.r === 6 && c.c === 0)!.lp,
  [PlayerColor.YELLOW]: mainPathCoords.find(c => c.r === 0 && c.c === 8)!.lp,
  [PlayerColor.BLUE]: mainPathCoords.find(c => c.r === 8 && c.c === 14)!.lp,
};

export const BASE_PLAYER_START_POSITIONS_GRID: Record<PlayerColor, { r: number, c: number }> = {
  [PlayerColor.RED]:    { r: 14, c: 6 },
  [PlayerColor.GREEN]:  { r: 6,  c: 0 },
  [PlayerColor.YELLOW]: { r: 0,  c: 8 },
  [PlayerColor.BLUE]:   { r: 8,  c: 14},
};

export const PLAYER_HOME_ENTRY_SQUARES: Record<PlayerColor, number> = {
  [PlayerColor.RED]: mainPathCoords.find(c => c.r === 14 && c.c === 8)!.lp,    // Physical cell {r:14,c:8}
  [PlayerColor.GREEN]: mainPathCoords.find(c => c.r === 8 && c.c === 0)!.lp,   // Physical cell {r:8,c:0}
  [PlayerColor.YELLOW]: mainPathCoords.find(c => c.r === 0 && c.c === 6)!.lp,  // Physical cell {r:0,c:6}
  [PlayerColor.BLUE]: mainPathCoords.find(c => c.r === 6 && c.c === 14)!.lp,   // Physical cell {r:6,c:14}
};

export const PLAYER_HOME_ENTRY_SQUARES_GRID: Record<PlayerColor, { r: number, c: number }> = {
    [PlayerColor.RED]:    { r: 14, c: 8 },
    [PlayerColor.GREEN]:  { r: 8,  c: 0 },
    [PlayerColor.YELLOW]: { r: 0,  c: 6 },
    [PlayerColor.BLUE]:   { r: 6,  c: 14},
};

export const HOME_PATH_LOGICAL_BASE: Record<PlayerColor, number> = {
  [PlayerColor.RED]: 100,
  [PlayerColor.GREEN]: 200,
  [PlayerColor.YELLOW]: 300,
  [PlayerColor.BLUE]: 400,
};

const generalSafeZonesCoordinates = [
    { r: 8, c: 3 },  // Original LP 8
    { r: 3, c: 6 },  // Original LP 21
    { r: 6, c: 11 }, // Original LP 34
    { r: 11, c: 8 }, // Original LP 47
];

export const GENERAL_SAFE_ZONES_GRID: {lp: number, r: number, c: number}[] = generalSafeZonesCoordinates.map(coord => ({
    ...coord,
    lp: mainPathCoords.find(pathCell => pathCell.r === coord.r && pathCell.c === coord.c)!.lp,
}));

export const GENERAL_SAFE_ZONES: number[] = GENERAL_SAFE_ZONES_GRID.map(s => s.lp);


export const TAILWIND_PLAYER_COLORS: Record<PlayerColor, { bg: string; text: string; border: string }> = {
  [PlayerColor.RED]:    { bg: 'bg-red-500',    text: 'text-red-100',    border: 'border-red-700' },
  [PlayerColor.GREEN]:  { bg: 'bg-green-500',  text: 'text-green-100',  border: 'border-green-700' },
  [PlayerColor.YELLOW]: { bg: 'bg-yellow-400', text: 'text-yellow-800', border: 'border-yellow-600' },
  [PlayerColor.BLUE]:   { bg: 'bg-blue-500',   text: 'text-blue-100',   border: 'border-blue-700' },
};

export const BOARD_CELL_SIZE_PX = 50; 

export const BOARD_LAYOUT_CONFIG: BoardCellConfig[] = [];

const addCell = (config: Omit<BoardCellConfig, 'id'>) => {
  BOARD_LAYOUT_CONFIG.push({ ...config, id: `${config.type}-${config.playerColor || 'common'}-${config.logicalPosition}-${config.row}-${config.col}` });
};

// 1. Player Token Base Cells
const baseTokenSpots: Record<PlayerColor, {r:number, c:number}[]> = {
    [PlayerColor.RED]:    [ {r:11,c:2}, {r:11,c:3}, {r:12,c:2}, {r:12,c:3} ],
    [PlayerColor.GREEN]:  [ {r:2,c:2},  {r:2,c:3},  {r:3,c:2},  {r:3,c:3}  ],
    [PlayerColor.YELLOW]: [ {r:2,c:11}, {r:2,c:12}, {r:3,c:11}, {r:3,c:12} ],
    [PlayerColor.BLUE]:   [ {r:11,c:11},{r:11,c:12},{r:12,c:11},{r:12,c:12}],
};
PLAYER_COLORS_LIST.forEach((pColor, playerIndex) => {
    baseTokenSpots[pColor].forEach((spot, tokenIndex) => {
        addCell({
            logicalPosition: -10 * (PLAYER_COLORS_LIST.indexOf(pColor) + 1) - tokenIndex, 
            row: spot.r,
            col: spot.c,
            type: 'base',
            playerColor: pColor
        });
    });
});

// 2. Home Path Cells
for (let i = 0; i < HOME_PATH_LENGTH; i++) { addCell({ logicalPosition: HOME_PATH_LOGICAL_BASE[PlayerColor.RED] + i,    row: 13 - i, col: 7, type: 'home-path', playerColor: PlayerColor.RED }); }
for (let i = 0; i < HOME_PATH_LENGTH; i++) { addCell({ logicalPosition: HOME_PATH_LOGICAL_BASE[PlayerColor.GREEN] + i,  row: 7, col: 1 + i, type: 'home-path', playerColor: PlayerColor.GREEN }); }
for (let i = 0; i < HOME_PATH_LENGTH; i++) { addCell({ logicalPosition: HOME_PATH_LOGICAL_BASE[PlayerColor.YELLOW] + i, row: 1 + i, col: 7, type: 'home-path', playerColor: PlayerColor.YELLOW }); }
for (let i = 0; i < HOME_PATH_LENGTH; i++) { addCell({ logicalPosition: HOME_PATH_LOGICAL_BASE[PlayerColor.BLUE] + i,   row: 7, col: 13 - i, type: 'home-path', playerColor: PlayerColor.BLUE }); }

// 3. Main Path Cells (now 56 cells)
mainPathCoords.forEach(coord => {
  addCell({ logicalPosition: coord.lp, row: coord.r, col: coord.c, type: 'path' });
});

// 4. Update Cell Types (Start, Safe, Final Home) for the cells added above
BOARD_LAYOUT_CONFIG.forEach(cell => {
  if (cell.type === 'path') {
    let isDesignatedAsBaseStartCell = false;
    Object.entries(BASE_PLAYER_START_POSITIONS).forEach(([pColorStr, startPosLP]) => {
        const pColor = pColorStr as PlayerColor;
      if (cell.logicalPosition === startPosLP) {
        cell.type = 'start';
        cell.playerColor = pColor;
        cell.displayLabel = 'S';
        isDesignatedAsBaseStartCell = true;
      }
    });

    if (!isDesignatedAsBaseStartCell && GENERAL_SAFE_ZONES.includes(cell.logicalPosition)) {
      cell.type = 'safe';
      cell.displayLabel = '★';
    }
  }

  if (cell.type === 'home-path') {
    const player = cell.playerColor!;
    if (cell.logicalPosition === HOME_PATH_LOGICAL_BASE[player] + HOME_PATH_LENGTH - 1) {
      cell.type = 'final-home';
      cell.displayLabel = 'H';
    }
  }
});

const playerBaseAreaDefs: {pColor: PlayerColor, rMin: number, rMax: number, cMin: number, cMax: number}[] = [
    { pColor: PlayerColor.GREEN,  rMin: 0, rMax: 5, cMin: 0, cMax: 5 },
    { pColor: PlayerColor.YELLOW, rMin: 0, rMax: 5, cMin: 9, cMax: 14 },
    { pColor: PlayerColor.BLUE,   rMin: 9, rMax: 14, cMin: 9, cMax: 14 },
    { pColor: PlayerColor.RED,    rMin: 9, rMax: 14, cMin: 0, cMax: 5 },
];

playerBaseAreaDefs.forEach(area => {
    for (let r = area.rMin; r <= area.rMax; r++) {
        for (let c = area.cMin; c <= area.cMax; c++) {
            // Check if this cell in the base area is already occupied by a base token spot or a main path cell
            if (!BOARD_LAYOUT_CONFIG.some(cell => cell.row === r && cell.col === c)) {
                addCell({
                    logicalPosition: -500 - area.pColor.charCodeAt(0) - r * 15 - c,
                    row: r,
                    col: c,
                    type: 'decorative-base-area',
                    playerColor: area.pColor
                });
            }
        }
    }
});

const occupiedCells = new Set<string>();
BOARD_LAYOUT_CONFIG.forEach(cell => occupiedCells.add(`${cell.row}-${cell.col}`));

for (let r = 0; r < 15; r++) {
    for (let c = 0; c < 15; c++) {
        if (!occupiedCells.has(`${r}-${c}`)) {
            addCell({
                logicalPosition: -600 -r*15 -c,
                row: r,
                col: c,
                type: 'decorative-empty',
            });
        }
    }
}

if (BOARD_LAYOUT_CONFIG.length !== 225) {
    console.warn(`Board layout config does not have 225 cells, it has ${BOARD_LAYOUT_CONFIG.length}. Grid might be incomplete or have overlaps.`);
}
