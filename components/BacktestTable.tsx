import React from 'react';
import { BacktestResults } from '../types';

interface BacktestTableProps {
  results: BacktestResults | null;
}

const Metric = ({ label, value, colorClass = 'text-gray-200' }: { label: string, value: string | number, colorClass?: string }) => (
  <div className="flex justify-between items-baseline p-2 bg-gray-950/50 rounded">
    <span className="text-xs text-gray-500">{label}</span>
    <span className={`text-sm font-mono font-bold ${colorClass}`}>{value}</span>
  </div>
);

export const BacktestTable: React.FC<BacktestTableProps> = ({ results }) => {
  if (!results) {
    return (
        <div className="flex items-center justify-center h-full text-gray-600 bg-gray-950/50 rounded-lg p-4">
            <p>یک استراتژی از جدول خلاصه انتخاب کنید.</p>
        </div>
    );
  }

  const { totalTrades, winRate, profitFactor, totalProfitPercent, maxDrawdown, trades } = results;

  const winRateColor = winRate >= 50 ? 'text-green-400' : 'text-red-400';
  const profitColor = totalProfitPercent >= 0 ? 'text-green-400' : 'text-red-400';
  const profitFactorColor = profitFactor >= 1 ? 'text-green-400' : 'text-red-400';

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg h-full flex flex-col p-3 gap-3">
       <h4 className="text-xs font-bold text-gray-400 uppercase">جزئیات استراتژی: <span className="text-primary-400">{results.strategy}</span></h4>
       <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-center">
            <Metric label="Total Trades" value={totalTrades} />
            <Metric label="Win Rate" value={`${winRate.toFixed(2)}%`} colorClass={winRateColor} />
            <Metric label="Profit Factor" value={profitFactor.toFixed(2)} colorClass={profitFactorColor} />
            <Metric label="Max Drawdown" value={`${maxDrawdown.toFixed(2)}%`} colorClass="text-red-400" />
       </div>
       <div className="grid grid-cols-1 gap-2">
            <Metric label="Net Profit" value={`${totalProfitPercent.toFixed(2)}%`} colorClass={profitColor} />
       </div>

       {/* Trades Table Section */}
       <div className="flex-grow flex flex-col min-h-0">
          <h5 className="text-xs font-bold text-gray-400 uppercase mt-1 mb-2">لیست معاملات</h5>
          <div className="flex-grow overflow-auto custom-scrollbar border border-gray-800 rounded-lg bg-gray-950/50">
             {trades && trades.length > 0 ? (
                <table className="w-full text-xs text-right">
                   <thead className="text-gray-500 uppercase bg-gray-850 sticky top-0 z-10">
                      <tr>
                         <th className="px-2 py-2 font-medium">تاریخ ورود</th>
                         <th className="px-2 py-2 font-medium">قیمت ورود</th>
                         <th className="px-2 py-2 font-medium">تاریخ خروج</th>
                         <th className="px-2 py-2 font-medium">قیمت خروج</th>
                         <th className="px-2 py-2 font-medium text-center">جهت</th>
                         <th className="px-2 py-2 font-medium text-center">سود $</th>
                         <th className="px-2 py-2 font-medium text-center">سود %</th>
                      </tr>
                   </thead>
                   <tbody className="divide-y divide-gray-800">
                      {trades.map((trade, index) => (
                         <tr key={index} className="hover:bg-gray-800/50">
                            <td className="px-2 py-1.5 font-mono text-gray-400">{new Date(trade.entryDate).toLocaleDateString('fa-IR')}</td>
                            <td className="px-2 py-1.5 font-mono text-gray-300">{trade.entryPrice.toFixed(2)}</td>
                            <td className="px-2 py-1.5 font-mono text-gray-400">{new Date(trade.exitDate).toLocaleDateString('fa-IR')}</td>
                            <td className="px-2 py-1.5 font-mono text-gray-300">{trade.exitPrice.toFixed(2)}</td>
                            <td className="px-2 py-1.5 text-center">
                               <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  trade.direction === 'LONG' ? 'bg-green-900/50 text-green-400' : 'bg-red-900/50 text-red-400'
                               }`}>
                                  {trade.direction}
                               </span>
                            </td>
                            <td className={`px-2 py-1.5 font-mono font-bold text-center ${trade.profit >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                                {trade.profit.toFixed(2)}
                            </td>
                            <td className={`px-2 py-1.5 font-mono font-bold text-center ${trade.profitPercent >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                               {trade.profitPercent.toFixed(2)}%
                            </td>
                         </tr>
                      ))}
                   </tbody>
                </table>
             ) : (
                <div className="flex items-center justify-center h-full text-gray-600">
                   <p>هیچ معامله‌ای در این دوره ثبت نشده است.</p>
                </div>
             )}
          </div>
       </div>
    </div>
  );
};