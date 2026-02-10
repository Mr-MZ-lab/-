import React, { useState } from 'react';
import { AnalysisResponse } from '../types';

interface SignalCardProps {
  data: AnalysisResponse;
  userAddress: string | null;
  onExecute: (data: AnalysisResponse) => void;
}

export const SignalCard: React.FC<SignalCardProps> = ({ data, userAddress, onExecute }) => {
  const [isCopied, setIsCopied] = useState(false);

  const isLong = data.signal === 'LONG';
  const isShort = data.signal === 'SHORT';
  const canExecute = userAddress && (isLong || isShort);
  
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

  const handleShare = () => {
    const textToCopy = `
 सिग्नल ${data.symbol}/USDT
-------------------------
جهت: ${data.signal}
ورود: ${data.currentPrice.toLocaleString()}
حد سود: ${data.takeProfit.toLocaleString()}
حد ضرر: ${data.stopLoss.toLocaleString()}
-------------------------
اشتراک‌گذاری شده از کریپتو کوانت AI
    `.trim();

    navigator.clipboard.writeText(textToCopy).then(() => {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    }).catch(err => {
      console.error('خطا در کپی کردن متن: ', err);
    });
  };

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden flex flex-col h-full w-full">
      <div className="p-4 border-b border-gray-800 flex justify-between items-center bg-gray-850">
        <div className="flex items-center gap-2">
            <div className="w-1 h-4 bg-[#fd7e14] rounded-full"></div>
            <h3 className="text-sm font-bold text-gray-200 uppercase tracking-wider">سیگنال Libertex</h3>
        </div>
        <button
          onClick={handleShare}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
            isCopied
              ? 'bg-green-500/20 text-green-400'
              : 'bg-gray-800 hover:bg-gray-700 text-gray-400'
          }`}
        >
          {isCopied ? (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
              <span>کپی شد!</span>
            </>
          ) : (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342A2 2 0 0110 12h4a2 2 0 110 4h-4a2 2 0 01-1.316-.658L4 10V6a2 2 0 012-2h10a2 2 0 012 2v2a2 2 0 01-2 2h-4l-4.684 4.658z" />
              </svg>
              <span>اشتراک</span>
            </>
          )}
        </button>
      </div>
      
      <div className="p-4 flex flex-col gap-6 flex-grow">
        <div className="flex justify-center">
            <span className={`px-4 py-1.5 rounded-lg text-base font-bold ${signalColor} border ${signalBorder}`}>
            {signalText}
            </span>
        </div>

        {/* Confidence Meter */}
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-gray-400">قدرت سیگنال (Confidence)</span>
            <span className="text-white font-mono" dir="ltr">{data.confidence}%</span>
          </div>
          <div className="w-full bg-gray-800 rounded-full h-1.5" dir="ltr">
            <div 
              className={`h-1.5 rounded-full ${data.confidence > 70 ? 'bg-[#fd7e14]' : 'bg-gray-500'}`} 
              style={{ width: `${data.confidence}%` }}
            ></div>
          </div>
        </div>

        {/* Trade Setup */}
        <div className="flex flex-col gap-2 bg-gray-950 p-3 rounded border border-gray-800" dir="ltr">
            <div className="flex justify-between items-center">
                <span className="text-[10px] text-gray-500 uppercase font-sans">ENTRY PRICE</span>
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
                    {data.currentPrice !== data.stopLoss ? Math.abs((data.takeProfit - data.currentPrice) / (data.currentPrice - data.stopLoss)).toFixed(2) : 'N/A'}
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

       {/* Execute Trade Button */}
       <div className="p-4 mt-auto bg-gray-850 border-t border-gray-800">
          <button 
            onClick={() => onExecute(data)}
            disabled={!canExecute}
            className={`w-full px-6 py-3 rounded-lg font-bold text-sm transition-all shadow-lg flex items-center justify-center gap-2
              ${!canExecute 
                ? 'bg-gray-700/50 text-gray-500 cursor-not-allowed'
                : isLong 
                  ? 'bg-green-600/80 hover:bg-green-600 text-white' 
                  : 'bg-red-600/80 hover:bg-red-600 text-white'
              }`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.428A1 1 0 0010 16h.002a1 1 0 00.725-.317l5-1.428a1 1 0 001.17-1.409l-7-14z" />
            </svg>
            {canExecute ? `اجرای معامله ${isLong ? 'خرید' : 'فروش'}` : 'ابتدا کیف پول را وصل کنید'}
          </button>
      </div>

    </div>
  );
};