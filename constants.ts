import { TileData, TileType } from './types';

// A simplified 20-tile board (6x6 grid perimeter)
export const BOARD_SIZE = 20;
export const INITIAL_MONEY = 15000;
export const PASS_GO_REWARD = 2000;

export const INITIAL_TILES: TileData[] = [
  { id: 0, name: '起點 (GO)', type: TileType.START, description: '領取 $2000' },
  { id: 1, name: '基隆', type: TileType.CITY, price: 1000, rent: 200, color: 'bg-amber-700' },
  { id: 2, name: '命運 (Fate)', type: TileType.CHANCE, description: 'AI 生成事件' },
  { id: 3, name: '台北', type: TileType.CITY, price: 3000, rent: 600, color: 'bg-blue-600' },
  { id: 4, name: '新北', type: TileType.CITY, price: 2500, rent: 500, color: 'bg-blue-500' },
  { id: 5, name: '桃園', type: TileType.CITY, price: 2200, rent: 450, color: 'bg-blue-400' },
  
  { id: 6, name: '新竹', type: TileType.CITY, price: 2400, rent: 480, color: 'bg-pink-500' },
  { id: 7, name: '所得稅', type: TileType.TAX, price: 0, rent: 1000, description: '繳稅 $1000' },
  { id: 8, name: '苗栗', type: TileType.CITY, price: 1500, rent: 300, color: 'bg-pink-400' },
  { id: 9, name: '台中', type: TileType.CITY, price: 2600, rent: 520, color: 'bg-orange-500' },
  
  { id: 10, name: '綠島監獄', type: TileType.JAIL, description: '休息一回合' }, // Corner
  { id: 11, name: '彰化', type: TileType.CITY, price: 1800, rent: 360, color: 'bg-orange-400' },
  { id: 12, name: '南投', type: TileType.CITY, price: 1600, rent: 320, color: 'bg-red-400' },
  { id: 13, name: '雲林', type: TileType.CITY, price: 1400, rent: 280, color: 'bg-red-500' },
  { id: 14, name: '嘉義', type: TileType.CITY, price: 1600, rent: 320, color: 'bg-yellow-500' },
  { id: 15, name: '機會 (Chance)', type: TileType.CHANCE, description: 'AI 生成事件' },

  { id: 16, name: '台南', type: TileType.CITY, price: 2200, rent: 440, color: 'bg-green-500' },
  { id: 17, name: '高雄', type: TileType.CITY, price: 2800, rent: 560, color: 'bg-green-600' },
  { id: 18, name: '屏東', type: TileType.CITY, price: 2000, rent: 400, color: 'bg-teal-500' },
  { id: 19, name: '花蓮', type: TileType.CITY, price: 2000, rent: 400, color: 'bg-indigo-500' },
];

// Helper to determine grid position for a square loop
export const getGridPosition = (index: number) => {
  // Top Row (0-5)
  if (index >= 0 && index <= 5) return { row: 1, col: index + 1 };
  // Right Col (6-9)
  if (index >= 6 && index <= 9) return { row: index - 4, col: 6 };
  // Bottom Row (10-15) - reversed visually
  if (index >= 10 && index <= 15) return { row: 6, col: 6 - (index - 10) };
  // Left Col (16-19) - reversed visually
  if (index >= 16 && index <= 19) return { row: 6 - (index - 15), col: 1 };
  
  return { row: 1, col: 1 };
};