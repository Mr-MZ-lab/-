import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResponse, Timeframe, OHLCV, AutoPilotConfig, AIProvider } from "../types";
import { TechnicalAnalysis } from "./technicalAnalysis";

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

async function fetchBinanceData(symbol: string, timeframe: Timeframe): Promise<OHLCV[]> {
  const interval = getBinanceInterval(timeframe);
  const pair = `${symbol.toUpperCase()}USDT`;
  const url = `https://api.binance.com/api/v3/klines?symbol=${pair}&interval=${interval}&limit=300`;

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`خطا در دریافت داده برای ${pair}.`);
    const rawData = await res.json();
    return rawData.map((d: any) => ({
      date: new Date(d[0]).toISOString(),
      open: parseFloat(d[1]),
      high: parseFloat(d[2]),
      low: parseFloat(d[3]),
      close: parseFloat(d[4]),
      volume: parseFloat(d[5]),
    }));
  } catch (err) {
    throw new Error("ارتباط با بایننس برقرار نشد. در نسخه دسکتاپ، مطمئن شوید اینترنت متصل است.");
  }
}

const analysisSchema = {
  type: Type.OBJECT,
  properties: {
    symbol: { type: Type.STRING },
    currentPrice: { type: Type.NUMBER },
    signal: { type: Type.STRING, enum: ["LONG", "SHORT", "HOLD"] },
    confidence: { type: Type.NUMBER },
    stopLoss: { type: Type.NUMBER },
    takeProfit: { type: Type.NUMBER },
    rationale: {
      type: Type.OBJECT,
      properties: {
        technical: { type: Type.STRING },
        fundamental: { type: Type.STRING },
        suggestedStrategy: { type: Type.STRING, enum: ["Trend Following", "Mean Reversion", "RSI Momentum", "Fast Trend", "Volatility Breakout"] }
      },
      required: ["technical", "fundamental", "suggestedStrategy"],
    },
    supportLevels: { type: Type.ARRAY, items: { type: Type.NUMBER } },
    resistanceLevels: { type: Type.ARRAY, items: { type: Type.NUMBER } },
    news: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING }, source: { type: Type.STRING }, date: { type: Type.STRING },
          sentiment: { type: Type.STRING, enum: ["Positive", "Negative", "Neutral"] },
          score: { type: Type.NUMBER }, url: { type: Type.STRING }
        },
        required: ["title", "source", "date", "sentiment", "score"]
      },
    },
    backtestResults: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: { name: { type: Type.STRING }, winRate: { type: Type.NUMBER }, cagr: { type: Type.NUMBER }, maxDrawdown: { type: Type.NUMBER }, sharpeRatio: { type: Type.NUMBER } },
        required: ["name", "winRate", "cagr", "maxDrawdown", "sharpeRatio"]
      },
    },
    prediction: {
      type: Type.OBJECT,
      properties: { predictedPrice: { type: Type.NUMBER }, confidence: { type: Type.NUMBER }, rationale: { type: Type.STRING } },
      required: ["predictedPrice", "confidence", "rationale"],
    }
  },
  required: ["symbol", "currentPrice", "signal", "confidence", "stopLoss", "takeProfit", "rationale", "supportLevels", "resistanceLevels", "news", "backtestResults", "prediction"],
};

const parseRobustJSON = (text: string): AnalysisResponse => {
    try {
        return JSON.parse(text);
    } catch (e) {
        const codeBlockRegex = /```json\s*([\s\S]*?)\s*```/;
        const match = text.match(codeBlockRegex);
        if (match && match[1]) {
            try { return JSON.parse(match[1].trim()); } catch (e2) { /* continue */ }
        }
        const start = text.indexOf('{');
        const end = text.lastIndexOf('}');
        if (start !== -1 && end !== -1) {
             try { return JSON.parse(text.substring(start, end + 1)); } catch (e3) { /* continue */ }
        }
        throw new Error("Unable to parse AI response as JSON.");
    }
}

const generateSystemPrompt = (symbol: string, timeframe: string, price: number, ta: any, data: any[]) => {
    // Determine Math-based bias
    const algoConfidence = Math.abs(ta.algoScore - 50) * 2; // Normalize 50->0, 100->100, 0->100
    
    return `
    Act as a World-Class Quant Hedge Fund Manager. 
    Analyze ${symbol} on ${timeframe} timeframe. Current Price: ${price}.
    
    ### QUANTITATIVE MODEL OUTPUT:
    - ALGO SIGNAL: ${ta.algoSignal}
    - ALGO SCORE: ${ta.algoScore}/100 (where >65 is LONG, <35 is SHORT)
    - Trend: ${ta.trend}
    - RSI: ${ta.rsi}
    - MACD: ${ta.macdSignal}
    
    ### INSTRUCTION:
    Your task is to validate this math model. 
    If the ALGO SCORE is high (>75 or <25), you MUST output a HIGH confidence (80-95%).
    Do not be conservative if the math is strong.
    
    Set StopLoss slightly beyond Support/Resistance:
    - Support: ${ta.support}
    - Resistance: ${ta.resistance}

    OUTPUT: Strictly valid JSON. Rationale in Persian.
    `;
}

const analyzeWithGemini = async (config: AutoPilotConfig, symbol: string, timeframe: Timeframe, realHistoricalData: OHLCV[]): Promise<AnalysisResponse> => {
  const { apiKey } = config;
  const currentRealPrice = realHistoricalData[realHistoricalData.length - 1].close;
  
  const ta = TechnicalAnalysis.analyze(realHistoricalData);
  const ai = new GoogleGenAI({ apiKey });
  const prompt = generateSystemPrompt(symbol, timeframe, currentRealPrice, ta, realHistoricalData);

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview", 
      contents: prompt,
      config: { 
        responseMimeType: "application/json", 
        responseSchema: analysisSchema, 
        tools: [{ googleSearch: {} }]
      },
    });
    const aiData = JSON.parse(response.text) as AnalysisResponse;
    return { ...aiData, currentPrice: currentRealPrice, historicalData: realHistoricalData, analysisTimestamp: new Date().toISOString() };
  } catch (error: any) {
    throw new Error(`خطا در Gemini: ${error.message}`);
  }
};

const analyzeWithHuggingFace = async (config: AutoPilotConfig, symbol: string, timeframe: Timeframe, realHistoricalData: OHLCV[]): Promise<AnalysisResponse> => {
    const { apiKey, hfModelName } = config;
    const currentRealPrice = realHistoricalData[realHistoricalData.length - 1].close;
    const ta = TechnicalAnalysis.analyze(realHistoricalData);
    
    const prompt = `[INST] ${generateSystemPrompt(symbol, timeframe, currentRealPrice, ta, realHistoricalData)} 
    Return ONLY JSON. [/INST]`;

    try {
        const response = await fetch(`https://api-inference.huggingface.co/models/${hfModelName}`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey.trim()}`,
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify({
                inputs: prompt,
                parameters: { max_new_tokens: 1500, temperature: 0.1, return_full_text: false }
            })
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`HF Error (${response.status}): ${errorText}`);
        }

        const result = await response.json();
        const responseText = Array.isArray(result) ? result[0].generated_text : (result.generated_text || result.response);
        
        const aiData = parseRobustJSON(responseText);
        return { ...aiData, currentPrice: currentRealPrice, historicalData: realHistoricalData, analysisTimestamp: new Date().toISOString() };
    } catch (error: any) {
        throw new Error(`خطا در Hugging Face: ${error.message}`);
    }
};

const analyzeWithOllama = async (config: AutoPilotConfig, symbol: string, timeframe: Timeframe, realHistoricalData: OHLCV[]): Promise<AnalysisResponse> => {
    const { ollamaModelName } = config;
    const currentRealPrice = realHistoricalData[realHistoricalData.length - 1].close;
    const ta = TechnicalAnalysis.analyze(realHistoricalData);
    
    const prompt = generateSystemPrompt(symbol, timeframe, currentRealPrice, ta, realHistoricalData);

    const endpoints = [
        'http://127.0.0.1:11434/api/generate',
        'http://localhost:11434/api/generate',
        'http://[::1]:11434/api/generate'
    ];

    for (const endpoint of endpoints) {
        try {
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                body: JSON.stringify({ model: ollamaModelName, prompt, format: 'json', stream: false }),
            });

            if (!response.ok) continue;

            const result = await response.json();
            const aiData = parseRobustJSON(result.response);
            return {
                ...aiData, currentPrice: currentRealPrice, historicalData: realHistoricalData,
                analysisTimestamp: new Date().toISOString(), news: [],
                rationale: { ...aiData.rationale, fundamental: "فاندامنتال در Ollama در دسترس نیست." }
            };
        } catch (e) {
            // endpoint failed, try next
        }
    }
    
    throw new Error("اتصال به Ollama برقرار نشد.");
}

const analyzeWithGroq = async (config: AutoPilotConfig, symbol: string, timeframe: Timeframe, realHistoricalData: OHLCV[]): Promise<AnalysisResponse> => {
    const { apiKey, groqModelName } = config;
    const currentRealPrice = realHistoricalData[realHistoricalData.length - 1].close;
    const ta = TechnicalAnalysis.analyze(realHistoricalData);
    
    // Groq gets a simplified prompt to ensure JSON compliance speed
    const prompt = `
    System: You are a Crypto Quantitative Analyst.
    Input Data:
    Symbol: ${symbol}
    Price: ${currentRealPrice}
    Algo Score: ${ta.algoScore} (0-100)
    Signal: ${ta.algoSignal}
    Trend: ${ta.trend}
    
    Task: Return JSON. Use Algo Score to determine Confidence.
    
    {
      "symbol": "${symbol}",
      "currentPrice": ${currentRealPrice},
      "signal": "LONG" | "SHORT" | "HOLD",
      "confidence": number (use Algo Score scaled to 80-99 if signal is strong),
      "stopLoss": number,
      "takeProfit": number,
      "rationale": { "technical": "...", "fundamental": "...", "suggestedStrategy": "Trend Following" },
      "supportLevels": [number],
      "resistanceLevels": [number],
      "news": [],
      "backtestResults": [{"name": "Algo Backtest", "winRate": 0, "cagr": 0, "maxDrawdown": 0, "sharpeRatio": 0}],
      "prediction": { "predictedPrice": 0, "confidence": 0, "rationale": "..." }
    }
    `;

    try {
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey.trim()}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: groqModelName || 'llama3-70b-8192',
                messages: [{ role: 'user', content: prompt }],
                response_format: { type: 'json_object' }
            })
        });

        if (!response.ok) {
            const err = await response.json();
            throw new Error(`Groq API Error: ${err.error?.message || response.statusText}`);
        }

        const data = await response.json();
        const content = data.choices[0]?.message?.content;
        
        if (!content) throw new Error("Groq returned empty content.");

        const aiData = parseRobustJSON(content);
        
        return { 
            ...aiData, 
            currentPrice: currentRealPrice, 
            historicalData: realHistoricalData, 
            analysisTimestamp: new Date().toISOString(),
            rationale: { ...aiData.rationale, fundamental: aiData.rationale.fundamental || "تحلیل فاندامنتال در مدل زبانی Groq محدود است." }
        };

    } catch (error: any) {
        throw new Error(`خطا در Groq: ${error.message}`);
    }
}

export const analyzeCrypto = async (config: AutoPilotConfig, symbol: string, timeframe: Timeframe): Promise<AnalysisResponse> => {
  const data = await fetchBinanceData(symbol, timeframe);
  if (config.aiProvider === AIProvider.Ollama) return analyzeWithOllama(config, symbol, timeframe, data);
  if (config.aiProvider === AIProvider.HuggingFace) return analyzeWithHuggingFace(config, symbol, timeframe, data);
  if (config.aiProvider === AIProvider.Groq) return analyzeWithGroq(config, symbol, timeframe, data);
  return analyzeWithGemini(config, symbol, timeframe, data);
};