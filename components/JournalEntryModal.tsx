import React, { useState, useEffect } from 'react';
import { TradeHistory, JournalEntry } from '../types';

interface JournalEntryModalProps {
    isOpen: boolean;
    onClose: () => void;
    trade: TradeHistory;
    onSave: (tradeId: string, entry: JournalEntry) => void;
}

const Stat = ({ label, value, color = 'text-white' }: { label: string; value: string | number; color?: string }) => (
    <div className="text-center">
        <div className="text-xs text-gray-500">{label}</div>
        <div className={`font-mono text-sm font-bold ${color}`}>{value}</div>
    </div>
);

const StarRatingInput = ({ rating, setRating }: { rating: number, setRating: (r: number) => void }) => (
    <div className="flex justify-center items-center gap-1">
        {[...Array(5)].map((_, i) => (
            <button key={i} onClick={() => setRating(i + 1)}>
                <svg className={`w-6 h-6 transition-colors ${i < rating ? 'text-yellow-400' : 'text-gray-600 hover:text-yellow-500'}`} fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
            </button>
        ))}
    </div>
);


export const JournalEntryModal: React.FC<JournalEntryModalProps> = ({ isOpen, onClose, trade, onSave }) => {
    const [entry, setEntry] = useState<JournalEntry>({
        entryRationale: '',
        review: '',
        rating: 0,
    });

    useEffect(() => {
        if (trade?.journal) {
            setEntry(trade.journal);
        } else {
            setEntry({ entryRationale: '', review: '', rating: 0 });
        }
    }, [trade]);

    if (!isOpen) return null;
    
    const handleSave = () => {
        onSave(trade.id, entry);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4" onClick={onClose}>
            <div className="bg-gray-900 border border-gray-700 rounded-xl shadow-2xl w-full max-w-2xl h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
                <div className="flex items-center justify-between p-4 border-b border-gray-800 bg-gray-950 rounded-t-xl">
                    <h2 className="text-xl font-bold text-white">یادداشت معامله: <span className="font-mono text-primary-400">{trade.symbol}</span></h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white p-1 rounded-full hover:bg-gray-800"><svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
                </div>
                
                <div className="p-4 bg-gray-800/50 grid grid-cols-5 gap-2 text-center border-b border-gray-800">
                    <Stat label="جهت" value={trade.direction} color={trade.direction === 'LONG' ? 'text-green-400' : 'text-red-400'}/>
                    <Stat label="قیمت ورود" value={trade.entryPrice.toFixed(2)} />
                    <Stat label="قیمت خروج" value={trade.exitPrice.toFixed(2)} />
                    <Stat label="سود $" value={trade.pnl.toFixed(2)} color={trade.pnl >= 0 ? 'text-green-400' : 'text-red-400'}/>
                    <Stat label="سود %" value={`${trade.pnlPercent.toFixed(2)}%`} color={trade.pnlPercent >= 0 ? 'text-green-400' : 'text-red-400'}/>
                </div>
                
                <div className="p-6 flex-grow overflow-auto custom-scrollbar space-y-6">
                    <div>
                        <label className="block text-sm font-bold text-gray-300 mb-2">افکار و دلیل ورود به معامله</label>
                        <textarea 
                            value={entry.entryRationale}
                            onChange={e => setEntry({...entry, entryRationale: e.target.value})}
                            rows={4}
                            className="w-full bg-gray-950 border border-gray-700 rounded-md p-2 text-sm text-gray-200 focus:ring-primary-500 focus:border-primary-500"
                            placeholder="تحلیل تکنیکال، فاندامنتال، وضعیت کلی بازار و..."
                        />
                    </div>
                     <div>
                        <label className="block text-sm font-bold text-gray-300 mb-2">بازبینی و درس‌های آموخته شده</label>
                        <textarea
                            value={entry.review}
                            onChange={e => setEntry({...entry, review: e.target.value})}
                            rows={4}
                            className="w-full bg-gray-950 border border-gray-700 rounded-md p-2 text-sm text-gray-200 focus:ring-primary-500 focus:border-primary-500"
                            placeholder="چه چیزی خوب پیش رفت؟ چه اشتباهاتی رخ داد؟ برای معامله بعدی چه چیزی را تغییر می‌دهم؟"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-bold text-gray-300 mb-2 text-center">امتیاز به کیفیت اجرای معامله</label>
                        <StarRatingInput rating={entry.rating} setRating={(r) => setEntry({...entry, rating: r})} />
                    </div>
                </div>

                <div className="p-4 bg-gray-950 border-t border-gray-800 rounded-b-xl flex justify-end">
                    <button onClick={handleSave} className="bg-primary-600 hover:bg-primary-500 text-white font-bold py-2 px-6 rounded-lg text-sm">ذخیره یادداشت</button>
                </div>
            </div>
        </div>
    );
};
