
import React from 'react';
import { LudoGameState, PlayerColor, Token as TokenType, BoardCellConfig, AnimatedTokenVisualData } from '../types';
import TokenComponent from './Token';
import { BOARD_LAYOUT_CONFIG, TAILWIND_PLAYER_COLORS } from '../constants';

interface BoardProps {
  gameState: LudoGameState;
  animatedTokenVisualData: AnimatedTokenVisualData | null;
}

const Board: React.FC<BoardProps> = ({ gameState, animatedTokenVisualData }) => {
  
  const getCellDisplayInfo = (cellConfig: BoardCellConfig, currentStartPositions: Record<PlayerColor, number>): 
    { cellColor: string; displayLabel?: string; effectiveType: BoardCellConfig['type'], effectivePlayerColor?: PlayerColor} => {
    
    let effectiveType = cellConfig.type;
    let displayLabel = cellConfig.displayLabel;
    let effectivePlayerColor = cellConfig.playerColor;

    const isActualStartCellFor = Object.entries(currentStartPositions).find(
      ([_, pos]) => pos === cellConfig.logicalPosition
    );

    if (isActualStartCellFor) {
      const [pColorStr] = isActualStartCellFor;
      effectivePlayerColor = pColorStr as PlayerColor;
      effectiveType = 'start';
      displayLabel = 'S';
    } else if (cellConfig.type === 'start' && !isActualStartCellFor) {
      // This cell was a 'start' in base config, but not anymore due to offset. Revert to 'path'.
      effectiveType = 'path';
      displayLabel = undefined; 
      effectivePlayerColor = undefined; // Path cells don't inherently have a player color
    }


    let cellBgColor = 'bg-gray-50'; // Default

    if (effectivePlayerColor) {
      switch (effectiveType) {
        case 'base': cellBgColor = `${TAILWIND_PLAYER_COLORS[effectivePlayerColor].bg} opacity-50`; break;
        case 'start': cellBgColor = TAILWIND_PLAYER_COLORS[effectivePlayerColor].bg; break;
        case 'home-path': cellBgColor = `${TAILWIND_PLAYER_COLORS[effectivePlayerColor].bg} opacity-70`; break;
        case 'final-home': cellBgColor = TAILWIND_PLAYER_COLORS[effectivePlayerColor].bg; break;
        case 'decorative-base-area': cellBgColor = `${TAILWIND_PLAYER_COLORS[effectivePlayerColor].bg} opacity-20`; break;
        default: break;
      }
    }
    
    if (effectiveType === 'safe') cellBgColor = 'bg-pink-200';
    else if (effectiveType === 'path') cellBgColor = 'bg-gray-100 hover:bg-gray-200';
    else if (effectiveType === 'decorative-empty') cellBgColor = 'bg-white';
    
    return { cellColor: cellBgColor, displayLabel, effectiveType, effectivePlayerColor };
  };

  const tokensToDisplay: TokenType[] = gameState.players.flatMap(player =>
    player.tokens.map(token => {
      if (
        animatedTokenVisualData &&
        token.color === animatedTokenVisualData.playerColor &&
        token.id === animatedTokenVisualData.tokenId
      ) {
        return { ...token, position: animatedTokenVisualData.visualPosition }; 
      }
      return token;
    })
  );

  const tokensByPosition: Map<number, TokenType[]> = new Map();
  tokensToDisplay.forEach(token => {
    const pos = token.position;
    if (!tokensByPosition.has(pos)) {
      tokensByPosition.set(pos, []);
    }
    tokensByPosition.get(pos)!.push(token);
  });

  return (
    <div className="ludo-board-grid shadow-2xl">
      {BOARD_LAYOUT_CONFIG.map((cellConfig) => {
        const tokensInCell = tokensByPosition.get(cellConfig.logicalPosition) || [];
        const { cellColor, displayLabel: effectiveDisplayLabel, effectiveType } = getCellDisplayInfo(cellConfig, gameState.currentStartPositions);
        
        let tokenSizeClassKey: 'default' | 'multiple2' | 'multiple3' | 'multiple4' = 'default';
        if (tokensInCell.length === 2) tokenSizeClassKey = 'multiple2';
        else if (tokensInCell.length === 3) tokenSizeClassKey = 'multiple3';
        else if (tokensInCell.length >= 4) tokenSizeClassKey = 'multiple4';
        
        const tokenSizeClasses = {
            default: 'w-5/6 h-5/6',
            multiple2: 'w-2/3 h-2/3', 
            multiple3: 'w-1/2 h-1/2',
            multiple4: 'w-2/5 h-2/5',
        };

        return (
          <div
            key={cellConfig.id}
            className={`board-cell ${cellColor}`}
            style={{ 
                gridRowStart: cellConfig.row + 1, 
                gridColumnStart: cellConfig.col + 1,
            }}
            title={`Cell: ${cellConfig.id} (${effectiveType}, LP: ${cellConfig.logicalPosition})`}
          >
            <div className="token-container">
              {tokensInCell.map(token => (
                <TokenComponent key={`${token.color}-${token.id}`} token={token} sizeClass={tokenSizeClasses[tokenSizeClassKey]} />
              ))}
            </div>
            {effectiveDisplayLabel && !tokensInCell.length && (
                 <span className={`absolute text-sm font-bold ${effectiveType === 'safe' ? 'text-yellow-600 text-2xl safe-star' : 'text-gray-700'}`}>
                 {effectiveType !== 'safe' ? effectiveDisplayLabel : ''}
               </span>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default Board;
