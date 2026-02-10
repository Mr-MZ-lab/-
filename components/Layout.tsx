import React from 'react';

interface LayoutProps {
  children: React.ReactNode;
  userAddress: string | null;
  onConnectWallet: () => void;
  currentView: 'manual' | 'autopilot' | 'scanner' | 'journal';
  onViewChange: (view: 'manual' | 'autopilot' | 'scanner' | 'journal') => void;
  onOpenAlerts: () => void;
  activeAlertsCount: number;
  onOpenProfile: () => void;
}

export const Layout: React.FC<LayoutProps> = ({ children, userAddress, onConnectWallet, currentView, onViewChange, onOpenAlerts, activeAlertsCount, onOpenProfile }) => {
  
  const getShortAddress = (address: string) => `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 flex flex-col font-sans selection:bg-primary-500 selection:text-white" dir="rtl">
      <header className="border-b border-gray-800 bg-gray-900 sticky top-0 z-50 shadow-md">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-primary-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect>
              <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path>
            </svg>
            <h1 className="text-xl font-bold tracking-tight bg-gradient-to-l from-primary-500 to-indigo-400 bg-clip-text text-transparent">
              کریپتو <span className="text-gray-400 font-light">کوانت</span>
            </h1>
          </div>
          <div className="flex items-center gap-2 md:gap-4">
              {/* View Switcher */}
              <div className="bg-gray-950 p-1 rounded-lg border border-gray-700 flex items-center">
                  <button onClick={() => onViewChange('manual')} className={`px-3 py-1 text-xs font-bold rounded ${currentView === 'manual' ? 'bg-primary-600 text-white' : 'text-gray-400 hover:bg-gray-800'}`}>تحلیل</button>
                  <button onClick={() => onViewChange('autopilot')} className={`px-3 py-1 text-xs font-bold rounded ${currentView === 'autopilot' ? 'bg-primary-600 text-white' : 'text-gray-400 hover:bg-gray-800'}`}>خلبان خودکار</button>
                  <button onClick={() => onViewChange('scanner')} className={`px-3 py-1 text-xs font-bold rounded ${currentView === 'scanner' ? 'bg-primary-600 text-white' : 'text-gray-400 hover:bg-gray-800'}`}>اسکنر</button>
                  <button onClick={() => onViewChange('journal')} className={`px-3 py-1 text-xs font-bold rounded ${currentView === 'journal' ? 'bg-primary-600 text-white' : 'text-gray-400 hover:bg-gray-800'}`}>ژورنال</button>
              </div>
              
              {/* Action Buttons */}
              <div className="flex items-center gap-2">
                  <button onClick={onOpenAlerts} className="relative bg-gray-800 hover:bg-gray-700 text-gray-300 p-2.5 rounded-lg transition-colors">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" /></svg>
                      {activeAlertsCount > 0 && (
                          <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-white text-[10px] font-bold">{activeAlertsCount}</span>
                      )}
                  </button>
                  <button onClick={onOpenProfile} className="bg-gray-800 hover:bg-gray-700 text-gray-300 p-2.5 rounded-lg transition-colors">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" /></svg>
                  </button>
                  <button
                    onClick={onConnectWallet}
                    className="bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 px-4 py-2 rounded-lg flex items-center justify-center gap-2 transition-all shadow-sm text-sm font-bold"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                    {userAddress ? (
                      <span className="font-mono">{getShortAddress(userAddress)}</span>
                    ) : (
                      <span className="hidden md:inline">اتصال کیف پول</span>
                    )}
                  </button>
              </div>
          </div>
        </div>
      </header>
      <main className="flex-grow container mx-auto px-4 py-6">
        {children}
      </main>
      <footer className="border-t border-gray-800 bg-gray-900 py-4 mt-auto">
        <div className="container mx-auto px-4 text-center text-gray-600 text-sm">
          &copy; {new Date().getFullYear()} تحلیلگر هوشمند کریپتو کوانت. داده‌ها شبیه‌سازی شده هستند. پیشنهاد مالی نیست.
        </div>
      </footer>
    </div>
  );
};