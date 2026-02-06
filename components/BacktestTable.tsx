import React from 'react';
import { StrategyResult } from '../types';

interface BacktestTableProps {
  results: StrategyResult[];
}

export const BacktestTable: React.FC<BacktestTableProps> = ({ results }) => {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden h-full flex flex-col">
      <div className="p-4 border-b border-gray-800 bg-gray-850 flex-shrink-0">
        <h3 className="text-sm font-bold text-gray-300 tracking-wider">نتایج بک‌تست استراتژی‌های مشهور (VectorBT Simulation)</h3>
      </div>
      <div className="overflow-auto custom-scrollbar flex-grow">
        <table className="w-full text-right text-xs">
          <thead className="bg-gray-950 text-gray-500 sticky top-0 z-10 shadow-sm">
            <tr>
              <th className="px-4 py-3 font-medium bg-gray-950">نام استراتژی</th>
              <th className="px-4 py-3 font-medium text-left bg-gray-950" dir="ltr">Win Rate</th>
              <th className="px-4 py-3 font-medium text-left bg-gray-950" dir="ltr">CAGR</th>
              <th className="px-4 py-3 font-medium text-left bg-gray-950" dir="ltr">Max DD</th>
              <th className="px-4 py-3 font-medium text-left bg-gray-950" dir="ltr">Sharpe</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800">
            {results.map((res, idx) => (
              <tr key={idx} className="hover:bg-gray-800/50 transition-colors">
                <td className="px-4 py-3 text-white font-semibold">{res.name}</td>
                <td className={`px-4 py-3 text-left font-mono ${res.winRate > 50 ? 'text-green-400' : 'text-red-400'}`} dir="ltr">
                  {res.winRate}%
                </td>
                <td className={`px-4 py-3 text-left font-mono ${res.cagr > 0 ? 'text-gray-300' : 'text-red-400'}`} dir="ltr">{res.cagr}%</td>
                <td className="px-4 py-3 text-left font-mono text-red-300" dir="ltr">{res.maxDrawdown}%</td>
                <td className={`px-4 py-3 text-left font-mono ${res.sharpeRatio > 1.5 ? 'text-green-400' : 'text-blue-300'}`} dir="ltr">{res.sharpeRatio.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};