"use client";
import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { goodsData, citiesData, upgradesData, rumorsData, rpgEventsData, titles, BGM_URL } from '@/data/gameData';
import { motion, AnimatePresence } from 'framer-motion';
import { Map, ShoppingCart, Shield, Landmark, LogOut, Package, TrendingUp, TrendingDown, Minus, ChevronLeft, Beer, Tent, Trophy, Users, Hammer, Crown, Compass, Volume2, VolumeX, Skull } from 'lucide-react';
import Image from 'next/image';

const formatMoney = (amount) => amount ? amount.toLocaleString() : "0";

// Simple Synth for UI Sounds
const playSound = (type) => {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    if (type === 'coin') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1200, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1800, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    } else if (type === 'click') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(400, ctx.currentTime);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
      osc.start();
      osc.stop(ctx.currentTime + 0.1);
    }
  } catch(e) {}
};

// Weather Particle Component
const WeatherParticles = ({ cityId }) => {
  if (cityId === 'winterhold') {
    return (
      <div className="absolute inset-0 pointer-events-none z-[-5] overflow-hidden">
        {[...Array(50)].map((_, i) => (
          <motion.div key={i}
            initial={{ y: -10, x: Math.random() * window.innerWidth, opacity: Math.random() }}
            animate={{ y: window.innerHeight + 10, x: `+=${Math.random() * 50 - 25}` }}
            transition={{ duration: Math.random() * 3 + 2, repeat: Infinity, ease: "linear" }}
            className="absolute w-1 h-1 bg-white rounded-full blur-[1px]"
          />
        ))}
      </div>
    );
  }
  if (cityId === 'sunken_city') {
    return (
      <div className="absolute inset-0 pointer-events-none z-[-5] overflow-hidden">
        {[...Array(30)].map((_, i) => (
          <motion.div key={i}
            initial={{ y: window.innerHeight + 10, x: Math.random() * window.innerWidth, opacity: Math.random() * 0.5 }}
            animate={{ y: -10 }}
            transition={{ duration: Math.random() * 4 + 3, repeat: Infinity, ease: "linear" }}
            className="absolute w-2 h-2 bg-blue-400 rounded-full blur-[2px] opacity-20"
          />
        ))}
      </div>
    );
  }
  return null;
};

export default function GameScreen({ session, onLogout }) {
  const [gameState, setGameState] = useState({
    money: 2000,
    day: 1,
    maxInventory: 100,
    currentCityId: 'riverwood',
    mercDays: 0,
    bankDeposit: 0,
    totalProfit: 0,
    level: 1,
    activeRumor: null,
    inventory: {},
    marketPrices: {},
    priceHistory: {},
    hasWon: false
  });

  const [currentScene, setCurrentScene] = useState('hub'); 
  const [toasts, setToasts] = useState([]);
  const [floatingTexts, setFloatingTexts] = useState([]);
  const [eventModal, setEventModal] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [isMuted, setIsMuted] = useState(true);
  const [showBlackMarket, setShowBlackMarket] = useState(false);
  const audioRef = useRef(null);

  useEffect(() => {
    if (audioRef.current) {
      if (isMuted) audioRef.current.pause();
      else audioRef.current.play().catch(e => console.log('Audio autoplay blocked'));
    }
  }, [isMuted]);
  
  useEffect(() => {
    const fetchSave = async () => {
      const { data } = await supabase.from('game_saves_v3').select('save_data').eq('user_id', session.user.id).single();
      if (data && data.save_data) {
        setGameState(data.save_data);
      } else {
        const initialInv = {};
        const initialHist = {};
        goodsData.forEach(g => { 
          initialInv[g.id] = 0; 
          initialHist[g.id] = [];
        });
        initialInv['food'] = 5;
        
        setGameState(prev => ({ ...prev, inventory: initialInv, priceHistory: initialHist }));
        generateMarketPrices('riverwood', null, initialInv, initialHist);
      }
    };
    fetchSave();
  }, [session]);

  const loadLeaderboard = async () => {
    setCurrentScene('leaderboard');
    playSound('click');
    const { data } = await supabase.from('game_saves_v3').select('save_data');
    if (data) {
      const sorted = data.map(d => d.save_data).filter(d => d.email).sort((a,b) => (b.money + b.bankDeposit) - (a.money + a.bankDeposit)).slice(0,10);
      setLeaderboard(sorted);
    }
  };

  const addToast = (msg, type='info') => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, msg, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3000);
  };

  const addFloatingText = (x, y, text, color) => {
    const id = Date.now() + Math.random();
    setFloatingTexts(prev => [...prev, { id, x, y, text, color }]);
    setTimeout(() => setFloatingTexts(prev => prev.filter(t => t.id !== id)), 1000);
  };

  const currentCity = citiesData.find(c => c.id === gameState.currentCityId) || citiesData[0];
  const currentInventoryCount = Object.values(gameState.inventory).reduce((a,b)=>a+b, 0) || 0;
  
  let currentTitle = titles[0].name;
  let currentPerkDesc = titles[0].perkDesc;
  let currentPerk = titles[0].perk || {};
  let nextXp = titles[1].xp;
  let prevXp = 0;
  for(let i=0; i<titles.length; i++) {
    if (gameState.totalProfit >= titles[i].xp) {
      currentTitle = titles[i].name;
      currentPerkDesc = titles[i].perkDesc;
      currentPerk = titles[i].perk || {};
      if(i < titles.length - 1) {
        nextXp = titles[i+1].xp;
        prevXp = titles[i].xp;
      } else {
        nextXp = titles[i].xp;
        prevXp = titles[i].xp;
      }
    }
  }
  const xpPercent = nextXp === prevXp ? 100 : Math.min(100, Math.max(0, ((gameState.totalProfit - prevXp) / (nextXp - prevXp)) * 100));

  const generateMarketPrices = (cityId, currentRumor, currentInv = gameState.inventory, currentHist = gameState.priceHistory) => {
    const city = citiesData.find(c => c.id === cityId);
    let newPrices = {};
    let newHist = { ...currentHist };

    goodsData.forEach(good => {
      let base = good.basePrice;
      if (city.produces.includes(good.id)) base *= 0.7;
      if (city.consumes.includes(good.id)) base *= 1.4;
      
      let min = base - good.variance;
      let max = base + good.variance;
      if (min < 1) min = 1;
      
      let finalPrice = Math.floor(Math.random() * (max - min + 1)) + min;
      if (currentRumor && currentRumor.cityId === cityId && currentRumor.goodId === good.id) {
        finalPrice = Math.floor(finalPrice * currentRumor.multiplier);
      }
      
      newPrices[good.id] = finalPrice;
      if (!newHist[good.id]) newHist[good.id] = [];
      newHist[good.id] = [...newHist[good.id], { price: finalPrice }].slice(-10);
    });

    setGameState(prev => ({ ...prev, marketPrices: newPrices, priceHistory: newHist }));
  };

  const buyItem = (e, goodId, price, amount = 1) => {
    setGameState(prev => {
      const spaceLeft = prev.maxInventory - Object.values(prev.inventory).reduce((a,b)=>a+b, 0);
      const maxAffordable = Math.floor(prev.money / price);
      const actualAmount = amount === 'max' ? Math.min(spaceLeft, maxAffordable) : Math.min(amount, spaceLeft, maxAffordable);
      
      if (actualAmount > 0) {
        const cost = actualAmount * price;
        playSound('coin');
        if(e) addFloatingText(e.clientX, e.clientY - 20, `-${cost}`, '#e74c3c');
        return { 
          ...prev, 
          money: prev.money - cost, 
          inventory: { ...prev.inventory, [goodId]: (prev.inventory[goodId] || 0) + actualAmount } 
        };
      } else {
        if (spaceLeft <= 0) addToast('กระเป๋าเต็ม!', 'danger');
        else if (maxAffordable <= 0) addToast('เงินไม่พอ!', 'danger');
      }
      return prev;
    });
  };

  const sellItem = (e, goodId, price, amount = 1) => {
    setGameState(prev => {
      const currentAmount = prev.inventory[goodId] || 0;
      const actualAmount = amount === 'all' ? currentAmount : Math.min(amount, currentAmount);
      
      if (actualAmount > 0) {
        const revenue = Math.floor(actualAmount * price * (currentPerk.sellBonus || 1));
        playSound('coin');
        if(e) addFloatingText(e.clientX, e.clientY - 20, `+${revenue}`, '#2ecc71');
        return { 
          ...prev, 
          money: prev.money + revenue, 
          totalProfit: prev.totalProfit + revenue, 
          inventory: { ...prev.inventory, [goodId]: prev.inventory[goodId] - actualAmount } 
        };
      }
      return prev;
    });
  };

  const travelTo = (cityId) => {
    if (gameState.inventory['food'] < 1) {
      addToast('คุณไม่มีเสบียง (อาหาร) เพียงพอสำหรับการเดินทาง!', 'danger');
      return;
    }
    playSound('click');
    
    // Set traveling scene
    setCurrentScene('traveling');

    setTimeout(() => {
      const targetCity = citiesData.find(c => c.id === cityId);
      let newState = { 
        ...gameState, 
        currentCityId: cityId, 
        day: gameState.day + 1,
        inventory: { ...gameState.inventory, food: gameState.inventory['food'] - 1 }
      };
      
      if(newState.bankDeposit > 0) {
        const interest = Math.floor(newState.bankDeposit * 0.02);
        newState.bankDeposit += interest;
        newState.totalProfit += interest;
      }
      
      if(newState.debt > 0) {
        const debtInterest = Math.floor(newState.debt * (currentPerk.debtInterest || 0.05));
        newState.debt += debtInterest;
        if (Math.random() < 0.1 && newState.debt > 10000) {
           addToast('เจ้าหนี้ส่งคนมาทวงหนี้! ยึดเงินบางส่วนของคุณไป', 'danger');
           const seized = Math.floor(newState.money * 0.5);
           newState.money -= seized;
           newState.debt -= seized;
           if(newState.debt < 0) newState.debt = 0;
        }
      }

      if(newState.mercDays > 0) newState.mercDays--;

      let guardChance = targetCity.guardChance;
      if (currentPerk.safeTravel) guardChance *= 0.5;

      if (guardChance > 0 && Math.random() < guardChance && newState.mercDays <= 0) {
        let hasIllegal = false;
        let newInv = { ...newState.inventory };
        goodsData.forEach(good => {
          if (good.type === 'illegal' && newInv[good.id] > 0) {
            hasIllegal = true;
            newInv[good.id] = 0;
          }
        });
        if (hasIllegal) {
          const fine = Math.floor(newState.money * 0.2);
          newState.money -= fine;
          newState.inventory = newInv;
          addToast('โดนทหารตรวจค้น! ยึดของเถื่อนและโดนปรับ 20%', 'danger');
        }
      }

      let newRumor = null;
      if (Math.random() < 0.3) {
        const r = rumorsData[Math.floor(Math.random() * rumorsData.length)];
        const rcCity = citiesData[Math.floor(Math.random() * citiesData.length)];
        newRumor = { cityId: rcCity.id, goodId: r.goodId, multiplier: r.multiplier, msg: r.msg.replace('{city}', rcCity.name), type: r.type };
      } else {
        newRumor = Math.random() < 0.5 ? null : newState.activeRumor;
      }
      newState.activeRumor = newRumor;
      setShowBlackMarket(Math.random() < 0.15);

      setGameState(newState);
      generateMarketPrices(cityId, newRumor, newState.inventory, newState.priceHistory);
      setCurrentScene('hub');

      if (Math.random() < 0.15) {
        setEventModal(rpgEventsData[Math.floor(Math.random() * rpgEventsData.length)]);
      } else {
        saveToCloud(newState);
      }
    }, 2000);
  };

  const handleEventChoice = (choice) => {
    playSound('click');
    let newState = { ...gameState };
    if (choice.requirement) {
      if (newState.inventory[choice.requirement.item] < choice.requirement.amount) return;
      newState.inventory = { ...newState.inventory, [choice.requirement.item]: newState.inventory[choice.requirement.item] - choice.requirement.amount };
    }
    const res = choice.result;
    if (res.type === 'money') { newState.money += res.amount; playSound('coin'); }
    if (res.type === 'item' && currentInventoryCount < newState.maxInventory) {
      newState.inventory = { ...newState.inventory, [res.item]: newState.inventory[res.item] + res.amount };
    }
    addToast(res.msg, res.type === 'money' ? 'success' : 'info');
    setGameState(newState);
    setEventModal(null);
    saveToCloud(newState);
  };

  const saveToCloud = async (stateToSave = gameState) => {
    setIsSaving(true);
    try {
      // Append email to save_data so leaderboard can read it
      await supabase.from('game_saves_v3').upsert({ user_id: session.user.id, save_data: { ...stateToSave, email: session.user.email } });
    } catch(err) { console.error(err); }
    setIsSaving(false);
  };

  const changeScene = (scene) => {
    playSound('click');
    setCurrentScene(scene);
  }

  // -------------------------------------------------------------
  // SCENE RENDERERS
  // -------------------------------------------------------------
  
  const renderHub = () => (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="flex-1 flex flex-col items-center justify-center gap-6 p-8 relative">
      <div className="text-center mb-4 drop-shadow-[0_5px_15px_rgba(0,0,0,0.8)]">
        <h1 className="text-6xl font-extrabold text-transparent bg-clip-text bg-gradient-to-b from-white to-gray-400 mb-4 tracking-widest uppercase">{currentCity.name}</h1>
        <p className="text-xl text-[var(--gold)] font-medium max-w-2xl mx-auto italic">"{currentCity.description}"</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 w-full max-w-6xl">
        <button onClick={() => changeScene('market')} className="group relative overflow-hidden rounded-2xl border-2 border-[var(--gold)]/50 bg-black/60 p-6 hover:bg-[var(--gold)]/20 transition-all shadow-[0_0_30px_rgba(0,0,0,0.5)] backdrop-blur-md flex items-center justify-center">
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent z-0"></div>
          <div className="relative z-10 flex flex-col items-center gap-2">
            <ShoppingCart size={40} className="text-[var(--gold)] drop-shadow-[0_0_10px_var(--gold)] group-hover:scale-110 transition-transform" />
            <span className="text-2xl font-bold tracking-widest">ตลาดสินค้า</span>
          </div>
        </button>

        <button onClick={() => changeScene('tavern')} className="group relative overflow-hidden rounded-2xl border-2 border-[var(--info)]/50 bg-black/60 p-6 hover:bg-[var(--info)]/20 transition-all shadow-[0_0_30px_rgba(0,0,0,0.5)] backdrop-blur-md flex items-center justify-center">
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent z-0"></div>
          <div className="relative z-10 flex flex-col items-center gap-2">
            <Beer size={40} className="text-[var(--info)] drop-shadow-[0_0_10px_var(--info)] group-hover:scale-110 transition-transform" />
            <span className="text-2xl font-bold tracking-widest">โรงเตี๊ยม</span>
          </div>
        </button>

        <button onClick={() => changeScene('bank')} className="group relative overflow-hidden rounded-2xl border-2 border-emerald-500/50 bg-black/60 p-6 hover:bg-emerald-500/20 transition-all shadow-[0_0_30px_rgba(0,0,0,0.5)] backdrop-blur-md flex items-center justify-center">
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent z-0"></div>
          <div className="relative z-10 flex flex-col items-center gap-2">
            <Landmark size={40} className="text-emerald-400 drop-shadow-[0_0_10px_rgba(52,211,153,1)] group-hover:scale-110 transition-transform" />
            <span className="text-2xl font-bold tracking-widest">คลังฝากทรัพย์</span>
          </div>
        </button>

        <button onClick={() => changeScene('workshop')} className="group relative overflow-hidden rounded-2xl border-2 border-gray-400/50 bg-black/60 p-6 hover:bg-gray-400/20 transition-all shadow-[0_0_30px_rgba(0,0,0,0.5)] backdrop-blur-md flex items-center justify-center">
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent z-0"></div>
          <div className="relative z-10 flex flex-col items-center gap-2">
            <Hammer size={40} className="text-gray-300 drop-shadow-[0_0_10px_rgba(209,213,219,1)] group-hover:scale-110 transition-transform" />
            <span className="text-2xl font-bold tracking-widest">ช่างตีเหล็ก</span>
          </div>
        </button>

        <button onClick={() => changeScene('map')} className="group relative overflow-hidden rounded-2xl border-2 border-purple-500/50 bg-black/60 p-6 hover:bg-purple-500/20 transition-all shadow-[0_0_30px_rgba(0,0,0,0.5)] backdrop-blur-md flex items-center justify-center md:col-span-2">
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent z-0"></div>
          <div className="relative z-10 flex flex-col items-center gap-2">
            <Map size={40} className="text-purple-400 drop-shadow-[0_0_10px_rgba(168,85,247,1)] group-hover:scale-110 transition-transform" />
            <span className="text-2xl font-bold tracking-widest">แผนที่โลก (เดินทาง)</span>
          </div>
        </button>
        
        <button onClick={loadLeaderboard} className="group relative overflow-hidden rounded-2xl border-2 border-orange-500/50 bg-black/60 p-6 hover:bg-orange-500/20 transition-all shadow-[0_0_30px_rgba(0,0,0,0.5)] backdrop-blur-md flex items-center justify-center md:col-span-1">
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent z-0"></div>
          <div className="relative z-10 flex flex-col items-center gap-2">
            <Trophy size={40} className="text-orange-400 drop-shadow-[0_0_10px_rgba(251,146,60,1)] group-hover:scale-110 transition-transform" />
            <span className="text-2xl font-bold tracking-widest">Leaderboard</span>
          </div>
        </button>

        <button onClick={() => changeScene('castle')} className="group relative overflow-hidden rounded-2xl border-2 border-pink-500/50 bg-black/60 p-6 hover:bg-pink-500/20 transition-all shadow-[0_0_30px_rgba(0,0,0,0.5)] backdrop-blur-md flex items-center justify-center md:col-span-1">
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent z-0"></div>
          <div className="relative z-10 flex flex-col items-center gap-2">
            <Crown size={40} className="text-pink-400 drop-shadow-[0_0_10px_rgba(244,114,182,1)] group-hover:scale-110 transition-transform" />
            <span className="text-2xl font-bold tracking-widest">ปราสาทราชา</span>
          </div>
        </button>

        {showBlackMarket && (
          <button onClick={() => changeScene('blackmarket')} className="group relative overflow-hidden rounded-2xl border-2 border-red-500/50 bg-black/80 p-6 hover:bg-red-900/40 transition-all shadow-[0_0_40px_rgba(220,38,38,0.4)] backdrop-blur-md flex items-center justify-center md:col-span-1 animate-pulse">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(220,38,38,0.2)_0%,transparent_100%)] z-0"></div>
            <div className="relative z-10 flex flex-col items-center gap-2">
              <Skull size={40} className="text-red-500 drop-shadow-[0_0_15px_rgba(239,68,68,1)] group-hover:scale-110 transition-transform" />
              <span className="text-2xl font-black text-red-500 tracking-widest">ตลาดมืด (ลับ)</span>
            </div>
          </button>
        )}
      </div>
    </motion.div>
  );

  const renderMarket = () => (
    <motion.div initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }} className="flex-1 flex flex-col w-full max-w-7xl mx-auto p-4 gap-4 h-full relative">
      <div className="absolute right-10 bottom-0 pointer-events-none opacity-80 z-20">
        <Image src="/npc_shopkeeper.jpg" alt="Shopkeeper" width={400} height={400} className="rounded-t-full shadow-[0_0_50px_rgba(0,0,0,0.8)] border-4 border-b-0 border-[var(--gold)]/50 mask-image-gradient" />
      </div>

      <div className="flex justify-between items-center bg-black/60 p-4 rounded-2xl border border-[var(--gold)]/30 backdrop-blur-md relative z-30">
        <button onClick={() => changeScene('hub')} className="flex items-center gap-2 text-[var(--gold)] hover:text-white transition-colors font-bold"><ChevronLeft /> กลับเข้าเมือง</button>
        <h2 className="text-2xl font-bold text-white tracking-widest uppercase">ตลาดแห่ง {currentCity.name}</h2>
        <div className="text-[var(--gold)] font-bold text-xl drop-shadow-[0_0_10px_var(--gold-glow)]">💰 {formatMoney(gameState.money)} G</div>
      </div>
      
      <div className="flex-1 flex gap-6 min-h-0 relative z-30">
        {/* Left: Shop Items */}
        <div className="flex-[3] bg-black/70 border border-[var(--gold)]/30 rounded-2xl p-6 overflow-y-auto backdrop-blur-md shadow-2xl">
          <div className="bg-[var(--gold)]/20 border border-[var(--gold)] p-3 rounded-xl mb-4 italic text-[var(--gold)]">
            "มีอะไรให้ข้ารับใช้ไหมท่านนักเดินทาง? สินค้าวันนี้สดใหม่ทั้งนั้น!"
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            {goodsData.map(good => {
              const price = gameState.marketPrices[good.id] || good.basePrice;
              const hist = gameState.priceHistory[good.id] || [{price}];
              const trend = hist.length > 1 ? (hist[hist.length-1].price > hist[hist.length-2].price ? 'up' : hist[hist.length-1].price < hist[hist.length-2].price ? 'down' : 'flat') : 'flat';
              const canBuy = gameState.money >= price && currentInventoryCount < gameState.maxInventory;
              return (
                <div key={good.id} className="bg-black/60 border border-[var(--gold)]/30 rounded-xl p-4 flex flex-col hover:border-[var(--gold)] transition-colors relative shadow-inner">
                  {good.type === 'illegal' && <span className="absolute top-2 right-2 bg-purple-600 text-white text-[10px] font-bold px-2 py-1 rounded-md uppercase">เถื่อน</span>}
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-16 h-16 shrink-0 rounded-lg overflow-hidden border-2 border-[var(--gold)]/30 relative drop-shadow-[0_0_10px_rgba(244,208,63,0.3)]">
                      <Image src={good.icon} alt={good.name} layout="fill" objectFit="cover" />
                    </div>
                    <div>
                      <div className="font-bold text-lg">{good.name}</div>
                      <div className="flex items-center gap-1 text-sm text-gray-400">
                        สถานะ: 
                        {trend === 'up' && <span className="text-red-500 font-bold flex items-center"><TrendingUp size={14}/></span>}
                        {trend === 'down' && <span className="text-emerald-500 font-bold flex items-center"><TrendingDown size={14}/></span>}
                        {trend === 'flat' && <span><Minus size={14}/></span>}
                      </div>
                    </div>
                  </div>
                  <div className="mt-auto flex items-center justify-between gap-2">
                    <span className="text-2xl font-extrabold text-[var(--gold)]">{formatMoney(price)}</span>
                    <div className="flex gap-1">
                      <button disabled={!canBuy} onClick={(e) => buyItem(e, good.id, price, 1)} className="bg-gradient-to-t from-yellow-700 to-[var(--gold)] hover:from-yellow-600 hover:to-yellow-400 text-black font-bold py-2 px-3 rounded-lg disabled:opacity-50 transition-all shadow-lg active:scale-95 border border-[var(--gold)]">
                        +1
                      </button>
                      <button disabled={!canBuy} onClick={(e) => buyItem(e, good.id, price, 'max')} className="bg-gradient-to-t from-yellow-800 to-yellow-600 hover:from-yellow-700 hover:to-yellow-500 text-black font-bold py-2 px-3 rounded-lg disabled:opacity-50 transition-all shadow-lg active:scale-95 border border-yellow-800">
                        Max
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Right: Player Inventory */}
        <div className="flex-[2] bg-black/70 border border-white/20 rounded-2xl p-6 overflow-y-auto backdrop-blur-md flex flex-col shadow-2xl">
          <div className="flex justify-between items-end mb-4 border-b border-white/10 pb-2">
            <h3 className="text-white text-lg font-bold uppercase tracking-wider">กระเป๋าของคุณ</h3>
            <span className="text-gray-300 font-bold text-sm"><Package size={14} className="inline mr-1"/> {currentInventoryCount}/{gameState.maxInventory}</span>
          </div>
          <div className="flex-1 flex flex-col gap-3">
            <AnimatePresence>
              {goodsData.map(good => {
                const amount = gameState.inventory[good.id];
                if (amount > 0) {
                  const price = gameState.marketPrices[good.id] || good.basePrice;
                  return (
                    <motion.div key={good.id} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, scale: 0.8 }} className="bg-black/40 p-3 rounded-xl border border-white/10 flex justify-between items-center group">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 shrink-0 rounded-md overflow-hidden border border-[var(--gold)]/30 relative shadow-[0_0_5px_rgba(244,208,63,0.2)]">
                          <Image src={good.icon} alt={good.name} layout="fill" objectFit="cover" />
                        </div>
                        <div>
                          <div className="font-bold text-gray-200">{good.name} <span className="bg-white/10 px-2 py-0.5 rounded text-xs ml-2 text-[var(--gold)]">x{amount}</span></div>
                          <div className="text-xs text-emerald-400 font-bold">รับซื้อ: {formatMoney(price)} G</div>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <button onClick={(e) => sellItem(e, good.id, price, 1)} className="bg-gray-800 hover:bg-gray-700 border border-gray-600 text-white px-3 py-2 rounded-lg font-bold transition-all shadow-md active:scale-95">-1</button>
                        <button onClick={(e) => sellItem(e, good.id, price, 'all')} className="bg-red-900 hover:bg-red-800 border border-red-700 text-white px-3 py-2 rounded-lg font-bold transition-all shadow-md active:scale-95">All</button>
                      </div>
                    </motion.div>
                  )
                }
                return null;
              })}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </motion.div>
  );

  const renderTavern = () => (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="flex-1 flex flex-col items-center justify-center p-8 relative">
      <div className="bg-black/80 border-4 border-[#5c3a21] rounded-2xl p-8 max-w-4xl w-full backdrop-blur-xl shadow-[0_0_50px_rgba(0,0,0,0.8)] relative overflow-hidden flex gap-8">
        
        <div className="flex-1 z-10">
          <button onClick={() => changeScene('hub')} className="flex items-center gap-2 text-[var(--gold)] hover:text-white transition-colors font-bold mb-6"><ChevronLeft /> ออกจากโรงเตี๊ยม</button>
          <h2 className="text-4xl font-bold text-white mb-6 flex items-center gap-4"><Beer size={40} className="text-[#e67e22]"/> โรงเตี๊ยมแห่ง {currentCity.name}</h2>
          
          <div className="bg-[#2c1e16] border border-[#5c3a21] rounded-xl p-6 mb-8 relative shadow-inner">
            <div className="absolute -top-3 left-6 bg-black px-2 text-[#e67e22] font-bold text-sm tracking-wider border border-[#5c3a21] rounded">ลุงบาร์เทนเดอร์พูดว่า...</div>
            {gameState.activeRumor ? (
              <p className="text-lg leading-relaxed font-medium text-gray-300 italic">"{gameState.activeRumor.msg}"</p>
            ) : (
              <p className="text-gray-400 italic">"ช่วงนี้ไม่มีข่าวอะไรน่าสนใจเลย ดื่มเบียร์ไปก่อนสิพวก"</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4 border-t border-[#5c3a21] pt-6">
            <div className="bg-black/40 border border-[#5c3a21] p-4 rounded-xl flex flex-col justify-between">
              <div>
                <strong className="block text-md font-bold text-white mb-1"><Shield size={16} className="inline text-[var(--gold)]"/> ทหารรับจ้าง</strong>
                <span className="text-sm text-gray-400 block mb-2">คุ้มกันจากการตรวจค้น 5 วันเดินทาง</span>
                {gameState.mercDays > 0 && <span className="text-xs text-emerald-400 font-bold">คุ้มกันอยู่ ({gameState.mercDays} วัน)</span>}
              </div>
              <button disabled={gameState.money < 500} onClick={() => { playSound('coin'); setGameState(p=>({...p, money: p.money-500, mercDays: p.mercDays+5})); addToast('จ้างทหารสำเร็จ!', 'success'); saveToCloud(); }} 
                className="mt-2 w-full bg-[#e67e22] hover:bg-[#d35400] text-white font-bold py-2 rounded-lg transition-colors disabled:opacity-50 shadow-md">
                จ่าย 500 G
              </button>
            </div>
            
            <div className="bg-black/40 border border-[#5c3a21] p-4 rounded-xl flex flex-col justify-between">
              <div>
                <strong className="block text-md font-bold text-white mb-1">🎲 ทอยเต๋าพนันโชค</strong>
                <span className="text-sm text-gray-400 block mb-2">เดิมพัน 100 G โอกาสชนะ 45% (ได้ x2)</span>
              </div>
              <button disabled={gameState.money < 100} onClick={() => {
                if (Math.random() > 0.55) {
                  playSound('coin');
                  setGameState(p=>({...p, money: p.money+100})); addToast('ทอยเต๋าชนะ! ได้รับ 100 G', 'success'); 
                } else {
                  setGameState(p=>({...p, money: p.money-100})); addToast('ทอยเต๋าแพ้! เสีย 100 G', 'danger');
                }
                saveToCloud(); 
              }} 
                className="mt-2 w-full bg-red-800 hover:bg-red-700 text-white font-bold py-2 rounded-lg transition-colors disabled:opacity-50 shadow-md">
                แทง 100 G
              </button>
            </div>
            
            <div className="bg-black/40 border border-[#5c3a21] p-4 rounded-xl col-span-2 flex items-center justify-between">
              <div>
                <strong className="block text-md font-bold text-white">🗣️ เลี้ยงเหล้าซื้อข่าวกรอง</strong>
                <span className="text-sm text-gray-400">รับประกันว่าจะได้ข่าวลือของจริงแน่นอน 100%</span>
              </div>
              <button disabled={gameState.money < 50} onClick={() => {
                playSound('coin');
                const r = rumorsData[Math.floor(Math.random() * rumorsData.length)];
                const rcCity = citiesData[Math.floor(Math.random() * citiesData.length)];
                const newRumor = { cityId: rcCity.id, goodId: r.goodId, multiplier: r.multiplier, msg: r.msg.replace('{city}', rcCity.name), type: r.type };
                setGameState(p=>({...p, money: p.money-50, activeRumor: newRumor}));
                addToast('บาร์เทนเดอร์กระซิบบอกข่าวคุณ...', 'success');
                saveToCloud(); 
              }} 
                className="bg-[var(--info)] hover:bg-blue-600 text-white font-bold py-2 px-6 rounded-lg transition-colors disabled:opacity-50 shadow-md">
                จ่าย 50 G
              </button>
            </div>
          </div>
        </div>

        <div className="w-[300px] h-[400px] relative rounded-xl overflow-hidden border-2 border-[#5c3a21] shadow-2xl">
          <Image src="/npc_tavernkeeper.jpg" alt="Tavernkeeper" layout="fill" objectFit="cover" />
        </div>
      </div>
    </motion.div>
  );

  const renderBank = () => (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="flex-1 flex flex-col items-center justify-center p-8 relative">
      <div className="bg-[#111827] border-4 border-[var(--gold)] rounded-2xl p-8 max-w-4xl w-full backdrop-blur-xl shadow-[0_0_50px_rgba(244,208,63,0.15)] relative overflow-hidden flex gap-8">
        
        <div className="w-[300px] h-[400px] relative rounded-xl overflow-hidden border-2 border-[var(--gold)] shadow-2xl">
          <Image src="/npc_banker.jpg" alt="Banker" layout="fill" objectFit="cover" />
        </div>

        <div className="flex-1 z-10">
          <button onClick={() => changeScene('hub')} className="flex items-center gap-2 text-[var(--gold)] hover:text-white transition-colors font-bold mb-6"><ChevronLeft /> ออกจากคลังฝากทรัพย์</button>
          <h2 className="text-4xl font-bold text-white mb-2 flex items-center gap-4"><Landmark size={40} className="text-[var(--gold)]"/> คลังฝากทรัพย์</h2>
          <p className="text-gray-400 font-bold mb-8 italic">"เราให้ดอกเบี้ยท่าน 2% ทุกครั้งที่ท่านออกเดินทางจากเมือง"</p>
          
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-black/60 border border-[var(--gold)]/50 rounded-xl p-4 shadow-inner">
              <div className="text-sm text-[var(--gold)] font-bold mb-1 uppercase tracking-widest">เงินฝาก (ดอกเบี้ย 2%)</div>
              <div className="text-3xl font-extrabold text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]">{formatMoney(gameState.bankDeposit)}</div>
            </div>
            <div className="bg-black/60 border border-red-500/50 rounded-xl p-4 shadow-inner">
              <div className="text-sm text-red-400 font-bold mb-1 uppercase tracking-widest">เงินกู้ยืม (ดอกเบี้ย 5%)</div>
              <div className="text-3xl font-extrabold text-red-500 drop-shadow-[0_0_10px_rgba(239,68,68,0.5)]">{formatMoney(gameState.debt)}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <button onClick={() => { if(gameState.money>=1000) { playSound('coin'); setGameState(p=>({...p, money: p.money-1000, bankDeposit: p.bankDeposit+1000})); saveToCloud(); addToast('ฝากเงินสำเร็จ', 'success')} }} className="py-3 bg-gradient-to-t from-emerald-800 to-emerald-600 hover:from-emerald-700 hover:to-emerald-500 text-white rounded-xl font-bold transition-all active:scale-95 shadow-lg border border-emerald-400">ฝาก 1,000 G</button>
            <button onClick={() => { if(gameState.bankDeposit>=1000) { playSound('coin'); setGameState(p=>({...p, money: p.money+1000, bankDeposit: p.bankDeposit-1000})); saveToCloud(); addToast('ถอนเงินสำเร็จ', 'info')} }} className="py-3 bg-transparent border-2 border-[var(--gold)] text-[var(--gold)] hover:bg-[var(--gold)]/20 rounded-xl font-bold transition-all active:scale-95">ถอน 1,000 G</button>
            
            <button onClick={() => { playSound('coin'); setGameState(p=>({...p, money: p.money+5000, debt: (p.debt||0)+5000})); saveToCloud(); addToast('กู้ยืมเงินสำเร็จ! ระวังดอกเบี้ยด้วย', 'danger')} } className="py-3 bg-red-900/50 hover:bg-red-800/80 border-2 border-red-500 text-white rounded-xl font-bold transition-all active:scale-95 shadow-lg">กู้ยืม 5,000 G</button>
            <button onClick={() => { if(gameState.debt>0 && gameState.money>0) { const amount = Math.min(gameState.debt, gameState.money); playSound('coin'); setGameState(p=>({...p, money: p.money-amount, debt: p.debt-amount})); saveToCloud(); addToast(`ใช้หนี้ไป ${amount} G`, 'success')} }} className="py-3 bg-gray-800 hover:bg-gray-700 border-2 border-gray-500 text-gray-300 rounded-xl font-bold transition-all active:scale-95">ชำระหนี้ทั้งหมด</button>
          </div>
        </div>
      </div>
    </motion.div>
  );

  const renderMap = () => (
    <motion.div initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 50 }} className="flex-1 flex flex-col items-center justify-center p-8 relative">
      <div className="bg-black/90 border-4 border-[#5c3a21] rounded-2xl p-8 max-w-5xl w-full backdrop-blur-xl shadow-[0_0_50px_rgba(0,0,0,0.8)] relative">
        <button onClick={() => changeScene('hub')} className="absolute top-8 left-8 flex items-center gap-2 text-[var(--gold)] hover:text-white transition-colors font-bold"><ChevronLeft /> ปิดแผนที่</button>
        
        <div className="text-center mb-10 mt-12">
          <h2 className="text-5xl font-extrabold text-[var(--gold)] tracking-widest uppercase mb-4 drop-shadow-[0_0_10px_var(--gold-glow)]">แผนที่โลก (World Map)</h2>
          <div className="inline-block bg-[#2c1e16] px-6 py-3 rounded-xl border-2 border-[#5c3a21] shadow-inner">
            <span className="text-gray-300 font-bold mr-2 text-lg">เสบียงที่มี (อาหาร):</span>
            <span className={`font-extrabold text-2xl ${gameState.inventory['food'] >= 1 ? 'text-emerald-400' : 'text-red-500'}`}>{gameState.inventory['food'] || 0} ชิ้น</span>
            <span className="text-gray-400 ml-2">(เดินทางใช้เสบียง 1 ชิ้นเสมอ)</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {citiesData.map(city => {
            const isCurrent = city.id === gameState.currentCityId;
            return (
              <button key={city.id} disabled={isCurrent} onClick={() => travelTo(city.id)}
                className={`relative overflow-hidden rounded-xl border-2 p-6 text-left transition-all group ${isCurrent ? 'bg-[var(--gold)]/10 border-[var(--gold)] cursor-default' : 'bg-black/60 border-white/10 hover:border-[var(--gold)] hover:shadow-[0_0_20px_rgba(244,208,63,0.3)] active:scale-95'}`}>
                {isCurrent && <div className="absolute top-0 right-0 bg-[var(--gold)] text-black font-bold text-xs uppercase px-3 py-1 rounded-bl-lg">อยู่ที่นี่</div>}
                
                <h3 className={`text-2xl font-bold mb-2 ${isCurrent ? 'text-[var(--gold)]' : 'text-white group-hover:text-[var(--gold)] transition-colors'}`}>{city.name}</h3>
                <p className="text-sm text-gray-400 mb-6 italic min-h-[40px]">{city.description}</p>
                
                {!isCurrent && (
                  <div className="flex items-center justify-between mt-auto">
                    <span className="text-xs text-gray-500 font-bold uppercase tracking-wider">ระยะทาง: 1 วัน</span>
                    <span className="bg-[#e67e22] text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 shadow-lg"><Tent size={16}/> เดินทาง</span>
                  </div>
                )}
              </button>
            )
          })}
        </div>
      </div>
    </motion.div>
  );

  const renderLeaderboard = () => (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="flex-1 flex flex-col items-center justify-center p-8 relative">
      <div className="bg-black/90 border-4 border-orange-500/50 rounded-2xl p-8 max-w-3xl w-full backdrop-blur-xl shadow-[0_0_50px_rgba(251,146,60,0.2)] relative max-h-[80vh] flex flex-col">
        <button onClick={() => changeScene('hub')} className="absolute top-6 left-6 flex items-center gap-2 text-orange-400 hover:text-white transition-colors font-bold"><ChevronLeft /> กลับเข้าเมือง</button>
        
        <div className="text-center mb-8 mt-6">
          <Trophy size={60} className="text-orange-400 mx-auto mb-4 drop-shadow-[0_0_20px_rgba(251,146,60,0.8)]"/>
          <h2 className="text-4xl font-extrabold text-white tracking-widest uppercase">กระดานผู้นำ (Top 10)</h2>
          <p className="text-gray-400">อภิมหาเศรษฐีที่มั่งคั่งที่สุดในอาณาจักร</p>
        </div>

        <div className="flex-1 overflow-y-auto pr-2 flex flex-col gap-3">
          {leaderboard.length === 0 ? (
            <div className="text-center text-gray-500 font-bold p-10">กำลังรวบรวมข้อมูล...</div>
          ) : (
            leaderboard.map((lb, idx) => (
              <div key={idx} className={`flex justify-between items-center p-4 rounded-xl border ${idx === 0 ? 'bg-orange-900/40 border-orange-500 shadow-[0_0_15px_rgba(251,146,60,0.3)]' : idx === 1 ? 'bg-gray-800/60 border-gray-400' : idx === 2 ? 'bg-yellow-900/40 border-yellow-700' : 'bg-black/50 border-white/10'}`}>
                <div className="flex items-center gap-4">
                  <div className={`text-2xl font-black w-8 text-center ${idx === 0 ? 'text-orange-400' : idx === 1 ? 'text-gray-300' : idx === 2 ? 'text-yellow-600' : 'text-gray-500'}`}>#{idx + 1}</div>
                  <div className="flex flex-col">
                    <span className="font-bold text-lg text-white">{lb.email ? lb.email.split('@')[0] : 'Unknown'} {lb.hasWon && <Crown size={14} className="inline text-[var(--gold)]" title="Nobility" />}</span>
                    <span className="text-xs text-gray-400">LV. {lb.level || 1}</span>
                  </div>
                </div>
                <div className="text-right flex flex-col">
                  <span className="font-extrabold text-xl text-[var(--gold)]">{formatMoney(lb.money + lb.bankDeposit)} G</span>
                  <span className="text-xs text-gray-500 uppercase tracking-wider">Total Wealth</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </motion.div>
  );

  const renderTraveling = () => (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 flex flex-col items-center justify-center relative bg-black z-50">
      <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1518599904199-0ca897819ddb?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80')] bg-cover bg-center opacity-30 animate-pulse"></div>
      <div className="relative z-10 flex flex-col items-center gap-8">
        <Compass size={80} className="text-[var(--gold)] animate-spin-slow drop-shadow-[0_0_20px_var(--gold)]" />
        <h2 className="text-4xl font-black text-white tracking-widest drop-shadow-2xl">กำลังเดินทาง...</h2>
        <p className="text-gray-300 font-bold text-xl italic">"หนทางยาวไกล แต่กำไรรออยู่เบื้องหน้า"</p>
        <div className="w-64 h-2 bg-gray-800 rounded-full overflow-hidden mt-4">
          <motion.div initial={{ width: 0 }} animate={{ width: '100%' }} transition={{ duration: 2, ease: "linear" }} className="h-full bg-[var(--gold)]"></motion.div>
        </div>
      </div>
    </motion.div>
  );

  const renderWorkshop = () => (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="flex-1 flex flex-col items-center justify-center p-8 relative">
      <div className="bg-black/90 border-4 border-gray-500/50 rounded-2xl p-8 max-w-4xl w-full backdrop-blur-xl shadow-[0_0_50px_rgba(107,114,128,0.2)] relative flex flex-col">
        <button onClick={() => changeScene('hub')} className="absolute top-6 left-6 flex items-center gap-2 text-gray-400 hover:text-white transition-colors font-bold"><ChevronLeft /> กลับเข้าเมือง</button>
        
        <div className="text-center mb-8 mt-6">
          <Hammer size={60} className="text-gray-300 mx-auto mb-4 drop-shadow-[0_0_20px_rgba(209,213,219,0.5)]"/>
          <h2 className="text-4xl font-extrabold text-white tracking-widest uppercase">ร้านช่างตีเหล็ก</h2>
          <p className="text-gray-400">อัปเกรดพาหนะของคุณเพื่อบรรทุกสินค้าได้มากขึ้น!</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {upgradesData.map(upg => {
            const isOwned = gameState.maxInventory >= upg.capacity;
            const canBuy = gameState.money >= upg.price && !isOwned;
            return (
              <div key={upg.id} className={`p-4 rounded-xl border ${isOwned ? 'bg-emerald-900/40 border-emerald-500' : 'bg-black/60 border-gray-600 hover:border-gray-400'} transition-all flex flex-col justify-between`}>
                <div>
                  <h3 className="text-2xl font-bold text-white mb-2">{upg.name}</h3>
                  <p className="text-gray-400 mb-4">ขยายช่องเก็บของเป็น <span className="text-white font-bold">{upg.capacity}</span> ชิ้น</p>
                </div>
                <div className="flex items-center justify-between mt-auto">
                  <span className="text-xl font-extrabold text-[var(--gold)]">{formatMoney(upg.price)} G</span>
                  <button 
                    disabled={!canBuy}
                    onClick={() => {
                      playSound('coin');
                      setGameState(prev => ({ ...prev, money: prev.money - upg.price, maxInventory: upg.capacity }));
                      addToast('อัปเกรดเกวียนสำเร็จ!', 'success');
                      saveToCloud();
                    }}
                    className={`font-bold py-2 px-6 rounded-lg transition-all ${isOwned ? 'bg-emerald-600 text-white cursor-default' : canBuy ? 'bg-gray-200 text-black hover:bg-white active:scale-95' : 'bg-gray-800 text-gray-500'}`}>
                    {isOwned ? 'ครอบครองแล้ว' : 'อัปเกรด'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </motion.div>
  );

  const renderCastle = () => (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="flex-1 flex flex-col items-center justify-center p-8 relative">
      <div className="bg-black/90 border-4 border-pink-500/50 rounded-2xl p-8 max-w-3xl w-full backdrop-blur-xl shadow-[0_0_50px_rgba(244,114,182,0.3)] relative flex flex-col items-center text-center">
        <button onClick={() => changeScene('hub')} className="absolute top-6 left-6 flex items-center gap-2 text-pink-400 hover:text-white transition-colors font-bold"><ChevronLeft /> กลับเข้าเมือง</button>
        
        <Crown size={80} className="text-pink-400 mb-6 drop-shadow-[0_0_30px_rgba(244,114,182,0.8)]"/>
        <h2 className="text-5xl font-extrabold text-white tracking-widest uppercase mb-4">ปราสาทราชา</h2>
        
        {gameState.hasWon ? (
          <div className="bg-pink-900/40 border border-pink-500 p-8 rounded-2xl mt-4">
            <h3 className="text-3xl font-bold text-white mb-4">ท่านคือขุนนางผู้ยิ่งใหญ่!</h3>
            <p className="text-lg text-gray-300">ท่านได้ซื้อคฤหาสน์และได้รับบรรดาศักดิ์ขุนนางแล้ว ท่านคือตำนานแห่งโลกการค้าอย่างแท้จริง!</p>
          </div>
        ) : (
          <>
            <p className="text-xl text-gray-300 mb-8 italic">"หากเจ้ามีความมั่งคั่งเพียงพอ องค์ราชายินดีมอบบรรดาศักดิ์ขุนนางและคฤหาสน์สุดหรูให้แก่เจ้า"</p>
            
            <div className="bg-black/60 border border-pink-500/50 p-6 rounded-xl mb-8 w-full">
              <h3 className="text-2xl font-bold text-white mb-2">บรรดาศักดิ์ขุนนาง (Nobility Title)</h3>
              <p className="text-gray-400 mb-4">เป้าหมายสูงสุดของพ่อค้าทุกคน จบชีวิตพเนจรและเสวยสุขในคฤหาสน์</p>
              <div className="text-5xl font-black text-[var(--gold)] drop-shadow-[0_0_15px_var(--gold-glow)] mb-6">1,000,000 G</div>
              
              <button 
                disabled={gameState.money < 1000000}
                onClick={() => {
                  playSound('coin');
                  setGameState(prev => ({ ...prev, money: prev.money - 1000000, hasWon: true }));
                  addToast('ยินดีด้วย! คุณชนะเกมนี้แล้ว!', 'success');
                  saveToCloud();
                }}
                className={`w-full py-4 rounded-xl text-2xl font-black transition-all shadow-xl border ${gameState.money >= 1000000 ? 'bg-gradient-to-r from-pink-600 to-purple-600 text-white hover:from-pink-500 hover:to-purple-500 border-pink-300 active:scale-95' : 'bg-gray-800 text-gray-500 border-gray-700'}`}>
                ซื้อตำแหน่งขุนนาง
              </button>
            </div>
          </>
        )}
      </div>
    </motion.div>
  );

  const renderBlackMarket = () => (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="flex-1 flex flex-col items-center justify-center p-8 relative">
      <div className="bg-black/95 border-4 border-purple-900/50 rounded-2xl p-8 max-w-4xl w-full backdrop-blur-xl shadow-[0_0_50px_rgba(88,28,135,0.5)] relative flex flex-col max-h-[80vh]">
        <button onClick={() => changeScene('hub')} className="absolute top-6 left-6 flex items-center gap-2 text-purple-400 hover:text-white transition-colors font-bold"><ChevronLeft /> ออกจากตลาดมืด</button>
        
        <div className="text-center mb-8 mt-6">
          <Skull size={60} className="text-purple-500 mx-auto mb-4 drop-shadow-[0_0_20px_rgba(168,85,247,0.8)] animate-pulse"/>
          <h2 className="text-4xl font-extrabold text-red-500 tracking-widest uppercase drop-shadow-[0_0_10px_rgba(239,68,68,0.8)]">ตลาดมืด (Black Market)</h2>
          <p className="text-gray-400 mt-2">รับซื้อของเถื่อนในราคาแพงหูฉี่! แต่ถ้าพลาดโดนจับตอนออกมา... ตัวใครตัวมัน!</p>
        </div>

        <div className="flex-1 overflow-y-auto pr-2 grid grid-cols-1 md:grid-cols-2 gap-4">
          {goodsData.filter(g => g.type === 'illegal').map(good => {
            const price = (gameState.marketPrices[good.id] || good.basePrice) * 3;
            const amount = gameState.inventory[good.id] || 0;
            return (
              <motion.div key={good.id} className="bg-black/80 border border-purple-800 rounded-xl p-4 flex flex-col justify-between shadow-[0_4px_20px_rgba(88,28,135,0.3)]">
                <div className="flex gap-4">
                  <div className="relative w-20 h-20 rounded-lg overflow-hidden border-2 border-purple-500/50">
                    {good.image ? <Image src={good.image} alt={good.name} fill className="object-cover" /> : <div className="w-full h-full bg-gray-800 flex items-center justify-center text-3xl">{good.icon}</div>}
                  </div>
                  <div>
                    <div className="font-bold text-gray-200">{good.name} <span className="bg-white/10 px-2 py-0.5 rounded text-xs ml-2 text-purple-400">x{amount}</span></div>
                    <div className="text-xs text-red-400 font-bold mt-1">รับซื้อ: {formatMoney(price)} G</div>
                  </div>
                </div>
                <div className="flex gap-1 mt-4">
                  <button onClick={(e) => sellItem(e, good.id, price, 1)} className="bg-purple-900 hover:bg-purple-800 border border-purple-700 text-white px-3 py-2 rounded-lg font-bold transition-all shadow-md active:scale-95 flex-1">-1</button>
                  <button onClick={(e) => sellItem(e, good.id, price, 'all')} className="bg-red-900 hover:bg-red-800 border border-red-700 text-white px-3 py-2 rounded-lg font-bold transition-all shadow-md active:scale-95 flex-1">ขายทั้งหมด</button>
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>
    </motion.div>
  );

  // -------------------------------------------------------------
  // RENDER MAIN
  // -------------------------------------------------------------

  return (
    <div className="w-full h-screen relative text-white flex flex-col overflow-hidden">
      {/* Weather Particles */}
      <WeatherParticles cityId={gameState.currentCityId} />

      {/* Dynamic Backgrounds */}
      <AnimatePresence mode="wait">
        <motion.div key={currentCity.bg} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.5 }}
          style={{ backgroundImage: `url(${currentCity.bg})` }} className="absolute inset-0 bg-cover bg-center -z-20"></motion.div>
      </AnimatePresence>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,0,0,0.5)_0%,rgba(0,0,0,0.95)_100%)] -z-10 backdrop-blur-[4px]"></div>

      {/* Floating Texts */}
      <div className="fixed inset-0 pointer-events-none z-[9998]">
        {floatingTexts.map(ft => (
          <div key={ft.id} className="absolute font-bold text-3xl drop-shadow-[0_2px_5px_rgba(0,0,0,1)] animate-floatUp" style={{ left: ft.x, top: ft.y, color: ft.color }}>
            {ft.text}
          </div>
        ))}
      </div>

      {/* Toasts */}
      <div className="fixed top-5 right-5 z-[9999] flex flex-col gap-3">
        <AnimatePresence>
          {toasts.map(toast => (
            <motion.div key={toast.id} initial={{ x: 100, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 100, opacity: 0 }}
              className={`bg-black/90 border-l-4 px-6 py-4 font-bold shadow-2xl backdrop-blur-md rounded-r-lg ${toast.type === 'danger' ? 'border-red-500 text-red-100' : toast.type === 'success' ? 'border-emerald-500 text-green-100' : 'border-blue-500 text-blue-100'}`}>
              {toast.msg}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Persistent Top Bar (RPG Style HUD) */}
      <header className="w-full bg-black/80 border-b border-[var(--gold)]/30 backdrop-blur-md px-8 py-3 flex justify-between items-center z-50 shadow-[0_5px_20px_rgba(0,0,0,0.8)]">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-3">
            <div className="text-3xl bg-black/80 rounded-full w-14 h-14 flex items-center justify-center border-2 border-[var(--gold)] shadow-[0_0_15px_rgba(244,208,63,0.3)]">🧙‍♂️</div>
            <div>
              <div className="text-[var(--gold)] font-bold text-sm uppercase tracking-wider">{currentTitle}</div>
              <div className="text-white font-black text-xl">Level {gameState.level}</div>
              <div className="text-xs text-emerald-400 font-bold max-w-[200px] truncate">{currentPerkDesc}</div>
            </div>
          </div>
          <div className="w-32 h-3 bg-black/80 rounded-full overflow-hidden border border-white/20 ml-2 shadow-inner">
            <motion.div className="h-full bg-gradient-to-r from-yellow-600 to-[var(--gold)] shadow-[0_0_10px_var(--gold)]" initial={{ width: 0 }} animate={{ width: `${xpPercent}%` }}></motion.div>
          </div>
        </div>

        <div className="flex gap-12 bg-white/5 px-8 py-2 rounded-2xl border border-white/10">
          <div className="flex flex-col items-center">
            <span className="text-[10px] text-gray-400 uppercase font-bold tracking-widest mb-1">ทองคำ (Gold)</span>
            <span className="text-2xl font-black text-[var(--gold)] drop-shadow-[0_0_10px_var(--gold-glow)]">{formatMoney(gameState.money)}</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-[10px] text-gray-400 uppercase font-bold tracking-widest mb-1">กระเป๋า (Inv)</span>
            <span className="text-2xl font-bold text-white"><span className={`${currentInventoryCount >= gameState.maxInventory ? 'text-red-400' : 'text-gray-300'}`}>{currentInventoryCount}</span> / {gameState.maxInventory}</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-[10px] text-gray-400 uppercase font-bold tracking-widest mb-1">เวลา (Day)</span>
            <span className="text-2xl font-bold text-white">{gameState.day}</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button onClick={() => setIsMuted(!isMuted)} className="p-2 bg-black/50 text-gray-300 border border-gray-600 hover:bg-white/10 transition-colors rounded-full" title="เปิด/ปิดเสียงดนตรี">
            {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} className="text-emerald-400"/>}
          </button>
          <div className="flex items-center gap-2 bg-black/80 px-4 py-2 rounded-full border border-[var(--gold)]/30">
            <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
            <span className="text-sm text-gray-200 font-bold">{session.user.email}</span>
          </div>
          <button onClick={onLogout} className="p-3 bg-red-900/50 text-red-400 border border-red-500/50 hover:bg-red-500 hover:text-white transition-colors rounded-xl font-bold" title="ออกจากระบบ"><LogOut size={20}/></button>
        </div>
      </header>

      {/* Main Scene Area */}
      <AnimatePresence mode="wait">
        {currentScene === 'hub' && <motion.div key="hub" className="flex-1 flex w-full h-full"><>{renderHub()}</></motion.div>}
        {currentScene === 'market' && <motion.div key="market" className="flex-1 flex w-full h-full"><>{renderMarket()}</></motion.div>}
        {currentScene === 'tavern' && <motion.div key="tavern" className="flex-1 flex w-full h-full"><>{renderTavern()}</></motion.div>}
        {currentScene === 'bank' && <motion.div key="bank" className="flex-1 flex w-full h-full"><>{renderBank()}</></motion.div>}
        {currentScene === 'map' && <motion.div key="map" className="flex-1 flex w-full h-full"><>{renderMap()}</></motion.div>}
        {currentScene === 'leaderboard' && <motion.div key="leaderboard" className="flex-1 flex w-full h-full"><>{renderLeaderboard()}</></motion.div>}
        {currentScene === 'traveling' && <motion.div key="traveling" className="flex-1 flex w-full h-full"><>{renderTraveling()}</></motion.div>}
        {currentScene === 'workshop' && <motion.div key="workshop" className="flex-1 flex w-full h-full"><>{renderWorkshop()}</></motion.div>}
        {currentScene === 'castle' && <motion.div key="castle" className="flex-1 flex w-full h-full"><>{renderCastle()}</></motion.div>}
        {currentScene === 'blackmarket' && <motion.div key="blackmarket" className="flex-1 flex w-full h-full"><>{renderBlackMarket()}</></motion.div>}
      </AnimatePresence>

      <audio ref={audioRef} src={BGM_URL} loop className="hidden" />

      {/* Global News Ticker */}
      <div className="w-full bg-black/95 border-t border-[var(--gold)]/50 relative h-8 flex items-center overflow-hidden z-50">
        <div className="absolute whitespace-nowrap animate-[marquee_20s_linear_infinite] text-[var(--gold)] font-bold text-sm tracking-widest flex gap-20 w-[200%]">
          <span>{gameState.activeRumor ? `ข่าวลือล่าสุด: ${gameState.activeRumor.msg}` : 'ความสงบสุขปกคลุมทั่วอาณาจักร...'}</span>
          <span>เศรษฐกิจผันผวน! วางแผนการค้าของคุณให้ดี!</span>
          <span>ฝากเงินไว้กับคลังฝากทรัพย์ รับดอกเบี้ย 2% ทุกครั้งที่ออกเดินทาง!</span>
          <span>ระวังโจรดักปล้นระหว่างทาง! จ้างทหารคุ้มกันที่โรงเตี๊ยมเพื่อความปลอดภัย</span>
        </div>
      </div>

      {/* Event Modal (Overhauled UI) */}
      <AnimatePresence>
        {eventModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/90 backdrop-blur-sm z-[10000] flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.9, y: 50 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 50 }} className="bg-[#1a1a1a] border-2 border-[var(--gold)] rounded-2xl max-w-2xl w-full overflow-hidden shadow-[0_0_100px_rgba(244,208,63,0.3)]">
              <div className="h-48 bg-[url('https://images.unsplash.com/photo-1599839619722-39751411ea63?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80')] bg-cover bg-center relative">
                <div className="absolute inset-0 bg-gradient-to-t from-[#1a1a1a] to-transparent"></div>
              </div>
              <div className="p-8 relative z-10 -mt-16">
                <div className="bg-red-600 text-white text-xs font-black tracking-widest uppercase px-3 py-1 rounded-full inline-block mb-4 border border-red-400">เหตุการณ์ระหว่างทาง!</div>
                <h3 className="text-3xl font-black text-white mb-4 drop-shadow-md">{eventModal.title}</h3>
                <p className="text-gray-300 text-lg mb-8 leading-relaxed">{eventModal.desc}</p>
                <div className="flex flex-col gap-3">
                  {eventModal.choices.map((choice, idx) => (
                    <button key={idx} onClick={() => handleEventChoice(choice)} className="bg-black/50 border border-gray-600 hover:border-[var(--gold)] hover:bg-[var(--gold)]/10 text-white px-6 py-4 rounded-xl text-left font-bold transition-all flex items-center justify-between group">
                      <span>{choice.text}</span>
                      <ChevronLeft className="rotate-180 opacity-0 group-hover:opacity-100 transition-opacity text-[var(--gold)]" />
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
