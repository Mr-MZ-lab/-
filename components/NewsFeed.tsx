import React from 'react';
import { NewsItem } from '../types';

interface NewsFeedProps {
  news: NewsItem[];
}

export const NewsFeed: React.FC<NewsFeedProps> = ({ news }) => {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden h-full">
      <div className="p-4 border-b border-gray-800 bg-gray-850">
        <h3 className="text-sm font-bold text-gray-300 tracking-wider">تحلیل اخبار واقعی و سنتیمنت بازار</h3>
      </div>
      <div className="p-4 space-y-4">
        {news.map((item, idx) => (
          <div key={idx} className="flex flex-col gap-1 pb-3 border-b border-gray-800 last:border-0 last:pb-0">
            <div className="flex justify-between items-start">
              <span className="text-xs font-semibold text-gray-500 uppercase">{item.source}</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                item.sentiment === 'Positive' ? 'bg-green-900 text-green-300' :
                item.sentiment === 'Negative' ? 'bg-red-900 text-red-300' :
                'bg-gray-700 text-gray-300'
              }`}>
                {item.sentiment === 'Positive' ? 'مثبت' : item.sentiment === 'Negative' ? 'منفی' : 'خنثی'}
              </span>
            </div>
            {item.url ? (
              <a 
                href={item.url} 
                target="_blank" 
                rel="noopener noreferrer" 
                className="text-sm text-gray-200 leading-snug hover:text-primary-400 cursor-pointer transition-colors text-right hover:underline"
              >
                {item.title}
              </a>
            ) : (
              <h4 className="text-sm text-gray-200 leading-snug hover:text-primary-400 cursor-pointer transition-colors text-right">
                {item.title}
              </h4>
            )}
            <div className="text-[10px] text-gray-600 font-mono text-left" dir="ltr">{item.date}</div>
          </div>
        ))}
      </div>
    </div>
  );
};