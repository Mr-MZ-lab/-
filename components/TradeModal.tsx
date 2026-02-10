import React, { useState, useEffect } from 'react';
import { AnalysisResponse, AutoPilotConfig } from '../types';

interface TradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  signalData: AnalysisResponse;
  onConfirm: (params: { amount: number; leverage: number }) => void;
  config: AutoPilotConfig;
}

export const TradeModal: React.FC<TradeModalProps> = ({ isOpen, onClose, signalData, onConfirm, config }) => {
  const [amount, setAmount] = useState(100); // Default 100 USDT
  const [leverage, setLeverage] = useState(config.leverage || 1); 

  useEffect(() => {
    if (!isOpen) return;
    setAmount(100);
    setLeverage(config.leverage || 1);
  }, [isOpen, config.leverage]);

  if (!isOpen) return null;
  
  const isLiveMode = config.mode === 'live';
  const isLong = signalData.signal === 'LONG';
  const positionSize = amount * leverage;

  const handleConfirm = () => {
    onConfirm({ amount, leverage });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-gray-900 border border-gray-700 rounded-xl shadow-2xl w-full max-w-md flex flex-col" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-800 bg-gray-950 rounded-t-xl">
          <div className="flex items-center gap-3">
             <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-primary-500" viewBox="0 0 20 20" fill="currentColor">
               <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.428A1 1 0 0010 16h.002a1 1 0 00.725-.317l5-1.428a1 1 0 001.17-1.409l-7-14z" />
             </svg>
             <h2 className="text-xl font-bold text-white tracking-tight">{isLiveMode ? 'اجرای معامله واقعی' : 'تایید معامله شبیه‌سازی'}</h2>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white p-1 rounded-full hover:bg-gray-800 transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
           {isLiveMode && (
                <div className="text-xs p-3 rounded-lg border bg-red-900/20 border-red-700/50 text-red-200">
                    <strong className="block mb-1">⚠️ توجه: حالت واقعی فعال است!</strong>
                    این یک معامله واقعی با پول واقعی در صرافی <strong>{config.exchange}</strong> خواهد بود. با مسئولیت کامل ادامه دهید.
                </div>
           )}
           {/* Signal Info */}
           <div className="flex justify-between items-center bg-gray-800/50 p-3 rounded-lg border border-gray-700">
               <div className="font-mono text-lg font-bold">{signalData.symbol}/USDT</div>
               <div className={`px-4 py-1.5 rounded-lg text-base font-bold border ${
                   isLong ? 'bg-green-500/10 text-green-400 border-green-500/30' : 'bg-red-500/10 text-red-400 border-red-500/30'
               }`}>
                  {isLong ? 'خرید (LONG)' : 'فروش (SHORT)'}
               </div>
           </div>

           {/* Amount Input */}
            <div>
                <label htmlFor="trade-amount" className="block text-sm text-gray-400 mb-2">مقدار معامله (USDT)</label>
                <div className="relative">
                    <input
                        id="trade-amount"
                        type="number"
                        value={amount}
                        onChange={e => setAmount(Number(e.target.value))}
                        className="w-full bg-gray-950 border border-gray-700 rounded-lg p-3 text-white focus:border-primary-500 focus:ring-primary-500 focus:ring-1 outline-none transition font-mono text-lg"
                        dir="ltr"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">USDT</span>
                </div>
            </div>

            {/* Leverage Slider */}
            <div>
                <label htmlFor="leverage-slider" className="block text-sm text-gray-400 mb-2">اهرم (Leverage)</label>
                <div className="flex items-center gap-4">
                    <input
                        id="leverage-slider"
                        type="range"
                        min="1"
                        max="100"
                        value={leverage}
                        onChange={e => setLeverage(Number(e.target.value))}
                        className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-primary-500"
                        disabled={isLiveMode}
                    />
                    <span className="bg-gray-800 text-primary-400 font-mono text-sm px-3 py-1 rounded-md border border-gray-700">{leverage}x</span>
                </div>
                {isLiveMode && <p className="text-xs text-yellow-400 mt-1">اهرم در معاملات Spot برابر 1 است.</p>}
            </div>
            
            {/* Summary */}
            <div className="space-y-2 bg-gray-950 p-3 rounded-lg border border-gray-800 text-sm" dir="ltr">
                <div className="flex justify-between"><span className="text-gray-500">Entry Price</span><span className="font-mono text-gray-200">{signalData.currentPrice.toLocaleString()}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Stop Loss</span><span className="font-mono text-red-400">{signalData.stopLoss.toLocaleString()}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Take Profit</span><span className="font-mono text-green-400">{signalData.takeProfit.toLocaleString()}</span></div>
                <div className="w-full h-px bg-gray-700 my-2"></div>
                <div className="flex justify-between"><span className="text-gray-500">Position Size</span><strong className="font-mono text-white text-base">{positionSize.toLocaleString()} USDT</strong></div>
            </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-gray-950 border-t border-gray-800 rounded-b-xl flex flex-col gap-2">
            <p className="text-xs text-gray-600 text-center">
                {isLiveMode 
                    ? "با کلیک بر روی دکمه، یک سفارش واقعی به صرافی ارسال خواهد شد."
                    : "با کلیک بر روی دکمه زیر، یک درخواست امضا به کیف پول شما ارسال می‌شود تا دستور معامله تایید گردد."
                }
            </p>
            <button
                onClick={handleConfirm}
                className={`w-full py-3 rounded-lg font-bold text-white transition flex items-center justify-center gap-2 ${
                    isLong ? 'bg-green-600 hover:bg-green-500' : 'bg-red-600 hover:bg-red-500'
                }`}
            >
                {isLiveMode ? 'ارسال سفارش به صرافی' : 'تایید و امضای معامله'}
            </button>
        </div>
      </div>
    </div>
  );
};