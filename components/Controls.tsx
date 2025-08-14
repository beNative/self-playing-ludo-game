
import React from 'react';

interface ControlsProps {
  gameSpeed: number;
  onGameSpeedChange: (speed: number) => void;
  startPositionOffset: number; // New prop
  onStartPositionOffsetChange: (offset: number) => void; // New prop
  onStartGame: () => void;
  onResetGame: () => void;
  isGameRunning: boolean;
  isGameOver: boolean;
}

const Controls: React.FC<ControlsProps> = ({
  gameSpeed,
  onGameSpeedChange,
  startPositionOffset,
  onStartPositionOffsetChange,
  onStartGame,
  onResetGame,
  isGameRunning,
  isGameOver,
}) => {
  const handleOffsetChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onStartPositionOffsetChange(Number(e.target.value));
  };

  return (
    <div className="p-4 space-y-4 bg-gray-200 rounded-lg shadow-md">
      <h3 className="text-xl font-semibold text-center text-gray-800">Game Controls</h3>
      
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
          disabled={isGameRunning && !isGameOver}
        />
      </div>

      <div className="flex flex-col items-center space-y-2">
        <label htmlFor="startOffset" className="block text-sm font-medium text-gray-700">
          Start Position Offset: {startPositionOffset > 0 ? `+${startPositionOffset}` : startPositionOffset}
          <span className="text-xs text-gray-500 ml-1">(Resets Game)</span>
        </label>
        <input
          type="range"
          id="startOffset"
          name="startOffset"
          min="-5"
          max="5"
          step="1"
          value={startPositionOffset}
          onChange={handleOffsetChange}
          className="w-full h-2 bg-gray-300 rounded-lg appearance-none cursor-pointer"
          disabled={isGameRunning && !isGameOver} // Disable if game is running
        />
      </div>

      <div className="flex justify-around space-x-2">
        <button
          onClick={onStartGame}
          disabled={isGameRunning || isGameOver}
          className="px-4 py-2 font-semibold text-white bg-green-500 rounded-md hover:bg-green-600 disabled:bg-gray-400 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-opacity-50 transition duration-150"
        >
          {isGameOver ? "Play Again" : "Start Game"}
        </button>
        <button
          onClick={() => onResetGame()} // Pass no argument to use current offset from App state
          className="px-4 py-2 font-semibold text-white bg-red-500 rounded-md hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-opacity-50 transition duration-150"
        >
          Reset Game
        </button>
      </div>
    </div>
  );
};

export default Controls;
