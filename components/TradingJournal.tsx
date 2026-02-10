import React from 'react';
import { TradeHistory } from '../types';

interface TradingJournalProps {
    trades: TradeHistory[];
    onOpenJournal: (trade: TradeHistory) => void;
}

const StarRating = ({ rating }: { rating: number }) => (
    <div className="flex">
        {[...Array(5)].map((_, i) => (
            <svg key={i} className={`w-3 h-3 ${i < rating ? 'text-yellow-400' : 'text-gray-600'}`} fill="currentColor" viewBox="0 0 20 20">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
        ))}
    </div>
);

export const TradingJournal: React.FC<TradingJournalProps> = ({ trades, onOpenJournal }) => {
    return (
        <div className="bg-gray-900 border border-gray-800 rounded-lg h-full flex flex-col p-4 gap-4">
            <h2 className="text-xl font-bold text-white">ژورنال معاملاتی</h2>
            
            <div className="flex-grow overflow-auto custom-scrollbar border border-gray-800 rounded-lg bg-gray-950/50">
                {trades.length > 0 ? (
                    <table className="w-full text-right border-collapse">
                        <thead className="text-xs text-gray-500 uppercase bg-gray-850 sticky top-0">
                            <tr>
                                <th className="px-4 py-3 font-medium">تاریخ خروج</th>
                                <th className="px-4 py-3 font-medium">نماد</th>
                                <th className="px-4 py-3 font-medium text-center">جهت</th>
                                <th className="px-4 py-3 font-medium text-center">سود %</th>
                                <th className="px-4 py-3 font-medium text-center">امتیاز</th>
                                <th className="px-4 py-3 font-medium text-center">عملیات</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-800 text-sm">
                            {trades.map(trade => (
                                <tr key={trade.id} className="hover:bg-gray-800/50 transition-colors">
                                    <td className="px-4 py-3 font-mono text-gray-400">{new Date(trade.exitTimestamp).toLocaleString('fa-IR')}</td>
                                    <td className="px-4 py-3 font-bold text-white font-mono">{trade.symbol}</td>
                                    <td className="px-4 py-3 text-center">
                                        <span className={`px-2 py-1 rounded text-xs font-bold ${trade.direction === 'LONG' ? 'bg-green-900/30 text-green-400' : 'bg-red-900/30 text-red-400'}`}>
                                            {trade.direction}
                                        </span>
                                    </td>
                                    <td className={`px-4 py-3 text-center font-mono font-bold ${trade.pnlPercent >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                        {trade.pnlPercent.toFixed(2)}%
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex justify-center">
                                            {trade.journal ? <StarRating rating={trade.journal.rating} /> : <span className="text-xs text-gray-600">-</span>}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 text-center">
                                        <button onClick={() => onOpenJournal(trade)} className="text-primary-400 hover:text-primary-300 text-xs hover:underline">
                                            {trade.journal ? 'ویرایش یادداشت' : 'افزودن یادداشت'}
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                ) : (
                    <div className="flex flex-col items-center justify-center h-full text-gray-500">
                        <p>هیچ معامله‌ای در تاریخچه ربات وجود ندارد.</p>
                        <p className="text-xs mt-2">برای ثبت معامله، حالت خلبان خودکار را فعال کنید.</p>
                    </div>
                )}
            </div>
        </div>
    );
};