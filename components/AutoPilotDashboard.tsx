import React from 'react';
import { AutoPilotState } from '../types';

interface AutoPilotDashboardProps {
    autoPilotState: AutoPilotState;
    livePrice?: number;
    symbol: string;
}

const StatCard = ({ title, value, color = 'text-white' }: { title: string; value: string; color?: string }) => (
    <div className="bg-gray-950/50 p-3 rounded-lg border border-gray-800 text-center">
        <div className="text-xs text-gray-500 uppercase">{title}</div>
        <div className={`text-xl font-bold font-mono mt-1 ${color}`}>{value}</div>
    </div>
);

export const AutoPilotDashboard: React.FC<AutoPilotDashboardProps> = ({ autoPilotState, livePrice, symbol }) => {
    const { isEnabled, portfolio, openPositions, tradeHistory, config } = autoPilotState;

    const totalTrades = tradeHistory.length;
    const winningTrades = tradeHistory.filter(t => t.pnl > 0).length;
    const winRate = totalTrades > 0 ? (winningTrades / totalTrades) * 100 : 0;
    
    const pnlColor = portfolio.equity > config.initialCapital ? 'text-green-400' : 'text-red-400';

    return (
        <div className="bg-gray-900 border border-gray-800 rounded-lg h-full flex flex-col">
            <div className="p-4 border-b border-gray-800 bg-gray-850 flex justify-between items-center">
                <h3 className="text-sm font-bold text-gray-300 tracking-wider">داشبورد مانیتورینگ</h3>
                <span className={`text-xs font-bold px-3 py-1 rounded-full ${isEnabled ? 'bg-green-500/20 text-green-300' : 'bg-red-500/20 text-red-300'}`}>
                    {isEnabled ? '● در حال اجرا' : '● متوقف'}
                </span>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-3">
                <StatCard title="موجودی نهایی" value={`$${portfolio.equity.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`} color={pnlColor} />
                <StatCard title="سود/زیان کل" value={`${(portfolio.equity - config.initialCapital).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`} color={pnlColor} />
                <StatCard title="نرخ برد" value={`${winRate.toFixed(1)}%`} color={winRate > 50 ? 'text-green-400' : 'text-red-400'}/>
                <StatCard title="پوزیشن‌های باز" value={openPositions.length.toString()} />
            </div>

            {/* Open Positions Table */}
            <div className="px-3 pb-3 flex-grow flex flex-col min-h-0">
                <h4 className="text-xs font-bold text-gray-400 uppercase mb-2">پوزیشن‌های باز</h4>
                <div className="flex-grow overflow-auto custom-scrollbar border border-gray-800 rounded-lg bg-gray-950/50">
                    {openPositions.length > 0 ? (
                        <table className="w-full text-xs text-right">
                             <thead className="text-gray-500 uppercase bg-gray-850 sticky top-0">
                                <tr>
                                    <th className="px-2 py-2 font-medium">نماد</th>
                                    <th className="px-2 py-2 font-medium text-center">جهت</th>
                                    <th className="px-2 py-2 font-medium">قیمت ورود</th>
                                    <th className="px-2 py-2 font-medium">حد ضرر</th>
                                    <th className="px-2 py-2 font-medium">حد سود</th>
                                    <th className="px-2 py-2 font-medium text-center">سود/زیان</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-800">
                                {openPositions.map(pos => {
                                    const currentPnl = (livePrice && pos.symbol.toUpperCase() === symbol.toUpperCase()) 
                                        ? (pos.direction === 'LONG' ? livePrice - pos.entryPrice : pos.entryPrice - livePrice) * (pos.size / pos.entryPrice)
                                        : 0;
                                    const pnlColor = currentPnl >= 0 ? 'text-green-500' : 'text-red-500';
                                    return (
                                        <tr key={pos.id}>
                                            <td className="px-2 py-1.5 font-mono text-gray-200">{pos.symbol}</td>
                                            <td className="px-2 py-1.5 text-center"><span className={`font-bold ${pos.direction === 'LONG' ? 'text-green-400' : 'text-red-400'}`}>{pos.direction}</span></td>
                                            <td className="px-2 py-1.5 font-mono text-gray-300">{pos.entryPrice.toFixed(2)}</td>
                                            <td className="px-2 py-1.5 font-mono text-gray-400">{pos.stopLoss.toFixed(2)}</td>
                                            <td className="px-2 py-1.5 font-mono text-gray-400">{pos.takeProfit.toFixed(2)}</td>
                                            <td className={`px-2 py-1.5 font-mono text-center font-bold ${pnlColor}`}>{currentPnl.toFixed(2)}$</td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    ) : (
                        <div className="flex items-center justify-center h-full text-gray-600"><p>هیچ پوزیشن بازی وجود ندارد.</p></div>
                    )}
                </div>
            </div>

            {/* Trade History Table */}
            <div className="px-3 pb-3 flex-grow flex flex-col min-h-0">
                <h4 className="text-xs font-bold text-gray-400 uppercase mb-2">تاریخچه معاملات</h4>
                <div className="flex-grow overflow-auto custom-scrollbar border border-gray-800 rounded-lg bg-gray-950/50">
                     {tradeHistory.length > 0 ? (
                        <table className="w-full text-xs text-right">
                             <thead className="text-gray-500 uppercase bg-gray-850 sticky top-0">
                                <tr>
                                    <th className="px-2 py-2 font-medium">نماد</th>
                                    <th className="px-2 py-2 font-medium text-center">جهت</th>
                                    <th className="px-2 py-2 font-medium">ورود</th>
                                    <th className="px-2 py-2 font-medium">خروج</th>
                                    <th className="px-2 py-2 font-medium text-center">سود $</th>
                                    <th className="px-2 py-2 font-medium text-center">سود %</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-800">
                                {tradeHistory.map(trade => (
                                    <tr key={trade.id}>
                                        <td className="px-2 py-1.5 font-mono text-gray-200">{trade.symbol}</td>
                                        <td className="px-2 py-1.5 text-center"><span className={`font-bold ${trade.direction === 'LONG' ? 'text-green-400' : 'text-red-400'}`}>{trade.direction}</span></td>
                                        <td className="px-2 py-1.5 font-mono text-gray-300">{trade.entryPrice.toFixed(2)}</td>
                                        <td className="px-2 py-1.5 font-mono text-gray-300">{trade.exitPrice.toFixed(2)}</td>
                                        <td className={`px-2 py-1.5 font-mono text-center font-bold ${trade.pnl >= 0 ? 'text-green-500' : 'text-red-500'}`}>{trade.pnl.toFixed(2)}</td>
                                        <td className={`px-2 py-1.5 font-mono text-center font-bold ${trade.pnlPercent >= 0 ? 'text-green-500' : 'text-red-500'}`}>{trade.pnlPercent.toFixed(2)}%</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                     ) : (
                        <div className="flex items-center justify-center h-full text-gray-600"><p>هنوز معامله‌ای ثبت نشده است.</p></div>
                    )}
                </div>
            </div>
        </div>
    );
};
