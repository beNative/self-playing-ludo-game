import React, { useState, useEffect, useCallback } from 'react';
import { LudoGameState, ValidMove, PlayerColor, AnimationPathDetails, AnimatedTokenVisualData } from './types';
import { LudoGame } from './services/ludoGame';
import Board from './components/Board';
import PlayerInfoPanel from './components/PlayerInfoPanel';
import Controls from './components/Controls';
import { ANIMATION_STEP_DELAY } from './constants';

const App: React.FC = () => {
  const [startPositionOffset, setStartPositionOffset] = useState<number>(0);
  const [gameState, setGameState] = useState<LudoGameState>(LudoGame.createInitialGameState(startPositionOffset));
  const [gameSpeed, setGameSpeed] = useState<number>(1000); 
  const [isGameRunning, setIsGameRunning] = useState<boolean>(false);
  const [turnCounter, setTurnCounter] = useState<number>(0);
  
  const [animationPathDetails, setAnimationPathDetails] = useState<AnimationPathDetails | null>(null);
  const [animatedTokenVisualData, setAnimatedTokenVisualData] = useState<AnimatedTokenVisualData | null>(null);

  const handleResetGame = useCallback((offsetToUse?: number) => {
    setIsGameRunning(false);
    setAnimationPathDetails(null);
    setAnimatedTokenVisualData(null);
    const actualOffset = typeof offsetToUse === 'number' ? offsetToUse : startPositionOffset;
    const initialGameState = LudoGame.createInitialGameState(actualOffset);
    setGameState({
        ...initialGameState,
        turnMessages: [`Game Reset (Offset: ${actualOffset}).`]
    });
    setTurnCounter(0);
  }, [startPositionOffset]); // Include startPositionOffset if offsetToUse might be undefined

  const handleStartPositionOffsetChange = useCallback((newOffset: number) => {
    setStartPositionOffset(newOffset);
    handleResetGame(newOffset); // Reset the game with the new offset
  }, [handleResetGame]);
  
  const handleStartGame = useCallback(() => {
    if (animationPathDetails) return; 

    let currentInitialState = gameState;
    let messages = [...gameState.turnMessages];

    // If game just finished, or if it's the very first start, reset with current offset
    if (gameState.winner || (!isGameRunning && turnCounter === 0 && messages.length <=1 ) ) { 
        currentInitialState = LudoGame.createInitialGameState(startPositionOffset);
        messages = [`New game started (Offset: ${startPositionOffset})!`];
    } else if (!isGameRunning) {
        messages.push("Game (re)started!");
    }
    
    setGameState({ ...currentInitialState, gameMessage: `${currentInitialState.players[currentInitialState.currentPlayerIndex].color}'s turn.`, turnMessages: messages });
    setIsGameRunning(true);
    if (!isGameRunning) setTurnCounter(c => c + 1); 
  }, [gameState, isGameRunning, animationPathDetails, startPositionOffset, turnCounter]);


  // Main Game Loop 
  useEffect(() => {
    if (!isGameRunning || gameState.winner || animationPathDetails) {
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
            const gsAfterRoll = {
                ...prevGs, 
                diceValue: diceRollValue, 
                isRollingDice: false, 
                gameMessage: `${currentPlayer.color} rolled a ${diceRollValue}.`
            };
            const rollMessage = `${gsAfterRoll.turnMessages.length + 1}. ${currentPlayer.color} rolled a ${diceRollValue}.`;
            const updatedTurnMessages = [...gsAfterRoll.turnMessages, rollMessage];

            const validMoves = LudoGame.getValidMoves(gsAfterRoll, currentPlayer.color, diceRollValue);

            if (validMoves.length === 0) {
              const { newGameState, turnMessage } = LudoGame.passTurn(gsAfterRoll, currentPlayer.color, diceRollValue);
              const passMessage = `${updatedTurnMessages.length + 1}. ${turnMessage}`;
              return { ...newGameState, turnMessages: [...updatedTurnMessages, passMessage]}; 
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
                  finalGameState,
                  turnMessageForLog: turnMessage, 
                  bonusTurnAfterAnimation: bonusTurn,
                  diceValue: diceRollValue,
                });
                return {...gsAfterRoll, turnMessages: updatedTurnMessages, gameMessage: `${currentPlayer.color} rolled ${diceRollValue}. Planning move...`}; 
              } else {
                const { newGameState, turnMessage } = LudoGame.passTurn(gsAfterRoll, currentPlayer.color, diceRollValue);
                const aiFailMessage = `${updatedTurnMessages.length + 1}. ${turnMessage} (AI failed to select move).`;
                return {...newGameState, turnMessages: [...updatedTurnMessages, aiFailMessage]};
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
  }, [isGameRunning, gameSpeed, turnCounter, gameState.winner, animationPathDetails]); 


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
      const finalMessages = [...finalGameState.turnMessages, `${finalGameState.turnMessages.length +1}. ${turnMessageForLog}`];
      setGameState({ ...finalGameState, turnMessages: finalMessages, diceValue: diceValue });
      
      setAnimatedTokenVisualData(null);
      setAnimationPathDetails(null);
      setTurnCounter(c => c + 1); 
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animationPathDetails]);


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
          {/* Pass currentStartPositions to Board if needed for dynamic display */}
          <Board gameState={gameState} animatedTokenVisualData={animatedTokenVisualData} />
        </main>
        <aside className="w-full md:w-96 flex-shrink-0 flex flex-col space-y-4 md:h-[750px]">
          <div className="h-[calc(55%-0.5rem)]">
            <PlayerInfoPanel gameState={gameState} />
          </div>
          <div className="h-[calc(45%-0.5rem)]">
            <Controls
              gameSpeed={gameSpeed}
              onGameSpeedChange={setGameSpeed}
              startPositionOffset={startPositionOffset}
              onStartPositionOffsetChange={handleStartPositionOffsetChange}
              onStartGame={handleStartGame}
              onResetGame={handleResetGame}
              isGameRunning={isGameRunning && !animationPathDetails} 
              isGameOver={!!gameState.winner}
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