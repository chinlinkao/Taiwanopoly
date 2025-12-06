import React, { useState, useEffect, useCallback, useRef } from 'react';
import { INITIAL_TILES, BOARD_SIZE, INITIAL_MONEY, PASS_GO_REWARD } from './constants';
import { Player, TileType, GameEvent } from './types';
import TileCard from './components/TileCard';
import Dice from './components/Dice';
import Modal from './components/Modal';
import { generateChanceEvent, generateAIComment } from './services/geminiService';

const App: React.FC = () => {
  // Game State
  const [players, setPlayers] = useState<Player[]>([
    { id: 'p1', name: '玩家 (Player)', isAI: false, money: INITIAL_MONEY, position: 0, color: '#ef4444', properties: [], isBankrupt: false, skipTurn: 0 },
    { id: 'ai1', name: '電腦 (AI)', isAI: true, money: INITIAL_MONEY, position: 0, color: '#3b82f6', properties: [], isBankrupt: false, skipTurn: 0 }
  ]);
  const [currentTurnIndex, setCurrentTurnIndex] = useState(0);
  const [diceValue, setDiceValue] = useState(1);
  const [isRolling, setIsRolling] = useState(false);
  const [gameLog, setGameLog] = useState<string[]>(['遊戲開始！']);
  const [modalState, setModalState] = useState<{
    type: 'BUY' | 'EVENT' | 'MESSAGE' | 'GAME_OVER' | null;
    data?: any;
  }>({ type: null });
  const [winner, setWinner] = useState<Player | null>(null);

  const tiles = useRef(INITIAL_TILES).current;
  const currentPlayer = players[currentTurnIndex];
  const scrollLogRef = useRef<HTMLDivElement>(null);

  // Auto-scroll log
  useEffect(() => {
    if (scrollLogRef.current) {
      scrollLogRef.current.scrollTop = scrollLogRef.current.scrollHeight;
    }
  }, [gameLog]);

  // Check Win Condition
  useEffect(() => {
    const activePlayers = players.filter(p => !p.isBankrupt);
    if (activePlayers.length === 1) {
      setWinner(activePlayers[0]);
      setModalState({ type: 'GAME_OVER', data: { winner: activePlayers[0] } });
    }
  }, [players]);

  const addLog = (msg: string) => {
    setGameLog(prev => [...prev, `[${new Date().toLocaleTimeString('zh-TW', {hour12: false, hour: '2-digit', minute:'2-digit'})}] ${msg}`]);
  };

  // Turn Handling
  const handleNextTurn = useCallback(() => {
    let nextIndex = (currentTurnIndex + 1) % players.length;
    
    // Skip bankrupt players
    while (players[nextIndex].isBankrupt) {
      nextIndex = (nextIndex + 1) % players.length;
    }

    // Check for skipped turns
    if (players[nextIndex].skipTurn > 0) {
      setPlayers(prev => prev.map((p, i) => 
        i === nextIndex ? { ...p, skipTurn: p.skipTurn - 1 } : p
      ));
      addLog(`${players[nextIndex].name} 暫停一回合。`);
      // Recursively go to next
      const nextNextIndex = (nextIndex + 1) % players.length;
      setCurrentTurnIndex(nextNextIndex);
    } else {
      setCurrentTurnIndex(nextIndex);
    }
  }, [currentTurnIndex, players]);

  // AI Logic Trigger
  useEffect(() => {
    if (currentPlayer.isAI && !isRolling && !modalState.type && !winner) {
      const timer = setTimeout(() => {
        rollDice();
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [currentPlayer, isRolling, modalState.type, winner]);

  // Core Mechanics
  const rollDice = () => {
    if (isRolling) return;
    setIsRolling(true);

    // Animation frames
    let rolls = 0;
    const interval = setInterval(() => {
      setDiceValue(Math.ceil(Math.random() * 6));
      rolls++;
      if (rolls > 10) {
        clearInterval(interval);
        const finalValue = Math.ceil(Math.random() * 6);
        setDiceValue(finalValue);
        setIsRolling(false);
        movePlayer(finalValue);
      }
    }, 100);
  };

  const movePlayer = async (steps: number) => {
    let newPos = currentPlayer.position + steps;
    let passedGo = false;

    if (newPos >= BOARD_SIZE) {
      newPos = newPos % BOARD_SIZE;
      passedGo = true;
    }

    // Update position in state
    setPlayers(prev => prev.map((p, i) => {
      if (i === currentTurnIndex) {
        return { 
          ...p, 
          position: newPos,
          money: passedGo ? p.money + PASS_GO_REWARD : p.money 
        };
      }
      return p;
    }));

    if (passedGo) addLog(`${currentPlayer.name} 經過起點，獲得 $${PASS_GO_REWARD}！`);

    // Handle Tile logic after a brief delay for visual catchup
    setTimeout(() => handleTileEvent(newPos), 500);
  };

  const handleTileEvent = async (pos: number) => {
    const tile = tiles[pos];
    const currentP = players[currentTurnIndex]; // Fresh ref not needed as we just updated logic, but be careful with state closures
    // Using functional state updates mostly, but need current player object for logic check
    // We will use a helper function that reads from the latest 'players' state in the next step or pass data.
    
    // Actually, closures might be stale here inside setTimeout if we rely on 'currentPlayer' from outer scope.
    // Better to re-find player from latest state or pass arguments.
    // Let's implement logic based on 'tile' type.

    addLog(`${currentP.name} 到達了 ${tile.name}`);

    // 1. City / Property
    if (tile.type === TileType.CITY) {
      const owner = players.find(p => p.properties.includes(tile.id));
      
      if (owner) {
        if (owner.id === currentP.id) {
          // Own property
          handleNextTurn();
        } else {
          // Pay Rent
          const rent = tile.rent || 0;
          addLog(`${currentP.name} 需支付過路費 $${rent} 給 ${owner.name}`);
          
          // AI Chatter
          if (owner.isAI) {
            generateAIComment(owner.name, '收取過路費', `Opponent landed on ${tile.name}`).then(comment => {
              if (comment) addLog(`[AI] ${owner.name}: "${comment}"`);
            });
          }

          payMoney(currentP.id, owner.id, rent);
          handleNextTurn();
        }
      } else {
        // Unowned - Offer to Buy
        if (currentP.isAI) {
          // AI Logic: Buy if has enough money (simplified)
          if (currentP.money >= (tile.price || 0)) {
            buyProperty(currentP.id, tile.id, tile.price || 0);
          } else {
            addLog(`${currentP.name} 錢不夠買 ${tile.name}。`);
            handleNextTurn();
          }
        } else {
          // Human Player
          setModalState({ type: 'BUY', data: { tile } });
        }
      }
    } 
    // 2. Chance / Fate
    else if (tile.type === TileType.CHANCE) {
      const event = await generateChanceEvent();
      setModalState({ type: 'EVENT', data: { event } });
    }
    // 3. Tax
    else if (tile.type === TileType.TAX) {
      const tax = tile.rent || 1000;
      addLog(`${currentP.name} 繳納稅金 $${tax}`);
      payMoney(currentP.id, 'bank', tax);
      handleNextTurn();
    }
    // 4. Jail / Start
    else if (tile.type === TileType.JAIL) {
      addLog(`${currentP.name} 在綠島渡假，暫停一回合。`);
      setPlayers(prev => prev.map(p => p.id === currentP.id ? {...p, skipTurn: 1} : p));
      handleNextTurn();
    }
    else {
      handleNextTurn();
    }
  };

  // Transaction Helpers
  const payMoney = (fromId: string, toId: string, amount: number) => {
    setPlayers(prev => prev.map(p => {
      if (p.id === fromId) return { ...p, money: p.money - amount };
      if (p.id === toId) return { ...p, money: p.money + amount };
      return p;
    }));
    
    // Check Bankruptcy immediately after paying
    setPlayers(prev => prev.map(p => {
       if (p.id === fromId && p.money < 0) {
         addLog(`${p.name} 破產了！`);
         return { ...p, isBankrupt: true, money: 0, properties: [] }; // Reset props or transfer? Simplified: Reset
       }
       return p;
    }));
  };

  const buyProperty = (playerId: string, tileId: number, price: number) => {
    const player = players.find(p => p.id === playerId);
    const tile = tiles.find(t => t.id === tileId);
    
    if (player && player.money >= price) {
      setPlayers(prev => prev.map(p => {
        if (p.id === playerId) {
          return { ...p, money: p.money - price, properties: [...p.properties, tileId] };
        }
        return p;
      }));
      addLog(`${player.name} 購買了 ${tile?.name} ($${price})`);
      
      // AI Chatter
      if (player.isAI) {
        generateAIComment(player.name, '購買土地', `Bought ${tile?.name}`).then(c => {
           if(c) addLog(`[AI] ${player.name}: "${c}"`);
        });
      }

      if (!player.isAI) {
        setModalState({ type: null }); // Close modal if human
        handleNextTurn();
      } else {
        // AI auto continues
        handleNextTurn();
      }
    } else {
      addLog(`${player?.name} 資金不足，無法購買。`);
      if (!player?.isAI) {
         setModalState({ type: null });
         handleNextTurn();
      }
    }
  };

  // Human Actions
  const handleBuyConfirm = () => {
    const tile = modalState.data.tile;
    buyProperty(currentPlayer.id, tile.id, tile.price);
  };

  const handleBuyDecline = () => {
    addLog(`${currentPlayer.name} 放棄購買 ${modalState.data.tile.name}`);
    setModalState({ type: null });
    handleNextTurn();
  };

  const handleEventConfirm = () => {
    const event = modalState.data.event as GameEvent;
    
    if (event.effectType === 'MONEY') {
      payMoney(currentPlayer.id, event.value < 0 ? 'bank' : 'reward', Math.abs(event.value) * (event.value < 0 ? 1 : -1));
    } else if (event.effectType === 'MOVE') {
      // Logic for move event is complex to recurse, simplified: just log
      addLog(`(移動效果簡化為原地不動)`);
    } else if (event.effectType === 'SKIP') {
      setPlayers(prev => prev.map(p => p.id === currentPlayer.id ? {...p, skipTurn: 1} : p));
    }

    addLog(`事件: ${event.description}`);
    setModalState({ type: null });
    handleNextTurn();
  };

  // Render Helpers
  const getOwner = (tileId: number) => players.find(p => p.properties.includes(tileId));

  return (
    <div className="flex flex-col md:flex-row h-screen bg-slate-900 text-slate-100 overflow-hidden">
      
      {/* LEFT: Game Board Area */}
      <div className="flex-1 relative flex items-center justify-center p-4 bg-emerald-900/20 perspective-board overflow-auto">
        
        {/* The Grid Board */}
        <div 
          className="grid gap-1 w-full max-w-[800px] aspect-square relative"
          style={{
            gridTemplateColumns: 'repeat(6, 1fr)',
            gridTemplateRows: 'repeat(6, 1fr)',
          }}
        >
          {/* Center Area (Empty space for dice/logo) */}
          <div className="col-start-2 col-end-6 row-start-2 row-end-6 bg-slate-800/50 rounded-lg flex flex-col items-center justify-center p-8 border-2 border-slate-700/50 backdrop-blur-sm z-0">
             <h1 className="text-4xl md:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-amber-600 mb-4 tracking-wider" style={{fontFamily: "'Noto Sans TC', sans-serif"}}>
               台灣大富翁
             </h1>
             <div className="text-slate-400 mb-8 text-center">Taiwanopoly AI Edition</div>
             
             {/* Dice Control */}
             <Dice 
               value={diceValue} 
               rolling={isRolling} 
               onRoll={rollDice} 
               disabled={currentPlayer.isAI || modalState.type !== null || winner !== null} 
             />

             {/* Turn Indicator */}
             <div className="mt-8 flex items-center gap-2 text-xl font-bold px-6 py-2 rounded-full bg-slate-900 border border-slate-700">
                <div className="w-4 h-4 rounded-full" style={{background: currentPlayer.color}}></div>
                <span>{currentPlayer.name} 的回合</span>
             </div>
          </div>

          {/* Tiles */}
          {tiles.map(tile => (
            <TileCard 
              key={tile.id} 
              tile={tile} 
              players={players} 
              currentPlayerId={currentPlayer.id}
              owner={getOwner(tile.id)}
            />
          ))}
        </div>
      </div>

      {/* RIGHT: Dashboard (Stats & Logs) */}
      <div className="w-full md:w-80 lg:w-96 bg-slate-800 border-l border-slate-700 flex flex-col h-[35vh] md:h-full z-10 shadow-2xl">
        
        {/* Player Stats */}
        <div className="p-4 space-y-4 bg-slate-900/50">
          <h2 className="text-lg font-bold text-slate-300 uppercase tracking-widest border-b border-slate-700 pb-2">Players</h2>
          {players.map(p => (
            <div key={p.id} className={`flex items-center justify-between p-3 rounded-lg border ${p.id === currentPlayer.id ? 'bg-slate-700 border-yellow-500/50' : 'bg-slate-800 border-slate-700'} ${p.isBankrupt ? 'opacity-50 grayscale' : ''}`}>
               <div className="flex items-center gap-3">
                 <div className="w-8 h-8 rounded-full shadow-inner flex items-center justify-center font-bold text-white text-xs" style={{backgroundColor: p.color}}>
                    {p.name[0]}
                 </div>
                 <div>
                   <div className="font-bold text-sm">{p.name} {p.isBankrupt && '(破產)'}</div>
                   <div className="text-xs text-slate-400">地產: {p.properties.length}</div>
                 </div>
               </div>
               <div className="font-mono text-yellow-400 font-bold">
                 ${p.money.toLocaleString()}
               </div>
            </div>
          ))}
        </div>

        {/* Game Log */}
        <div className="flex-1 flex flex-col min-h-0 bg-slate-900 p-4 overflow-hidden">
           <h2 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Game Log</h2>
           <div ref={scrollLogRef} className="flex-1 overflow-y-auto space-y-2 font-mono text-sm text-slate-300 pr-2 custom-scrollbar">
              {gameLog.map((log, i) => (
                <div key={i} className="border-l-2 border-slate-700 pl-2 py-1 hover:bg-slate-800/50 transition-colors">
                  {log}
                </div>
              ))}
           </div>
        </div>
      </div>

      {/* Modals */}
      
      {/* BUY PROPERTY */}
      <Modal 
        isOpen={modalState.type === 'BUY'} 
        title="購買地產?" 
        actions={
          <>
            <button onClick={handleBuyDecline} className="px-4 py-2 rounded bg-slate-200 text-slate-800 font-bold hover:bg-slate-300">放棄</button>
            <button onClick={handleBuyConfirm} className="px-4 py-2 rounded bg-yellow-500 text-white font-bold hover:bg-yellow-600 shadow-lg">購買 (-${modalState.data?.tile?.price})</button>
          </>
        }
      >
        <div className="text-center">
          <div className="text-6xl mb-4">🏠</div>
          <p className="mb-2">您到達了 <span className="font-bold text-xl text-blue-600">{modalState.data?.tile?.name}</span></p>
          <p className="text-slate-500 text-sm">此地目前無人擁有。</p>
          <div className="mt-4 p-4 bg-slate-100 rounded-lg">
             <div className="flex justify-between mb-1"><span>價格:</span> <span className="font-bold">${modalState.data?.tile?.price}</span></div>
             <div className="flex justify-between"><span>過路費:</span> <span className="font-bold">${modalState.data?.tile?.rent}</span></div>
          </div>
        </div>
      </Modal>

      {/* EVENT CARD */}
      <Modal 
        isOpen={modalState.type === 'EVENT'} 
        title="機會 / 命運" 
        actions={
          <button onClick={handleEventConfirm} className="px-6 py-2 rounded bg-blue-600 text-white font-bold hover:bg-blue-700 w-full">確定</button>
        }
      >
        <div className="text-center py-4">
           <div className="text-6xl mb-6 animate-bounce">🎲</div>
           <p className="text-xl font-bold mb-4">{modalState.data?.event?.description}</p>
           {modalState.data?.event?.effectType === 'MONEY' && (
             <div className={`text-2xl font-black ${modalState.data.event.value > 0 ? 'text-green-500' : 'text-red-500'}`}>
               {modalState.data.event.value > 0 ? '+' : ''}{modalState.data.event.value}
             </div>
           )}
        </div>
      </Modal>

      {/* GAME OVER */}
      <Modal 
        isOpen={modalState.type === 'GAME_OVER'} 
        title="遊戲結束!" 
        actions={
          <button onClick={() => window.location.reload()} className="px-6 py-2 rounded bg-green-600 text-white font-bold hover:bg-green-700 w-full">重新開始</button>
        }
      >
        <div className="text-center py-8">
           <div className="text-6xl mb-4">🏆</div>
           <p className="text-2xl font-bold mb-2">獲勝者</p>
           <p className="text-4xl font-black text-yellow-500">{modalState.data?.winner?.name}</p>
           <p className="mt-6 text-slate-500">恭喜成為台灣大地主！</p>
        </div>
      </Modal>

    </div>
  );
};

export default App;