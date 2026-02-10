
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
}

export interface NewsItem {
  title: string;
  source: string;
  date: string;
  sentiment: 'Positive' | 'Negative' | 'Neutral';
  score: number; // -1 to 1
  url?: string; // Link to the real news source
}

export interface StrategyResult {
  name: string;
  winRate: number;
  cagr: number;
  maxDrawdown: number;
  sharpeRatio: number;
}

export interface PricePrediction {
  predictedPrice: number;
  confidence: number; // 0-100
  rationale: string; // Short explanation in Persian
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
    suggestedStrategy?: 'Trend Following' | 'Mean Reversion' | 'RSI Momentum' | 'Fast Trend' | 'Volatility Breakout'; // AI Suggested Strategy
  };
  supportLevels: number[];
  resistanceLevels: number[];
  historicalData: OHLCV[];
  news: NewsItem[];
  backtestResults: StrategyResult[];
  prediction: PricePrediction; // Short-term price prediction
  analysisTimestamp?: string; // Added for Databank history
}

export interface AppState {
  apiKey: string | null;
  symbol: string;
  timeframe: Timeframe;
  loading: boolean;
  data: AnalysisResponse | null;
  error: string | null;
  showDatabank: boolean;
  showApiKeyModal: boolean;
  isAutoUpdating: boolean;
  livePrice: { price: number; isUp: boolean } | null;
  backtestTrades: Trade[];
  equityCurve: { time: string; value: number }[] | null;
  allBacktestResults: BacktestResults[] | null;
  userAddress: string | null;
  showTradeModal: boolean;
  
  // Auto-Pilot state
  currentView: 'manual' | 'autopilot' | 'scanner' | 'journal';
  autoPilot: AutoPilotState;
  
  // Phase 4: Advanced Features
  alerts: Alert[];
  showAlersModal: boolean;
  scannerResults: AnalysisResponse[];
  isScanning: boolean;
  scannerProgress: { current: number; total: number; symbol: string };

  // Phase 5: Professional Tools
  userProfile: UserProfile;
  showProfileModal: boolean;
  showJournalModal: boolean;
  tradeForJournaling: TradeHistory | null;
  toast: { message: string, id: number, onClick?: () => void } | null;
  connectionStatus: 'idle' | 'testing' | 'success' | 'failed';
}

// For Trade Modal and Service
export interface TradeParams {
    signalData: AnalysisResponse;
    amount: number;
    leverage: number;
}

// --- Backtesting Types ---
export type StrategyType = 'trend' | 'reversion' | 'rsi' | 'fast_trend' | 'breakout';

export interface Trade {
  entryDate: string;
  entryPrice: number;
  exitDate: string;
  exitPrice: number;
  direction: 'LONG' | 'SHORT';
  profit: number;
  profitPercent: number;
}

export interface BacktestResults {
  strategy: string;
  parameters: Record<string, number | string>;
  totalTrades: number;
  winRate: number;
  profitFactor: number;
  totalProfit: number;
  totalProfitPercent: number;
  averageWin: number;
  averageLoss: number;
  maxDrawdown: number;
  trades: Trade[];
  equityCurve: { time: string; value: number }[];
}

// --- Auto-Pilot Types ---
export enum Exchange {
    Binance = 'BINANCE',
    OKX = 'OKX',
    KuCoin = 'KUCOIN'
}
export type AutoPilotMode = 'simulation' | 'live';
export enum AIProvider {
    Gemini = 'GEMINI',
    Ollama = 'OLLAMA',
    HuggingFace = 'HUGGINGFACE',
    Groq = 'GROQ'
}

export interface AutoPilotConfig {
    exchange: Exchange;
    mode: AutoPilotMode;
    apiKey: string; // Gemini API Key or HF Token or Groq Key
    apiSecret: string;
    passphrase?: string; // For KuCoin & OKX
    aiProvider: AIProvider;
    ollamaModelName: string; // e.g., 'llama3'
    hfModelName: string; // e.g., 'meta-llama/Llama-3.1-70B-Instruct'
    groqModelName: string; // e.g. 'llama3-70b-8192'
    initialCapital: number;
    riskPerTrade: number; // Percentage (e.g., 1 for 1%)
    maxConcurrentTrades: number;
    leverage: number;
    maxDrawdownStop: number; // Percentage of Equity drop to Stop Bot (Circuit Breaker)
}

// This type can represent a simulated position or a position fetched from an exchange
export interface Position {
    id: string; // Can be exchange order ID or a generated UUID
    symbol: string;
    direction: 'LONG' | 'SHORT';
    entryPrice: number;
    size: number; // in base currency (e.g., BTC amount)
    sizeQuote: number; // in USDT
    leverage: number;
    stopLoss: number;
    takeProfit: number;
    entryTimestamp: number;
}

export interface JournalEntry {
    entryRationale: string;
    review: string;
    rating: number; // 1-5
}

export interface TradeHistory extends Position {
    exitPrice: number;
    pnl: number;
    pnlPercent: number;
    exitTimestamp: number;
    journal?: JournalEntry;
}

export interface Portfolio {
    balance: number;
    equity: number;
    pnl: number;
}

export interface AutoPilotState {
    isEnabled: boolean;
    config: AutoPilotConfig;
    portfolio: Portfolio;
    openPositions: Position[];
    tradeHistory: TradeHistory[];
}

// --- Alert System Types ---
export interface Alert {
    id: string;
    symbol: string;
    timeframe: Timeframe;
    direction: 'LONG' | 'SHORT' | 'ANY';
    minConfidence: number;
    isEnabled: boolean;
}

// --- User Profile Types ---
export interface UserProfile {
    username: string;
    avatar: string; // e.g., 'avatar-1'
}