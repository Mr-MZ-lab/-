import React, { useEffect, useRef, useState } from 'react';
import { createChart, ColorType, CrosshairMode, IChartApi, ISeriesApi, LineStyle } from 'lightweight-charts';
import { OHLCV } from '../../types';

interface CandleChartProps {
  data: OHLCV[];
  symbol: string;
}

type ChartType = 'Candlestick' | 'Line' | 'Bar';

export const CandleChart: React.FC<CandleChartProps> = ({ data, symbol }) => {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  
  const mainSeriesRef = useRef<ISeriesApi<"Candlestick" | "Line" | "Bar"> | null>(null);
  const volumeSeriesRef = useRef<ISeriesApi<"Histogram"> | null>(null);
  const sma10SeriesRef = useRef<ISeriesApi<"Line"> | null>(null);
  const sma50SeriesRef = useRef<ISeriesApi<"Line"> | null>(null);
  const sma200SeriesRef = useRef<ISeriesApi<"Line"> | null>(null);

  const [chartType, setChartType] = useState<ChartType>('Candlestick');
  const [showSMA10, setShowSMA10] = useState(false);
  const [showSMA50, setShowSMA50] = useState(false);
  const [showSMA200, setShowSMA200] = useState(false);

  // Helper: Calculate SMA
  const calculateSMA = (data: OHLCV[], period: number) => {
    const result = [];
    for (let i = 0; i < data.length; i++) {
      if (i < period - 1) continue;
      const slice = data.slice(i - period + 1, i + 1);
      const sum = slice.reduce((acc, val) => acc + val.close, 0);
      result.push({
        time: Math.floor(new Date(data[i].date).getTime() / 1000) as any,
        value: sum / period,
      });
    }
    return result;
  };

  // Helper: Get Formatted Data
  const getFormattedData = () => {
    const sortedData = [...data].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    return sortedData.map(d => {
      const time = Math.floor(new Date(d.date).getTime() / 1000) as any;
      return {
        original: d,
        time,
        open: d.open,
        high: d.high,
        low: d.low,
        close: d.close,
        value: d.close, // For Line chart
        volume: d.volume,
        color: d.close >= d.open ? 'rgba(0, 180, 90, 0.3)' : 'rgba(255, 93, 90, 0.3)',
      };
    });
  };

  // 1. Initialize Chart
  useEffect(() => {
    if (!chartContainerRef.current) return;

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: '#111827' },
        textColor: '#9ca3af',
      },
      grid: {
        vertLines: { color: '#1f2937' },
        horzLines: { color: '#1f2937' },
      },
      width: chartContainerRef.current.clientWidth,
      height: 400,
      crosshair: { mode: CrosshairMode.Normal },
      timeScale: {
        borderColor: '#374151',
        timeVisible: true,
        secondsVisible: false,
      },
      rightPriceScale: { borderColor: '#374151' },
    });

    chartRef.current = chart;

    const handleResize = () => {
      if (chartContainerRef.current) {
        chart.applyOptions({ width: chartContainerRef.current.clientWidth });
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
      chartRef.current = null;
      mainSeriesRef.current = null;
      volumeSeriesRef.current = null;
      sma10SeriesRef.current = null;
      sma50SeriesRef.current = null;
      sma200SeriesRef.current = null;
    };
  }, []);

  // 2. Update Main Series (Type & Data)
  useEffect(() => {
    if (!chartRef.current || data.length === 0) return;

    // Remove existing main series
    if (mainSeriesRef.current) {
      chartRef.current.removeSeries(mainSeriesRef.current);
    }

    const formattedData = getFormattedData();

    // Create new series
    let newSeries: ISeriesApi<any>;
    if (chartType === 'Line') {
      newSeries = chartRef.current.addLineSeries({
        color: '#3b82f6',
        lineWidth: 2,
      });
      newSeries.setData(formattedData.map(d => ({ time: d.time, value: d.close })));
    } else if (chartType === 'Bar') {
      newSeries = chartRef.current.addBarSeries({
        upColor: '#00b45a',
        downColor: '#ff5d5a',
      });
      newSeries.setData(formattedData);
    } else {
      // Candlestick
      newSeries = chartRef.current.addCandlestickSeries({
        upColor: '#00b45a',
        downColor: '#ff5d5a',
        borderVisible: false,
        wickUpColor: '#00b45a',
        wickDownColor: '#ff5d5a',
      });
      newSeries.setData(formattedData);
    }

    mainSeriesRef.current = newSeries;

    // Update Volume Series (Ensure it stays at bottom)
    if (volumeSeriesRef.current) {
        chartRef.current.removeSeries(volumeSeriesRef.current);
    }
    const volumeSeries = chartRef.current.addHistogramSeries({
      priceFormat: { type: 'volume' },
      priceScaleId: '', // Overlay
    });
    volumeSeries.priceScale().applyOptions({
      scaleMargins: { top: 0.8, bottom: 0 },
    });
    volumeSeries.setData(formattedData.map(d => ({ time: d.time, value: d.volume, color: d.color })));
    volumeSeriesRef.current = volumeSeries;

  }, [chartType, data]);

  // 3. Handle SMAs
  useEffect(() => {
    if (!chartRef.current || data.length === 0) return;

    // Helper to manage SMA series
    const updateSMA = (
        ref: React.MutableRefObject<ISeriesApi<"Line"> | null>, 
        period: number, 
        isVisible: boolean, 
        color: string
    ) => {
        if (isVisible) {
            if (!ref.current) {
                ref.current = chartRef.current!.addLineSeries({
                    color: color,
                    lineWidth: 1,
                    priceScaleId: 'right',
                    crosshairMarkerVisible: false,
                });
            }
            const smaData = calculateSMA(data, period);
            ref.current.setData(smaData);
        } else {
            if (ref.current) {
                chartRef.current!.removeSeries(ref.current);
                ref.current = null;
            }
        }
    };

    updateSMA(sma10SeriesRef, 10, showSMA10, '#f59e0b'); // Amber for SMA 10
    updateSMA(sma50SeriesRef, 50, showSMA50, '#3b82f6'); // Blue for SMA 50
    updateSMA(sma200SeriesRef, 200, showSMA200, '#ef4444'); // Red for SMA 200

  }, [data, showSMA10, showSMA50, showSMA200]);

  // Helper for current price display
  const currentPrice = data.length > 0 ? data[data.length - 1].close : 0;
  const isUp = data.length > 1 ? data[data.length - 1].close >= data[data.length - 2].close : true;

  // Fit Content Handler
  const handleFitContent = () => {
    if (chartRef.current) {
        chartRef.current.timeScale().fitContent();
    }
  };

  return (
    <div className="w-full bg-gray-900 border border-gray-800 rounded-lg p-1 shadow-sm relative group overflow-hidden flex flex-col">
      {/* Controls Header */}
      <div className="flex flex-wrap items-center gap-3 p-2 bg-gray-900 border-b border-gray-800 z-20">
        
        {/* Symbol & Price (Interactive) */}
        <div className="flex items-center gap-3 bg-gray-800/50 px-3 py-1 rounded border border-gray-700">
             <div className="flex items-center gap-2">
                <h3 className="text-gray-100 text-sm font-bold tracking-tight font-mono">{symbol}USDT</h3>
             </div>
             <span className={`text-sm font-mono font-bold ${isUp ? 'text-[#00b45a]' : 'text-[#ff5d5a]'}`}>
                {currentPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}
             </span>
        </div>

        <div className="h-4 w-px bg-gray-700 mx-1 hidden sm:block"></div>

        {/* Chart Type Toggles */}
        <div className="flex bg-gray-800 rounded p-0.5">
            {[
                { type: 'Candlestick', icon: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M19 3H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V5a2 2 0 00-2-2zm-8 14H9v-2h2v2zm0-4H9V7h2v6zm4 4h-2v-4h2v4zm0-6h-2V7h2v4z"/></svg> },
                { type: 'Line', icon: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg> },
                { type: 'Bar', icon: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1" /><rect x="14" y="8" width="4" height="12" rx="1" /></svg> }
            ].map((t) => (
                <button
                    key={t.type}
                    onClick={() => setChartType(t.type as ChartType)}
                    className={`p-1.5 rounded text-xs transition-colors ${chartType === t.type ? 'bg-gray-700 text-white shadow' : 'text-gray-400 hover:text-gray-200'}`}
                    title={t.type}
                >
                    {t.icon}
                </button>
            ))}
        </div>

        <div className="h-4 w-px bg-gray-700 mx-1 hidden sm:block"></div>

        {/* SMA Toggles */}
        <div className="flex items-center gap-2">
            <button
                onClick={() => setShowSMA10(!showSMA10)}
                className={`px-2 py-1 rounded text-[10px] font-bold border transition-all ${showSMA10 ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/50' : 'bg-gray-800 text-gray-500 border-gray-700 hover:border-gray-600'}`}
            >
                SMA 10
            </button>
            <button
                onClick={() => setShowSMA50(!showSMA50)}
                className={`px-2 py-1 rounded text-[10px] font-bold border transition-all ${showSMA50 ? 'bg-blue-500/10 text-blue-500 border-blue-500/50' : 'bg-gray-800 text-gray-500 border-gray-700 hover:border-gray-600'}`}
            >
                SMA 50
            </button>
            <button
                onClick={() => setShowSMA200(!showSMA200)}
                className={`px-2 py-1 rounded text-[10px] font-bold border transition-all ${showSMA200 ? 'bg-red-500/10 text-red-500 border-red-500/50' : 'bg-gray-800 text-gray-500 border-gray-700 hover:border-gray-600'}`}
            >
                SMA 200
            </button>
        </div>

        <div className="flex-grow"></div>

        {/* Zoom Controls */}
        <button
            onClick={handleFitContent}
            className="text-xs text-gray-400 hover:text-white bg-gray-800 hover:bg-gray-700 px-2 py-1 rounded border border-gray-700"
        >
            Fit Data
        </button>

      </div>

      <div ref={chartContainerRef} className="w-full h-[400px]" />
    </div>
  );
};