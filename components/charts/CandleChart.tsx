import React, { useEffect, useRef, useState } from 'react';
import { createChart, ColorType, CrosshairMode, IChartApi, ISeriesApi, LineStyle, IPriceLine, UTCTimestamp } from 'lightweight-charts';
import { AnalysisResponse, OHLCV, Trade } from '../../types';

interface CandleChartProps {
  analysisData: AnalysisResponse | null;
  livePrice: { price: number; isUp: boolean } | null;
  trades: Trade[];
  equityCurve: { time: string; value: number }[] | null;
}

type ChartType = 'Candlestick' | 'Line' | 'Bar';

export const CandleChart: React.FC<CandleChartProps> = ({ analysisData, livePrice, trades, equityCurve }) => {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const data = analysisData?.historicalData || [];
  const symbol = analysisData?.symbol || '';
  
  const mainSeriesRef = useRef<ISeriesApi<"Candlestick" | "Line" | "Bar"> | null>(null);
  const volumeSeriesRef = useRef<ISeriesApi<"Histogram"> | null>(null);
  const equitySeriesRef = useRef<ISeriesApi<"Line"> | null>(null);
  
  const entryLineRef = useRef<IPriceLine | null>(null);
  const tpLineRef = useRef<IPriceLine | null>(null);
  const slLineRef = useRef<IPriceLine | null>(null);

  const getFormattedData = () => {
    if (!data) return [];
    const sortedData = [...data].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    return sortedData.map(d => ({
      time: (new Date(d.date).getTime() / 1000) as UTCTimestamp,
      open: d.open,
      high: d.high,
      low: d.low,
      close: d.close,
      volume: d.volume,
      color: d.close >= d.open ? 'rgba(0, 180, 90, 0.3)' : 'rgba(255, 93, 90, 0.3)',
    }));
  };

  useEffect(() => {
    if (!chartContainerRef.current) return;
    const chart = createChart(chartContainerRef.current, {
      layout: { background: { type: ColorType.Solid, color: '#111827' }, textColor: '#9ca3af' },
      grid: { vertLines: { color: '#1f2937' }, horzLines: { color: '#1f2937' } },
      width: chartContainerRef.current.clientWidth,
      height: 500, // Increased height for equity curve
      crosshair: { mode: CrosshairMode.Normal },
      timeScale: { borderColor: '#374151', timeVisible: true, secondsVisible: false },
      rightPriceScale: { borderColor: '#374151' },
    });
    chartRef.current = chart;
    const handleResize = () => chartContainerRef.current && chart.applyOptions({ width: chartContainerRef.current.clientWidth });
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
    };
  }, []);

  useEffect(() => {
    if (!chartRef.current || !data || data.length === 0) return;
    if (mainSeriesRef.current) chartRef.current.removeSeries(mainSeriesRef.current);
    if (volumeSeriesRef.current) chartRef.current.removeSeries(volumeSeriesRef.current);

    const formattedData = getFormattedData();
    
    const newSeries = chartRef.current.addCandlestickSeries({ upColor: '#00b45a', downColor: '#ff5d5a', borderVisible: false, wickUpColor: '#00b45a', wickDownColor: '#ff5d5a' });
    newSeries.setData(formattedData);
    mainSeriesRef.current = newSeries;
    
    const volumeSeries = chartRef.current.addHistogramSeries({ priceFormat: { type: 'volume' }, priceScaleId: '' });
    volumeSeries.setData(formattedData.map(d => ({ time: d.time, value: d.volume, color: d.color })));
    volumeSeriesRef.current = volumeSeries;
    
    chartRef.current.timeScale().fitContent();

  }, [data]);
  
  useEffect(() => {
    if (!mainSeriesRef.current || !analysisData) return;
    if (entryLineRef.current) mainSeriesRef.current.removePriceLine(entryLineRef.current);
    if (tpLineRef.current) mainSeriesRef.current.removePriceLine(tpLineRef.current);
    if (slLineRef.current) mainSeriesRef.current.removePriceLine(slLineRef.current);
    entryLineRef.current = tpLineRef.current = slLineRef.current = null;

    if (analysisData.signal !== 'HOLD') {
      entryLineRef.current = mainSeriesRef.current.createPriceLine({ price: analysisData.currentPrice, color: '#4f46e5', lineWidth: 2, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: 'ورود' });
      tpLineRef.current = mainSeriesRef.current.createPriceLine({ price: analysisData.takeProfit, color: '#22c55e', lineWidth: 2, lineStyle: LineStyle.Solid, axisLabelVisible: true, title: 'حد سود' });
      slLineRef.current = mainSeriesRef.current.createPriceLine({ price: analysisData.stopLoss, color: '#ef4444', lineWidth: 2, lineStyle: LineStyle.Solid, axisLabelVisible: true, title: 'حد ضرر' });
    }
  }, [analysisData]);
  
  useEffect(() => {
     if (mainSeriesRef.current) {
        const markers = trades.flatMap(trade => [
            { time: (new Date(trade.entryDate).getTime() / 1000) as UTCTimestamp, position: 'belowBar' as const, color: '#22c55e', shape: 'arrowUp' as const, text: `Buy @ ${trade.entryPrice.toFixed(2)}`},
            { time: (new Date(trade.exitDate).getTime() / 1000) as UTCTimestamp, position: 'aboveBar' as const, color: '#ef4444', shape: 'arrowDown' as const, text: `Sell @ ${trade.exitPrice.toFixed(2)}`}
        ]).sort((a,b) => a.time - b.time);
        mainSeriesRef.current.setMarkers(markers);
    }
  }, [trades]);

  useEffect(() => {
    if (!chartRef.current) return;
    
    // Cleanup previous series
    if (equitySeriesRef.current) {
        chartRef.current.removeSeries(equitySeriesRef.current);
        equitySeriesRef.current = null;
    }
    
    // Reset pane heights
    mainSeriesRef.current?.priceScale().applyOptions({ scaleMargins: { top: 0.1, bottom: 0.25 } });
    volumeSeriesRef.current?.priceScale().applyOptions({ scaleMargins: { top: 0.75, bottom: 0 } });
    
    if (equityCurve && equityCurve.length > 1) {
        // Adjust pane heights to make space for equity curve
        mainSeriesRef.current?.priceScale().applyOptions({ scaleMargins: { top: 0.1, bottom: 0.4 } });
        volumeSeriesRef.current?.priceScale().applyOptions({ scaleMargins: { top: 0.6, bottom: 0.2 } });
        
        const newEquitySeries = chartRef.current.addLineSeries({
            priceScaleId: 'equity',
            color: '#f59e0b',
            lineWidth: 2,
            crosshairMarkerVisible: true,
            priceLineVisible: false,
            lastValueVisible: true,
            lineType: 0,
        });

        chartRef.current.priceScale('equity').applyOptions({
             scaleMargins: { top: 0.8, bottom: 0 },
        });

        const formattedEquity = equityCurve.map(d => ({
            time: (new Date(d.time).getTime() / 1000) as UTCTimestamp,
            value: d.value,
        }));
        newEquitySeries.setData(formattedEquity);
        equitySeriesRef.current = newEquitySeries;
    }
  }, [equityCurve]);

  const currentPrice = livePrice?.price || (data.length > 0 ? data[data.length - 1].close : 0);
  const isUp = livePrice?.isUp || (data.length > 1 ? data[data.length - 1].close >= data[data.length - 2].close : true);

  return (
    <div className="w-full bg-gray-900 border border-gray-800 rounded-lg p-1 shadow-sm relative group overflow-hidden flex flex-col">
      <div className="flex flex-wrap items-center gap-3 p-2 bg-gray-900 border-b border-gray-800 z-20">
        <div className="flex items-center gap-3 bg-gray-800/50 px-3 py-1 rounded border border-gray-700">
             <h3 className="text-gray-100 text-sm font-bold tracking-tight font-mono">{symbol}USDT</h3>
             <span className={`text-sm font-mono font-bold transition-colors ${isUp ? 'text-[#00b45a]' : 'text-[#ff5d5a]'}`}>
                {currentPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })}
             </span>
        </div>
        <div className="flex-grow"></div>
      </div>
      <div ref={chartContainerRef} className="w-full h-[500px]" />
    </div>
  );
};