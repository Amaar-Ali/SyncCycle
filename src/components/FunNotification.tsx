import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Sparkles, CheckCircle, AlertCircle, Info } from 'lucide-react';

export interface FunNotificationProps {
  id: string;
  type?: 'success' | 'error' | 'info' | 'warning' | 'fun';
  title: string;
  message?: string;
  duration?: number;
  onClose?: () => void;
}

const iconMap = {
  success: CheckCircle,
  error: AlertCircle,
  info: Info,
  warning: AlertCircle,
  fun: Sparkles,
};

const colorMap = {
  success: 'from-green-500 to-emerald-600',
  error: 'from-red-500 to-rose-600',
  info: 'from-blue-500 to-indigo-600',
  warning: 'from-amber-500 to-orange-600',
  fun: 'from-pink-500 to-purple-600',
};

const emojiMap = {
  success: '✨',
  error: '❌',
  info: 'ℹ️',
  warning: '⚠️',
  fun: '🎉',
};

export const FunNotification: React.FC<FunNotificationProps> = ({
  id,
  type = 'fun',
  title,
  message,
  duration = 3000,
  onClose,
}) => {
  const [isVisible, setIsVisible] = useState(true);
  const emoji = emojiMap[type];

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
      setTimeout(() => onClose?.(), 300);
    }, duration);

    return () => clearTimeout(timer);
  }, [duration, onClose]);

  if (!isVisible) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -50, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -50, scale: 0.9 }}
      className="relative overflow-hidden"
    >
      <div className={`bg-gradient-to-r ${colorMap[type]} rounded-2xl shadow-2xl p-4 min-w-[300px] max-w-[400px]`}>
        {/* Animated background particles */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {[...Array(6)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-2 h-2 bg-white/20 rounded-full"
              initial={{ 
                x: Math.random() * 100 + '%', 
                y: '100%',
                scale: 0 
              }}
              animate={{ 
                y: '-100%',
                scale: [0, 1, 0],
                opacity: [0, 1, 0]
              }}
              transition={{
                duration: 2,
                delay: i * 0.2,
                repeat: Infinity,
                ease: "easeOut"
              }}
            />
          ))}
        </div>

        <div className="relative flex items-start gap-3">
          {/* Icon with pulse animation */}
          <motion.div
            animate={{ 
              scale: [1, 1.2, 1],
              rotate: [0, 10, -10, 0]
            }}
            transition={{ 
              duration: 0.6,
              repeat: Infinity,
              repeatDelay: 2
            }}
            className="flex-shrink-0"
          >
            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm">
              <span className="text-2xl">{emoji}</span>
            </div>
          </motion.div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <h3 className="text-white font-bold text-base mb-1">{title}</h3>
            {message && (
              <p className="text-white/90 text-sm leading-snug">{message}</p>
            )}
          </div>

          {/* Close button */}
          <button
            onClick={() => {
              setIsVisible(false);
              setTimeout(() => onClose?.(), 300);
            }}
            className="flex-shrink-0 w-6 h-6 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4 text-white" />
          </button>
        </div>

        {/* Progress bar */}
        <motion.div
          className="absolute bottom-0 left-0 h-1 bg-white/30"
          initial={{ width: '100%' }}
          animate={{ width: '0%' }}
          transition={{ duration: duration / 1000, ease: 'linear' }}
        />
      </div>
    </motion.div>
  );
};

// Notification Manager Component
export const FunNotificationContainer: React.FC<{ notifications: FunNotificationProps[] }> = ({ notifications }) => {
  return (
    <div className="fixed top-4 right-4 z-[10000] flex flex-col gap-3 pointer-events-none">
      <AnimatePresence>
        {notifications.map((notification) => (
          <div key={notification.id} className="pointer-events-auto">
            <FunNotification {...notification} />
          </div>
        ))}
      </AnimatePresence>
    </div>
  );
};

// Hook to use notifications
export const useFunNotifications = () => {
  const [notifications, setNotifications] = useState<FunNotificationProps[]>([]);

  const addNotification = (notification: Omit<FunNotificationProps, 'id' | 'onClose'>) => {
    const id = Math.random().toString(36).substr(2, 9);
    const newNotification: FunNotificationProps = {
      ...notification,
      id,
      onClose: () => {
        setNotifications((prev) => prev.filter((n) => n.id !== id));
      },
    };
    setNotifications((prev) => [...prev, newNotification]);
  };

  const showSuccess = (title: string, message?: string) => {
    addNotification({ type: 'success', title, message });
  };

  const showError = (title: string, message?: string) => {
    addNotification({ type: 'error', title, message });
  };

  const showInfo = (title: string, message?: string) => {
    addNotification({ type: 'info', title, message });
  };

  const showWarning = (title: string, message?: string) => {
    addNotification({ type: 'warning', title, message });
  };

  const showFun = (title: string, message?: string) => {
    addNotification({ type: 'fun', title, message });
  };

  return {
    notifications,
    showSuccess,
    showError,
    showInfo,
    showWarning,
    showFun,
  };
};

export default FunNotification;