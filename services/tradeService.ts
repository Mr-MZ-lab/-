import { ethers } from 'ethers';
import { TradeParams, AutoPilotConfig } from '../types';
import { ExchangeService } from './exchangeService';

// Extend the Window interface to include ethereum
declare global {
  interface Window {
    ethereum?: any;
  }
}

/**
 * Simulates a trade execution by signing a message with the trade details.
 * This is a secure way to confirm user intent without handling private keys.
 */
export const executeSimulatedTrade = async (params: TradeParams): Promise<{ signature: string }> => {
  const { signalData, amount, leverage } = params;

  if (!window.ethereum) {
    throw new Error("کیف پول MetaMask یافت نشد. لطفا از نصب بودن آن اطمینان حاصل کنید.");
  }

  try {
    const provider = new ethers.BrowserProvider(window.ethereum);
    const signer = await provider.getSigner();
    
    const positionSize = amount * leverage;

    const message = `**تایید دستور معامله شبیه‌سازی شده**\n\n- جفت ارز: ${signalData.symbol}/USDT\n- جهت: ${signalData.signal}\n- قیمت ورود: ${signalData.currentPrice.toLocaleString()}\n- حجم: ${positionSize.toLocaleString()} USDT\n\nاین امضا فقط برای تایید و شبیه‌سازی است.`;

    const signature = await signer.signMessage(message);
    console.log("امضای کاربر (شبیه‌سازی):", signature);
    return { signature };

  } catch (error: any) {
    if (error.code === 'ACTION_REJECTED' || error.code === 4001) {
      throw new Error("امضای تراکنش توسط شما لغو شد.");
    }
    console.error("خطا در امضای معامله:", error);
    throw new Error("یک خطای ناشناخته در هنگام امضای تراکنش رخ داد.");
  }
};

/**
 * Executes a REAL trade on the specified exchange using API keys.
 */
export const executeLiveTrade = async (params: TradeParams, config: AutoPilotConfig): Promise<any> => {
    const { signalData, amount } = params;
    const { apiKey, apiSecret, exchange, passphrase } = config;

    try {
        const exchangeService = new ExchangeService(apiKey, apiSecret, exchange, passphrase);
        
        // For SPOT market:
        // amount = The USDT value user wants to trade.
        const sizeQuote = amount;
        const sizeBase = amount / signalData.currentPrice;
        
        const side = signalData.signal === 'LONG' ? 'buy' : 'sell';

        const orderResult = await exchangeService.createOrder(signalData.symbol, side, 'market', sizeBase, sizeQuote);
        
        console.log("نتیجه سفارش واقعی:", orderResult);
        return orderResult;

    } catch(error: any) {
        console.error("خطا در اجرای معامله واقعی:", error);
        throw new Error(`اجرای معامله در صرافی ناموفق بود: ${error.message}`);
    }
};