import { GoogleGenAI, Type, Schema } from "@google/genai";
import { AnalysisResponse, Timeframe, OHLCV } from "../types";

// Helper to map UI timeframe to Binance API interval
const getBinanceInterval = (tf: Timeframe): string => {
  switch(tf) {
    case Timeframe.M1: return '1m';
    case Timeframe.M5: return '5m';
    case Timeframe.M15: return '15m';
    case Timeframe.H1: return '1h';
    case Timeframe.H4: return '4h';
    case Timeframe.D1: return '1d';
    case Timeframe.W1: return '1w';
    case Timeframe.MO: return '1M';
    default: return '1h';
  }
}

// Fetch real data from Binance
async function fetchBinanceData(symbol: string, timeframe: Timeframe): Promise<OHLCV[]> {
  const interval = getBinanceInterval(timeframe);
  const pair = `${symbol.toUpperCase()}USDT`;
  // Fetch 1000 candles for a "TradingView-like" history depth
  const url = `https://api.binance.com/api/v3/klines?symbol=${pair}&interval=${interval}&limit=1000`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`خطا در دریافت داده برای ${pair}. لطفا از صحت نماد (مثلا BTC) اطمینان حاصل کنید.`);
  }
  const rawData = await res.json();

  // Binance format: [openTime, open, high, low, close, volume, closeTime, ...]
  return rawData.map((d: any) => ({
    date: new Date(d[0]).toISOString(),
    open: parseFloat(d[1]),
    high: parseFloat(d[2]),
    low: parseFloat(d[3]),
    close: parseFloat(d[4]),
    volume: parseFloat(d[5]),
  }));
}

// Updated Schema: Removed 'historicalData' because we fetch it manually
const analysisSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    symbol: { type: Type.STRING },
    currentPrice: { type: Type.NUMBER },
    signal: { type: Type.STRING, enum: ["LONG", "SHORT", "HOLD"] },
    confidence: { type: Type.NUMBER, description: "Confidence score between 0 and 100" },
    stopLoss: { type: Type.NUMBER },
    takeProfit: { type: Type.NUMBER },
    rationale: {
      type: Type.OBJECT,
      properties: {
        technical: { type: Type.STRING, description: "Detailed technical analysis based on provided data in Persian (Farsi)" },
        fundamental: { type: Type.STRING, description: "Detailed fundamental analysis in Persian (Farsi)" },
      },
      required: ["technical", "fundamental"],
    },
    supportLevels: {
      type: Type.ARRAY,
      items: { type: Type.NUMBER },
    },
    resistanceLevels: {
      type: Type.ARRAY,
      items: { type: Type.NUMBER },
    },
    news: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING, description: "News headline translated to Persian (Farsi)" },
          source: { type: Type.STRING },
          date: { type: Type.STRING },
          sentiment: { type: Type.STRING, enum: ["Positive", "Negative", "Neutral"] },
          score: { type: Type.NUMBER },
        },
        required: ["title", "source", "date", "sentiment", "score"]
      },
    },
    backtestResults: {
      type: Type.ARRAY,
      description: "Simulated backtest results for top strategies based on the provided price action",
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING, description: "Strategy name in Persian or English" },
          winRate: { type: Type.NUMBER },
          cagr: { type: Type.NUMBER },
          maxDrawdown: { type: Type.NUMBER },
          sharpeRatio: { type: Type.NUMBER },
        },
        required: ["name", "winRate", "cagr", "maxDrawdown", "sharpeRatio"]
      },
    },
  },
  required: [
    "symbol",
    "currentPrice",
    "signal",
    "confidence",
    "stopLoss",
    "takeProfit",
    "rationale",
    "supportLevels",
    "resistanceLevels",
    "news",
    "backtestResults"
  ],
};

export const analyzeCrypto = async (
  apiKey: string,
  symbol: string,
  timeframe: Timeframe
): Promise<AnalysisResponse> => {
  // 1. Fetch Real Data FIRST
  let realHistoricalData: OHLCV[] = [];
  try {
    realHistoricalData = await fetchBinanceData(symbol, timeframe);
  } catch (error: any) {
    console.error("Binance Fetch Error:", error);
    throw new Error(error.message || "خطا در اتصال به صرافی بایننس.");
  }

  // Calculate current price from real data
  const currentRealPrice = realHistoricalData[realHistoricalData.length - 1].close;

  // Prepare context for Gemini (Send last 30 candles to avoid token limit issues, providing enough context for TA)
  const contextData = realHistoricalData.slice(-30).map(d => ({
    d: d.date, o: d.open, h: d.high, l: d.low, c: d.close, v: d.volume
  }));
  const contextString = JSON.stringify(contextData);

  const ai = new GoogleGenAI({ apiKey });

  const prompt = `
    You are a professional quantitative crypto analyst agent using the 'CryptoQuant' architecture.
    
    I have fetched REAL historical market data for ${symbol} (USDT Pair) on the ${timeframe} timeframe.
    Here is the JSON data for the last 30 periods:
    ${contextString}
    
    Current Price: ${currentRealPrice}
    
    IMPORTANT: 
    - The output MUST be a valid JSON.
    - Base your analysis specifically on the provided price data trend (e.g., look at the close prices to determine trend).
    - The textual content for 'rationale' (technical and fundamental) and 'news' titles MUST be in PERSIAN (FARSI).
    - Strategy names can be in English or Persian.
    
    Tasks:
    1. Perform technical analysis (SMA, RSI, MACD logic) based on the PROVIDED REAL DATA.
    2. Simulate a check on recent global crypto news headlines and sentiment relevant to ${symbol}.
    3. Simulate backtest results for these 8 famous strategies based on the price action you see:
       - SMA Golden Cross (SMA 50/200)
       - RSI Mean Reversion (RSI < 30 buy, > 70 sell)
       - MACD Trend Following
       - Bollinger Bands Squeeze/Breakout
       - Ichimoku Cloud Breakout
       - VWAP Pullback Strategy
       - Supertrend Strategy
       - Stochastic Oscillator Momentum
    4. Provide a final trading signal (LONG/SHORT/HOLD) with entry, stop-loss, and take-profit targets tailored to the current real price (${currentRealPrice}).
    
    Return ONLY JSON matching the schema provided.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: analysisSchema,
        temperature: 0.2,
      },
    });

    const text = response.text;
    if (!text) {
      throw new Error("Empty response from Gemini");
    }

    const aiData = JSON.parse(text) as AnalysisResponse;
    
    // Merge Real Data with AI Analysis
    // We overwrite 'historicalData' with the full real dataset (1000 candles)
    // We ensure currentPrice matches the real data
    const finalData: AnalysisResponse = {
      ...aiData,
      currentPrice: currentRealPrice, 
      historicalData: realHistoricalData, // Pass the full 1000 candles to the UI
    };

    return finalData;

  } catch (error: any) {
    console.error("Gemini Analysis Error:", error);
    throw new Error(error.message || "تحلیل انجام نشد. لطفا کلید API یا اینترنت خود را بررسی کنید.");
  }
};