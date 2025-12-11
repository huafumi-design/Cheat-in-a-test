import React from 'react';

interface CheatInterfaceProps {
  showCheatSheet: boolean;
  showNeighbor: boolean;
}

const CheatInterface: React.FC<CheatInterfaceProps> = ({ showCheatSheet, showNeighbor }) => {
  return (
    <>
      {/* Neighbor View */}
      <div 
        className={`fixed top-0 right-0 h-full w-1/3 bg-white border-l-4 border-gray-300 shadow-2xl transition-transform duration-300 ease-out transform ${showNeighbor ? 'translate-x-0' : 'translate-x-full'} z-20`}
      >
        <div className="p-8 h-full overflow-hidden flex flex-col font-handwriting bg-yellow-50">
          <h2 className="text-xl font-bold mb-4 text-blue-600 border-b-2 border-blue-200 pb-2">
            邻座同学试卷
          </h2>
          <div className="flex-1 space-y-4 text-sm text-gray-700 blur-[1px] hover:blur-none transition-all duration-500">
             <p>1. A (明显)</p>
             <p>2. C (肯定对)</p>
             <p>3. B (不确定)</p>
             <p>4. D</p>
             <p>5. A</p>
             <p className="text-xs text-gray-400 mt-4">* 视线需保持向右 *</p>
             <div className="mt-8 border-2 border-red-200 p-2 rounded rotate-3">
                <p>简答题：</p>
                <p>光合作用是植物利用光能...</p>
             </div>
          </div>
        </div>
      </div>

      {/* Cheat Sheet View */}
      <div 
        className={`fixed bottom-0 left-1/2 -translate-x-1/2 w-96 h-64 bg-yellow-100 border-4 border-gray-400 shadow-2xl rounded-t-xl transition-transform duration-300 ease-out transform ${showCheatSheet ? 'translate-y-0' : 'translate-y-full'} z-30`}
      >
        <div className="p-4 h-full flex flex-col relative">
          <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-gray-400 text-white px-3 py-1 rounded-t text-xs">
             左手捏住
          </div>
          <h3 className="font-bold text-red-600 mb-2 text-center text-lg">⚠️ 绝密小抄 ⚠️</h3>
          <div className="grid grid-cols-2 gap-2 text-xs font-mono">
            <div className="bg-white p-2 rounded border border-gray-300">
               <strong>公式:</strong><br/>
               E = mc²<br/>
               F = ma<br/>
               x = -b ±√(b²-4ac) / 2a
            </div>
            <div className="bg-white p-2 rounded border border-gray-300">
               <strong>历史:</strong><br/>
               1949 - 建国<br/>
               1978 - 改革开放
            </div>
            <div className="col-span-2 bg-white p-2 rounded border border-gray-300">
                <strong>英语:</strong> abandon, absolute, ability, absent...
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default CheatInterface;