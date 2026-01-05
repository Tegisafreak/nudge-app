
import React, { useEffect, useState } from 'react';

interface NudgeToastProps {
  phrase: string;
  onClose: () => void;
}

const NudgeToast: React.FC<NudgeToastProps> = ({ phrase, onClose }) => {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
      setTimeout(onClose, 500); // Wait for exit animation
    }, 6000); // Display for 6 seconds

    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className="fixed bottom-8 right-8 z-50 pointer-events-none">
      <div 
        className={`
          bg-white shadow-[0_4px_20px_rgba(0,0,0,0.08)] 
          border border-neutral-100 px-6 py-4 rounded-xl
          ${isVisible ? 'toast-enter' : 'toast-exit'}
          transition-all duration-500 ease-in-out
          flex items-center space-x-3
        `}
      >
        <div className="w-1.5 h-1.5 bg-neutral-900 rounded-full animate-pulse" />
        <span className="text-neutral-700 font-medium text-base tracking-tight leading-none">
          {phrase}
        </span>
      </div>
    </div>
  );
};

export default NudgeToast;
