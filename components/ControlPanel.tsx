import React, { useState } from 'react';
import { Timeframe } from '../types';

interface ControlPanelProps {
  symbol: string;
  timeframe: Timeframe;
  loading: boolean;
  onAnalyze: (symbol: string, timeframe: Timeframe) => void;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({ 
  symbol, 
  timeframe, 
  loading, 
  onAnalyze 
}) => {
  const [localSymbol, setLocalSymbol] = useState(symbol);
  const [localTimeframe, setLocalTimeframe] = useState(timeframe);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAnalyze(localSymbol, localTimeframe);
  };

  return (
    <div className="bg-gray-900 border-b border-gray-800 p-4 mb-6 sticky top-16 z-40 backdrop-blur-md bg-opacity-90">
      <form onSubmit={handleSubmit} className="container mx-auto flex flex-col md:flex-row items-center gap-4">
        
        {/* Symbol Input */}
        <div className="relative w-full md:w-64 group">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <span className="text-gray-500 font-bold group-focus-within:text-primary-500 transition-colors">$</span>
          </div>
          <input
            type="text"
            value={localSymbol}
            onChange={(e) => setLocalSymbol(e.target.value.toUpperCase())}
            className="block w-full pl-8 pr-3 py-2.5 bg-gray-950 border border-gray-700 rounded-lg text-white placeholder-gray-600 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 sm:text-sm font-mono uppercase tracking-wider transition-all"
            placeholder="جستجوی نماد (BTC)"
            dir="ltr"
          />
        </div>

        {/* Timeframe Selector */}
        <div className="flex bg-gray-950 rounded-lg p-1 border border-gray-700 overflow-x-auto w-full md:w-auto">
          {[
            { label: '1m', value: Timeframe.M1 },
            { label: '5m', value: Timeframe.M5 },
            { label: '15m', value: Timeframe.M15 },
            { label: '1h', value: Timeframe.H1 },
            { label: '4h', value: Timeframe.H4 },
            { label: '1D', value: Timeframe.D1 },
            { label: '1W', value: Timeframe.W1 },
            { label: '1M', value: Timeframe.MO },
          ].map((tf) => (
            <button
              key={tf.value}
              type="button"
              onClick={() => setLocalTimeframe(tf.value)}
              className={`px-3 py-1.5 rounded-md text-xs font-bold font-mono transition-all whitespace-nowrap ${
                localTimeframe === tf.value
                  ? 'bg-gray-800 text-primary-400 shadow-sm border border-gray-700'
                  : 'text-gray-500 hover:text-gray-300 hover:bg-gray-800/50'
              }`}
            >
              {tf.label}
            </button>
          ))}
        </div>

        {/* Action Button */}
        <button
          type="submit"
          disabled={loading}
          className={`w-full md:w-auto md:mr-auto px-8 py-2.5 rounded-lg font-bold text-sm transition-all shadow-lg flex items-center justify-center gap-2 ${
            loading
              ? 'bg-gray-800 text-gray-500 cursor-not-allowed border border-gray-700'
              : 'bg-primary-600 hover:bg-primary-500 text-white hover:shadow-primary-500/25 active:scale-95'
          }`}
        >
          {loading ? (
            <>
              <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <span>تحلیل هوشمند...</span>
            </>
          ) : (
            <>
              <span>بروزرسانی</span>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </>
          )}
        </button>
      </form>
    </div>
  );
};