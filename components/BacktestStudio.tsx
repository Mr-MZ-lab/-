import React, { useState, useEffect } from 'react';
import { OHLCV, StrategyType, BacktestResults } from '../types';
import { runBacktest } from '../services/backtestingService';
import { BacktestTable } from './BacktestTable';
import { BacktestSummaryTable } from './BacktestSummaryTable';

interface BacktestStudioProps {
  historicalData: OHLCV[];
  onStrategySelect: (result: BacktestResults) => void;
  suggestedStrategy?: 'Trend Following' | 'Mean Reversion' | 'RSI Momentum' | 'Fast Trend' | 'Volatility Breakout';
  allBacktestResults: BacktestResults[] | null;
}

export const strategyOptions: { value: StrategyType; label: string; params: Record<string, any> }[] = [
  { value: 'trend', label: 'Trend Following (BTC)', params: { fast: { default: 50, label: 'EMA سریع' }, slow: { default: 200, label: 'EMA آهسته' } } },
  { value: 'fast_trend', label: 'Fast Trend (ETH)', params: { fast: { default: 20, label: 'EMA سریع' }, slow: { default: 50, label: 'EMA آهسته' } } },
  { value: 'reversion', label: 'Mean Reversion', params: { period: { default: 20, label: 'دوره BB' }, stdDev: { default: 2, label: 'انحراف معیار' } } },
  { value: 'rsi', label: 'RSI Momentum', params: { period: { default: 14, label: 'دوره RSI' }, oversold: { default: 30, label: 'اشباع فروش' }, overbought: { default: 70, label: 'اشباع خرید' } } },
  { value: 'breakout', label: 'Volatility Breakout', params: { period: { default: 20, label: 'دوره شکست' }, volMultiplier: { default: 1.5, label: 'ضریب حجم' } } },
];

export const BacktestStudio: React.FC<BacktestStudioProps> = ({ historicalData, onStrategySelect, suggestedStrategy, allBacktestResults }) => {
  const [selectedResult, setSelectedResult] = useState<BacktestResults | null>(null);
  const [detailedResult, setDetailedResult] = useState<BacktestResults | null>(null);
  
  useEffect(() => {
    if (allBacktestResults && allBacktestResults.length > 0) {
        const bestResult = [...allBacktestResults].sort((a,b) => b.totalProfitPercent - a.totalProfitPercent)[0];
        setSelectedResult(bestResult);
        setDetailedResult(bestResult);
    } else {
        setSelectedResult(null);
        setDetailedResult(null);
    }
  }, [allBacktestResults]);


  const handleSummarySelect = (result: BacktestResults) => {
    setSelectedResult(result);
    setDetailedResult(result);
    onStrategySelect(result);
  };
  
  const getSuggestionText = () => {
    if(!suggestedStrategy || !allBacktestResults) return null;
    const suggested = allBacktestResults.find(r => r.strategy === suggestedStrategy);
    if(suggested) {
      return (
          <span className="text-xs text-gray-400">
              پیشنهاد AI: <button onClick={() => handleSummarySelect(suggested)} className="font-bold text-primary-400 hover:underline">{suggestedStrategy}</button>
          </span>
      );
    }
    return null;
  }

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden h-full flex flex-col">
      <div className="p-4 border-b border-gray-800 bg-gray-850 flex-shrink-0 flex justify-between items-center">
        <h3 className="text-sm font-bold text-gray-300 tracking-wider">استودیو بک‌تست (Backtest Studio)</h3>
        {getSuggestionText()}
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 p-4">
        {/* Summary Table */}
        <div className="md:col-span-6 lg:col-span-7">
          <BacktestSummaryTable 
            results={allBacktestResults || []}
            onSelect={handleSummarySelect}
            selectedStrategyName={selectedResult?.strategy || ''}
          />
        </div>

        {/* Detailed Results */}
        <div className="md:col-span-6 lg:col-span-5">
            <BacktestTable results={detailedResult} />
        </div>
      </div>
    </div>
  );
};
