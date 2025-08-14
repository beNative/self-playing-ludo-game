
import React from 'react';
import { Token as TokenType, PlayerColor } from '../types';
import { TAILWIND_PLAYER_COLORS } from '../constants';

interface TokenProps {
  token: TokenType;
  sizeClass?: string; // e.g. 'w-6 h-6' or 'w-full h-full' for cell filling
}

const Token: React.FC<TokenProps> = ({ token, sizeClass = 'w-5/6 h-5/6' }) => {
  const playerColors = TAILWIND_PLAYER_COLORS[token.color];
  
  return (
    <div
      className={`token ${playerColors.bg} ${playerColors.text} ${sizeClass} border-2 ${playerColors.border}`}
      title={`Player ${token.color} Token ${token.id + 1}`}
    >
      {token.id + 1}
    </div>
  );
};

export default Token;
    