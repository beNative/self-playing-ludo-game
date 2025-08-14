
import React from 'react';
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

const PlayerInfoPanel: React.FC<PlayerInfoPanelProps> = ({ gameState }) => {
  const currentPlayer = gameState.players[gameState.currentPlayerIndex];

  return (
    <div className="p-4 space-y-4 bg-gray-100 rounded-lg shadow-md w-full md:w-96">
      <h2 className="text-2xl font-bold text-center text-gray-800">Ludo Game Status</h2>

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
        <div className="space-y-1 mt-3 p-2 bg-gray-50 rounded border border-gray-300 max-h-48 overflow-y-auto">
           <h3 className="text-md font-semibold text-gray-700 mb-1">Game Log:</h3>
          {gameState.turnMessages.slice(-5).map((msg, index) => ( // Show last 5 messages
            <p key={index} className="text-xs text-gray-600 border-b pb-1 mb-1">{msg}</p>
          ))}
        </div>
      )}
       <p className="text-sm text-center text-gray-700 font-medium mt-2 min-h-[20px]">{gameState.isRollingDice ? "Rolling..." : gameState.gameMessage}</p>
    </div>
  );
};

export default PlayerInfoPanel;
    