import React from 'react';
import { AnalysisResponse } from '../types';

interface SignalCardProps {
  data: AnalysisResponse;
}

export const SignalCard: React.FC<SignalCardProps> = ({ data }) => {
  const isLong = data.signal === 'LONG';
  const isShort = data.signal === 'SHORT';
  
  let signalColor = 'bg-gray-700 text-gray-300';
  let signalBorder = 'border-gray-600';
  let signalText = 'نگهداری (HOLD)';
  
  if (isLong) {
    signalColor = 'bg-green-500/10 text-green-400';
    signalBorder = 'border-green-500/30';
    signalText = 'خرید (LONG)';
  } else if (isShort) {
    signalColor = 'bg-red-500/10 text-red-400';
    signalBorder = 'border-red-500/30';
    signalText = 'فروش (SHORT)';
  }

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden flex flex-col h-full w-full">
      <div className="p-4 border-b border-gray-800 flex justify-between items-center bg-gray-850">
        <h3 className="text-sm font-bold text-gray-300 uppercase tracking-wider">سیگنال هوشمند</h3>
        <span className={`px-2 py-0.5 rounded text-xs font-bold ${signalColor} border ${signalBorder}`}>
          {signalText}
        </span>
      </div>
      
      <div className="p-4 flex flex-col gap-6">
        {/* Confidence Meter */}
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-gray-400">قدرت سیگنال</span>
            <span className="text-white font-mono" dir="ltr">{data.confidence}%</span>
          </div>
          <div className="w-full bg-gray-800 rounded-full h-1.5" dir="ltr">
            <div 
              className={`h-1.5 rounded-full ${data.confidence > 70 ? 'bg-primary-500' : 'bg-gray-500'}`} 
              style={{ width: `${data.confidence}%` }}
            ></div>
          </div>
        </div>

        {/* Trade Setup - Optimized for Sidebar */}
        <div className="flex flex-col gap-2 bg-gray-950 p-3 rounded border border-gray-800" dir="ltr">
            <div className="flex justify-between items-center">
                <span className="text-[10px] text-gray-500 uppercase font-sans">ENTRY</span>
                <span className="text-sm font-mono text-white font-bold">{data.currentPrice.toLocaleString()}</span>
            </div>
            <div className="w-full h-px bg-gray-800/50"></div>
            <div className="flex justify-between items-center">
                <span className="text-[10px] text-gray-500 uppercase font-sans">STOP LOSS</span>
                <span className="text-sm font-mono text-red-400 font-bold">{data.stopLoss.toLocaleString()}</span>
            </div>
            <div className="w-full h-px bg-gray-800/50"></div>
            <div className="flex justify-between items-center">
                <span className="text-[10px] text-gray-500 uppercase font-sans">TAKE PROFIT</span>
                <span className="text-sm font-mono text-green-400 font-bold">{data.takeProfit.toLocaleString()}</span>
            </div>
            <div className="w-full h-px bg-gray-800/50"></div>
            <div className="flex justify-between items-center">
                <span className="text-[10px] text-gray-500 uppercase font-sans">R/R RATIO</span>
                <span className="text-sm font-mono text-gray-300">
                    {Math.abs((data.takeProfit - data.currentPrice) / (data.currentPrice - data.stopLoss)).toFixed(2)}
                </span>
            </div>
        </div>

        {/* Levels */}
        <div className="text-xs space-y-2">
            <div>
                <span className="block text-gray-500 mb-1">مقاومت‌ها (Resistance)</span>
                <div className="flex flex-wrap gap-1" dir="ltr">
                   {data.resistanceLevels.slice(0,3).map((l, i) => (
                      <span key={i} className="bg-red-900/20 text-red-300 px-1.5 py-0.5 rounded text-[10px] font-mono border border-red-900/30">
                        {l.toLocaleString()}
                      </span>
                   ))}
                </div>
            </div>
            <div>
                <span className="block text-gray-500 mb-1">حمایت‌ها (Support)</span>
                <div className="flex flex-wrap gap-1" dir="ltr">
                   {data.supportLevels.slice(0,3).map((l, i) => (
                      <span key={i} className="bg-green-900/20 text-green-300 px-1.5 py-0.5 rounded text-[10px] font-mono border border-green-900/30">
                        {l.toLocaleString()}
                      </span>
                   ))}
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};