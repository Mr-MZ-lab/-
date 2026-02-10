import React from 'react';
import { PricePrediction as PricePredictionData } from '../types';

interface PricePredictionProps {
  prediction: PricePredictionData;
  currentPrice: number;
}

export const PricePrediction: React.FC<PricePredictionProps> = ({ prediction, currentPrice }) => {
  const { predictedPrice, confidence, rationale } = prediction;
  const isUp = predictedPrice >= currentPrice;
  const percentageChange = ((predictedPrice - currentPrice) / currentPrice) * 100;

  const arrowColor = isUp ? 'text-green-400' : 'text-red-400';

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden flex flex-col h-full w-full">
      <div className="p-4 border-b border-gray-800 flex justify-between items-center bg-gray-850">
        <div className="flex items-center gap-2">
           <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>
           <h3 className="text-sm font-bold text-gray-200 uppercase tracking-wider">پیش‌بینی قیمت (4 ساعت آینده)</h3>
        </div>
      </div>
      
      <div className="p-4 flex flex-col gap-4 flex-grow">
        <div className="flex items-center justify-center gap-2 text-center">
            <span className={`text-3xl font-bold font-mono ${arrowColor}`}>
                {predictedPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })}
            </span>
            <div className="flex flex-col items-start">
               {isUp ? (
                  <svg xmlns="http://www.w3.org/2000/svg" className={`h-6 w-6 ${arrowColor}`} viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M3.293 9.707a1 1 0 010-1.414l6-6a1 1 0 011.414 0l6 6a1 1 0 01-1.414 1.414L11 5.414V17a1 1 0 11-2 0V5.414L4.707 9.707a1 1 0 01-1.414 0z" clipRule="evenodd" /></svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" className={`h-6 w-6 ${arrowColor}`} viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 10.293a1 1 0 010 1.414l-6 6a1 1 0 01-1.414 0l-6-6a1 1 0 111.414-1.414L9 14.586V3a1 1 0 012 0v11.586l4.293-4.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                )}
               <span className={`text-xs font-mono font-bold ${arrowColor}`}>
                  {percentageChange.toFixed(2)}%
               </span>
            </div>
        </div>
        
        {/* Confidence Meter */}
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-gray-400">سطح اطمینان</span>
            <span className="text-white font-mono" dir="ltr">{confidence}%</span>
          </div>
          <div className="w-full bg-gray-800 rounded-full h-1.5" dir="ltr">
            <div 
              className={`h-1.5 rounded-full ${confidence > 70 ? 'bg-primary-500' : 'bg-gray-500'}`} 
              style={{ width: `${confidence}%` }}
            ></div>
          </div>
        </div>

        {/* Rationale */}
        <div className="bg-gray-950 p-3 rounded-lg border border-gray-800">
           <p className="text-xs text-gray-400 leading-relaxed text-center">{rationale}</p>
        </div>
      </div>
    </div>
  );
};