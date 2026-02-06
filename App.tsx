import React, { useState, useEffect } from 'react';
import { Layout } from './components/Layout';
import { ControlPanel } from './components/ControlPanel';
import { CandleChart } from './components/charts/CandleChart';
import { SignalCard } from './components/SignalCard';
import { BacktestTable } from './components/BacktestTable';
import { NewsFeed } from './components/NewsFeed';
import { analyzeCrypto } from './services/geminiService';
import { AppState, Timeframe, OHLCV } from './types';

export default function App() {
  const [state, setState] = useState<AppState>({
    apiKey: process.env.API_KEY || null,
    symbol: 'BTC',
    timeframe: Timeframe.H1,
    loading: false,
    data: null,
    error: null,
  });

  // Initial load
  useEffect(() => {
    if (state.apiKey && !state.data && !state.loading && !state.error) {
        handleAnalyze(state.symbol, state.timeframe);
    }
  }, [state.apiKey]);

  const handleAnalyze = async (symbol: string, timeframe: Timeframe) => {
    const apiKey = process.env.API_KEY;

    if (!apiKey) {
      setState(s => ({ ...s, error: "کلید API یافت نشد. لطفا متغیر محیطی API_KEY را تنظیم کنید." }));
      return;
    }

    setState(s => ({ ...s, loading: true, error: null, symbol, timeframe }));

    try {
      const result = await analyzeCrypto(apiKey, symbol, timeframe);
      setState(s => ({ ...s, loading: false, data: result }));
    } catch (err: any) {
      setState(s => ({ ...s, loading: false, error: err.message }));
    }
  };

  return (
    <Layout>
      <ControlPanel 
        symbol={state.symbol} 
        timeframe={state.timeframe} 
        loading={state.loading}
        onAnalyze={handleAnalyze} 
      />

      {state.error && (
        <div className="container mx-auto px-4">
           <div className="bg-red-900/20 border border-red-800 text-red-200 p-4 rounded mb-6 text-sm flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <strong>خطا:</strong> {state.error}
          </div>
        </div>
      )}

      {state.data ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Main Chart Area - Spans 8 cols on LG, 9 on XL */}
          <div className="lg:col-span-8 xl:col-span-9 space-y-6">
            <CandleChart data={state.data.historicalData} symbol={state.data.symbol} />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
               {/* Technical Rationale */}
               <div className="bg-gray-900 border border-gray-800 rounded-lg p-5 hover:border-gray-600 transition-colors">
                 <h4 className="text-xs font-bold text-primary-400 uppercase mb-2 flex items-center gap-2">
                   <span className="w-2 h-2 bg-primary-500 rounded-full"></span>
                   تحلیل تکنیکال
                 </h4>
                 <p className="text-sm text-gray-300 leading-relaxed text-justify">{state.data.rationale.technical}</p>
               </div>
               
               {/* Fundamental Rationale */}
               <div className="bg-gray-900 border border-gray-800 rounded-lg p-5 hover:border-gray-600 transition-colors">
                 <h4 className="text-xs font-bold text-indigo-400 uppercase mb-2 flex items-center gap-2">
                    <span className="w-2 h-2 bg-indigo-500 rounded-full"></span>
                    تحلیل فاندامنتال
                 </h4>
                 <p className="text-sm text-gray-300 leading-relaxed text-justify">{state.data.rationale.fundamental}</p>
               </div>
            </div>

            <div className="h-96">
                <BacktestTable results={state.data.backtestResults} />
            </div>
          </div>

          {/* Sidebar - Spans 4 cols on LG, 3 on XL */}
          <div className="lg:col-span-4 xl:col-span-3 space-y-6 flex flex-col w-full">
            <div className="flex-1 w-full">
                <SignalCard data={state.data} />
            </div>
            <div className="flex-1 w-full">
                <NewsFeed news={state.data.news} />
            </div>
          </div>
        </div>
      ) : (
        /* Empty State */
        <div className="flex flex-col items-center justify-center h-[60vh] text-gray-600">
            <div className="w-20 h-20 border-2 border-gray-800 rounded-full flex items-center justify-center mb-6 bg-gray-900/50">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-gray-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
            </div>
            <p className="text-lg font-medium text-gray-500">در حال دریافت داده‌ها...</p>
            <p className="text-sm text-gray-600 mt-2">لطفا منتظر بمانید</p>
        </div>
      )}
    </Layout>
  );
}