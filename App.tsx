import React, { useState, useEffect, useCallback } from 'react';
import { LudoGameState, ValidMove, PlayerColor, AnimationPathDetails, AnimatedTokenVisualData, HistoryEntry } from './types';
import { LudoGame } from './services/ludoGame';
import Board from './components/Board';
import PlayerInfoPanel from './components/PlayerInfoPanel';
import Controls from './components/Controls';
import { ANIMATION_STEP_DELAY } from './constants';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<LudoGameState>(LudoGame.createInitialGameState());
  const [gameSpeed, setGameSpeed] = useState<number>(1000); 
  const [isGameRunning, setIsGameRunning] = useState<boolean>(false);
  const [turnCounter, setTurnCounter] = useState<number>(0);
  
  const [animationPathDetails, setAnimationPathDetails] = useState<AnimationPathDetails | null>(null);
  const [animatedTokenVisualData, setAnimatedTokenVisualData] = useState<AnimatedTokenVisualData | null>(null);
  const [viewedHistoryIndex, setViewedHistoryIndex] = useState<number | null>(null);

  useEffect(() => {
    const initialGameState = LudoGame.createInitialGameState();
    // FIX: Correctly create a snapshot by destructuring to remove 'gameHistory', satisfying the Omit<LudoGameState, 'gameHistory'> type.
    const { gameHistory, ...snapshot } = initialGameState;
    initialGameState.gameHistory = [{
      message: '1. Game Ready. Press Start.',
      gameStateSnapshot: snapshot
    }];
    setGameState(initialGameState);
  }, []);

  const handleResetGame = useCallback(() => {
    setIsGameRunning(false);
    setAnimationPathDetails(null);
    setAnimatedTokenVisualData(null);
    setViewedHistoryIndex(null);
    const initialGameState = LudoGame.createInitialGameState();
    // FIX: Correctly create a snapshot by destructuring to remove 'gameHistory', satisfying the Omit<LudoGameState, 'gameHistory'> type.
    const { gameHistory, ...snapshot } = initialGameState;
    initialGameState.gameHistory = [{
      message: '1. Game Reset.',
      gameStateSnapshot: snapshot
    }];
    setGameState(initialGameState);
    setTurnCounter(0);
  }, []);
  
  const handleHistorySelect = useCallback((index: number) => {
    setViewedHistoryIndex(index);
    if (isGameRunning) {
        setIsGameRunning(false); // Pause the game
    }
  }, [isGameRunning]);

  // Keyboard navigation for game log
  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (event.target instanceof HTMLInputElement || 
        event.target instanceof HTMLTextAreaElement ||
        event.target instanceof HTMLSelectElement) {
      return;
    }

    const historyLength = gameState.gameHistory.length;
    if (historyLength === 0) return;

    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();

      let currentIndex = viewedHistoryIndex;
      let newIndex: number;

      if (currentIndex === null) {
        // If no item is selected, start from the end.
        newIndex = historyLength - 1;
      } else {
        if (event.key === 'ArrowUp') {
          newIndex = Math.max(0, currentIndex - 1);
        } else { // ArrowDown
          newIndex = Math.min(historyLength - 1, currentIndex + 1);
        }
      }

      if (newIndex !== currentIndex) {
        handleHistorySelect(newIndex);
      }
    }
  }, [gameState.gameHistory.length, viewedHistoryIndex, handleHistorySelect]);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleKeyDown]);


  const handleStartGame = useCallback(() => {
    if (animationPathDetails || (isGameRunning && viewedHistoryIndex === null)) return; 

    // If viewing history, just resume the game
    if (viewedHistoryIndex !== null) {
        setViewedHistoryIndex(null);
        setIsGameRunning(true);
        return;
    }
    
    let currentInitialState = gameState;

    // If game just finished, or if it's the very first start, reset
    if (gameState.winner || turnCounter === 0) { 
        const initialGameState = LudoGame.createInitialGameState();
        // FIX: Correctly create a snapshot by destructuring to remove 'gameHistory', satisfying the Omit<LudoGameState, 'gameHistory'> type.
        const { gameHistory, ...snapshot } = initialGameState;
        initialGameState.gameHistory = [{
            message: '1. New Game Started!',
            gameStateSnapshot: snapshot,
        }];
        currentInitialState = initialGameState;
    } else {
        const message = `${currentInitialState.gameHistory.length + 1}. Game Resumed.`;
        // FIX: Correctly create a snapshot by destructuring to remove 'gameHistory', satisfying the Omit<LudoGameState, 'gameHistory'> type.
        const { gameHistory, ...snapshot } = currentInitialState;
        currentInitialState.gameHistory.push({ message, gameStateSnapshot: snapshot });
    }
    
    setGameState({ ...currentInitialState, gameMessage: `${currentInitialState.players[currentInitialState.currentPlayerIndex].color}'s turn.` });
    setIsGameRunning(true);
    if (!isGameRunning) setTurnCounter(c => c + 1); 
  }, [gameState, isGameRunning, animationPathDetails, turnCounter, viewedHistoryIndex]);
  
  const handlePauseResumeGame = useCallback(() => {
    if (gameState.winner || animationPathDetails || viewedHistoryIndex !== null) return;
    setIsGameRunning(prev => !prev);
  }, [gameState.winner, animationPathDetails, viewedHistoryIndex]);

  // Main Game Loop 
  useEffect(() => {
    if (!isGameRunning || gameState.winner || animationPathDetails || viewedHistoryIndex !== null) {
      if(gameState.winner && isGameRunning) setIsGameRunning(false);
      return;
    }

    const gameLoopTimeout = setTimeout(() => {
      const currentPlayer = gameState.players[gameState.currentPlayerIndex];
      setGameState(prev => ({ ...prev, isRollingDice: true, diceValue: null, gameMessage: `${currentPlayer.color} is rolling...` }));
      
      const diceRollValue = LudoGame.rollDice();
      const diceVisibilityDelay = Math.max(1, Math.min(100, Math.floor(gameSpeed / 10)));

      setTimeout(() => {
        setGameState(prevGs => {
            const rollMessage = `${prevGs.gameHistory.length + 1}. ${currentPlayer.color} rolled a ${diceRollValue}.`;
            const gsAfterRoll = {
                ...prevGs, 
                diceValue: diceRollValue, 
                isRollingDice: false, 
                gameMessage: `${currentPlayer.color} rolled a ${diceRollValue}.`
            };
            // FIX: Correctly create a snapshot by destructuring to remove 'gameHistory', satisfying the Omit<LudoGameState, 'gameHistory'> type.
            const { gameHistory, ...snapshotAfterRoll } = gsAfterRoll;
            gsAfterRoll.gameHistory.push({ message: rollMessage, gameStateSnapshot: snapshotAfterRoll });

            const validMoves = LudoGame.getValidMoves(gsAfterRoll, currentPlayer.color, diceRollValue);

            if (validMoves.length === 0) {
              const { newGameState, turnMessage } = LudoGame.passTurn(gsAfterRoll, currentPlayer.color, diceRollValue);
              const passMessage = `${gsAfterRoll.gameHistory.length + 1}. ${turnMessage}`;
              
              // We need to carry over the history that was just added.
              const finalState = {...newGameState, gameHistory: [...gsAfterRoll.gameHistory]};
              // FIX: Correctly create a snapshot by destructuring to remove 'gameHistory', satisfying the Omit<LudoGameState, 'gameHistory'> type.
              const { gameHistory, ...finalSnapshot } = finalState;
              finalState.gameHistory.push({ message: passMessage, gameStateSnapshot: finalSnapshot});

              return finalState; 
            } else {
              const chosenMove = LudoGame.selectAiMove(gsAfterRoll, currentPlayer.color, diceRollValue, validMoves);
              if (chosenMove) {
                const { pathCells, finalGameState, turnMessage, bonusTurn } = LudoGame.calculateMoveOutcomeAndPath(
                  gsAfterRoll, currentPlayer.color, chosenMove, diceRollValue
                );
                
                setAnimationPathDetails({
                  playerColor: currentPlayer.color,
                  tokenId: chosenMove.tokenId,
                  pathCells,
                  currentStep: 0,
                  finalGameState: { ...finalGameState, gameHistory: gsAfterRoll.gameHistory }, // Carry history into animation
                  turnMessageForLog: turnMessage, 
                  bonusTurnAfterAnimation: bonusTurn,
                  diceValue: diceRollValue,
                });

                return {...gsAfterRoll, gameMessage: `${currentPlayer.color} rolled ${diceRollValue}. Planning move...`}; 
              } else {
                 const { newGameState, turnMessage } = LudoGame.passTurn(gsAfterRoll, currentPlayer.color, diceRollValue);
                 const aiFailMessage = `${gsAfterRoll.gameHistory.length + 1}. ${turnMessage} (AI failed to select move).`;
                 const finalState = {...newGameState, gameHistory: [...gsAfterRoll.gameHistory]};
                 // FIX: Correctly create a snapshot by destructuring to remove 'gameHistory', satisfying the Omit<LudoGameState, 'gameHistory'> type.
                 const { gameHistory, ...finalSnapshot } = finalState;
                 finalState.gameHistory.push({ message: aiFailMessage, gameStateSnapshot: finalSnapshot});
                 return finalState;
              }
            }
        });
        if (!animationPathDetails && gameState.isRollingDice === false) { 
             setTurnCounter(c => c + 1); 
        }

      }, diceVisibilityDelay); 

    }, gameSpeed);

    return () => clearTimeout(gameLoopTimeout);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isGameRunning, gameSpeed, turnCounter, gameState.winner, animationPathDetails, viewedHistoryIndex]); 


  // Animation Effect Loop
  useEffect(() => {
    if (!animationPathDetails) {
      setAnimatedTokenVisualData(null); 
      return;
    }
    
    const { playerColor, tokenId, pathCells, currentStep, finalGameState, turnMessageForLog, diceValue } = animationPathDetails;

    if (currentStep < pathCells.length) {
      setAnimatedTokenVisualData({
        playerColor,
        tokenId,
        visualPosition: pathCells[currentStep],
      });

      const animationStepTimeout = setTimeout(() => {
        setAnimationPathDetails(prev => prev ? ({ ...prev, currentStep: prev.currentStep + 1 }) : null);
      }, ANIMATION_STEP_DELAY);
      return () => clearTimeout(animationStepTimeout);

    } else {
      const finalMessages = [...finalGameState.gameHistory];
      const moveMessage = `${finalMessages.length +1}. ${turnMessageForLog}`;
      const finalStateWithMove = { ...finalGameState, diceValue: diceValue, gameHistory: finalMessages };
      
      // FIX: Correctly create a snapshot by destructuring to remove 'gameHistory', satisfying the Omit<LudoGameState, 'gameHistory'> type.
      const { gameHistory, ...snapshot } = finalStateWithMove;
      finalStateWithMove.gameHistory.push({message: moveMessage, gameStateSnapshot: snapshot});

      setGameState(finalStateWithMove);
      
      setAnimatedTokenVisualData(null);
      setAnimationPathDetails(null);
      setTurnCounter(c => c + 1); 
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animationPathDetails]);

  // Determine the state to display (live or historical)
  const displayState = (viewedHistoryIndex !== null && gameState.gameHistory[viewedHistoryIndex])
    ? { ...gameState.gameHistory[viewedHistoryIndex].gameStateSnapshot, gameHistory: gameState.gameHistory }
    : gameState;

  return (
    <div className="min-h-screen bg-gray-800 text-white flex flex-col items-center p-4 space-y-6">
      <header className="text-center">
        <h1 className="title-font text-5xl font-extrabold tracking-tight">
          <span className="text-red-500">T</span>
          <span className="text-green-500">i</span>
          <span className="text-yellow-400">m</span>
          <span className="text-blue-500">'</span>
          <span className="text-red-500">s</span>
          &nbsp;
          <span className="text-green-500">L</span>
          <span className="text-yellow-400">u</span>
          <span className="text-blue-500">d</span>
          <span className="text-red-500">o</span>
        </h1>
      </header>

      <div className="flex flex-col md:flex-row gap-6 w-full max-w-6xl">
        <main className="flex-grow flex justify-center items-center">
          <Board gameState={displayState} animatedTokenVisualData={animatedTokenVisualData} />
        </main>
        <aside className="w-full md:w-96 flex-shrink-0 flex flex-col space-y-4 md:h-[750px]">
          <div className="flex-grow min-h-0">
            <PlayerInfoPanel 
              displayState={displayState} 
              onSelectHistoryEntry={handleHistorySelect}
              selectedHistoryIndex={viewedHistoryIndex}
            />
          </div>
          <div className="flex-shrink-0">
            <Controls
              gameSpeed={gameSpeed}
              onGameSpeedChange={setGameSpeed}
              onStartGame={handleStartGame}
              onResetGame={handleResetGame}
              onPauseResumeGame={handlePauseResumeGame}
              isGameRunning={isGameRunning && !animationPathDetails} 
              isGameOver={!!gameState.winner}
              isViewingHistory={viewedHistoryIndex !== null}
              hasGameStarted={turnCounter > 0}
            />
          </div>
        </aside>
      </div>
      <footer className="text-center text-gray-400 text-sm mt-auto">
        &copy; 2025 Tim Sinaeve. All rights reserved.
      </footer>
    </div>
  );
};

export default App;