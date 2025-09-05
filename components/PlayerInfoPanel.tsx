import React, { useEffect, useRef } from 'react';
import { LudoGameState, PlayerColor, HistoryEntry } from '../types';
import { TAILWIND_PLAYER_COLORS, TOKENS_PER_PLAYER } from '../constants';

interface PlayerInfoPanelProps {
  displayState: LudoGameState;
  onSelectHistoryEntry: (index: number) => void;
  selectedHistoryIndex: number | null;
}

const DiceDisplay: React.FC<{ value: number | null }> = ({ value }) => {
  if (value === null) {
    return <div className="w-16 h-16 border-2 border-gray-400 rounded-lg flex items-center justify-center text-2xl text-gray-400">?</div>;
  }
  return (
    <div className="w-16 h-16 border-2 border-black bg-white rounded-lg flex items-center justify-center text-4xl font-bold text-black shadow-lg">
      {value}
    </div>
  );
};

const getPlayerColorFromLogMessage = (message: string): PlayerColor | null => {
  const messageUpperCase = message.toUpperCase();
  const words = message.split(' ');
  // Find the first word that is a player color
  const colorWord = words.find(word => Object.values(PlayerColor).includes(word.toUpperCase() as PlayerColor));
  if (colorWord) {
    return colorWord.toUpperCase() as PlayerColor;
  }
  return null;
};

const LOG_TEXT_COLORS: Record<PlayerColor, string> = {
  [PlayerColor.RED]: 'text-red-600',
  [PlayerColor.GREEN]: 'text-green-600',
  [PlayerColor.YELLOW]: 'text-yellow-600',
  [PlayerColor.BLUE]: 'text-blue-600',
};


const PlayerInfoPanel: React.FC<PlayerInfoPanelProps> = ({ displayState, onSelectHistoryEntry, selectedHistoryIndex }) => {
  const currentPlayer = displayState.players[displayState.currentPlayerIndex];
  const logContainerRef = useRef<HTMLDivElement>(null);
  const selectedLogItemRef = useRef<HTMLParagraphElement>(null);

  // Auto-scroll to bottom only if we are not viewing history
  useEffect(() => {
    if (logContainerRef.current && selectedHistoryIndex === null) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [displayState.gameHistory, selectedHistoryIndex]);

  // Scroll the selected history item into view
  useEffect(() => {
    if (selectedLogItemRef.current) {
        selectedLogItemRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [selectedHistoryIndex]);

  return (
    <div className="p-4 space-y-4 bg-gray-100 rounded-lg shadow-md w-full h-full flex flex-col">
      {displayState.winner && (
        <div className={`p-3 rounded-md text-center font-semibold text-xl ${TAILWIND_PLAYER_COLORS[displayState.winner].bg} ${TAILWIND_PLAYER_COLORS[displayState.winner].text}`}>
          {displayState.winner} Wins!
        </div>
      )}

      <div className="flex justify-around items-center p-3 bg-white rounded shadow">
        <div>
          <p className="text-sm text-gray-600">Current Turn</p>
          <p className={`text-xl font-bold ${TAILWIND_PLAYER_COLORS[currentPlayer.color].text.replace('100','700').replace('800','700')}`}>
            {currentPlayer.color}
          </p>
        </div>
        <DiceDisplay value={displayState.diceValue} />
      </div>
      
      <div className="space-y-2">
        <h3 className="text-lg font-semibold text-gray-700">Player Scores:</h3>
        {displayState.players.map(player => (
          <div key={player.color} className={`p-2 rounded flex justify-between items-center text-sm ${TAILWIND_PLAYER_COLORS[player.color].bg} ${TAILWIND_PLAYER_COLORS[player.color].text}`}>
            <span>{player.color}</span>
            <span>{player.tokens.filter(t => t.state === 'FINISHED').length} / {TOKENS_PER_PLAYER} Home</span>
          </div>
        ))}
      </div>

      {displayState.gameHistory.length > 0 && (
        <div ref={logContainerRef} className="space-y-1 mt-3 p-2 bg-gray-50 rounded border border-gray-300 flex-grow min-h-0 overflow-y-auto">
           <h3 className="text-md font-semibold text-gray-700 mb-1 sticky top-0 bg-gray-50 z-10">Game Log (Click to view state):</h3>
          {displayState.gameHistory.map((entry, index) => {
            const playerColor = getPlayerColorFromLogMessage(entry.message);
            const textColorClass = playerColor ? LOG_TEXT_COLORS[playerColor] : 'text-gray-600';
            const isSelected = index === selectedHistoryIndex;
            return (
              <p 
                key={index} 
                ref={isSelected ? selectedLogItemRef : null}
                className={`text-xs font-medium ${textColorClass} border-b pb-1 mb-1 cursor-pointer transition-colors duration-150 ${isSelected ? 'bg-blue-200 rounded p-1' : 'hover:bg-gray-200'}`}
                onClick={() => onSelectHistoryEntry(index)}
                aria-current={isSelected ? 'step' : undefined}
              >
                {entry.message}
              </p>
            );
          })}
        </div>
      )}
       <p className="text-sm text-center text-gray-700 font-medium mt-2 min-h-[20px]">{displayState.isRollingDice ? "Rolling..." : displayState.gameMessage}</p>
    </div>
  );
};

export default PlayerInfoPanel;