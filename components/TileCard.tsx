import React from 'react';
import { TileData, TileType, Player } from '../types';
import PlayerAvatar from './PlayerAvatar';
import { BOARD_SIZE, getGridPosition } from '../constants';

interface TileCardProps {
  tile: TileData;
  players: Player[];
  currentPlayerId: string;
  owner?: Player;
}

const TileCard: React.FC<TileCardProps> = ({ tile, players, currentPlayerId, owner }) => {
  const { row, col } = getGridPosition(tile.id);
  
  // Players currently on this tile
  const playersHere = players.filter(p => p.position === tile.id);

  const getBorderClass = () => {
    if (tile.type === TileType.CITY) return owner ? `border-4` : 'border';
    return 'border';
  };

  const getOwnerColor = () => {
    return owner ? owner.color : 'transparent';
  };

  return (
    <div
      className={`relative bg-slate-100 text-slate-800 flex flex-col justify-between p-1 rounded-md shadow-sm text-[10px] sm:text-xs overflow-hidden transition-all hover:z-20 hover:scale-105 ${getBorderClass()}`}
      style={{
        gridRow: row,
        gridColumn: col,
        borderColor: owner ? owner.color : '#e2e8f0',
        minHeight: '80px'
      }}
    >
      {/* Header Bar */}
      {tile.type === TileType.CITY && (
        <div className={`h-1/4 w-full ${tile.color} absolute top-0 left-0`}></div>
      )}

      {/* Content */}
      <div className={`flex flex-col items-center justify-center h-full w-full z-10 ${tile.type === TileType.CITY ? 'pt-4' : ''}`}>
        
        <div className="font-bold text-center leading-tight">{tile.name}</div>
        
        {tile.type === TileType.CITY && (
          <div className="font-mono text-slate-500 mt-1">${tile.price}</div>
        )}
        
        {tile.type === TileType.START && <span className="text-2xl">🚩</span>}
        {tile.type === TileType.CHANCE && <span className="text-2xl">❓</span>}
        {tile.type === TileType.JAIL && <span className="text-2xl">🏝️</span>}
        {tile.type === TileType.TAX && <span className="text-2xl">💸</span>}

        {owner && (
           <div className="absolute top-1 right-1 w-2 h-2 rounded-full" style={{backgroundColor: owner.color}}></div>
        )}
      </div>

      {/* Player Tokens Layer */}
      <div className="absolute bottom-1 left-0 w-full flex justify-center gap-1 z-20 flex-wrap px-1">
        {playersHere.map(p => (
          <PlayerAvatar key={p.id} color={p.color} isCurrent={p.id === currentPlayerId} />
        ))}
      </div>
    </div>
  );
};

export default TileCard;