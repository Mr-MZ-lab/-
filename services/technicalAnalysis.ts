import { OHLCV } from "../types";

export interface TechnicalIndicators {
    rsi: number;
    macdHistogram: number;
    macdSignal: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
    trend: 'UPTREND' | 'DOWNTREND' | 'SIDEWAYS';
    ema50: number;
    ema200: number;
    adx: number;
    atr: number;
    bbPosition: number;
    support: number;
    resistance: number;
    algoScore: number; // 0 to 100 (50 is neutral)
    algoSignal: 'LONG' | 'SHORT' | 'HOLD';
}

export class TechnicalAnalysis {
    
    private static calculateSMA(data: number[], period: number): number[] {
        const sma = [];
        for (let i = 0; i < data.length; i++) {
            if (i < period - 1) {
                sma.push(NaN);
                continue;
            }
            const slice = data.slice(i - period + 1, i + 1);
            const sum = slice.reduce((a, b) => a + b, 0);
            sma.push(sum / period);
        }
        return sma;
    }

    private static calculateEMA(data: number[], period: number): number[] {
        const k = 2 / (period + 1);
        const emaArray = [data[0]];
        for (let i = 1; i < data.length; i++) {
            emaArray.push(data[i] * k + emaArray[i - 1] * (1 - k));
        }
        return emaArray;
    }

    private static calculateRSI(closes: number[], period: number = 14): number[] {
        const rsiArray = [];
        let gains = 0;
        let losses = 0;

        for (let i = 1; i <= period; i++) {
            const change = closes[i] - closes[i - 1];
            if (change > 0) gains += change;
            else losses -= change;
        }

        let avgGain = gains / period;
        let avgLoss = losses / period;
        
        rsiArray.push(100 - (100 / (1 + (avgGain / avgLoss))));

        for (let i = period + 1; i < closes.length; i++) {
            const change = closes[i] - closes[i - 1];
            const gain = change > 0 ? change : 0;
            const loss = change < 0 ? -change : 0;

            avgGain = (avgGain * (period - 1) + gain) / period;
            avgLoss = (avgLoss * (period - 1) + loss) / period;

            const rs = avgGain / avgLoss;
            rsiArray.push(100 - (100 / (1 + rs)));
        }
        
        const padding = new Array(period).fill(NaN);
        return [...padding, ...rsiArray];
    }

    private static calculateMACD(closes: number[]) {
        const ema12 = this.calculateEMA(closes, 12);
        const ema26 = this.calculateEMA(closes, 26);
        const macdLine = ema12.map((v, i) => v - ema26[i]);
        const signalLine = this.calculateEMA(macdLine, 9);
        const histogram = macdLine.map((v, i) => v - signalLine[i]);
        
        return { macdLine, signalLine, histogram };
    }

    private static calculateATR(highs: number[], lows: number[], closes: number[], period: number = 14): number[] {
        const tr = [highs[0] - lows[0]];
        for(let i=1; i<closes.length; i++) {
            tr.push(Math.max(
                highs[i] - lows[i],
                Math.abs(highs[i] - closes[i-1]),
                Math.abs(lows[i] - closes[i-1])
            ));
        }
        const atr = [tr[0]];
        for(let i=1; i<tr.length; i++) {
            atr.push((atr[i-1] * (period - 1) + tr[i]) / period);
        }
        return atr;
    }

    public static analyze(data: OHLCV[]): TechnicalIndicators {
        const closes = data.map(d => d.close);
        const highs = data.map(d => d.high);
        const lows = data.map(d => d.low);

        const currentPrice = closes[closes.length - 1];

        // 1. Indicators
        const ema50Arr = this.calculateEMA(closes, 50);
        const ema200Arr = this.calculateEMA(closes, 200);
        const lastEma50 = ema50Arr[ema50Arr.length - 1];
        const lastEma200 = ema200Arr[ema200Arr.length - 1];
        
        // Relaxed Trend Definition
        let trend: 'UPTREND' | 'DOWNTREND' | 'SIDEWAYS' = 'SIDEWAYS';
        if (lastEma50 > lastEma200) {
            trend = currentPrice > lastEma200 ? 'UPTREND' : 'SIDEWAYS';
        } else {
            trend = currentPrice < lastEma200 ? 'DOWNTREND' : 'SIDEWAYS';
        }

        const rsiArray = this.calculateRSI(closes);
        const lastRsi = rsiArray[rsiArray.length - 1];

        const { histogram } = this.calculateMACD(closes);
        const lastHist = histogram[histogram.length - 1];
        const prevHist = histogram[histogram.length - 2];
        
        let macdSignal: 'BULLISH' | 'BEARISH' | 'NEUTRAL' = 'NEUTRAL';
        if (lastHist > 0 && prevHist <= 0) macdSignal = 'BULLISH';
        else if (lastHist < 0 && prevHist >= 0) macdSignal = 'BEARISH';
        else if (lastHist > 0 && lastHist > prevHist) macdSignal = 'BULLISH'; // Growing bullish
        else if (lastHist < 0 && lastHist < prevHist) macdSignal = 'BEARISH'; // Growing bearish

        const atrArray = this.calculateATR(highs, lows, closes);
        const lastAtr = atrArray[atrArray.length - 1];

        const slice20 = closes.slice(-20);
        const sma20 = slice20.reduce((a,b)=>a+b,0) / 20;
        const stdDev = Math.sqrt(slice20.reduce((a,b)=>a+Math.pow(b-sma20, 2),0)/20);
        const upper = sma20 + (2 * stdDev);
        const lower = sma20 - (2 * stdDev);
        const bbPosition = (currentPrice - lower) / (upper - lower);

        const recentHigh = Math.max(...highs.slice(-50));
        const recentLow = Math.min(...lows.slice(-50));

        // 2. SCORING ALGORITHM
        let score = 50; // Neutral start

        // Trend (Max 30pts)
        if (trend === 'UPTREND') score += 20;
        if (trend === 'DOWNTREND') score -= 20;
        // Check alignment
        if (trend === 'UPTREND' && currentPrice > lastEma50) score += 10;
        if (trend === 'DOWNTREND' && currentPrice < lastEma50) score -= 10;

        // RSI (Max 20pts)
        if (lastRsi < 30) score += 20; // Oversold - Buy signal
        else if (lastRsi > 70) score -= 20; // Overbought - Sell signal
        else if (lastRsi > 50 && trend === 'UPTREND') score += 10; // Momentum
        else if (lastRsi < 50 && trend === 'DOWNTREND') score -= 10; // Momentum

        // MACD (Max 20pts)
        if (macdSignal === 'BULLISH') score += 15;
        if (macdSignal === 'BEARISH') score -= 15;
        if (histogram[histogram.length-1] > 0) score += 5; else score -= 5;

        // BB Reversion (Max 10pts)
        if (bbPosition < 0) score += 10; // Below lower band - Buy
        if (bbPosition > 1) score -= 10; // Above upper band - Sell

        // Clamp Score
        score = Math.max(0, Math.min(100, score));

        let algoSignal: 'LONG' | 'SHORT' | 'HOLD' = 'HOLD';
        if (score >= 65) algoSignal = 'LONG';
        else if (score <= 35) algoSignal = 'SHORT';

        return {
            rsi: parseFloat(lastRsi.toFixed(2)),
            macdHistogram: parseFloat(lastHist.toFixed(4)),
            macdSignal,
            trend,
            ema50: parseFloat(lastEma50.toFixed(2)),
            ema200: parseFloat(lastEma200.toFixed(2)),
            adx: 0,
            atr: parseFloat(lastAtr.toFixed(4)),
            bbPosition: parseFloat(bbPosition.toFixed(2)),
            support: parseFloat(recentLow.toFixed(2)),
            resistance: parseFloat(recentHigh.toFixed(2)),
            algoScore: score,
            algoSignal
        };
    }
}