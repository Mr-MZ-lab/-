import React, { useEffect, useState } from 'react';

interface ToastProps {
    message: string;
    onDismiss: () => void;
    onClick?: () => void;
}

export const Toast: React.FC<ToastProps> = ({ message, onDismiss, onClick }) => {
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        setIsVisible(true);
        const timer = setTimeout(() => {
            setIsVisible(false);
            // Allow time for fade-out animation before calling dismiss
            setTimeout(onDismiss, 300);
        }, 5000);

        return () => clearTimeout(timer);
    }, [onDismiss]);

    const handleActionClick = () => {
        if(onClick) onClick();
        onDismiss();
    }

    return (
        <div 
            className={`fixed bottom-5 right-5 z-50 transform transition-all duration-300 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}
        >
            <div className="bg-gray-800 border border-gray-700 rounded-lg shadow-2xl p-4 flex items-center justify-between gap-4 max-w-sm">
                <p className="text-sm text-gray-200">{message}</p>
                {onClick && (
                     <button onClick={handleActionClick} className="text-sm font-bold text-primary-400 hover:text-primary-300 whitespace-nowrap">ثبت یادداشت</button>
                )}
                 <button onClick={onDismiss} className="text-gray-500 hover:text-white p-1">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            </div>
        </div>
    );
};