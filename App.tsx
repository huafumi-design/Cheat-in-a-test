import React, { useState, useEffect, useRef, useCallback } from 'react';
import Webcam from './components/Webcam';
import CheatInterface from './components/CheatInterface';
import { GameState, TeacherState, CheatAction, PlayerStats } from './types';
import { GAME_DURATION, TEACHER_IDLE_MIN, TEACHER_IDLE_MAX, TEACHER_WARNING_DURATION, TEACHER_SCAN_DURATION, SCORE_PER_TICK_SHEET, SCORE_PER_TICK_NEIGHBOR } from './constants';
import { soundService } from './services/soundService';

const App: React.FC = () => {
  // Game State
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [teacherState, setTeacherState] = useState<TeacherState>(TeacherState.IDLE);
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION);
  const [currentCheatAction, setCurrentCheatAction] = useState<CheatAction>(CheatAction.NONE);
  
  // Stats
  const [stats, setStats] = useState<PlayerStats>({ score: 0, cheatCount: 0, suspicion: 0 });
  
  // Refs for timers and intervals to avoid closure staleness
  const teacherTimerRef = useRef<number | null>(null);
  const gameLoopRef = useRef<number | null>(null);
  const teacherStateRef = useRef<TeacherState>(TeacherState.IDLE);
  
  // --- Game Control ---

  const startGame = () => {
    soundService.init();
    setGameState(GameState.PLAYING);
    setStats({ score: 0, cheatCount: 0, suspicion: 0 });
    setTimeLeft(GAME_DURATION);
    teacherStateRef.current = TeacherState.IDLE;
    setTeacherState(TeacherState.IDLE);
    scheduleTeacher();
    soundService.playSuccess();
  };

  const endGame = (caught: boolean) => {
    setGameState(caught ? GameState.GAME_OVER : GameState.VICTORY);
    if (teacherTimerRef.current) clearTimeout(teacherTimerRef.current);
    if (gameLoopRef.current) clearInterval(gameLoopRef.current);
    if (caught) soundService.playBusted();
    else soundService.playSuccess();
  };

  // --- Teacher Logic ---

  const scheduleTeacher = useCallback(() => {
    if (gameState !== GameState.PLAYING) return;
    if (teacherTimerRef.current) clearTimeout(teacherTimerRef.current);

    const nextInterval = Math.random() * (TEACHER_IDLE_MAX - TEACHER_IDLE_MIN) + TEACHER_IDLE_MIN;

    teacherTimerRef.current = window.setTimeout(() => {
      setTeacherState(TeacherState.WARNING);
      teacherStateRef.current = TeacherState.WARNING;
      soundService.playAlert();

      // Transition to SCANNING
      teacherTimerRef.current = window.setTimeout(() => {
        setTeacherState(TeacherState.SCANNING);
        teacherStateRef.current = TeacherState.SCANNING;
        
        // Back to IDLE
        teacherTimerRef.current = window.setTimeout(() => {
          setTeacherState(TeacherState.COOLDOWN); // Brief cooldown
          setTimeout(() => {
             setTeacherState(TeacherState.IDLE);
             teacherStateRef.current = TeacherState.IDLE;
             scheduleTeacher();
          }, 1000);
        }, TEACHER_SCAN_DURATION);

      }, TEACHER_WARNING_DURATION);
    }, nextInterval);
  }, [gameState]);

  // --- Main Loop (Timer & Scoring) ---

  useEffect(() => {
    if (gameState === GameState.PLAYING) {
      gameLoopRef.current = window.setInterval(() => {
        // Update Timer
        setTimeLeft((prev) => {
          if (prev <= 0) {
            endGame(false);
            return 0;
          }
          return prev - 1;
        });

        // Check for Game Over (Caught by teacher)
        if (teacherStateRef.current === TeacherState.SCANNING && currentCheatAction !== CheatAction.NONE) {
          endGame(true);
        }

        // Scoring
        if (currentCheatAction !== CheatAction.NONE) {
          setStats((prev) => ({
            ...prev,
            score: prev.score + (currentCheatAction === CheatAction.CHEAT_SHEET ? SCORE_PER_TICK_SHEET : SCORE_PER_TICK_NEIGHBOR),
            suspicion: Math.min(100, prev.suspicion + 0.5) // Suspicion rises if you cheat too long
          }));
        } else {
          setStats((prev) => ({
             ...prev,
             suspicion: Math.max(0, prev.suspicion - 0.2) // Cool down
          }));
        }

      }, 100); // 10 ticks per second
    }

    return () => {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
      if (teacherTimerRef.current) clearTimeout(teacherTimerRef.current);
    };
  }, [gameState, currentCheatAction]);

  // --- Cheat Handler from Vision Service ---
  
  const handleCheatAction = useCallback((data: { result: any, action: CheatAction }) => {
    setCurrentCheatAction(data.action);
    // If cheating starts, play a subtle sound? Maybe distracting.
  }, []);


  // --- Render Helpers ---

  const getBorderColor = () => {
    if (teacherState === TeacherState.SCANNING) {
      if (currentCheatAction !== CheatAction.NONE) return 'border-red-600 animate-pulse'; // Caught!
      return 'border-red-500'; 
    }
    if (teacherState === TeacherState.WARNING) return 'border-yellow-400';
    if (currentCheatAction !== CheatAction.NONE) return 'border-blue-400';
    return 'border-green-800'; // Safe
  };

  return (
    <div className={`w-full h-screen bg-neutral-900 overflow-hidden relative ${currentCheatAction !== CheatAction.NONE && teacherState === TeacherState.SCANNING ? 'shake' : ''}`}>
      
      {/* --- Main Game View (The Desk) --- */}
      <div className={`absolute inset-0 bg-[url('https://picsum.photos/1920/1080?grayscale&blur=2')] bg-cover bg-center transition-all duration-300`}>
         {/* Vignette for Teacher State */}
         <div className={`absolute inset-0 pointer-events-none transition-opacity duration-500
            ${teacherState === TeacherState.SCANNING ? 'bg-red-900/40 scan-active' : ''}
            ${teacherState === TeacherState.WARNING ? 'bg-yellow-900/20' : ''}
         `}>
            <div className="scan-line"></div>
         </div>
      </div>

      {/* --- Exam Paper (Center) --- */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3/5 h-4/5 bg-white shadow-2xl rounded p-12 overflow-y-auto transform perspective-1000 rotate-x-10">
        <div className="border-b-2 border-black mb-8 pb-4 flex justify-between items-end">
           <div>
             <h1 className="text-3xl font-serif font-bold">2024年高等数学期末考试</h1>
             <p className="text-gray-600 mt-2">考试时间：120分钟  满分：100分</p>
           </div>
           <div className="text-xl font-mono border-2 border-black p-2 rounded">
             得分: {Math.floor(stats.score)}
           </div>
        </div>
        
        <div className="space-y-8 font-serif text-lg leading-relaxed select-none">
           <div className="p-4 hover:bg-gray-50 rounded cursor-pointer transition">
             <p className="font-bold">1. 若函数 f(x) 在 x=0 处连续，则...</p>
             <ul className="ml-6 mt-2 space-y-2 list-[upper-alpha]">
                <li>f(0) 必须存在</li>
                <li>limit x->0 f(x) 必须存在</li>
                <li>A 和 B 都对</li>
                <li>以上都不对</li>
             </ul>
           </div>
           <div className="p-4 hover:bg-gray-50 rounded cursor-pointer transition">
             <p className="font-bold">2. 计算不定积分 ∫ x * e^x dx</p>
             <div className="h-32 border-b border-gray-300 border-dashed mt-4"></div>
           </div>
           <div className="p-4 hover:bg-gray-50 rounded cursor-pointer transition">
             <p className="font-bold">3. 已知向量 a=(1,2), b=(-2,3)...</p>
             <div className="h-32 border-b border-gray-300 border-dashed mt-4"></div>
           </div>
        </div>
      </div>

      {/* --- Cheat Overlays --- */}
      <CheatInterface 
        showCheatSheet={currentCheatAction === CheatAction.CHEAT_SHEET} 
        showNeighbor={currentCheatAction === CheatAction.NEIGHBOR} 
      />

      {/* --- HUD Layer --- */}
      
      {/* 1. Timer */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-gray-800 text-white px-6 py-2 rounded-full font-mono text-xl shadow-lg border border-gray-600">
        {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, '0')}
      </div>

      {/* 2. Teacher Indicator (The Horus Eye) */}
      <div className={`absolute top-20 left-1/2 -translate-x-1/2 transition-all duration-300 ${teacherState !== TeacherState.IDLE ? 'opacity-100 scale-100' : 'opacity-0 scale-50'}`}>
         <div className={`p-4 rounded-full ${teacherState === TeacherState.SCANNING ? 'bg-red-600' : 'bg-yellow-500'} shadow-[0_0_30px_rgba(255,0,0,0.6)]`}>
            <i className={`fas fa-eye text-4xl text-white ${teacherState === TeacherState.SCANNING ? 'animate-pulse' : ''}`}></i>
         </div>
         {teacherState === TeacherState.SCANNING && (
             <div className="mt-2 text-center text-red-500 font-bold bg-black/80 px-2 rounded uppercase tracking-widest animate-bounce">
                正在监视
             </div>
         )}
      </div>

      {/* 3. Webcam Feed (Bottom Right) */}
      <div className={`absolute bottom-4 right-4 w-64 h-48 border-4 transition-colors duration-300 ${getBorderColor()} rounded-lg bg-black z-40`}>
         <Webcam gameState={gameState} onCheatAction={handleCheatAction} />
         
         {/* Status Text on Camera */}
         <div className="absolute top-0 left-0 w-full bg-black/60 text-white text-[10px] p-1 flex justify-between">
            <span>姿态识别: 
               {currentCheatAction === CheatAction.CHEAT_SHEET ? <span className="text-yellow-400"> 看小抄</span> : 
                currentCheatAction === CheatAction.NEIGHBOR ? <span className="text-blue-400"> 看邻座</span> : 
                <span className="text-green-400"> 正常</span>}
            </span>
            <i className="fas fa-video text-red-500 animate-pulse"></i>
         </div>
      </div>

      {/* 4. Controls/Hints */}
      {gameState === GameState.PLAYING && (
         <div className="absolute bottom-4 left-4 text-white/50 text-sm font-mono space-y-1">
            <p><i className="fas fa-arrow-down mr-2"></i>低头 + 左手张开 = 看小抄</p>
            <p><i className="fas fa-arrow-right mr-2"></i>向右转头 = 看邻座答案</p>
            <p className="text-yellow-500"><i className="fas fa-exclamation-triangle mr-2"></i>老师监视时保持正坐！</p>
         </div>
      )}


      {/* --- Menu / Game Over Screens --- */}
      
      {gameState === GameState.MENU && (
        <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-50 text-white">
           <h1 className="text-6xl font-black mb-8 text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-yellow-500">
             考试作弊模拟器
           </h1>
           <p className="text-xl mb-12 text-gray-400 max-w-lg text-center">
             利用你的肢体语言在严厉的监考老师眼皮底下完成试卷。但要小心，一旦被发现，后果不堪设想。
           </p>
           <button 
             onClick={startGame}
             className="px-12 py-4 bg-red-600 hover:bg-red-700 text-white rounded font-bold text-2xl transition-transform hover:scale-105 shadow-[0_0_20px_rgba(220,38,38,0.5)]"
           >
             开始考试
           </button>
           <div className="mt-8 text-sm text-gray-500">
             * 需要摄像头权限以进行姿态识别
           </div>
        </div>
      )}

      {gameState === GameState.GAME_OVER && (
        <div className="absolute inset-0 bg-red-900/90 flex flex-col items-center justify-center z-50 text-white animate-in fade-in duration-300">
           <i className="fas fa-skull-crossbones text-9xl mb-8 animate-bounce"></i>
           <h1 className="text-7xl font-black mb-4">被抓现行!</h1>
           <p className="text-2xl mb-4 font-serif">"不知道遵守考场纪律吗？明天把你家长叫过来！"</p>
           <p className="text-xl mb-12 text-yellow-300">最终得分: {Math.floor(stats.score)}</p>
           <button 
             onClick={startGame}
             className="px-8 py-3 bg-white text-red-900 rounded font-bold text-xl hover:bg-gray-200 transition"
           >
             再来一次
           </button>
        </div>
      )}

      {gameState === GameState.VICTORY && (
        <div className="absolute inset-0 bg-green-900/90 flex flex-col items-center justify-center z-50 text-white">
           <i className="fas fa-graduation-cap text-9xl mb-8 text-yellow-400"></i>
           <h1 className="text-6xl font-bold mb-4">考试结束</h1>
           <p className="text-2xl mb-8">你凭借惊人的心理素质完成了考试。</p>
           <div className="bg-black/30 p-8 rounded-xl text-center mb-8 backdrop-blur">
              <p className="text-gray-300 text-sm uppercase">Final Score</p>
              <p className="text-6xl font-mono font-bold text-yellow-400">{Math.floor(stats.score)}</p>
           </div>
           <button 
             onClick={startGame}
             className="px-8 py-3 bg-green-600 text-white rounded font-bold text-xl hover:bg-green-500 transition"
           >
             再次挑战
           </button>
        </div>
      )}

    </div>
  );
};

export default App;