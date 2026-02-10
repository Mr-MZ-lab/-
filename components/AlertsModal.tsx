import React, { useState, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { Alert, Timeframe } from '../types';

interface AlertsModalProps {
  isOpen: boolean;
  onClose: () => void;
  alerts: Alert[];
  onSave: (alerts: Alert[]) => void;
}

export const AlertsModal: React.FC<AlertsModalProps> = ({ isOpen, onClose, alerts: initialAlerts, onSave }) => {
  const [alerts, setAlerts] = useState<Alert[]>(initialAlerts);
  const [newAlert, setNewAlert] = useState<Omit<Alert, 'id' | 'isEnabled'>>({
    symbol: 'BTC',
    timeframe: Timeframe.H1,
    direction: 'ANY',
    minConfidence: 75,
  });
  const [notificationPermission, setNotificationPermission] = useState(Notification.permission);

  useEffect(() => {
    if (isOpen) {
      setAlerts(initialAlerts);
    }
  }, [isOpen, initialAlerts]);

  if (!isOpen) return null;

  const handleRequestPermission = () => {
    Notification.requestPermission().then(permission => {
      setNotificationPermission(permission);
    });
  };

  const handleAddAlert = () => {
    const alertToAdd: Alert = { ...newAlert, id: uuidv4(), isEnabled: true };
    setAlerts(prev => [...prev, alertToAdd]);
  };

  const handleToggleAlert = (id: string) => {
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, isEnabled: !a.isEnabled } : a));
  };
  
  const handleDeleteAlert = (id: string) => {
    setAlerts(prev => prev.filter(a => a.id !== id));
  };

  const handleSaveAndClose = () => {
    onSave(alerts);
    onClose();
  };
  
  const timeframes = Object.values(Timeframe);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-gray-900 border border-gray-700 rounded-xl shadow-2xl w-full max-w-2xl h-[80vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b border-gray-800 bg-gray-950 rounded-t-xl">
          <div className="flex items-center gap-3">
             <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-primary-500" viewBox="0 0 20 20" fill="currentColor"><path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" /></svg>
             <h2 className="text-xl font-bold text-white">مدیریت هشدارها</h2>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white p-1 rounded-full hover:bg-gray-800"><svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
        </div>

        <div className="p-4 flex-grow overflow-auto custom-scrollbar space-y-4">
            {notificationPermission !== 'granted' && (
                <div className="bg-blue-900/20 border border-blue-700/50 text-blue-200 text-sm p-3 rounded-lg flex items-center justify-between">
                    <span>برای دریافت هشدارها، نیاز به اجازه دسترسی به نوتیفیکیشن‌ها است.</span>
                    <button onClick={handleRequestPermission} className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs px-3 py-1 rounded">فعال‌سازی</button>
                </div>
            )}
            
            {/* Existing Alerts */}
            <div className="space-y-2">
                {alerts.map(alert => (
                    <div key={alert.id} className="bg-gray-800/50 p-2 rounded-lg flex items-center gap-4 text-sm">
                        <button onClick={() => handleToggleAlert(alert.id)} className={`w-4 h-4 rounded-full border-2 ${alert.isEnabled ? 'bg-green-500 border-green-400' : 'bg-gray-600 border-gray-500'}`}></button>
                        <div className={`flex-grow ${alert.isEnabled ? 'text-gray-200' : 'text-gray-500 line-through'}`}>
                            هرگاه سیگنال <span className="font-bold text-primary-400">{alert.direction}</span> برای <span className="font-mono font-bold text-white">{alert.symbol}</span> در تایم‌فریم <span className="font-mono font-bold text-white">{alert.timeframe}</span> با اطمینان بیش از <span className="font-mono font-bold text-white">{alert.minConfidence}%</span> صادر شد.
                        </div>
                        <button onClick={() => handleDeleteAlert(alert.id)} className="text-gray-500 hover:text-red-400 p-1"><svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
                    </div>
                ))}
                {alerts.length === 0 && <p className="text-center text-gray-500 text-sm py-8">هیچ هشداری تنظیم نشده است.</p>}
            </div>
        </div>

        {/* Add New Alert Form */}
        <div className="p-4 bg-gray-950 border-t border-gray-800 rounded-b-xl flex flex-col gap-4">
            <h4 className="text-md font-bold text-white">ایجاد هشدار جدید</h4>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-sm">
                <input type="text" placeholder="نماد (BTC)" value={newAlert.symbol} onChange={e => setNewAlert({...newAlert, symbol: e.target.value.toUpperCase()})} className="bg-gray-800 border border-gray-700 rounded p-2 font-mono"/>
                <select value={newAlert.timeframe} onChange={e => setNewAlert({...newAlert, timeframe: e.target.value as Timeframe})} className="bg-gray-800 border border-gray-700 rounded p-2">
                    {timeframes.map(tf => <option key={tf} value={tf}>{tf}</option>)}
                </select>
                <select value={newAlert.direction} onChange={e => setNewAlert({...newAlert, direction: e.target.value as 'LONG'|'SHORT'|'ANY'})} className="bg-gray-800 border border-gray-700 rounded p-2">
                    <option value="ANY">هر جهت</option>
                    <option value="LONG">خرید (Long)</option>
                    <option value="SHORT">فروش (Short)</option>
                </select>
                <input type="number" placeholder="حداقل اطمینان" value={newAlert.minConfidence} onChange={e => setNewAlert({...newAlert, minConfidence: parseInt(e.target.value) || 0})} className="bg-gray-800 border border-gray-700 rounded p-2 font-mono" />
            </div>
            <div className="flex justify-between items-center mt-2">
                 <button onClick={handleAddAlert} className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2 px-4 rounded-lg text-sm">افزودن هشدار</button>
                 <button onClick={handleSaveAndClose} className="bg-primary-600 hover:bg-primary-500 text-white font-bold py-2 px-4 rounded-lg text-sm">ذخیره و بستن</button>
            </div>
        </div>
      </div>
    </div>
  );
};