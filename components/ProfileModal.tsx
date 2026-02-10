import React, { useState, useEffect } from 'react';
import { UserProfile, AutoPilotState } from '../types';

interface ProfileModalProps {
    isOpen: boolean;
    onClose: () => void;
    profile: UserProfile;
    onSave: (profile: UserProfile) => void;
    autoPilotState: AutoPilotState;
}

const avatars = ['avatar-1', 'avatar-2', 'avatar-3', 'avatar-4', 'avatar-5'];

const StatCard = ({ title, value, color = 'text-white' }: { title: string; value: string; color?: string }) => (
    <div className="bg-gray-950/50 p-3 rounded-lg border border-gray-800 text-center flex-1">
        <div className="text-xs text-gray-500 uppercase">{title}</div>
        <div className={`text-xl font-bold font-mono mt-1 ${color}`}>{value}</div>
    </div>
);

export const ProfileModal: React.FC<ProfileModalProps> = ({ isOpen, onClose, profile, onSave, autoPilotState }) => {
    const [localProfile, setLocalProfile] = useState<UserProfile>(profile);
    const [isCopied, setIsCopied] = useState(false);

    useEffect(() => {
        if (isOpen) setLocalProfile(profile);
    }, [isOpen, profile]);

    if (!isOpen) return null;

    const { tradeHistory, config } = autoPilotState;
    const totalTrades = tradeHistory.length;
    const winningTrades = tradeHistory.filter(t => t.pnl > 0).length;
    const winRate = totalTrades > 0 ? (winningTrades / totalTrades) * 100 : 0;
    const totalPnl = tradeHistory.reduce((acc, t) => acc + t.pnl, 0);
    const totalPnlPercent = (totalPnl / config.initialCapital) * 100;
    const pnlColor = totalPnl >= 0 ? 'text-green-400' : 'text-red-400';

    const handleSave = () => {
        onSave(localProfile);
    };
    
    const handleShare = () => {
        const text = `
        📊 عملکرد معامله‌گری من در کریپتو کوانت AI:

        - سود/زیان کل: ${totalPnl.toFixed(2)} USDT (${totalPnlPercent.toFixed(2)}%)
        - نرخ برد: ${winRate.toFixed(1)}%
        - کل معاملات: ${totalTrades}

        🚀 #CryptoQuantAI #TradingBot #Gemini
        `.trim();
        navigator.clipboard.writeText(text).then(() => {
            setIsCopied(true);
            setTimeout(() => setIsCopied(false), 2000);
        });
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4" onClick={onClose}>
            <div className="bg-gray-900 border border-gray-700 rounded-xl shadow-2xl w-full max-w-lg flex flex-col" onClick={e => e.stopPropagation()}>
                <div className="flex items-center justify-between p-4 border-b border-gray-800 bg-gray-950 rounded-t-xl">
                     <h2 className="text-xl font-bold text-white">پروفایل کاربری</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white p-1 rounded-full hover:bg-gray-800"><svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
                </div>

                <div className="p-6 space-y-6">
                    {/* Profile Editor */}
                    <div className="flex items-center gap-4">
                        <div className="w-20 h-20 bg-gray-800 rounded-full flex items-center justify-center text-4xl">
                            {localProfile.avatar === 'avatar-1' && '😎'}
                            {localProfile.avatar === 'avatar-2' && '🚀'}
                            {localProfile.avatar === 'avatar-3' && '🤖'}
                            {localProfile.avatar === 'avatar-4' && '⚡️'}
                            {localProfile.avatar === 'avatar-5' && '💎'}
                        </div>
                        <div className="flex-grow">
                             <label className="text-sm text-gray-400">نام کاربری</label>
                             <input type="text" value={localProfile.username} onChange={e => setLocalProfile({...localProfile, username: e.target.value})} className="mt-1 w-full bg-gray-950 border border-gray-700 rounded-md p-2 text-lg font-bold" />
                        </div>
                    </div>
                     <div>
                        <label className="text-sm text-gray-400">انتخاب آواتار</label>
                        <div className="mt-2 flex gap-2">
                            {avatars.map(avatar => (
                                <button key={avatar} onClick={() => setLocalProfile({...localProfile, avatar})} className={`w-12 h-12 rounded-full flex items-center justify-center text-2xl transition-all ${localProfile.avatar === avatar ? 'bg-primary-600 ring-2 ring-primary-400' : 'bg-gray-800 hover:bg-gray-700'}`}>
                                    {avatar === 'avatar-1' && '😎'}
                                    {avatar === 'avatar-2' && '🚀'}
                                    {avatar === 'avatar-3' && '🤖'}
                                    {avatar === 'avatar-4' && '⚡️'}
                                    {avatar === 'avatar-5' && '💎'}
                                </button>
                            ))}
                        </div>
                     </div>

                    {/* Performance Stats */}
                    <div>
                         <h3 className="text-md font-bold text-gray-300 mb-2">آمار عملکرد Auto-Pilot</h3>
                         <div className="flex gap-2">
                            <StatCard title="سود/زیان کل" value={`${totalPnlPercent.toFixed(2)}%`} color={pnlColor} />
                            <StatCard title="نرخ برد" value={`${winRate.toFixed(1)}%`} color={winRate > 50 ? 'text-green-400' : 'text-red-400'} />
                            <StatCard title="کل معاملات" value={totalTrades.toString()} />
                         </div>
                    </div>
                </div>

                <div className="p-4 bg-gray-950 border-t border-gray-800 rounded-b-xl flex justify-between items-center">
                    <button onClick={handleShare} className={`px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all ${isCopied ? 'bg-green-500/20 text-green-300' : 'bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300'}`}>
                        {isCopied ? 'کپی شد!' : 'اشتراک‌گذاری آمار'}
                    </button>
                    <button onClick={handleSave} className="bg-primary-600 hover:bg-primary-500 text-white font-bold py-2 px-6 rounded-lg text-sm">ذخیره پروفایل</button>
                </div>
            </div>
        </div>
    );
};
