
import {
  LudoGameState,
  Player,
  Token,
  PlayerColor,
  TokenState,
  ValidMove,
} from '../types';
import {
  PLAYER_COLORS_LIST,
  TOKENS_PER_PLAYER,
  MAIN_PATH_LENGTH,
  HOME_PATH_LENGTH,
  BASE_PLAYER_START_POSITIONS,
  PLAYER_HOME_ENTRY_SQUARES,
  HOME_PATH_LOGICAL_BASE,
  GENERAL_SAFE_ZONES,
} from '../constants';

export namespace LudoGame {
  export function createInitialGameState(initialOffset: number = 0): LudoGameState {
    const currentStartPositionsCalc: Record<PlayerColor, number> = {} as Record<PlayerColor, number>;
    PLAYER_COLORS_LIST.forEach(color => {
      const basePos = BASE_PLAYER_START_POSITIONS[color];
      const effectivePosition = basePos + initialOffset;
      // Standard modulo operation to handle negative results correctly
      currentStartPositionsCalc[color] = (effectivePosition % MAIN_PATH_LENGTH + MAIN_PATH_LENGTH) % MAIN_PATH_LENGTH;
    });

    const players: Player[] = PLAYER_COLORS_LIST.map(color => ({
      color,
      tokens: Array.from({ length: TOKENS_PER_PLAYER }, (_, i) => ({
        id: i,
        color,
        state: TokenState.BASE,
        position: -10 * (PLAYER_COLORS_LIST.indexOf(color) + 1) - i,
        stepsMoved: 0,
        nextRequiredRollForHome: null,
      })),
      hasWon: false,
    }));

    return {
      players,
      currentPlayerIndex: 0,
      diceValue: null,
      winner: null,
      gameMessage: "Game started! Red's turn.",
      isRollingDice: false,
      turnMessages: [],
      animationPathDetails: null,
      animatedTokenVisualData: null,
      currentStartPositions: currentStartPositionsCalc,
      startPositionOffset: initialOffset,
    };
  }

  export function rollDice(): number {
    return Math.floor(Math.random() * 6) + 1;
  }

  function isSafePosition(position: number, tokenColor: PlayerColor, currentStartPositions: Record<PlayerColor, number>): boolean {
    if (GENERAL_SAFE_ZONES.includes(position)) return true;
    if (currentStartPositions[tokenColor] === position) return true; // Use dynamic start position
    return false;
  }

  function getAllTokensAtLogicalPosition(logicalPosition: number, players: Player[], includeBase: boolean = false): Token[] {
    const tokensAtPos: Token[] = [];
    players.forEach(p => {
      p.tokens.forEach(t => {
        if (t.position === logicalPosition) {
          if (t.state === TokenState.ACTIVE || t.state === TokenState.HOME_PATH || (includeBase && t.state === TokenState.BASE)) {
            tokensAtPos.push(t);
          }
        }
      });
    });
    return tokensAtPos;
  }


  export function getValidMoves(gameState: LudoGameState, playerColor: PlayerColor, diceValue: number): ValidMove[] {
    const player = gameState.players.find(p => p.color === playerColor);
    if (!player) return [];

    const validMoves: ValidMove[] = [];

    for (const token of player.tokens) {
      if (token.state === TokenState.FINISHED) continue;

      let potentialMove: Omit<ValidMove, 'description'> | null = null;
      let isEnteringHomeFlag = false;
      let isFinishingFlag = false;
      let isCaptureFlag = false;
      let isAdvancingHomeSequentiallyFlag = false;
      let nextRequiredRollForHomeUpdateVal: number | null | undefined = undefined;
      let willInitializeHomePathSequenceFlag = false;


      if (token.state === TokenState.BASE) {
        if (diceValue === 6) {
          const targetPos = gameState.currentStartPositions[player.color]; // Use dynamic start pos
          const occupants = getAllTokensAtLogicalPosition(targetPos, gameState.players);
          let canMoveOutOfBase = true;
          if (occupants.length > 0) {
            const occupant = occupants[0];
            if (occupant.color === player.color) {
                canMoveOutOfBase = false;
            } else {
                if (isSafePosition(targetPos, occupant.color, gameState.currentStartPositions)){ // Pass currentStartPositions
                    canMoveOutOfBase = false;
                } else {
                    isCaptureFlag = true;
                }
            }
          }

          if (canMoveOutOfBase) {
            potentialMove = {
                tokenId: token.id,
                newPosition: targetPos,
                newState: TokenState.ACTIVE,
            };
          }
        }
      } else if (token.state === TokenState.ACTIVE) {
        let currentSimPos = token.position;
        let potentialLandingPos = -1;
        let potentialLandingState = TokenState.ACTIVE;
        let determinedEntersHome = false;

        let stepsToHomeEntry = -1;
        let tempPos = token.position;
        for(let i=0; i<MAIN_PATH_LENGTH; i++){ 
            if(tempPos === PLAYER_HOME_ENTRY_SQUARES[player.color]){
                stepsToHomeEntry = i;
                break;
            }
            tempPos = (tempPos + 1) % MAIN_PATH_LENGTH;
        }

        if (stepsToHomeEntry !== -1 && diceValue > stepsToHomeEntry) {
            potentialLandingPos = HOME_PATH_LOGICAL_BASE[player.color] + 0;
            potentialLandingState = TokenState.HOME_PATH;
            determinedEntersHome = true;
            willInitializeHomePathSequenceFlag = true; 
        } else {
            currentSimPos = token.position;
            for (let i = 0; i < diceValue; i++) {
                currentSimPos = (currentSimPos + 1) % MAIN_PATH_LENGTH;
            }
            potentialLandingPos = currentSimPos;
            potentialLandingState = TokenState.ACTIVE;
        }

        if (potentialLandingPos === -1) continue; 

        let pathIsBlocked = false;
        if (potentialLandingState === TokenState.ACTIVE) { 
            let checkPos = token.position;
            for (let step = 1; step < diceValue; step++) {
                const intermediatePosOnMainPath = (checkPos + 1) % MAIN_PATH_LENGTH;
                if (intermediatePosOnMainPath === PLAYER_HOME_ENTRY_SQUARES[player.color] && determinedEntersHome) {
                    // If the path goes through home entry to enter home, intermediate blocking checks stop at home entry
                    break; 
                }
                const intermediateOccupants = getAllTokensAtLogicalPosition(intermediatePosOnMainPath, gameState.players);
                if (intermediateOccupants.length > 0) {
                    pathIsBlocked = true;
                    break;
                }
                checkPos = intermediatePosOnMainPath;
            }
        }
        if (pathIsBlocked) continue;


        let targetIsInvalid = false;
        isCaptureFlag = false;

        if (potentialLandingState === TokenState.ACTIVE) {
            const occupantsAtTarget = getAllTokensAtLogicalPosition(potentialLandingPos, gameState.players);
            if (occupantsAtTarget.length > 0) {
                const ownTokensAtTarget = occupantsAtTarget.filter(o => o.color === player.color);
                if (ownTokensAtTarget.length > 0) {
                    targetIsInvalid = true; 
                } else {
                    if (isSafePosition(potentialLandingPos, occupantsAtTarget[0].color, gameState.currentStartPositions) && occupantsAtTarget.length >=1) { // Pass currentStartPositions
                        targetIsInvalid = true;
                    } else if (!isSafePosition(potentialLandingPos, occupantsAtTarget[0].color, gameState.currentStartPositions)) { // Pass currentStartPositions
                        isCaptureFlag = true;
                    }
                }
            }
        }
        if (potentialLandingState === TokenState.HOME_PATH) { // When entering home path
            const occupantsAtHomeEntry = getAllTokensAtLogicalPosition(potentialLandingPos, gameState.players);
            const ownTokensAtHomeEntry = occupantsAtHomeEntry.filter(o => o.color === player.color && o.id !== token.id);
            if (ownTokensAtHomeEntry.length > 0) {
                targetIsInvalid = true; 
            }
        }


        if (targetIsInvalid) continue;

        potentialMove = {
            tokenId: token.id,
            newPosition: potentialLandingPos,
            newState: potentialLandingState,
        };
        isEnteringHomeFlag = determinedEntersHome;

      } else if (token.state === TokenState.HOME_PATH) {
        const currentHomePathProgress = token.position - HOME_PATH_LOGICAL_BASE[player.color]; 
        const requiredRoll = token.nextRequiredRollForHome;

        if (requiredRoll && diceValue === requiredRoll) {
          const newHomePathProgress = currentHomePathProgress + 1; 
          const targetHomePathPos = HOME_PATH_LOGICAL_BASE[player.color] + newHomePathProgress;

          if (newHomePathProgress < HOME_PATH_LENGTH - 1) { // Not the final home spot
              const occupantsAtTargetHomePath = getAllTokensAtLogicalPosition(targetHomePathPos, gameState.players);
              const otherOwnTokensAtTarget = occupantsAtTargetHomePath.filter(
                  occupant => occupant.color === player.color && occupant.id !== token.id
              );
              if (otherOwnTokensAtTarget.length > 0) {
                  // Blocked by own token on the home path
                  continue; 
              }
          }
          
          isAdvancingHomeSequentiallyFlag = true;
          if (newHomePathProgress === HOME_PATH_LENGTH - 1) { // Reached final home spot
            isFinishingFlag = true;
            nextRequiredRollForHomeUpdateVal = null; 
            potentialMove = {
              tokenId: token.id,
              newPosition: targetHomePathPos, // This is the final home spot's logical position
              newState: TokenState.FINISHED,
            };
          } else if (newHomePathProgress < HOME_PATH_LENGTH -1) { // Advanced on home path, but not finished
            nextRequiredRollForHomeUpdateVal = requiredRoll + 1;
            potentialMove = {
              tokenId: token.id,
              newPosition: targetHomePathPos,
              newState: TokenState.HOME_PATH,
            };
          }
        }
      }

      if (potentialMove) {
        let moveDescription = "";
        if (token.state === TokenState.BASE && potentialMove.newState === TokenState.ACTIVE) {
          moveDescription = `Token ${token.id + 1}: Moves out of base.`;
        } else if (isEnteringHomeFlag) {
          moveDescription = `Token ${token.id + 1}: Enters home path. Next needed roll: 1.`;
        } else if (isAdvancingHomeSequentiallyFlag) {
          if (isFinishingFlag) {
            moveDescription = `Token ${token.id + 1}: Rolled required ${diceValue}, finishes sequentially!`;
          } else {
            moveDescription = `Token ${token.id + 1}: Rolled required ${diceValue}, advances on home path. Next: ${nextRequiredRollForHomeUpdateVal}.`;
          }
        } else if (potentialMove.newState === TokenState.FINISHED) { 
           // This case should ideally be covered by isAdvancingHomeSequentiallyFlag or a direct move to finish (not typical Ludo)
           moveDescription = `Token ${token.id + 1}: Finishes!`;
        } else if (potentialMove.newState === TokenState.ACTIVE) {
          moveDescription = `Token ${token.id + 1}: Moves on main path to logical pos ${potentialMove.newPosition}.`;
        } else { // Should not happen often with current logic, but as a fallback
           moveDescription = `Token ${token.id + 1}: Moves to ${potentialMove.newPosition}, state ${potentialMove.newState}.`;
        }


        if (isCaptureFlag) {
          moveDescription += ` (Captures opponent token!)`;
        }

        validMoves.push({
          ...potentialMove,
          description: moveDescription,
          isCapture: isCaptureFlag,
          isEnteringHome: isEnteringHomeFlag,
          isFinishing: isFinishingFlag,
          isAdvancingHomeSequentially: isAdvancingHomeSequentiallyFlag,
          nextRequiredRollForHomeUpdate: nextRequiredRollForHomeUpdateVal,
          willInitializeHomePathSequence: willInitializeHomePathSequenceFlag,
        });
      }
    }
    return validMoves;
  }

  export function selectAiMove(gameState: LudoGameState, playerColor: PlayerColor, diceValue: number, validMoves: ValidMove[]): ValidMove | null {
    if (validMoves.length === 0) return null;

    // Priority 1: Finishing a token (sequentially or directly if ever possible)
    const finishingMove = validMoves.find(m => m.isFinishing);
    if (finishingMove) return finishingMove;

    // Priority 2: Advancing sequentially on the home path
    const sequentialHomeAdvance = validMoves.find(m => m.isAdvancingHomeSequentially && !m.isFinishing);
    if (sequentialHomeAdvance) return sequentialHomeAdvance;

    // Priority 3: Capturing an opponent's token
    const captureMove = validMoves.find(m => m.isCapture);
    if (captureMove) return captureMove;

    // Priority 4: If rolled a 6, prefer moving a token out of base if available
    if (diceValue === 6) {
        const outOfBaseMove = validMoves.find(m => {
            const player = gameState.players.find(p => p.color === playerColor);
            const token = player?.tokens.find(t => t.id === m.tokenId);
            // Check if the token was in base and its new state is ACTIVE
            return token?.state === TokenState.BASE && m.newState === TokenState.ACTIVE;
        });
        if (outOfBaseMove) return outOfBaseMove;
    }

    // Priority 5: Entering the home path (and initializing sequence)
    const enterHomeMove = validMoves.find(m => m.isEnteringHome && m.willInitializeHomePathSequence);
    if (enterHomeMove) return enterHomeMove;

    // Priority 6: Moving an active token. Prefer moving tokens that are further ahead.
    const activeMoves = validMoves.filter(m => m.newState === TokenState.ACTIVE && !m.isCapture && !m.isEnteringHome);
    if (activeMoves.length > 0) {
        activeMoves.sort((a, b) => {
            const tokenAData = gameState.players.find(p=>p.color === playerColor)!.tokens.find(t => t.id === a.tokenId)!;
            const tokenBData = gameState.players.find(p=>p.color === playerColor)!.tokens.find(t => t.id === b.tokenId)!;

            // Calculate progress relative to the dynamic start position
             const playerStartA = gameState.currentStartPositions[playerColor];
             const progressA = (tokenAData.position - playerStartA + MAIN_PATH_LENGTH) % MAIN_PATH_LENGTH;
             const progressB = (tokenBData.position - playerStartA + MAIN_PATH_LENGTH) % MAIN_PATH_LENGTH;
            // The formula with (Math.abs(gameState.startPositionOffset) + 1)) was more complex than needed if playerStartA is already the offset start.
            // Simpler: (current_pos - actual_start_pos + PathLength) % PathLength
            // The original `stepsMoved` could also be a proxy for progress if consistently updated.
            // For now, sort by raw stepsMoved.
            // return tokenBData.stepsMoved - tokenAData.stepsMoved; // Prefer token that has moved more
            return progressB - progressA; // Prefer token that is further along the path from its start
        });
        return activeMoves[0];
    }
    
    // Fallback: if any other moves are available (e.g. non-sequential home path moves if rules change)
    return validMoves.length > 0 ? validMoves[0] : null;
  }

  export function calculateMoveOutcomeAndPath(
    currentGameState: LudoGameState,
    playerColor: PlayerColor,
    move: ValidMove,
    diceValue: number
  ): { pathCells: number[]; finalGameState: LudoGameState; turnMessage: string; bonusTurn: boolean } {
    let newGameState = JSON.parse(JSON.stringify(currentGameState)) as LudoGameState;
    const playerIndex = newGameState.players.findIndex(p => p.color === playerColor);
    const player = newGameState.players[playerIndex];
    const tokenIndex = player.tokens.findIndex(t => t.id === move.tokenId);
    const tokenToMove = player.tokens[tokenIndex];

    const initialPositionForPath = currentGameState.players[playerIndex].tokens[tokenIndex].position;
    const initialPlayerStateForPath = currentGameState.players[playerIndex].tokens[tokenIndex].state;

    // --- Path Calculation ---
    const pathCells: number[] = [initialPositionForPath];
    
    if (move.isAdvancingHomeSequentially) {
        // Simple one-step move on home path
        pathCells.push(move.newPosition); 
    } else if (initialPlayerStateForPath === TokenState.BASE && move.newState === TokenState.ACTIVE) {
        // Move from base to start
        pathCells.push(move.newPosition); 
    } else if (move.isEnteringHome) {
        // Move along main path until home entry, then to first home path square
        let tempPos = initialPositionForPath;
        const homeEntrySquare = PLAYER_HOME_ENTRY_SQUARES[playerColor];
        // Iterate until one step before home entry, or max dice value steps
        let stepsTakenOnMainPath = 0;
        while(tempPos !== homeEntrySquare && stepsTakenOnMainPath < diceValue) {
            tempPos = (tempPos + 1) % MAIN_PATH_LENGTH;
            pathCells.push(tempPos);
            stepsTakenOnMainPath++;
            if (pathCells.length > MAIN_PATH_LENGTH + 5) break; // Safety break
        }
        pathCells.push(move.newPosition); // The first square on the home path
    } else if (move.newState === TokenState.ACTIVE && initialPlayerStateForPath === TokenState.ACTIVE) { 
        // Normal move on main path - explicit calculation for each step
        let currentPathStepPos = initialPositionForPath;
        for (let i = 1; i <= diceValue; i++) {
            currentPathStepPos = (initialPositionForPath + i + MAIN_PATH_LENGTH) % MAIN_PATH_LENGTH;
            pathCells.push(currentPathStepPos);
        }
        // Ensure the final target is the last element if diceValue was 0 or some other edge case.
        // The loop above should correctly end with move.newPosition if diceValue > 0.
        if (diceValue === 0 && pathCells[pathCells.length -1] !== move.newPosition) {
            pathCells.push(move.newPosition);
        } else if (diceValue > 0 && pathCells[pathCells.length -1] !== move.newPosition) {
            // This case implies move.newPosition wasn't initialPositionForPath + diceValue
            // which would be unexpected for a standard active move.
            // For safety, ensure newPosition is the last cell if the loop didn't place it there.
            // However, the loop "for (let i = 1; i <= diceValue; i++)" should correctly result in
            // the last pushed element being (initialPositionForPath + diceValue) % MAIN_PATH_LENGTH,
            // which should be move.newPosition.
            // A redundant push could happen if pathCells already contains it.
             if (pathCells[pathCells.length -1] !== move.newPosition) {
                pathCells.push(move.newPosition);
             }
        }
    } else {
        // Fallback for any other unhandled move type, or if token is not active moving on main path
        // (e.g., if rules allowed direct home path moves not covered by isEnteringHome or isAdvancingHomeSequentially)
        // This creates a direct path from start to end.
        if (initialPositionForPath !== move.newPosition) {
            pathCells.push(move.newPosition);
        }
    }

    // Cleanup path: remove consecutive duplicates if any (e.g. if start and end are same and logic added both)
     if (pathCells.length > 1 && pathCells[pathCells.length - 1] === pathCells[pathCells.length - 2]) {
        pathCells.pop();
    }
    // Ensure path has at least the start position if no move, or start and end if moved.
     if (pathCells.length === 0 && initialPositionForPath === move.newPosition) { 
        pathCells.push(initialPositionForPath);
    }
     // This case should ideally be covered by the path generation logic itself.
     // if (pathCells.length === 0 && initialPositionForPath !== move.newPosition){ 
     //    pathCells.push(initialPositionForPath); 
     //    pathCells.push(move.newPosition); 
     // }


    // --- Update Token State ---
    const tokenInFinalState = newGameState.players[playerIndex].tokens[tokenIndex];
    tokenInFinalState.position = move.newPosition;
    tokenInFinalState.state = move.newState;

    if (move.willInitializeHomePathSequence) {
        tokenInFinalState.nextRequiredRollForHome = 1;
    } else if (move.nextRequiredRollForHomeUpdate !== undefined) { // Check for undefined explicitly
        tokenInFinalState.nextRequiredRollForHome = move.nextRequiredRollForHomeUpdate;
    }


    // Update stepsMoved (simplified)
    if (move.newState !== TokenState.BASE) {
      if (initialPlayerStateForPath === TokenState.BASE && move.newState === TokenState.ACTIVE) {
        tokenInFinalState.stepsMoved += 1; // From base to start
      } else if (move.isAdvancingHomeSequentially) {
        tokenInFinalState.stepsMoved += 1; // One step on home path
      } else if (move.isEnteringHome) {
        // Calculate steps taken on main path to reach home entry
        let stepsToReachHomeEntry = 0;
        let tempPosCalc = currentGameState.players[playerIndex].tokens[tokenIndex].position;
        const homeEntrySquare = PLAYER_HOME_ENTRY_SQUARES[playerColor];
        for(let i=0; i<diceValue; i++){ 
            stepsToReachHomeEntry++;
            tempPosCalc = (tempPosCalc + 1) % MAIN_PATH_LENGTH;
            if(tempPosCalc === homeEntrySquare) break;
        }
        tokenInFinalState.stepsMoved += stepsToReachHomeEntry + 1; // +1 for the step onto home path
      }
      else if (move.newState === TokenState.ACTIVE && initialPlayerStateForPath === TokenState.ACTIVE) { 
        tokenInFinalState.stepsMoved += diceValue; // Normal move on main path
      }
    } else { // Reset to base
      tokenInFinalState.stepsMoved = 0;
      tokenInFinalState.nextRequiredRollForHome = null; 
    }

    let turnMessage = `${player.color} ${move.description}`;
    let bonusTurn = false;

    // --- Handle Captures ---
    if (move.isCapture) {
      newGameState.players.forEach((oppPlayer, oppPlayerIdx) => {
        if (oppPlayer.color === player.color) return;
        oppPlayer.tokens.forEach((opponentToken, oppTokenIdx) => {
          if (opponentToken.position === move.newPosition && 
              opponentToken.state === TokenState.ACTIVE && // Can only capture active tokens
              !(opponentToken.color === player.color && opponentToken.id === move.tokenId) ) { // Not capturing itself
            // Check if the capture position is safe for the opponent token
            if (!isSafePosition(move.newPosition, opponentToken.color, newGameState.currentStartPositions)) {
              newGameState.players[oppPlayerIdx].tokens[oppTokenIdx].state = TokenState.BASE;
              newGameState.players[oppPlayerIdx].tokens[oppTokenIdx].position = -10 * (PLAYER_COLORS_LIST.indexOf(opponentToken.color) + 1) - oppTokenIdx;
              newGameState.players[oppPlayerIdx].tokens[oppTokenIdx].stepsMoved = 0;
              newGameState.players[oppPlayerIdx].tokens[oppTokenIdx].nextRequiredRollForHome = null;
              turnMessage += ` Captured ${oppPlayer.color}'s token!`;
              bonusTurn = true;
            }
          }
        });
      });
    }

    // --- Handle Bonus Turns ---
    // Bonus for advancing sequentially on home path (but not finishing yet)
    if (move.isAdvancingHomeSequentially && !move.isFinishing) { 
        bonusTurn = true;
        turnMessage += (turnMessage.endsWith(".") ? "" : ".") + " Gets another turn for home path advance.";
    }

    // Bonus for finishing a token
    if (move.isFinishing) { 
      bonusTurn = true; 
      // Message already indicates finish, bonus is implicit or can be added if desired
    }

    // Bonus for rolling a 6 (if no other bonus already granted for this move's outcome)
    if (diceValue === 6 && !bonusTurn) { 
        bonusTurn = true;
        turnMessage += (turnMessage.endsWith(".") ? "" : ".") + " Gets another turn for rolling a 6.";
    }

    // Check for win condition
    const finishedTokens = newGameState.players[playerIndex].tokens.filter(t => t.state === TokenState.FINISHED).length;
    if (finishedTokens === TOKENS_PER_PLAYER) {
      newGameState.players[playerIndex].hasWon = true;
      newGameState.winner = player.color;
      turnMessage = `${player.color} ${move.description}. AND ${player.color} HAS WON THE GAME!`;
      bonusTurn = false; // No bonus turn after winning
    }

    // --- Determine Next Player ---
    if (!bonusTurn && !newGameState.winner) {
      newGameState.currentPlayerIndex = (newGameState.currentPlayerIndex + 1) % newGameState.players.length;
    }

    newGameState.gameMessage = newGameState.winner
      ? `${newGameState.winner} wins! Game Over.`
      : `${newGameState.players[newGameState.currentPlayerIndex].color}'s turn. ${bonusTurn && !newGameState.winner ? '(Bonus)' : ''}`;

    newGameState.diceValue = diceValue; 
    return { pathCells, finalGameState: newGameState, turnMessage, bonusTurn };
  }

 export function passTurn(gameState: LudoGameState, playerColor: PlayerColor, diceValue: number): { newGameState: LudoGameState; turnMessage: string } {
    let newGameState = JSON.parse(JSON.stringify(gameState)) as LudoGameState;
    const playerCurrent = newGameState.players.find(p => p.color === playerColor);
    let currentTokenDetails = "";
    if(playerCurrent){
        const activeOrHomeTokens = playerCurrent.tokens.filter(t => t.state === TokenState.ACTIVE || t.state === TokenState.HOME_PATH);
        if(activeOrHomeTokens.length > 0) {
            let allNeedSpecificHomeRoll = true;
            let specificRollsNeeded = "";
            for(const token of playerCurrent.tokens) {
                if (token.state === TokenState.BASE || token.state === TokenState.FINISHED) continue;
                if (token.state === TokenState.ACTIVE) { // If any token is active, they don't *all* need a specific roll
                    allNeedSpecificHomeRoll = false;
                    break;
                }
                if (token.state === TokenState.HOME_PATH && token.nextRequiredRollForHome) {
                    specificRollsNeeded += `T${token.id+1} needs ${token.nextRequiredRollForHome}, `;
                } else if (token.state === TokenState.HOME_PATH && !token.nextRequiredRollForHome) {
                    // This case (on home path but no nextRequiredRoll) implies it might be stuck before sequence init
                    // or sequence completed (finished). If finished, it's filtered out.
                    // If it just entered home path and sequence not yet set, that's a bug in move validation.
                    // For now, assume if it's on home path and not finished, and has no nextRequiredRoll, it's not part of a blocking sequence check.
                    allNeedSpecificHomeRoll = false; 
                    break;
                }
            }
            if(allNeedSpecificHomeRoll && specificRollsNeeded.length > 0){
                 currentTokenDetails = ` (${specificRollsNeeded.slice(0, -2)})`;
            }
        }
    }

    const turnMessage = `${playerColor} rolled ${diceValue} but has no valid moves${currentTokenDetails}.`;
    let bonusForSixNoMove = false;

    // If a 6 is rolled but no moves, player still gets another turn.
    if (diceValue === 6 && !newGameState.winner) { 
        bonusForSixNoMove = true;
    } else if (!newGameState.winner) { // If not a 6 and no moves, pass to next player.
        newGameState.currentPlayerIndex = (newGameState.currentPlayerIndex + 1) % newGameState.players.length;
    }
    // If it is a bonus turn due to 6, currentPlayerIndex remains the same.

    newGameState.gameMessage = newGameState.winner
        ? `${newGameState.winner} wins! Game Over.`
        : `${newGameState.players[newGameState.currentPlayerIndex].color}'s turn. ${bonusForSixNoMove ? '(Bonus for 6)' : ''}`;
    newGameState.diceValue = diceValue;
    return { newGameState, turnMessage };
  }
}
