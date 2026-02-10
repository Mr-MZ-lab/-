import { Exchange, Position } from '../types';
import { encode as base64Encode } from "https://esm.sh/js-base64@3.7.7";

const BASE_URLS: Record<Exchange, string> = {
    [Exchange.Binance]: 'https://api.binance.com',
    [Exchange.OKX]: 'https://www.okx.com',
    [Exchange.KuCoin]: 'https://api.kucoin.com'
};

export class ExchangeService {
    private readonly apiKey: string;
    private readonly apiSecret: string;
    private readonly passphrase?: string;
    private readonly exchange: Exchange;
    private readonly baseUrl: string;

    constructor(apiKey: string, apiSecret: string, exchange: Exchange, passphrase?: string) {
        if (!apiKey || !apiSecret) {
            throw new Error('API Key and Secret are required for the ExchangeService.');
        }
        if ((exchange === Exchange.KuCoin || exchange === Exchange.OKX) && !passphrase) {
            throw new Error('Passphrase is required for KuCoin and OKX.');
        }
        this.apiKey = apiKey;
        this.apiSecret = apiSecret;
        this.passphrase = passphrase;
        this.exchange = exchange;
        this.baseUrl = BASE_URLS[exchange];
    }
    
    private async createSignature(timestamp: string, method: string, requestPath: string, body: string = ''): Promise<string> {
        const encoder = new TextEncoder();
        const key = await crypto.subtle.importKey(
            'raw', encoder.encode(this.apiSecret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
        );
        
        let prehashString = '';
        switch (this.exchange) {
            case Exchange.Binance:
                prehashString = body; // For Binance, the body is the query string
                break;
            case Exchange.OKX:
                prehashString = `${timestamp}${method.toUpperCase()}${requestPath}${body}`;
                break;
            case Exchange.KuCoin:
                prehashString = `${timestamp}${method.toUpperCase()}${requestPath}${body}`;
                break;
        }

        const signatureBuffer = await crypto.subtle.sign('HMAC', key, encoder.encode(prehashString));

        if (this.exchange === Exchange.Binance) {
            return Array.from(new Uint8Array(signatureBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');
        } else {
            // OKX and KuCoin use Base64 encoding for the signature
            return base64Encode(String.fromCharCode(...new Uint8Array(signatureBuffer)));
        }
    }

    private async request<T>(method: 'GET' | 'POST' | 'DELETE', endpoint: string, params: Record<string, any> = {}): Promise<T> {
        const timestamp = this.exchange === Exchange.OKX ? new Date().toISOString() : Date.now().toString();
        
        let url = `${this.baseUrl}${endpoint}`;
        let body = '';
        
        // Prepare Query String or Body
        if (method === 'GET' || method === 'DELETE') {
            if (Object.keys(params).length > 0) {
                 const queryString = new URLSearchParams(params).toString();
                 url += `?${queryString}`;
            }
        } else { // POST
            body = JSON.stringify(params);
        }

        const headers: HeadersInit = { 
            'Content-Type': 'application/json',
            // 'User-Agent': 'CryptoQuantAgent/1.0.0' // Sometimes helps, but browser/electron sets its own
        };
        
        // Exchange-specific headers and signature logic
        try {
            switch (this.exchange) {
                case Exchange.Binance:
                    const queryString = new URLSearchParams({ ...params, timestamp }).toString();
                    const signatureBinance = await this.createSignature(timestamp, method, endpoint, queryString);
                    // Binance requires signature in the query string
                    url = `${this.baseUrl}${endpoint}?${queryString}&signature=${signatureBinance}`;
                    headers['X-MBX-APIKEY'] = this.apiKey;
                    break;
                case Exchange.OKX:
                    const signatureOkx = await this.createSignature(timestamp, method, endpoint, body);
                    headers['OK-ACCESS-KEY'] = this.apiKey;
                    headers['OK-ACCESS-SIGN'] = signatureOkx;
                    headers['OK-ACCESS-TIMESTAMP'] = timestamp;
                    headers['OK-ACCESS-PASSPHRASE'] = this.passphrase!;
                    break;
                case Exchange.KuCoin:
                    const signatureKucoin = await this.createSignature(timestamp, method, endpoint, body);
                    headers['KC-API-KEY'] = this.apiKey;
                    headers['KC-API-SIGN'] = signatureKucoin;
                    headers['KC-API-TIMESTAMP'] = timestamp;
                    headers['KC-API-PASSPHRASE'] = this.passphrase!;
                    headers['KC-API-KEY-VERSION'] = '2';
                    break;
            }
        } catch (err: any) {
            throw new Error(`خطا در تولید امضای دیجیتال: ${err.message}`);
        }

        try {
            const response = await fetch(url, {
                method,
                headers,
                body: (method === 'POST' && body) ? body : undefined,
                // Removed 'mode: cors' because in Electron with webSecurity: false, standard requests work best.
            });

            const responseData = await response.json();

            if (!response.ok) {
                const errorMsg = this.getErrorMessage(responseData);
                throw new Error(`[${this.exchange} API Error ${response.status}] ${errorMsg}`);
            }
            
            // Standardize logic for exchanges that return 200 OK but contain error codes in JSON
            if (this.exchange === Exchange.OKX || this.exchange === Exchange.KuCoin) {
                 if (responseData.code !== '0' && responseData.code !== '200000') {
                    throw new Error(`[${this.exchange} Logic Error] ${this.getErrorMessage(responseData)}`);
                }
                return responseData.data as T;
            }

            return responseData as T;
        } catch (error: any) {
             // Catch network errors (like offline or DNS issues)
             console.error("Exchange Request Failed:", error);
             throw new Error(`خطا در ارتباط با صرافی: ${error.message}`);
        }
    }
    
    private getErrorMessage(responseData: any): string {
        switch (this.exchange) {
            case Exchange.Binance: return responseData.msg || JSON.stringify(responseData);
            case Exchange.OKX: return responseData.msg || JSON.stringify(responseData);
            case Exchange.KuCoin: return responseData.msg || JSON.stringify(responseData);
            default: return 'Unknown API error occurred';
        }
    }

    public async testConnection(): Promise<any> {
        switch (this.exchange) {
            case Exchange.Binance: return this.request<any>('GET', '/api/v3/account');
            case Exchange.OKX: return this.request<any>('GET', '/api/v5/account/balance', { ccy: 'USDT' });
            case Exchange.KuCoin: return this.request<any>('GET', '/api/v1/accounts', { currency: 'USDT' });
        }
    }
    
    public async createOrder(symbol: string, side: 'buy' | 'sell', type: 'market', sizeBase: number, sizeQuote: number): Promise<any> {
        const binancePair = `${symbol.toUpperCase()}USDT`;
        const dashedPair = `${symbol.toUpperCase()}-USDT`;

        console.log(`[LIVE] Creating ${side} ${type} order. Base: ${sizeBase}, Quote: ${sizeQuote}`);

        switch(this.exchange) {
            case Exchange.Binance:
                // Binance Spot Market uses 'quantity' (Base Asset) for both buy and sell usually.
                // NOTE: For 'market buy' with quote quantity (spend 100 USDT), use quoteOrderQty.
                const params: any = {
                    symbol: binancePair,
                    side: side.toUpperCase(),
                    type: type.toUpperCase(),
                };
                
                if (side === 'buy' && type === 'market') {
                    params.quoteOrderQty = sizeQuote.toFixed(2); // Spend specific USDT
                } else {
                    params.quantity = sizeBase.toFixed(5); // Sell specific BTC
                }

                return this.request('POST', '/api/v3/order', params);

            case Exchange.OKX:
                // OKX Spot 'cash' mode: 'sz' is Quote Currency for Buy, Base for Sell
                const sz = side === 'buy' ? sizeQuote.toFixed(2) : sizeBase.toFixed(6);
                return this.request('POST', '/api/v5/trade/order', { 
                    instId: dashedPair, 
                    tdMode: 'cash', 
                    side, 
                    ordType: type, 
                    sz 
                });

            case Exchange.KuCoin:
                const kParams: any = {
                    clientOid: crypto.randomUUID(),
                    symbol: dashedPair,
                    side,
                    type,
                };
                // KuCoin: funds for market buy (USDT), size for market sell (Base)
                if (side === 'buy' && type === 'market') {
                    kParams.funds = sizeQuote.toFixed(2);
                } else {
                    kParams.size = sizeBase.toFixed(6);
                }
                
                return this.request('POST', '/api/v1/orders', kParams);
        }
    }

    public async getAccountBalance(): Promise<{ balance: number; equity: number }> {
        let balance = 0;
        try {
            switch(this.exchange) {
                case Exchange.Binance:
                    const binanceData = await this.request<any>('GET', '/api/v3/account');
                    const usdtBalanceBinance = binanceData.balances.find((b: any) => b.asset === 'USDT');
                    balance = usdtBalanceBinance ? parseFloat(usdtBalanceBinance.free) : 0;
                    break;
                case Exchange.OKX:
                    const okxData = await this.request<any>('GET', '/api/v5/account/balance', { ccy: 'USDT' });
                    balance = okxData.length > 0 ? parseFloat(okxData[0].details.availBal) : 0;
                    break;
                case Exchange.KuCoin:
                    const kucoinData = await this.request<any>('GET', '/api/v1/accounts', { currency: 'USDT', type: 'trade' });
                    balance = kucoinData.length > 0 ? parseFloat(kucoinData[0].available) : 0;
                    break;
            }
        } catch (e) {
            console.error("Failed to fetch balance:", e);
            // Return 0 if balance fetch fails, don't crash the app loop
            return { balance: 0, equity: 0 };
        }
        return { balance, equity: balance }; 
    }
}