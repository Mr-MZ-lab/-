import React, { useState, useEffect } from 'react';
import { AutoPilotConfig, Exchange, AutoPilotMode, AIProvider } from '../types';

interface AutoPilotPanelProps {
    config: AutoPilotConfig;
    isEnabled: boolean;
    onConfigChange: (config: AutoPilotConfig) => void;
    onToggle: (isEnabled: boolean) => void;
    onTestConnection: () => void;
    connectionStatus: 'idle' | 'testing' | 'success' | 'failed';
}

export const AutoPilotPanel: React.FC<AutoPilotPanelProps> = ({ config, isEnabled, onConfigChange, onToggle, onTestConnection, connectionStatus }) => {
    const [localConfig, setLocalConfig] = useState<AutoPilotConfig>(config);

    useEffect(() => {
        setLocalConfig(config);
    }, [config]);

    const handleSave = () => {
        onConfigChange(localConfig);
        alert("تنظیمات ذخیره شد.");
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        
        let processedValue: string | number | Exchange | AutoPilotMode | AIProvider = value;
        if (type === 'number') {
            processedValue = Number(value);
        }

        setLocalConfig(prev => ({
            ...prev,
            [name]: processedValue,
        }));
    };

    const isLiveMode = localConfig.mode === 'live';
    const needsPassphrase = isLiveMode && (localConfig.exchange === Exchange.KuCoin || localConfig.exchange === Exchange.OKX);
    const isOllama = localConfig.aiProvider === AIProvider.Ollama;
    const isHuggingFace = localConfig.aiProvider === AIProvider.HuggingFace;
    const isGroq = localConfig.aiProvider === AIProvider.Groq;

    return (
        <div className="bg-gray-900 border border-gray-800 rounded-lg h-full flex flex-col">
            <div className="p-4 border-b border-gray-800 bg-gray-850 flex justify-between items-center">
                <h3 className="text-sm font-bold text-gray-300 tracking-wider">تنظیمات خلبان خودکار</h3>
                <div className="flex items-center gap-3">
                    <span className={`text-xs font-bold ${isEnabled ? 'text-green-400' : 'text-red-400'}`}>{isEnabled ? 'فعال' : 'غیرفعال'}</span>
                    <button
                        role="switch"
                        aria-checked={isEnabled}
                        onClick={() => onToggle(!isEnabled)}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${isEnabled ? 'bg-primary-600' : 'bg-gray-700'}`}
                        disabled={isLiveMode && connectionStatus !== 'success'}
                    >
                        <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${isEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                </div>
            </div>

            <div className="p-4 space-y-4 overflow-auto custom-scrollbar flex-grow">
                {/* AI Provider */}
                <div className="space-y-3">
                    <div>
                        <label className="text-xs text-gray-400">تأمین‌کننده هوش مصنوعی</label>
                        <select name="aiProvider" value={localConfig.aiProvider} onChange={handleInputChange} className="mt-1 w-full bg-gray-950 border border-gray-700 rounded-md p-2 text-xs">
                            <option value={AIProvider.Gemini}>Gemini (Cloud)</option>
                            <option value={AIProvider.Groq}>Groq (Free/Fast)</option>
                            <option value={AIProvider.HuggingFace}>Hugging Face (Serverless)</option>
                            <option value={AIProvider.Ollama}>Ollama (Local)</option>
                        </select>
                    </div>
                    {isOllama && (
                         <div>
                            <label className="text-xs text-gray-400">نام مدل Ollama</label>
                            <input type="text" name="ollamaModelName" value={localConfig.ollamaModelName} onChange={handleInputChange} className="mt-1 w-full bg-gray-950 border border-gray-700 rounded-md p-2 text-xs font-mono" placeholder="e.g., llama3"/>
                        </div>
                    )}
                    {isHuggingFace && (
                         <div>
                            <label className="text-xs text-gray-400">نام مدل Hugging Face</label>
                            <input type="text" name="hfModelName" value={localConfig.hfModelName} onChange={handleInputChange} className="mt-1 w-full bg-gray-950 border border-gray-700 rounded-md p-2 text-xs font-mono" placeholder="meta-llama/Llama-3.1-70B-Instruct"/>
                        </div>
                    )}
                     {isGroq && (
                         <div>
                            <label className="text-xs text-gray-400">نام مدل Groq</label>
                            <input type="text" name="groqModelName" value={localConfig.groqModelName} onChange={handleInputChange} className="mt-1 w-full bg-gray-950 border border-gray-700 rounded-md p-2 text-xs font-mono" placeholder="llama3-70b-8192"/>
                        </div>
                    )}
                </div>

                {/* Mode & Exchange Selection */}
                <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-800">
                     <div>
                        <label className="text-xs text-gray-400">حالت معامله</label>
                         <select name="mode" value={localConfig.mode} onChange={handleInputChange} className="mt-1 w-full bg-gray-950 border border-gray-700 rounded-md p-2 text-xs">
                             <option value="simulation">شبیه‌سازی</option>
                             <option value="live">معاملات واقعی</option>
                         </select>
                    </div>
                    <div>
                        <label className="text-xs text-gray-400">صرافی</label>
                        <select name="exchange" value={localConfig.exchange} onChange={handleInputChange} className="mt-1 w-full bg-gray-950 border border-gray-700 rounded-md p-2 text-xs" disabled={!isLiveMode}>
                           <option value={Exchange.Binance}>Binance (Spot)</option>
                           <option value={Exchange.OKX}>OKX (Spot)</option>
                           <option value={Exchange.KuCoin}>KuCoin (Spot)</option>
                        </select>
                    </div>
                </div>

                {isLiveMode && (
                    <>
                         <div className={`text-xs p-3 rounded-lg border bg-red-900/20 border-red-700/50 text-red-200`}>
                            <strong className="block mb-1">⚠️ هشدار امنیتی بسیار مهم</strong>
                            شما در حالت "معاملات واقعی" هستید. وارد کردن کلیدهای API در مرورگر ریسک بالایی دارد. با مسئولیت کامل خود ادامه دهید.
                        </div>
                        <div>
                            <label className="text-xs text-gray-400">Exchange API Key</label>
                            <input type="password" name="apiKey" value={localConfig.apiKey} onChange={handleInputChange} className="mt-1 w-full bg-gray-950 border border-gray-700 rounded-md p-2 text-xs font-mono" />
                        </div>
                        <div>
                            <label className="text-xs text-gray-400">Exchange API Secret</label>
                            <input type="password" name="apiSecret" value={localConfig.apiSecret} onChange={handleInputChange} className="mt-1 w-full bg-gray-950 border border-gray-700 rounded-md p-2 text-xs font-mono" />
                        </div>
                        {needsPassphrase && (
                             <div>
                                <label className="text-xs text-gray-400">Passphrase</label>
                                <input type="password" name="passphrase" value={localConfig.passphrase || ''} onChange={handleInputChange} className="mt-1 w-full bg-gray-950 border border-gray-700 rounded-md p-2 text-xs font-mono" />
                            </div>
                        )}
                        <button onClick={onTestConnection} disabled={connectionStatus === 'testing'} className="w-full flex items-center justify-center gap-2 text-sm py-2 px-4 rounded-lg bg-indigo-600/20 text-indigo-300 hover:bg-indigo-600/30 border border-indigo-500/30 disabled:opacity-50">
                            {connectionStatus === 'testing' && <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>}
                            {connectionStatus === 'success' && '✅ اتصال موفق'}
                            {connectionStatus === 'failed' && '❌ اتصال ناموفق'}
                            {connectionStatus === 'idle' && 'تست اتصال به صرافی'}
                            {connectionStatus === 'testing' && 'در حال تست...'}
                        </button>
                    </>
                )}

                <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-800">
                    <div>
                        <label className="text-xs text-gray-400">سرمایه اولیه (USDT)</label>
                        <input type="number" name="initialCapital" value={localConfig.initialCapital} onChange={handleInputChange} className="mt-1 w-full bg-gray-950 border border-gray-700 rounded-md p-2 text-xs font-mono" disabled={isLiveMode} />
                    </div>
                     <div>
                        <label className="text-xs text-gray-400">ریسک در هر معامله (%)</label>
                        <input type="number" name="riskPerTrade" value={localConfig.riskPerTrade} onChange={handleInputChange} className="mt-1 w-full bg-gray-950 border border-gray-700 rounded-md p-2 text-xs font-mono" />
                    </div>
                </div>
                 <div className="grid grid-cols-2 gap-4">
                     <div>
                        <label className="text-xs text-gray-400">اهرم (Leverage)</label>
                        <input type="number" name="leverage" value={localConfig.leverage} onChange={handleInputChange} className="mt-1 w-full bg-gray-950 border border-gray-700 rounded-md p-2 text-xs font-mono" disabled={isLiveMode} />
                         {isLiveMode && <p className="text-xs text-yellow-400 mt-1">فقط برای شبیه‌سازی کاربرد دارد.</p>}
                    </div>
                     <div>
                        <label className="text-xs text-gray-400">حداکثر معاملات باز</label>
                        <input type="number" name="maxConcurrentTrades" value={localConfig.maxConcurrentTrades} onChange={handleInputChange} className="mt-1 w-full bg-gray-950 border border-gray-700 rounded-md p-2 text-xs font-mono" />
                    </div>
                </div>
                <div>
                     <label className="text-xs text-gray-400 text-red-300">حد ضرر کل (توقف اضطراری) %</label>
                     <input type="number" name="maxDrawdownStop" value={localConfig.maxDrawdownStop} onChange={handleInputChange} className="mt-1 w-full bg-gray-950 border border-red-900/50 rounded-md p-2 text-xs font-mono text-red-200" placeholder="e.g. 20" />
                     <p className="text-[10px] text-gray-500 mt-1">اگر ضرر کل پورتفولیو از این مقدار بیشتر شود، ربات متوقف می‌شود.</p>
                </div>
            </div>

            <div className="p-4 border-t border-gray-800 bg-gray-850 mt-auto">
                <button onClick={handleSave} className="w-full bg-primary-600 hover:bg-primary-500 text-white font-bold py-2 px-4 rounded-lg transition-colors">
                    ذخیره تنظیمات
                </button>
            </div>
        </div>
    );
};