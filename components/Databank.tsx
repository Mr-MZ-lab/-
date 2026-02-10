import React from 'react';
import { AnalysisResponse } from '../types';

interface DatabankProps {
  history: AnalysisResponse[];
  onLoad: (item: AnalysisResponse) => void;
  onClear: () => void;
  onClose: () => void;
}

export const Databank: React.FC<DatabankProps> = ({ history, onLoad, onClear, onClose }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-gray-900 border border-gray-700 rounded-xl shadow-2xl w-full max-w-4xl h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-800 bg-gray-950 rounded-t-xl">
          <div className="flex items-center gap-3">
             <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-primary-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" />
              </svg>
             <h2 className="text-xl font-bold text-white tracking-tight">Databank <span className="text-gray-500 text-sm font-normal ml-2">آرشیو تحلیل‌ها</span></h2>
          </div>
          <div className="flex items-center gap-3">
            {history.length > 0 && (
                <button 
                    onClick={onClear}
                    className="text-red-400 hover:text-red-300 text-xs font-bold px-3 py-1.5 rounded border border-red-900/50 hover:bg-red-900/20 transition-colors"
                >
                    پاکسازی تاریخچه
                </button>
            )}
            <button 
                onClick={onClose}
                className="text-gray-400 hover:text-white p-1 rounded-full hover:bg-gray-800 transition-colors"
            >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-grow overflow-auto p-4 custom-scrollbar">
          {history.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-500">
               <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mb-4 opacity-20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
               </svg>
               <p>هنوز تحلیلی ذخیره نشده است.</p>
            </div>
          ) : (
            <table className="w-full text-right border-collapse">
              <thead className="text-xs text-gray-500 uppercase bg-gray-900/50 sticky top-0">
                <tr>
                  <th className="px-4 py-3 font-medium text-right">تاریخ و زمان</th>
                  <th className="px-4 py-3 font-medium text-right">نماد</th>
                  <th className="px-4 py-3 font-medium text-center">سیگنال</th>
                  <th className="px-4 py-3 font-medium text-center">اطمینان</th>
                  <th className="px-4 py-3 font-medium text-left">قیمت</th>
                  <th className="px-4 py-3 font-medium text-center">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800 text-sm">
                {history.map((item, idx) => (
                  <tr key={idx} className="hover:bg-gray-800/50 transition-colors group">
                    <td className="px-4 py-3 text-gray-400 font-mono" dir="ltr">
                        {item.analysisTimestamp ? new Date(item.analysisTimestamp).toLocaleString('fa-IR') : '-'}
                    </td>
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
                    <td className="px-4 py-3 text-center font-mono text-gray-300">{item.confidence}%</td>
                    <td className="px-4 py-3 text-left font-mono text-gray-300" dir="ltr">{item.currentPrice.toLocaleString()}</td>
                    <td className="px-4 py-3 text-center">
                        <button 
                            onClick={() => { onLoad(item); onClose(); }}
                            className="text-primary-400 hover:text-primary-300 hover:underline text-xs"
                        >
                            مشاهده گزارش
                        </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        
        {/* Footer */}
        <div className="p-4 bg-gray-950 border-t border-gray-800 text-xs text-gray-600 text-center">
             داده‌ها به صورت محلی در مرورگر شما ذخیره می‌شوند.
        </div>
      </div>
    </div>
  );
};