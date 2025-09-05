import React from 'react';

interface ControlsProps {
  gameSpeed: number;
  onGameSpeedChange: (speed: number) => void;
  onStartGame: () => void;
  onResetGame: () => void;
  onPauseResumeGame: () => void;
  isGameRunning: boolean;
  isGameOver: boolean;
  isViewingHistory: boolean;
  hasGameStarted: boolean;
}

const Controls: React.FC<ControlsProps> = ({
  gameSpeed,
  onGameSpeedChange,
  onStartGame,
  onResetGame,
  onPauseResumeGame,
  isGameRunning,
  isGameOver,
  isViewingHistory,
  hasGameStarted,
}) => {
  const isGameInProgress = hasGameStarted && !isGameOver;
  const startButtonText = isGameOver ? "Play Again" : (isViewingHistory ? "Resume" : "Start");

  return (
    <div className="p-4 space-y-4 bg-gray-200 rounded-lg shadow-md h-full">
      <div className="flex flex-col items-center space-y-2">
        <label htmlFor="speed" className="block text-sm font-medium text-gray-700">
          Game Speed: {gameSpeed}ms ({(1000/gameSpeed).toFixed(1)} turns/sec)
        </label>
        <input
          type="range"
          id="speed"
          name="speed"
          min="1" 
          max="3000" 
          step="1" 
          value={gameSpeed}
          onChange={(e) => onGameSpeedChange(Number(e.target.value))}
          className="w-full h-2 bg-gray-300 rounded-lg appearance-none cursor-pointer"
          disabled={isViewingHistory}
        />
      </div>

      <div className="grid grid-cols-3 gap-2 text-center">
        <button
          onClick={onStartGame}
          disabled={(isGameInProgress && !isViewingHistory) || (isGameOver && isViewingHistory)}
          className="px-4 py-2 font-semibold text-white bg-green-500 rounded-md hover:bg-green-600 disabled:bg-gray-400 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-opacity-50 transition duration-150"
        >
          {startButtonText}
        </button>
        <button
          onClick={onPauseResumeGame}
          disabled={!isGameInProgress || isViewingHistory}
          className="px-4 py-2 font-semibold text-white bg-yellow-500 rounded-md hover:bg-yellow-600 disabled:bg-gray-400 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:ring-opacity-50 transition duration-150"
        >
          {isGameRunning ? 'Pause' : 'Resume'}
        </button>
        <button
          onClick={() => onResetGame()}
          className="px-4 py-2 font-semibold text-white bg-red-500 rounded-md hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-opacity-50 transition duration-150"
        >
          Reset
        </button>
      </div>
      {isViewingHistory && <p className="text-xs text-center text-gray-600 font-semibold">REPLAY MODE: Click 'Resume' to continue.</p>}
    </div>
  );
};

export default Controls;