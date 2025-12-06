import React from 'react';

interface PlayerAvatarProps {
  color: string;
  isCurrent: boolean;
}

const PlayerAvatar: React.FC<PlayerAvatarProps> = ({ color, isCurrent }) => {
  return (
    <div 
      className={`w-6 h-6 rounded-full border-2 border-white shadow-lg transition-transform duration-300 ${isCurrent ? 'scale-125 z-10' : 'scale-100 z-0'}`}
      style={{ backgroundColor: color }}
    >
      {isCurrent && (
        <span className="absolute -top-1 -right-1 flex h-3 w-3">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
          <span className="relative inline-flex rounded-full h-3 w-3 bg-yellow-400"></span>
        </span>
      )}
    </div>
  );
};

export default PlayerAvatar;