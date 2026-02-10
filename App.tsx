import React, { useState, useEffect, useRef } from 'react';
import { ethers } from 'ethers';
import { v4 as uuidv4 } from 'uuid';
import { Layout } from './components/Layout';
import { ControlPanel } from './components/ControlPanel';
import { CandleChart } from './components/charts/CandleChart';
import { SignalCard } from './components/SignalCard';
import { NewsFeed } from './components/NewsFeed';
import { Databank } from './components/Databank';
import { ApiKeyModal } from './components/ApiKeyModal';
import { TypingEffect } from './components/TypingEffect';
import { BacktestStudio, strategyOptions } from './components/BacktestStudio';
import { TradeModal } from './components/TradeModal';
import { PricePrediction } from './components/PricePrediction';
import { AutoPilotPanel } from './components/AutoPilotPanel';
import { AutoPilotDashboard } from './components/AutoPilotDashboard';
import { AlertsModal } from './components/AlertsModal';
import { MarketScanner } from './components/MarketScanner';
import { TradingJournal } from './components/TradingJournal';
import { JournalEntryModal } from './components/JournalEntryModal';
import { ProfileModal } from './components/ProfileModal';
import { Toast } from './components/Toast';
import { analyzeCrypto } from './services/aiService';
import { runBacktest } from './services/backtestingService';
import { executeSimulatedTrade, executeLiveTrade } from './services/tradeService';
import { AutoPilotService } from './services/autoPilotService';
import { ExchangeService } from './services/exchangeService';
import { AppState, Timeframe, AnalysisResponse, OHLCV, StrategyType, BacktestResults, TradeParams, AutoPilotConfig, Alert, TradeHistory, JournalEntry, UserProfile, Exchange, AutoPilotMode, AIProvider } from './types';

// Extend the Window interface to include ethereum
declare global {
  interface Window {
    ethereum?: any;
  }
}

const autoPilotService = new AutoPilotService();

const initialAutoPilotState = {
  isEnabled: false,
  config: { 
      exchange: Exchange.Binance,
      mode: 'simulation' as AutoPilotMode,
      apiKey: '', 
      apiSecret: '', 
      passphrase: '',
      aiProvider: AIProvider.Gemini,
      ollamaModelName: 'llama3',
      hfModelName: 'meta-llama/Llama-3.1-70B-Instruct',
      groqModelName: 'llama3-70b-8192',
      initialCapital: 10000, 
      riskPerTrade: 1, 
      maxConcurrentTrades: 3, 
      leverage: 1,
      maxDrawdownStop: 20
  },
  portfolio: { balance: 10000, equity: 10000, pnl: 0 },
  openPositions: [],
  tradeHistory: [],
};

const initialUserProfile = {
    username: 'معامله‌گر ناشناس',
    avatar: `avatar-${Math.ceil(Math.random() * 5)}`,
}

export default function App() {
  const [state, setState] = useState<AppState>({
    apiKey: null, symbol: 'BTC', timeframe: Timeframe.H1, loading: false, data: null, error: null,
    showDatabank: false, showApiKeyModal: false, isAutoUpdating: false, livePrice: null,
    backtestTrades: [], equityCurve: null, allBacktestResults: null, userAddress: null, showTradeModal: false,
    currentView: 'manual', autoPilot: initialAutoPilotState,
    alerts: [], showAlersModal: false, scannerResults: [], isScanning: false,
    scannerProgress: { current: 0, total: 0, symbol: '' },
    userProfile: initialUserProfile, showProfileModal: false, showJournalModal: false, tradeForJournaling: null, toast: null,
    connectionStatus: 'idle',
  });
  
  const [tradeSignal, setTradeSignal] = useState<AnalysisResponse | null>(null);
  const [history, setHistory] = useState<AnalysisResponse[]>([]);
  const autoUpdateInterval = useRef<number | null>(null);
  const liveDataSyncInterval = useRef<number | null>(null);
  const websocket = useRef<WebSocket | null>(null);

  useEffect(() => {
    // Load state from local storage
    const storedKey = localStorage.getItem('gemini_api_key');
    if (storedKey) setState(s => ({ ...s, apiKey: storedKey })); 
    
    const storedHistory = localStorage.getItem('crypto_quant_databank');
    if (storedHistory) setHistory(JSON.parse(storedHistory));
    
    const storedAutoPilot = localStorage.getItem('crypto_quant_autopilot');
    if (storedAutoPilot) {
        const parsed = JSON.parse(storedAutoPilot);
        // Important: When loading from storage, we shouldn't automatically enable it for safety,
        // unless we want persistence of running state. Let's keep it disabled on reload for safety.
        parsed.isEnabled = false; 
        
        // Ensure defaults for new fields
        if (!parsed.config.aiProvider) parsed.config.aiProvider = AIProvider.Gemini;
        if (!parsed.config.hfModelName) parsed.config.hfModelName = 'meta-llama/Llama-3.1-70B-Instruct';
        if (!parsed.config.groqModelName) parsed.config.groqModelName = 'llama3-70b-8192';
        if (!parsed.config.maxDrawdownStop) parsed.config.maxDrawdownStop = 20;

        // CRITICAL: Hydrate the service with stored state
        autoPilotService.setState(parsed);
        setState(s => ({ ...s, autoPilot: parsed }));
    }
    const storedAlerts = localStorage.getItem('crypto_quant_alerts');
    if(storedAlerts) setState(s => ({ ...s, alerts: JSON.parse(storedAlerts)}));
    const storedProfile = localStorage.getItem('crypto_quant_profile');
    if(storedProfile) setState(s => ({...s, userProfile: JSON.parse(storedProfile)}));
  }, []);
  
  useEffect(() => {
    if (websocket.current) websocket.current.close();
    if (state.symbol) {
      const ws = new WebSocket(`wss://stream.binance.com:9443/ws/${state.symbol.toLowerCase()}usdt@trade`);
      websocket.current = ws;
      ws.onmessage = (event) => {
        const trade = JSON.parse(event.data);
        const newPrice = parseFloat(trade.p);
        
        setState(s => {
          const prevHistoryCount = s.autoPilot.tradeHistory.length;
          const prevEnabled = s.autoPilot.isEnabled;

          if (prevEnabled) {
            const updatedState = autoPilotService.checkPositions(newPrice, s.symbol);
            if(updatedState) {
                // Check if bot disabled itself (Circuit Breaker)
                if (prevEnabled && !updatedState.isEnabled) {
                    setToast("⚠️ توقف اضطراری: حد ضرر کل پورتفولیو فعال شد.");
                }

                if(s.autoPilot.config.mode === 'simulation' && updatedState.tradeHistory.length > prevHistoryCount) {
                    const newTrade = updatedState.tradeHistory[0];
                    setToast(`معامله ${newTrade.symbol} بسته شد.`, () => handleOpenJournalModal(newTrade));
                }
                return { ...s, autoPilot: updatedState, livePrice: { price: newPrice, isUp: !s.livePrice || newPrice >= s.livePrice.price }};
            }
          }
          return { ...s, livePrice: { price: newPrice, isUp: !s.livePrice || newPrice >= s.livePrice.price }};
        });
      };
      ws.onerror = (error) => console.error("WebSocket Error:", error);
      return () => ws.close();
    }
  }, [state.symbol, state.autoPilot.isEnabled, state.autoPilot.config.mode]);
  
  useEffect(() => {
    if (state.isAutoUpdating || state.autoPilot.isEnabled) {
      autoUpdateInterval.current = window.setInterval(() => { handleAnalyze(state.symbol, state.timeframe); }, 300000); 
    } else if (autoUpdateInterval.current) { clearInterval(autoUpdateInterval.current); }
    return () => { if (autoUpdateInterval.current) clearInterval(autoUpdateInterval.current); };
  }, [state.isAutoUpdating, state.autoPilot.isEnabled, state.symbol, state.timeframe]);

  useEffect(() => {
    const syncLivePortfolio = async () => {
        if (state.autoPilot.isEnabled && state.autoPilot.config.mode === 'live' && state.connectionStatus === 'success') {
            try {
                const { apiKey, apiSecret, exchange, passphrase } = state.autoPilot.config;
                const exchangeService = new ExchangeService(apiKey, apiSecret, exchange, passphrase);
                const { balance, equity } = await exchangeService.getAccountBalance();
                const updatedPortfolio = { balance, equity, pnl: equity - balance };
                setState(s => {
                    const newState = { ...s.autoPilot, portfolio: updatedPortfolio };
                    autoPilotService.setState(newState);
                    return { ...s, autoPilot: newState };
                });
            } catch (err: any) {
                console.error("Failed to sync live portfolio:", err);
            }
        }
    };
    
    syncLivePortfolio(); 
    if (state.autoPilot.isEnabled && state.autoPilot.config.mode === 'live') {
      liveDataSyncInterval.current = window.setInterval(syncLivePortfolio, 30000); 
    } else if (liveDataSyncInterval.current) {
        clearInterval(liveDataSyncInterval.current);
    }
    return () => { if (liveDataSyncInterval.current) clearInterval(liveDataSyncInterval.current); };
  }, [state.autoPilot.isEnabled, state.autoPilot.config.mode, state.connectionStatus]);

  const saveToHistory = (newData: AnalysisResponse) => { const updated = [newData, ...history].slice(0, 50); setHistory(updated); localStorage.setItem('crypto_quant_databank', JSON.stringify(updated)); };
  
  const handleAnalyze = async (symbol: string, timeframe: Timeframe, returnOnly = false): Promise<AnalysisResponse | null> => {
    const config = { ...state.autoPilot.config, apiKey: state.apiKey || '' };
    
    const needsGeminiKey = config.aiProvider === AIProvider.Gemini && !config.apiKey;
    const needsHFKey = config.aiProvider === AIProvider.HuggingFace && !config.apiKey;
    const needsGroqKey = config.aiProvider === AIProvider.Groq && !config.apiKey;

    if (needsGeminiKey || needsHFKey || needsGroqKey) {
      setState(s => ({ ...s, showApiKeyModal: true })); 
      let msg = "لطفا کلید API را وارد کنید.";
      if (needsGeminiKey) msg = "کلید Gemini مورد نیاز است.";
      if (needsHFKey) msg = "توکن Hugging Face مورد نیاز است.";
      if (needsGroqKey) msg = "کلید Groq مورد نیاز است.";
      setToast(msg);
      return null;
    }

    if(!returnOnly) { setState(s => ({ ...s, loading: true, error: null, symbol, timeframe, data: state.currentView === 'manual' ? null : s.data, backtestTrades: [], allBacktestResults: null, equityCurve: null })); }
    try {
      const result = await analyzeCrypto(config, symbol, timeframe);
      if(returnOnly) return result;
      
      if(state.autoPilot.isEnabled) {
          const updatedState = await autoPilotService.onSignal(result); 
          if (updatedState) {
              setState(s => ({...s, autoPilot: updatedState}));
              // Save state after signal processing
              localStorage.setItem('crypto_quant_autopilot', JSON.stringify(updatedState));
          }
      }
      
      setState(s => ({ ...s, loading: false, data: result }));
      saveToHistory(result); 
      runAllBacktests(result.historicalData);
      return result;
    } catch (err: any) { setState(s => ({ ...s, loading: false, error: err.message, data: null })); return null; }
  };
  
  const runAllBacktests = (historicalData: OHLCV[]) => { 
      const results = strategyOptions.map(s => {
          const actualParams: Record<string, number> = {};
          Object.keys(s.params).forEach(key => {
              actualParams[key] = Number(s.params[key].default);
          });
          return runBacktest(s.value as StrategyType, actualParams, historicalData);
      });
      
      if (results.length > 0) { 
          const bestResult = [...results].sort((a,b) => b.totalProfitPercent - a.totalProfitPercent)[0]; 
          setState(s => ({ ...s, allBacktestResults: results, backtestTrades: bestResult.trades, equityCurve: bestResult.equityCurve })); 
      } 
  };
  
  const handleSaveSettings = (key: string, provider: AIProvider, ollamaModel: string, hfModel: string, groqModel: string) => { 
      localStorage.setItem('gemini_api_key', key); 
      const newAutoPilotConfig = { ...state.autoPilot.config, apiKey: key, aiProvider: provider, ollamaModelName: ollamaModel, hfModelName: hfModel, groqModelName: groqModel };
      const newAutoPilotState = { ...state.autoPilot, config: newAutoPilotConfig };
      localStorage.setItem('crypto_quant_autopilot', JSON.stringify(newAutoPilotState));
      setState(s => ({ ...s, apiKey: key, autoPilot: newAutoPilotState, showApiKeyModal: false, error: null })); 
      autoPilotService.setState(newAutoPilotState);
  };
  
  const loadFromHistory = (item: AnalysisResponse) => { setState(s => ({ ...s, data: item, symbol: item.symbol, error: null, backtestTrades: [], equityCurve: null, allBacktestResults: null })); runAllBacktests(item.historicalData); };
  const handleStrategySelect = (result: BacktestResults) => { setState(s => ({ ...s, backtestTrades: result.trades, equityCurve: result.equityCurve })); };
  const handleConnectWallet = async () => { if (window.ethereum) { try { const provider = new ethers.BrowserProvider(window.ethereum); await provider.send("eth_requestAccounts", []); const signer = await provider.getSigner(); const address = await signer.getAddress(); setState(s => ({ ...s, userAddress: address, error: null })); } catch (error) { console.error("Wallet connection error:", error); setState(s => ({ ...s, error: "Connection to wallet was rejected." })); } } else { setState(s => ({ ...s, error: "MetaMask wallet not found." })); } };
  const handleOpenTradeModal = (signal: AnalysisResponse) => { setTradeSignal(signal); setState(s => ({ ...s, showTradeModal: true })); };
  
  const handleConfirmTrade = async (params: Omit<TradeParams, 'signalData'>) => {
    if (!tradeSignal) return;
    setState(s => ({ ...s, loading: true, error: null }));
    try {
      const isLive = state.autoPilot.config.mode === 'live';
      if (isLive) {
        const result = await executeLiveTrade({ ...params, signalData: tradeSignal }, state.autoPilot.config);
        setToast(`سفارش ${result.side} برای ${result.symbol} با موفقیت ثبت شد.`);
      } else {
        const result = await executeSimulatedTrade({ ...params, signalData: tradeSignal });
        setToast(`تراکنش شبیه‌سازی شده با موفقیت امضا شد.`);
      }
    } catch (error: any) {
      setState(s => ({ ...s, error: error.message }));
      setToast(`خطا: ${error.message}`);
    } finally {
      setState(s => ({ ...s, loading: false, showTradeModal: false }));
      setTradeSignal(null);
    }
  };

  const handleAutoPilotConfigChange = (config: AutoPilotConfig) => { let newPortfolio = state.autoPilot.portfolio; if (state.autoPilot.config.mode === 'simulation' && config.initialCapital !== state.autoPilot.config.initialCapital) { newPortfolio = { ...state.autoPilot.portfolio, balance: config.initialCapital, equity: config.initialCapital }; } const newState = { ...state.autoPilot, config, portfolio: newPortfolio }; setState(s => ({...s, autoPilot: newState, connectionStatus: 'idle'})); autoPilotService.setState(newState); localStorage.setItem('crypto_quant_autopilot', JSON.stringify(newState)); };
  const handleAutoPilotToggle = (isEnabled: boolean) => { const newState = { ...state.autoPilot, isEnabled }; setState(s => ({...s, autoPilot: newState})); autoPilotService.setState(newState); };
  const handleSaveAlerts = (alerts: Alert[]) => { setState(s => ({...s, alerts, showAlersModal: false})); localStorage.setItem('crypto_quant_alerts', JSON.stringify(alerts)); };
  const handleStartScan = async () => { setState(s => ({ ...s, isScanning: true, scannerResults: [], error: null })); const coinsToScan = ['BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'ADA']; const results: AnalysisResponse[] = []; for(let i=0; i < coinsToScan.length; i++) { const coin = coinsToScan[i]; setState(s => ({...s, scannerProgress: { current: i, total: i === 0 ? coinsToScan.length : state.scannerProgress.total, symbol: coin }})); const result = await handleAnalyze(coin, state.timeframe, true); if(result) results.push(result); await new Promise(resolve => setTimeout(resolve, 2000)); } setState(s => ({ ...s, isScanning: false, scannerResults: results })); };
  const handleLoadScanResult = (result: AnalysisResponse) => { setState(s => ({ ...s, data: result, symbol: result.symbol, currentView: 'manual', error: null })); runAllBacktests(result.historicalData); };
  
  const handleOpenJournalModal = (trade: TradeHistory) => { setState(s => ({ ...s, tradeForJournaling: trade, showJournalModal: true })); };
  const handleSaveJournalEntry = (tradeId: string, entry: JournalEntry) => { const updatedHistory = state.autoPilot.tradeHistory.map(t => t.id === tradeId ? {...t, journal: entry} : t); const newAutoPilotState = {...state.autoPilot, tradeHistory: updatedHistory }; setState(s => ({ ...s, autoPilot: newAutoPilotState, showJournalModal: false, tradeForJournaling: null })); localStorage.setItem('crypto_quant_autopilot', JSON.stringify(newAutoPilotState)); };
  const handleSaveProfile = (profile: UserProfile) => { setState(s => ({...s, userProfile: profile, showProfileModal: false})); localStorage.setItem('crypto_quant_profile', JSON.stringify(profile)); };
  const setToast = (message: string, onClick?: () => void) => { setState(s => ({ ...s, toast: { message, id: Date.now(), onClick } })); };
  
  const handleTestConnection = async () => {
    const { apiKey, apiSecret, exchange, passphrase } = state.autoPilot.config;
    if (!apiKey || !apiSecret) { setToast("لطفا کلید API و Secret را وارد کنید."); return; }
    setState(s => ({...s, connectionStatus: 'testing', error: null}));
    try {
        const exchangeService = new ExchangeService(apiKey, apiSecret, exchange, passphrase);
        await exchangeService.testConnection();
        setState(s => ({...s, connectionStatus: 'success'}));
        setToast("اتصال به صرافی با موفقیت برقرار شد.");
    } catch(err: any) {
        setState(s => ({...s, connectionStatus: 'failed', error: err.message}));
        setToast(`خطا در اتصال: ${err.message}`);
    }
  }

  return (
    <Layout 
        userAddress={state.userAddress} onConnectWallet={handleConnectWallet}
        currentView={state.currentView} onViewChange={(view) => setState(s => ({...s, currentView: view}))}
        onOpenAlerts={() => setState(s => ({...s, showAlersModal: true}))}
        activeAlertsCount={state.alerts.filter(a => a.isEnabled).length}
        onOpenProfile={() => setState(s => ({...s, showProfileModal: true}))}
    >
      <div className="relative">
        {state.currentView === 'manual' && (
          <>
            <div className="flex flex-col md:flex-row gap-4 mb-6 sticky top-16 z-40 bg-gray-950/80 backdrop-blur-sm py-3 -mt-3">
              <div className="flex-grow"> <ControlPanel symbol={state.symbol} timeframe={state.timeframe} loading={state.loading} onAnalyze={handleAnalyze} isAutoUpdating={state.isAutoUpdating} onAutoUpdateToggle={(enabled) => setState(s => ({...s, isAutoUpdating: enabled}))} /> </div>
              <div className="flex gap-2 w-full md:w-auto justify-end items-center">
                  <button onClick={() => setState(s => ({ ...s, showDatabank: true }))} className="bg-gray-900 hover:bg-gray-800 text-gray-300 border border-gray-700 px-4 rounded-lg flex items-center justify-center gap-2 transition-all shadow-sm flex-1 md:flex-initial h-[50px]"> <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-primary-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" /></svg> <span className="font-bold text-sm hidden sm:inline">Databank</span><span className="bg-gray-800 text-xs px-2 py-0.5 rounded-full border border-gray-700 font-mono">{history.length}</span> </button>
                  <button onClick={() => setState(s => ({ ...s, showApiKeyModal: true }))} className="bg-gray-900 hover:bg-gray-800 text-gray-300 border border-gray-700 p-2.5 rounded-lg flex items-center justify-center gap-2 transition-all shadow-sm h-[50px] w-[50px]"> <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.532 1.532 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.532 1.532 0 01-.947-2.287c1.561-.379-1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" /></svg> </button>
              </div>
            </div>
            {state.error && (<div className="bg-red-900/20 border border-red-800 text-red-200 p-4 rounded mb-6"><strong>خطا:</strong> {state.error}</div>)}
            {state.data ? ( <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"> <div className="lg:col-span-8 xl:col-span-9 space-y-6"><CandleChart analysisData={state.data} livePrice={state.livePrice} trades={state.backtestTrades} equityCurve={state.equityCurve} /><div className="grid grid-cols-1 md:grid-cols-2 gap-6"><div className="bg-gray-900 border border-gray-800 rounded-lg p-5"><h4 className="text-xs font-bold text-primary-400 uppercase mb-2">تحلیل تکنیکال</h4><TypingEffect text={state.data.rationale.technical} /></div><div className="bg-gray-900 border border-gray-800 rounded-lg p-5"><h4 className="text-xs font-bold text-indigo-400 uppercase mb-2">تحلیل فاندامنتال</h4><TypingEffect text={state.data.rationale.fundamental} /></div></div><BacktestStudio historicalData={state.data.historicalData} onStrategySelect={handleStrategySelect} suggestedStrategy={state.data.rationale.suggestedStrategy} allBacktestResults={state.allBacktestResults} /></div> <div className="lg:col-span-4 xl:col-span-3 space-y-6 flex flex-col w-full"><SignalCard data={state.data} userAddress={state.userAddress} onExecute={handleOpenTradeModal} /><PricePrediction prediction={state.data.prediction} currentPrice={state.data.currentPrice} /><NewsFeed news={state.data.news} /></div> </div> ) : ( <div className="flex flex-col items-center justify-center h-[60vh] text-gray-600"> {state.loading ? ( <><div className="w-16 h-16 border-4 border-gray-700 border-t-primary-500 rounded-full animate-spin mb-6"></div><p>در حال انجام تحلیل...</p></> ) : !state.error && ( <><div className="w-20 h-20 text-gray-700 mb-6"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg></div><p>{history.length > 0 ? "یک تحلیل جدید انجام دهید" : "برای شروع تحلیل، نماد را انتخاب کنید"}</p></> )} </div> )}
          </>
        )}
        {state.currentView === 'autopilot' && ( <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"> <div className="lg:col-span-4"><AutoPilotPanel config={state.autoPilot.config} isEnabled={state.autoPilot.isEnabled} onConfigChange={handleAutoPilotConfigChange} onToggle={handleAutoPilotToggle} onTestConnection={handleTestConnection} connectionStatus={state.connectionStatus} /></div> <div className="lg:col-span-8"><AutoPilotDashboard autoPilotState={state.autoPilot} livePrice={state.livePrice?.price} symbol={state.symbol}/></div> </div> )}
        {state.currentView === 'scanner' && ( <MarketScanner isScanning={state.isScanning} progress={state.scannerProgress} results={state.scannerResults} onStartScan={handleStartScan} onLoadResult={handleLoadScanResult} /> )}
        {state.currentView === 'journal' && ( <TradingJournal trades={state.autoPilot.tradeHistory} onOpenJournal={handleOpenJournalModal} /> )}
        
        {state.showDatabank && <Databank history={history} onLoad={loadFromHistory} onClear={() => setHistory([])} onClose={() => setState(s => ({ ...s, showDatabank: false }))} />}
        {state.showApiKeyModal && <ApiKeyModal onSave={handleSaveSettings} onClose={() => setState(s => ({ ...s, showApiKeyModal: false }))} currentKey={state.apiKey} currentProvider={state.autoPilot.config.aiProvider} currentOllamaModel={state.autoPilot.config.ollamaModelName} currentHfModel={state.autoPilot.config.hfModelName} currentGroqModel={state.autoPilot.config.groqModelName} />}
        {state.showTradeModal && tradeSignal && ( <TradeModal isOpen={state.showTradeModal} onClose={() => setState(s => ({...s, showTradeModal: false}))} signalData={tradeSignal} onConfirm={handleConfirmTrade} config={state.autoPilot.config} /> )}
        {state.showAlersModal && <AlertsModal isOpen={state.showAlersModal} onClose={() => setState(s => ({...s, showAlersModal: false}))} alerts={state.alerts} onSave={handleSaveAlerts} />}
        {state.showProfileModal && <ProfileModal isOpen={state.showProfileModal} onClose={() => setState(s => ({...s, showProfileModal: false}))} profile={state.userProfile} onSave={handleSaveProfile} autoPilotState={state.autoPilot} />}
        {state.showJournalModal && state.tradeForJournaling && <JournalEntryModal isOpen={state.showJournalModal} onClose={() => setState(s => ({...s, showJournalModal: false, tradeForJournaling: null}))} trade={state.tradeForJournaling} onSave={handleSaveJournalEntry} />}
        {state.toast && <Toast key={state.toast.id} message={state.toast.message} onClick={state.toast.onClick} onDismiss={() => setState(s=>({...s, toast: null}))} />}
      </div>
    </Layout>
  );
}