import React, { useEffect, useRef } from 'react';
import { LudoGameState, PlayerColor } from '../types';
import { TAILWIND_PLAYER_COLORS, TOKENS_PER_PLAYER } from '../constants';

interface PlayerInfoPanelProps {
  gameState: LudoGameState;
}

const DiceDisplay: React.FC<{ value: number | null }> = ({ value }) => {
  if (value === null) {
    return <div className="w-16 h-16 border-2 border-gray-400 rounded-lg flex items-center justify-center text-2xl text-gray-400">?</div>;
  }
  // Simple text display for dice, could be improved with dots
  return (
    <div className="w-16 h-16 border-2 border-black bg-white rounded-lg flex items-center justify-center text-4xl font-bold text-black shadow-lg">
      {value}
    </div>
  );
};

// Helper to extract player color from a log message
const getPlayerColorFromLogMessage = (message: string): PlayerColor | null => {
  const messageUpperCase = message.toUpperCase();
  // Simple check for the presence of the color name, order matters if multiple colors are in a message
  if (messageUpperCase.startsWith('1.') || messageUpperCase.includes(' ROLLED A ')) {
    if (messageUpperCase.includes(PlayerColor.RED)) return PlayerColor.RED;
    if (messageUpperCase.includes(PlayerColor.GREEN)) return PlayerColor.GREEN;
    if (messageUpperCase.includes(PlayerColor.YELLOW)) return PlayerColor.YELLOW;
    if (messageUpperCase.includes(PlayerColor.BLUE)) return PlayerColor.BLUE;
  } else {
    const words = message.split(' ');
    const colorWord = words.find(word => Object.values(PlayerColor).includes(word.toUpperCase() as PlayerColor));
     if (colorWord) {
        return colorWord.toUpperCase() as PlayerColor;
    }
  }
  return null;
};

// Define specific text colors for the log for better readability on a light background
const LOG_TEXT_COLORS: Record<PlayerColor, string> = {
  [PlayerColor.RED]: 'text-red-600',
  [PlayerColor.GREEN]: 'text-green-600',
  [PlayerColor.YELLOW]: 'text-yellow-600',
  [PlayerColor.BLUE]: 'text-blue-600',
};


const PlayerInfoPanel: React.FC<PlayerInfoPanelProps> = ({ gameState }) => {
  const currentPlayer = gameState.players[gameState.currentPlayerIndex];
  const logContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [gameState.turnMessages]);


  return (
    <div className="p-4 space-y-4 bg-gray-100 rounded-lg shadow-md w-full h-full flex flex-col">
      {gameState.winner && (
        <div className={`p-3 rounded-md text-center font-semibold text-xl ${TAILWIND_PLAYER_COLORS[gameState.winner].bg} ${TAILWIND_PLAYER_COLORS[gameState.winner].text}`}>
          {gameState.winner} Wins!
        </div>
      )}

      <div className="flex justify-around items-center p-3 bg-white rounded shadow">
        <div>
          <p className="text-sm text-gray-600">Current Turn</p>
          <p className={`text-xl font-bold ${TAILWIND_PLAYER_COLORS[currentPlayer.color].text.replace('100','700').replace('800','700')}`}>
            {currentPlayer.color}
          </p>
        </div>
        <DiceDisplay value={gameState.diceValue} />
      </div>
      
      <div className="space-y-2">
        <h3 className="text-lg font-semibold text-gray-700">Player Scores:</h3>
        {gameState.players.map(player => (
          <div key={player.color} className={`p-2 rounded flex justify-between items-center text-sm ${TAILWIND_PLAYER_COLORS[player.color].bg} ${TAILWIND_PLAYER_COLORS[player.color].text}`}>
            <span>{player.color}</span>
            <span>{player.tokens.filter(t => t.state === 'FINISHED').length} / {TOKENS_PER_PLAYER} Home</span>
          </div>
        ))}
      </div>

      {gameState.turnMessages.length > 0 && (
        <div ref={logContainerRef} className="space-y-1 mt-3 p-2 bg-gray-50 rounded border border-gray-300 flex-grow min-h-0 overflow-y-auto">
           <h3 className="text-md font-semibold text-gray-700 mb-1">Game Log:</h3>
          {gameState.turnMessages.map((msg, index) => { // Show all messages
            const playerColor = getPlayerColorFromLogMessage(msg);
            const textColorClass = playerColor ? LOG_TEXT_COLORS[playerColor] : 'text-gray-600';
            return (
              <p key={index} className={`text-xs font-medium ${textColorClass} border-b pb-1 mb-1`}>{msg}</p>
            );
          })}
        </div>
      )}
       <p className="text-sm text-center text-gray-700 font-medium mt-2 min-h-[20px]">{gameState.isRollingDice ? "Rolling..." : gameState.gameMessage}</p>
    </div>
  );
};

export default PlayerInfoPanel;