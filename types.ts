export enum Timeframe {
  M1 = '1m',
  M5 = '5m',
  M15 = '15m',
  H1 = '1h',
  H4 = '4h',
  D1 = '1d',
  W1 = '1w',
  MO = '1M',
}

export interface OHLCV {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  sma10?: number; // Calculated or simulated
  sma50?: number;
}

export interface NewsItem {
  title: string;
  source: string;
  date: string;
  sentiment: 'Positive' | 'Negative' | 'Neutral';
  score: number; // -1 to 1
}

export interface StrategyResult {
  name: string;
  winRate: number;
  cagr: number;
  maxDrawdown: number;
  sharpeRatio: number;
}

export interface AnalysisResponse {
  symbol: string;
  currentPrice: number;
  signal: 'LONG' | 'SHORT' | 'HOLD';
  confidence: number; // 0 to 100
  stopLoss: number;
  takeProfit: number;
  rationale: {
    technical: string;
    fundamental: string;
  };
  supportLevels: number[];
  resistanceLevels: number[];
  historicalData: OHLCV[];
  news: NewsItem[];
  backtestResults: StrategyResult[];
}

export interface AppState {
  apiKey: string | null;
  symbol: string;
  timeframe: Timeframe;
  loading: boolean;
  data: AnalysisResponse | null;
  error: string | null;
}