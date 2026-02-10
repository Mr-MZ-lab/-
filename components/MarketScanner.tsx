import React, { useState } from 'react';
import { AnalysisResponse } from '../types';

interface MarketScannerProps {
  isScanning: boolean;
  progress: { current: number; total: number; symbol: string };
  results: AnalysisResponse[];
  onStartScan: () => void;
  onLoadResult: (result: AnalysisResponse) => void;
}

type SortKey = 'symbol' | 'signal' | 'confidence';

export const MarketScanner: React.FC<MarketScannerProps> = ({ isScanning, progress, results, onStartScan, onLoadResult }) => {
  const [sortKey, setSortKey] = useState<SortKey>('confidence');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const sortedResults = [...results].sort((a, b) => {
    if (sortKey === 'symbol') {
      return sortOrder === 'asc' ? a.symbol.localeCompare(b.symbol) : b.symbol.localeCompare(a.symbol);
    }
    if (sortKey === 'confidence') {
        return sortOrder === 'asc' ? a.confidence - b.confidence : b.confidence - a.confidence;
    }
    // For signal, just alphabetical
    return sortOrder === 'asc' ? a.signal.localeCompare(b.signal) : b.signal.localeCompare(a.signal);
  });
  
  const handleSort = (key: SortKey) => {
    if (key === sortKey) {
        setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
        setSortKey(key);
        setSortOrder('desc');
    }
  };

  const SortableHeader = ({ label, sortName }: { label: string, sortName: SortKey }) => (
    <th className="px-4 py-3 font-medium text-right cursor-pointer" onClick={() => handleSort(sortName)}>
      <div className="flex items-center">
        {label}
        {sortKey === sortName && (
          <span className="ml-2">{sortOrder === 'asc' ? '▲' : '▼'}</span>
        )}
      </div>
    </th>
  );

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg h-full flex flex-col p-4 gap-4">
        <div className="flex justify-between items-center">
             <h2 className="text-xl font-bold text-white">اسکنر بازار</h2>
             <button onClick={onStartScan} disabled={isScanning} className="bg-primary-600 hover:bg-primary-500 text-white font-bold py-2 px-6 rounded-lg disabled:bg-gray-700 disabled:cursor-not-allowed flex items-center gap-2">
                 {isScanning ? 'در حال اسکن...' : 'شروع اسکن'}
             </button>
        </div>

        {isScanning && (
            <div className="w-full">
                <p className="text-sm text-center text-gray-400 mb-2">در حال تحلیل {progress.symbol} ({progress.current + 1} از {progress.total})</p>
                <div className="w-full bg-gray-800 rounded-full h-2.5">
                    <div className="bg-primary-600 h-2.5 rounded-full" style={{ width: `${((progress.current + 1) / progress.total) * 100}%` }}></div>
                </div>
            </div>
        )}
        
        <div className="flex-grow overflow-auto custom-scrollbar border border-gray-800 rounded-lg bg-gray-950/50">
           {results.length > 0 && !isScanning ? (
              <table className="w-full text-right border-collapse">
                <thead className="text-xs text-gray-500 uppercase bg-gray-850 sticky top-0">
                  <tr>
                    <SortableHeader label="نماد" sortName="symbol" />
                    <SortableHeader label="سیگنال" sortName="signal" />
                    <SortableHeader label="اطمینان" sortName="confidence" />
                    <th className="px-4 py-3 font-medium text-left">قیمت فعلی</th>
                    <th className="px-4 py-3 font-medium text-center">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800 text-sm">
                  {sortedResults.filter(r => r.signal !== 'HOLD').map(item => (
                    <tr key={item.symbol} className="hover:bg-gray-800/50 transition-colors group">
                      <td className="px-4 py-3 font-bold text-white font-mono">{item.symbol}</td>
                      <td className="px-4 py-3 text-center">
                          <span className={`px-2 py-1 rounded text-xs font-bold ${
                              item.signal === 'LONG' ? 'bg-green-900/30 text-green-400 border border-green-900/50' :
                              item.signal === 'SHORT' ? 'bg-red-900/30 text-red-400 border border-red-900/50' :
                              'bg-gray-800 text-gray-400 border border-gray-700'
                          }`}>
                              {item.signal}
                          </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-gray-300">{item.confidence}%</td>
                      <td className="px-4 py-3 text-left font-mono text-gray-300" dir="ltr">{item.currentPrice.toLocaleString()}</td>
                      <td className="px-4 py-3 text-center">
                          <button onClick={() => onLoadResult(item)} className="text-primary-400 hover:text-primary-300 hover:underline text-xs">
                              مشاهده تحلیل کامل
                          </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
           ) : !isScanning && (
               <div className="flex flex-col items-center justify-center h-full text-gray-500">
                   <p>برای یافتن فرصت‌های معاملاتی، اسکن را شروع کنید.</p>
               </div>
           )}
        </div>
    </div>
  );
};