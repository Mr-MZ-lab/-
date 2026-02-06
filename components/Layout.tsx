import React from 'react';

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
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
          <div className="text-xs text-gray-500 font-mono hidden md:block" dir="ltr">
            POWERED BY GEMINI 2.5 & VECTORBT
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