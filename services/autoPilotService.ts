import { AnalysisResponse, AutoPilotState, Position, TradeHistory, Exchange, AutoPilotMode, AIProvider } from '../types';
import { v4 as uuidv4 } from 'uuid';
import { ExchangeService } from './exchangeService';

export class AutoPilotService {
    private state: AutoPilotState;
    private exchangeService: ExchangeService | null = null;

    constructor() {
        this.state = {
            isEnabled: false,
            config: {
                exchange: Exchange.Binance,
                mode: 'simulation' as AutoPilotMode,
                apiKey: '', apiSecret: '', passphrase: '',
                aiProvider: AIProvider.Gemini,
                ollamaModelName: 'llama3',
                hfModelName: 'meta-llama/Llama-3.1-70B-Instruct',
                groqModelName: 'llama3-70b-8192',
                initialCapital: 10000, riskPerTrade: 1, maxConcurrentTrades: 3, leverage: 1,
                maxDrawdownStop: 20, // Default 20% max drawdown stop
            },
            portfolio: { balance: 10000, equity: 10000, pnl: 0 },
            openPositions: [],
            tradeHistory: [],
        };
    }

    private initializeExchangeService() {
        if (this.state.config.mode === 'live') {
            const { apiKey, apiSecret, exchange, passphrase } = this.state.config;
            if (apiKey && apiSecret) {
                this.exchangeService = new ExchangeService(apiKey, apiSecret, exchange, passphrase);
            } else {
                this.exchangeService = null;
            }
        } else {
            this.exchangeService = null;
        }
    }

    public setState(newState: AutoPilotState) {
        this.state = newState;
        this.initializeExchangeService();
        if(this.state.config.mode === 'simulation') {
            this.updatePortfolio();
        }
    }
    
    public getState(): AutoPilotState {
        return this.state;
    }

    private updatePortfolio(currentPrice?: number, symbol?: string) {
        if (this.state.config.mode !== 'simulation') return; 

        let unrealizedPnl = 0;
        this.state.openPositions.forEach(pos => {
            // Update logic for the specific symbol if price is provided, else assume prev calculation holds
            if (currentPrice && symbol && pos.symbol.toUpperCase() === symbol.toUpperCase()) {
                const priceChange = currentPrice - pos.entryPrice;
                const pnlDirection = pos.direction === 'LONG' ? priceChange : -priceChange;
                // PnL in USDT = (PriceDiff / Entry) * SizeQuote * Leverage (already handled in Size calc or here)
                // Simplified: PnL = (PriceDiff / Entry) * SizeQuote
                // Note: leverage was applied to sizeBase vs sizeQuote logic during entry
                const rawPnl = (pnlDirection / pos.entryPrice) * pos.sizeQuote;
                unrealizedPnl += rawPnl;
            } else {
                 // For positions not currently being updated (diff symbol), we strictly can't know PnL without their live price
                 // In a real app, we would cache last prices for all symbols. 
                 // Here, we ignore their fluctuation in this tick to keep it simple, or assume 0 change since last tick.
            }
        });
        
        // This simple calculation adds current unrealized to BALANCE (realized). 
        // Note: Ideally we should sum up PnL of ALL positions. 
        // Since we only get 'currentPrice' for ONE symbol at a time in checkPositions, this is an approximation.
        // A better approach is passing a map of prices, but for this scope:
        this.state.portfolio.equity = this.state.portfolio.balance + unrealizedPnl;
        this.state.portfolio.pnl = unrealizedPnl;
    }

    // Circuit Breaker: Check if we hit global max drawdown
    private checkCircuitBreaker(): boolean {
        const initialCap = this.state.config.initialCapital;
        const currentEquity = this.state.portfolio.equity;
        const drawdownPercent = ((initialCap - currentEquity) / initialCap) * 100;
        
        if (drawdownPercent >= this.state.config.maxDrawdownStop) {
            console.warn(`[CIRCUIT BREAKER] Max drawdown ${drawdownPercent.toFixed(2)}% exceeded limit ${this.state.config.maxDrawdownStop}%. Stopping bot.`);
            this.state.isEnabled = false;
            // Ideally, close all positions here. For now, we just stop opening new ones.
            return true;
        }
        return false;
    }

    public async onSignal(signal: AnalysisResponse): Promise<AutoPilotState | null> {
        if (!this.state.isEnabled) return null;
        
        // Check Circuit Breaker before opening new trades
        if (this.checkCircuitBreaker()) return { ...this.state };

        if (signal.signal === 'HOLD' || this.state.openPositions.length >= this.state.config.maxConcurrentTrades) {
            return null;
        }
        
        // Filter out if we already have a position for this symbol
        if (this.state.openPositions.some(p => p.symbol === signal.symbol)) {
            return null;
        }

        // Logic for opening positions (Same as before)
        if (this.state.config.mode === 'live') {
            if (!this.exchangeService) return null;
            const riskAmount = this.state.portfolio.equity * (this.state.config.riskPerTrade / 100);
            const stopLossDistance = Math.abs(signal.currentPrice - signal.stopLoss) / signal.currentPrice;
            const safeSLDistance = stopLossDistance < 0.001 ? 0.001 : stopLossDistance;
            const positionSizeQuote = riskAmount / safeSLDistance;
            const positionSizeBase = positionSizeQuote / signal.currentPrice;

            try {
                await this.exchangeService.createOrder(
                    signal.symbol,
                    signal.signal === 'LONG' ? 'buy' : 'sell',
                    'market',
                    positionSizeBase,
                    positionSizeQuote
                );
                
                const tempPosition: Position = {
                     id: `pending-${Date.now()}`,
                     symbol: signal.symbol,
                     direction: signal.signal,
                     entryPrice: signal.currentPrice,
                     size: positionSizeBase,
                     sizeQuote: positionSizeQuote,
                     leverage: 1,
                     stopLoss: signal.stopLoss,
                     takeProfit: signal.takeProfit,
                     entryTimestamp: Date.now()
                };
                this.state.openPositions.push(tempPosition);
            } catch(e) {
                console.error("[LIVE] Order failed:", e);
                return null;
            }

        } else { // Simulation
            const riskAmount = this.state.portfolio.equity * (this.state.config.riskPerTrade / 100);
            const stopLossDistance = Math.abs(signal.currentPrice - signal.stopLoss) / signal.currentPrice;
            const safeSLDistance = stopLossDistance < 0.001 ? 0.001 : stopLossDistance;
            const positionSizeQuote = (riskAmount / safeSLDistance);
            const positionSizeBase = positionSizeQuote / signal.currentPrice;

            const newPosition: Position = {
                id: uuidv4(),
                symbol: signal.symbol,
                direction: signal.signal,
                entryPrice: signal.currentPrice,
                size: positionSizeBase,
                sizeQuote: positionSizeQuote,
                leverage: this.state.config.leverage,
                stopLoss: signal.stopLoss,
                takeProfit: signal.takeProfit,
                entryTimestamp: Date.now(),
            };
            this.state.openPositions.push(newPosition);
        }

        return { ...this.state };
    }
    
    public checkPositions(currentPrice: number, symbol: string): AutoPilotState | null {
        if (!this.state.isEnabled || this.state.openPositions.length === 0) return null;
        
        // Update Portfolio calculations first
        this.updatePortfolio(currentPrice, symbol);
        
        // Check Circuit Breaker
        if (this.checkCircuitBreaker()) return { ...this.state };

        const positionsToClose: Position[] = [];

        // Identify positions to close (Logic Separation)
        for (const pos of this.state.openPositions) {
            if (pos.symbol.toUpperCase() !== symbol.toUpperCase()) continue;

            let shouldClose = false;
            if (pos.direction === 'LONG') {
                if (currentPrice <= pos.stopLoss || currentPrice >= pos.takeProfit) shouldClose = true;
            } else {
                if (currentPrice >= pos.stopLoss || currentPrice <= pos.takeProfit) shouldClose = true;
            }

            if (shouldClose) {
                positionsToClose.push(pos);
            }
        }

        // Execute Closures
        if (positionsToClose.length > 0) {
            if (this.state.config.mode === 'live') {
                if (this.exchangeService) {
                    positionsToClose.forEach(pos => {
                         const side = pos.direction === 'LONG' ? 'sell' : 'buy';
                         this.exchangeService!.createOrder(pos.symbol, side, 'market', pos.size, pos.sizeQuote)
                            .then(() => this.finalizeClose(pos, currentPrice))
                            .catch(e => console.error(`[LIVE] Failed close ${pos.symbol}`, e));
                    });
                     // Optimistic update for UI
                     positionsToClose.forEach(pos => this.finalizeClose(pos, currentPrice));
                }
            } else {
                // Simulation
                positionsToClose.forEach(pos => this.finalizeClose(pos, currentPrice));
            }
        }
        
        return { ...this.state };
    }

    private finalizeClose(position: Position, exitPrice: number) {
        // Find index again because array might have changed
        const index = this.state.openPositions.findIndex(p => p.id === position.id);
        if (index === -1) return;

        const pnlDirection = position.direction === 'LONG' ? (exitPrice - position.entryPrice) : (position.entryPrice - exitPrice);
        const pnlPercent = (pnlDirection / position.entryPrice) * 100 * position.leverage;
        const pnl = position.sizeQuote * (pnlPercent / 100);

        const historyEntry: TradeHistory = {
            ...position, exitPrice, pnl, pnlPercent, exitTimestamp: Date.now(),
        };

        if (this.state.config.mode === 'simulation') {
            this.state.portfolio.balance += pnl;
        }

        // Remove from Open Positions
        this.state.openPositions.splice(index, 1);
        
        // Add to history
        this.state.tradeHistory.unshift(historyEntry);
        
        // Recalculate equity
        this.state.portfolio.equity = this.state.portfolio.balance; // Reset equity to balance as pos is closed (simplified)
    }
}