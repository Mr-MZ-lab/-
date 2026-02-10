import React from 'react';
import { BacktestResults } from '../types';

interface BacktestSummaryTableProps {
  results: BacktestResults[];
  onSelect: (result: BacktestResults) => void;
  selectedStrategyName: string;
}

export const BacktestSummaryTable: React.FC<BacktestSummaryTableProps> = ({ results, onSelect, selectedStrategyName }) => {
  if (results.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-gray-600 bg-gray-950/50 rounded-lg p-4">
        <p>در حال اجرای بک‌تست‌ها...</p>
      </div>
    );
  }

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg h-full flex flex-col">
       <h4 className="text-xs font-bold text-gray-400 uppercase p-4 border-b border-gray-800">خلاصه استراتژی‌ها</h4>
      <div className="overflow-auto custom-scrollbar">
        <table className="w-full text-right">
          <thead className="text-xs text-gray-500 uppercase bg-gray-850 sticky top-0">
            <tr>
              <th className="px-4 py-2 font-medium">استراتژی</th>
              <th className="px-4 py-2 font-medium text-center">سود خالص %</th>
              <th className="px-4 py-2 font-medium text-center">نرخ برد %</th>
              <th className="px-4 py-2 font-medium text-center">تعداد معاملات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800 text-sm">
            {results.map((item) => {
                const isSelected = item.strategy === selectedStrategyName;
                const profitColor = item.totalProfitPercent > 0 ? 'text-green-400' : 'text-red-400';
                const winRateColor = item.winRate > 50 ? 'text-green-400' : 'text-red-400';

                return (
                    <tr 
                        key={item.strategy} 
                        onClick={() => onSelect(item)}
                        className={`cursor-pointer transition-colors ${isSelected ? 'bg-primary-900/20' : 'hover:bg-gray-800/50'}`}
                    >
                        <td className={`px-4 py-2.5 font-bold ${isSelected ? 'text-primary-400' : 'text-gray-200'}`}>{item.strategy}</td>
                        <td className={`px-4 py-2.5 text-center font-mono font-bold ${profitColor}`}>{item.totalProfitPercent.toFixed(2)}%</td>
                        <td className={`px-4 py-2.5 text-center font-mono ${winRateColor}`}>{item.winRate.toFixed(2)}%</td>
                        <td className="px-4 py-2.5 text-center font-mono text-gray-400">{item.totalTrades}</td>
                    </tr>
                )
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
