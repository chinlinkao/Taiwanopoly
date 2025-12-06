import React from 'react';

interface DiceProps {
  value: number;
  rolling: boolean;
  onRoll: () => void;
  disabled: boolean;
}

const Dice: React.FC<DiceProps> = ({ value, rolling, onRoll, disabled }) => {
  const dots: Record<number, number[][]> = {
    1: [[50, 50]],
    2: [[20, 20], [80, 80]],
    3: [[20, 20], [50, 50], [80, 80]],
    4: [[20, 20], [20, 80], [80, 20], [80, 80]],
    5: [[20, 20], [20, 80], [50, 50], [80, 20], [80, 80]],
    6: [[20, 20], [20, 50], [20, 80], [80, 20], [80, 50], [80, 80]]
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <button
        onClick={onRoll}
        disabled={disabled}
        className={`
          relative w-24 h-24 bg-white rounded-xl shadow-[0_10px_0_#cbd5e1] border-2 border-slate-200
          transition-all duration-200 transform
          ${disabled ? 'opacity-50 cursor-not-allowed' : 'active:shadow-none active:translate-y-[10px] hover:-translate-y-1'}
          ${rolling ? 'animate-bounce' : ''}
        `}
      >
        {dots[value]?.map(([top, left], i) => (
          <div
            key={i}
            className="absolute w-4 h-4 bg-slate-800 rounded-full"
            style={{ top: `${top}%`, left: `${left}%`, transform: 'translate(-50%, -50%)' }}
          />
        ))}
      </button>
      <div className="text-sm font-bold text-slate-400">
        {rolling ? 'Rolling...' : disabled ? '等待中...' : '點擊擲骰'}
      </div>
    </div>
  );
};

export default Dice;