import { OHLCV, StrategyType, Trade, BacktestResults } from '../types';

// --- INDICATOR CALCULATORS ---

const calculateEMA = (values: number[], period: number): (number | null)[] => {
  const emas: (number | null)[] = Array(values.length).fill(null);
  const p = Math.floor(Number(period));
  if (values.length < p || p <= 0) return emas;
  
  let sum = 0;
  for (let i = 0; i < p; i++) {
    sum += values[i];
  }
  emas[p - 1] = sum / p;
  
  const multiplier = 2 / (p + 1);
  for (let i = p; i < values.length; i++) {
    emas[i] = (values[i] - emas[i - 1]!) * multiplier + emas[i - 1]!;
  }
  return emas;
};

const calculateRSI = (closes: number[], period: number): (number | null)[] => {
  const rsis: (number | null)[] = Array(closes.length).fill(null);
  const p = Math.floor(Number(period));
  if (closes.length <= p || p <= 0) return rsis;

  let gains = 0;
  let losses = 0;

  for (let i = 1; i <= p; i++) {
    const change = closes[i] - closes[i - 1];
    if (change > 0) gains += change;
    else losses -= change;
  }

  let avgGain = gains / p;
  let avgLoss = losses / p;

  for (let i = p; i < closes.length; i++) {
    const change = closes[i] - closes[i - 1];
    let gain = change > 0 ? change : 0;
    let loss = change < 0 ? -change : 0;

    avgGain = (avgGain * (p - 1) + gain) / p;
    avgLoss = (avgLoss * (p - 1) + loss) / p;

    if (avgLoss === 0) rsis[i] = 100;
    else {
      const rs = avgGain / avgLoss;
      rsis[i] = 100 - (100 / (1 + rs));
    }
  }
  return rsis;
};

const calculateBollingerBands = (closes: number[], period: number, stdDev: number) => {
  const p = Math.floor(Number(period));
  const sma = (arr: number[]) => arr.reduce((acc, val) => acc + val, 0) / arr.length;
  const std = (arr: number[], mean: number) => Math.sqrt(arr.reduce((acc, val) => acc + (val - mean) ** 2, 0) / arr.length);

  const bands = [];
  if (closes.length < p) return Array(closes.length).fill(null);

  for (let i = p - 1; i < closes.length; i++) {
    const slice = closes.slice(i - p + 1, i + 1);
    const mean = sma(slice);
    const deviation = std(slice, mean);
    bands.push({ middle: mean, upper: mean + stdDev * deviation, lower: mean - stdDev * deviation });
  }
  return Array(p - 1).fill(null).concat(bands);
};

// --- STRATEGY IMPLEMENTATIONS ---

const runTrendFollowing = (data: OHLCV[], params: any): Trade[] => {
  const trades: Trade[] = [];
  const closes = data.map(d => d.close);
  const emaFast = calculateEMA(closes, params.fast);
  const emaSlow = calculateEMA(closes, params.slow);
  let position: { direction: 'LONG' | 'SHORT', entryIndex: number } | null = null;

  for (let i = Math.max(params.fast, params.slow); i < data.length; i++) {
    const fast = emaFast[i];
    const slow = emaSlow[i];
    const prevFast = emaFast[i-1];
    const prevSlow = emaSlow[i-1];

    if (fast === null || slow === null || prevFast === null || prevSlow === null) continue;

    // LONG SIGNAL: Fast crosses above Slow
    if (fast > slow && prevFast <= prevSlow) {
      if (position?.direction === 'SHORT') {
        trades.push(closeTrade(position, i, data));
      }
      if (!position || position.direction === 'SHORT') {
        position = { direction: 'LONG', entryIndex: i };
      }
    } 
    // SHORT SIGNAL: Fast crosses below Slow
    else if (fast < slow && prevFast >= prevSlow) {
      if (position?.direction === 'LONG') {
        trades.push(closeTrade(position, i, data));
      }
      if (!position || position.direction === 'LONG') {
        position = { direction: 'SHORT', entryIndex: i };
      }
    }
  }
  return trades;
};

const runMeanReversion = (data: OHLCV[], params: any): Trade[] => {
  const trades: Trade[] = [];
  const closes = data.map(d => d.close);
  const bands = calculateBollingerBands(closes, params.period, params.stdDev);
  let position: { direction: 'LONG' | 'SHORT', entryIndex: number } | null = null;

  for (let i = params.period; i < data.length; i++) {
    const band = bands[i];
    if (!band) continue;

    // LONG: Price below lower band
    if (data[i].close < band.lower && !position) {
      position = { direction: 'LONG', entryIndex: i };
    } 
    // SHORT: Price above upper band
    else if (data[i].close > band.upper && !position) {
      position = { direction: 'SHORT', entryIndex: i };
    }
    // EXIT: Price touches middle band
    else if (position) {
      if ((position.direction === 'LONG' && data[i].close >= band.middle) ||
          (position.direction === 'SHORT' && data[i].close <= band.middle)) {
        trades.push(closeTrade(position, i, data));
        position = null;
      }
    }
  }
  return trades;
};

const runRsiMomentum = (data: OHLCV[], params: any): Trade[] => {
    const trades: Trade[] = [];
    const closes = data.map(d => d.close);
    const rsi = calculateRSI(closes, params.period);
    let position: { direction: 'LONG' | 'SHORT', entryIndex: number } | null = null;

    for (let i = params.period; i < data.length; i++) {
        const rVal = rsi[i];
        if (rVal === null) continue;

        if (rVal < params.oversold && !position) {
            position = { direction: 'LONG', entryIndex: i };
        } else if (rVal > params.overbought && !position) {
            position = { direction: 'SHORT', entryIndex: i };
        } else if (position) {
            // Exit on neutrality or reverse signal
            if ((position.direction === 'LONG' && rVal > 50) || 
                (position.direction === 'SHORT' && rVal < 50)) {
                trades.push(closeTrade(position, i, data));
                position = null;
            }
        }
    }
    return trades;
};

const runVolatilityBreakout = (data: OHLCV[], params: any): Trade[] => {
  const trades: Trade[] = [];
  const volumes = data.map(d => d.volume);
  const volEma = calculateEMA(volumes, params.period);
  let position: { direction: 'LONG' | 'SHORT', entryIndex: number } | null = null;

  for (let i = params.period; i < data.length; i++) {
    const lookbackData = data.slice(i - params.period, i);
    const resistance = Math.max(...lookbackData.map(d => d.high));
    const support = Math.min(...lookbackData.map(d => d.low));
    const vEma = volEma[i];
    
    if (vEma === null) continue;

    // Breakout High
    if (data[i].close > resistance && data[i].volume > vEma * params.volMultiplier && !position) {
      position = { direction: 'LONG', entryIndex: i };
    } 
    // Breakout Low
    else if (data[i].close < support && data[i].volume > vEma * params.volMultiplier && !position) {
      position = { direction: 'SHORT', entryIndex: i };
    }
    // Simple Exit on price reversal
    else if (position) {
        if ((position.direction === 'LONG' && data[i].close < data[i-1].low) ||
            (position.direction === 'SHORT' && data[i].close > data[i-1].high)) {
            trades.push(closeTrade(position, i, data));
            position = null;
        }
    }
  }
  return trades;
}

// Helper to construct trade result
const closeTrade = (pos: { direction: 'LONG' | 'SHORT', entryIndex: number }, exitIndex: number, data: OHLCV[]): Trade => {
    const entry = data[pos.entryIndex];
    const exit = data[exitIndex];
    const profit = pos.direction === 'LONG' ? exit.close - entry.close : entry.close - exit.close;
    const profitPercent = (profit / entry.close) * 100;

    return {
        direction: pos.direction,
        entryDate: entry.date,
        entryPrice: entry.close,
        exitDate: exit.date,
        exitPrice: exit.close,
        profit: profit,
        profitPercent: profitPercent
    };
};

// --- METRICS CALCULATION ---

const calculateMetrics = (trades: Trade[], initialCapital: number, data: OHLCV[]): Omit<BacktestResults, 'strategy' | 'parameters'> => {
  if (trades.length === 0 || data.length === 0) {
    return { totalTrades: 0, winRate: 0, profitFactor: 0, totalProfit: 0, totalProfitPercent: 0, averageWin: 0, averageLoss: 0, maxDrawdown: 0, trades: [], equityCurve: [] };
  }

  let wins = 0;
  let grossProfit = 0;
  let grossLoss = 0;
  let peakEquity = initialCapital;
  let maxDrawdown = 0;

  const equityCurve: { time: string, value: number }[] = [{ time: data[0].date, value: initialCapital }];
  let lastEquity = initialCapital;

  trades.forEach(trade => {
    lastEquity *= (1 + trade.profitPercent / 100);
    equityCurve.push({ time: trade.exitDate, value: lastEquity });

    if (lastEquity > peakEquity) peakEquity = lastEquity;
    
    const drawdown = ((peakEquity - lastEquity) / peakEquity) * 100;
    if (drawdown > maxDrawdown) maxDrawdown = drawdown;

    if (trade.profitPercent > 0) {
      wins++;
      grossProfit += trade.profitPercent;
    } else {
      grossLoss += Math.abs(trade.profitPercent);
    }
  });

  const winRate = (wins / trades.length) * 100;
  const profitFactor = grossLoss > 0 ? grossProfit / grossLoss : Infinity;
  const totalProfitPercent = ((lastEquity - initialCapital) / initialCapital) * 100;
  const totalProfit = lastEquity - initialCapital;

  const winningTrades = trades.filter(t => t.profitPercent > 0);
  const losingTrades = trades.filter(t => t.profitPercent <= 0);
  const averageWin = winningTrades.length > 0 ? winningTrades.reduce((sum, t) => sum + t.profitPercent, 0) / winningTrades.length : 0;
  const averageLoss = losingTrades.length > 0 ? losingTrades.reduce((sum, t) => sum + t.profitPercent, 0) / losingTrades.length : 0;

  return { 
      totalTrades: trades.length, 
      winRate, 
      profitFactor, 
      totalProfit, 
      totalProfitPercent, 
      averageWin, 
      averageLoss: Math.abs(averageLoss), 
      maxDrawdown, 
      trades, 
      equityCurve 
  };
};


// --- MAIN EXPORTED FUNCTION ---

export const runBacktest = (
  strategy: StrategyType,
  params: any,
  data: OHLCV[]
): BacktestResults => {
  let trades: Trade[] = [];
  let strategyName = '';

  // Ensure params are numeric to avoid RangeError in indicators
  const sanitizedParams: Record<string, number> = {};
  Object.keys(params).forEach(k => {
      sanitizedParams[k] = Number(params[k]);
  });

  switch (strategy) {
    case 'trend':
      trades = runTrendFollowing(data, sanitizedParams);
      strategyName = 'Trend Following';
      break;
    case 'fast_trend':
      trades = runTrendFollowing(data, sanitizedParams);
      strategyName = 'Fast Trend';
      break;
    case 'reversion':
      trades = runMeanReversion(data, sanitizedParams);
      strategyName = 'Mean Reversion';
      break;
    case 'rsi':
      trades = runRsiMomentum(data, sanitizedParams);
      strategyName = 'RSI Momentum';
      break;
    case 'breakout':
      trades = runVolatilityBreakout(data, sanitizedParams);
      strategyName = 'Volatility Breakout';
      break;
    default:
      throw new Error('Unknown strategy');
  }

  const metrics = calculateMetrics(trades, 10000, data);

  return {
    strategy: strategyName,
    parameters: sanitizedParams,
    ...metrics,
  };
};