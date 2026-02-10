import React, { useState, useEffect } from 'react';
import { AIProvider } from '../types';

interface ApiKeyModalProps {
  onSave: (key: string, provider: AIProvider, ollamaModel: string, hfModel: string, groqModel: string) => void;
  onClose: () => void;
  currentKey: string | null;
  currentProvider?: AIProvider;
  currentOllamaModel?: string;
  currentHfModel?: string;
  currentGroqModel?: string;
}

export const ApiKeyModal: React.FC<ApiKeyModalProps> = ({ 
  onSave, 
  onClose, 
  currentKey,
  currentProvider = AIProvider.Gemini,
  currentOllamaModel = 'llama3',
  currentHfModel = 'meta-llama/Llama-3.1-70B-Instruct',
  currentGroqModel = 'llama3-70b-8192'
}) => {
  const [key, setKey] = useState(currentKey || '');
  const [provider, setProvider] = useState<AIProvider>(currentProvider);
  const [ollamaModel, setOllamaModel] = useState(currentOllamaModel);
  const [hfModel, setHfModel] = useState(currentHfModel);
  const [groqModel, setGroqModel] = useState(currentGroqModel);

  useEffect(() => {
    setKey(currentKey || '');
    setProvider(currentProvider);
    setOllamaModel(currentOllamaModel);
    setHfModel(currentHfModel);
    setGroqModel(currentGroqModel);
  }, [currentKey, currentProvider, currentOllamaModel, currentHfModel, currentGroqModel]);

  const handleSave = () => {
    const trimmedKey = key.trim();
    if ((provider === AIProvider.Gemini || provider === AIProvider.HuggingFace || provider === AIProvider.Groq) && !trimmedKey) {
      alert("وارد کردن کلید API الزامی است.");
      return;
    }
    if (provider === AIProvider.Ollama && !ollamaModel.trim()) {
      alert("لطفا نام مدل Ollama را وارد کنید.");
      return;
    }
    onSave(trimmedKey, provider, ollamaModel.trim(), hfModel.trim(), groqModel.trim());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-gray-900 border border-gray-700 rounded-xl shadow-2xl w-full max-w-lg flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b border-gray-800 bg-gray-950 rounded-t-xl">
          <div className="flex items-center gap-3">
             <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-primary-500" viewBox="0 0 20 20" fill="currentColor">
               <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
             </svg>
             <h2 className="text-xl font-bold text-white tracking-tight">تنظیمات هوش مصنوعی</h2>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white p-1 rounded-full hover:bg-gray-800 transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-3">انتخاب سرویس هوش مصنوعی</label>
            <div className="grid grid-cols-4 gap-2">
              <button onClick={() => setProvider(AIProvider.Gemini)} className={`p-2 rounded-lg border flex flex-col items-center justify-center gap-1 transition-all ${provider === AIProvider.Gemini ? 'bg-primary-900/30 border-primary-500 text-primary-400' : 'bg-gray-950 border-gray-800 text-gray-500 hover:bg-gray-800'}`}>
                <span className="font-bold text-xs">Gemini</span>
                <span className="text-[9px] opacity-70">Google</span>
              </button>
              <button onClick={() => setProvider(AIProvider.Groq)} className={`p-2 rounded-lg border flex flex-col items-center justify-center gap-1 transition-all ${provider === AIProvider.Groq ? 'bg-primary-900/30 border-primary-500 text-primary-400' : 'bg-gray-950 border-gray-800 text-gray-500 hover:bg-gray-800'}`}>
                <span className="font-bold text-xs">Groq</span>
                <span className="text-[9px] opacity-70">Free/Fast</span>
              </button>
              <button onClick={() => setProvider(AIProvider.Ollama)} className={`p-2 rounded-lg border flex flex-col items-center justify-center gap-1 transition-all ${provider === AIProvider.Ollama ? 'bg-primary-900/30 border-primary-500 text-primary-400' : 'bg-gray-950 border-gray-800 text-gray-500 hover:bg-gray-800'}`}>
                <span className="font-bold text-xs">Ollama</span>
                <span className="text-[9px] opacity-70">Local</span>
              </button>
              <button onClick={() => setProvider(AIProvider.HuggingFace)} className={`p-2 rounded-lg border flex flex-col items-center justify-center gap-1 transition-all ${provider === AIProvider.HuggingFace ? 'bg-primary-900/30 border-primary-500 text-primary-400' : 'bg-gray-950 border-gray-800 text-gray-500 hover:bg-gray-800'}`}>
                <span className="font-bold text-xs">HF</span>
                <span className="text-[9px] opacity-70">Serverless</span>
              </button>
            </div>
          </div>

          <div className="w-full h-px bg-gray-800"></div>

          {provider === AIProvider.Gemini && (
            <div className="space-y-4 animate-fadeIn">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">کلید API جمینای</label>
                <input type="password" value={key} onChange={(e) => setKey(e.target.value)} className="block w-full px-4 py-2 bg-gray-950 border border-gray-700 rounded-lg text-white font-mono text-sm" placeholder="AIzaSy..." />
              </div>
            </div>
          )}

          {provider === AIProvider.Groq && (
            <div className="space-y-4 animate-fadeIn">
              <p className="text-gray-400 text-xs">یک کلید رایگان از <a href="https://console.groq.com" target="_blank" className="text-primary-400 underline">console.groq.com</a> دریافت کنید. بسیار سریع!</p>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Groq API Key</label>
                <input type="password" value={key} onChange={(e) => setKey(e.target.value)} className="block w-full px-4 py-2 bg-gray-950 border border-gray-700 rounded-lg text-white font-mono text-sm" placeholder="gsk_..." />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">نام مدل</label>
                <input type="text" value={groqModel} onChange={(e) => setGroqModel(e.target.value)} className="block w-full px-4 py-2 bg-gray-950 border border-gray-700 rounded-lg text-white font-mono text-sm" placeholder="llama3-70b-8192" />
              </div>
            </div>
          )}

          {provider === AIProvider.HuggingFace && (
            <div className="space-y-4 animate-fadeIn">
              <p className="text-gray-400 text-xs">توکن خود را از پروفایل HF (بخش Access Tokens) دریافت کنید.</p>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Hugging Face Token</label>
                <input type="password" value={key} onChange={(e) => setKey(e.target.value)} className="block w-full px-4 py-2 bg-gray-950 border border-gray-700 rounded-lg text-white font-mono text-sm" placeholder="hf_..." />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">نام مدل (Inference API)</label>
                <input type="text" value={hfModel} onChange={(e) => setHfModel(e.target.value)} className="block w-full px-4 py-2 bg-gray-950 border border-gray-700 rounded-lg text-white font-mono text-sm" placeholder="e.g. meta-llama/Llama-3.1-70B-Instruct" />
              </div>
            </div>
          )}

          {provider === AIProvider.Ollama && (
            <div className="space-y-4 animate-fadeIn">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">نام مدل Ollama</label>
                <input type="text" value={ollamaModel} onChange={(e) => setOllamaModel(e.target.value)} className="block w-full px-4 py-2 bg-gray-950 border border-gray-700 rounded-lg text-white font-mono text-sm" placeholder="e.g. llama3" />
              </div>
            </div>
          )}
        </div>

        <div className="p-4 bg-gray-950 border-t border-gray-800 rounded-b-xl flex justify-end">
          <button onClick={handleSave} className="px-6 py-2 rounded-lg font-bold text-sm transition-all shadow-lg bg-primary-600 hover:bg-primary-500 text-white">ذخیره تنظیمات</button>
        </div>
      </div>
    </div>
  );
};