import { useState, useEffect, useRef } from 'react';
import { 
  Calendar, User, BarChart3, Shield, LogOut, List, 
  HeartPulse, Menu, X, ChevronDown, Settings,
  Sparkles, MessageCircle, Bell
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';

interface HeaderProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const Header = ({ activeTab, onTabChange }: HeaderProps) => {
  const { user, isAdmin, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Close user menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    };

    if (userMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [userMenuOpen]);

  const tabs = [
    { id: 'calendar', label: 'Calendar', icon: Calendar },
    { id: 'log', label: 'Log', icon: User },
    { id: 'entries', label: 'Entries', icon: List },
    { id: 'predictions', label: 'Insights', icon: Sparkles },
    { id: 'relief', label: 'Relief', icon: HeartPulse },
    { id: 'profile', label: 'Profile', icon: Settings },
  ];

  if (isAdmin) {
    tabs.push({ id: 'admin', label: 'Admin', icon: Shield });
  }
  
  const handleTabChange = (tabId: string) => {
    onTabChange(tabId);
    setMobileMenuOpen(false);
  };

  return (
    <>
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-gray-200/50 w-full shadow-sm">
        <div className="w-full max-w-7xl mx-auto px-4 md:px-8 py-4">
          
          {/* Main header content */}
          <div className="flex items-center justify-between">
            
            {/* Logo section */}
            <motion.div 
              className="flex items-center gap-2 flex-shrink-0"
              whileHover={{ scale: 1.02 }}
              transition={{ type: "spring", stiffness: 400 }}
            >
              <div className="w-9 h-9 md:w-10 md:h-10 bg-gradient-to-br from-rose-500 to-pink-600 rounded-2xl flex items-center justify-center shadow-md flex-shrink-0">
                <Sparkles className="w-4 h-4 md:w-5 md:h-5 text-white" />
              </div>
              <h1 className="text-lg md:text-2xl font-bold bg-gradient-to-r from-rose-600 to-pink-600 bg-clip-text text-transparent whitespace-nowrap">
                SyncCycle
              </h1>
            </motion.div>

            {/* Desktop navigation */}
            <nav className="hidden lg:flex flex-1 justify-center mx-4">
              <div className="flex items-center bg-gray-50/50 backdrop-blur-sm rounded-2xl p-1.5 gap-1.5 border border-gray-200/50">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <motion.button
                      key={tab.id}
                      onClick={() => handleTabChange(tab.id)}
                      className={`relative flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all duration-300 ${
                        isActive
                          ? 'bg-white text-rose-600 shadow-md'
                          : 'text-gray-600 hover:text-gray-900 hover:bg-white/50'
                      }`}
                      whileHover={{ scale: 1.05, y: -2 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <Icon size={18} className={isActive ? 'text-rose-600' : ''} />
                      <span className="text-sm font-semibold whitespace-nowrap">{tab.label}</span>
                      {isActive && (
                        <motion.div
                          layoutId="activeTab"
                          className="absolute inset-0 bg-gradient-to-r from-rose-500/10 to-pink-500/10 rounded-xl"
                          transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                        />
                      )}
                    </motion.button>
                  );
                })}
              </div>
            </nav>

            {/* User section */}
            <div className="flex items-center gap-2 flex-shrink-0">
              
              {/* Mobile menu button */}
              <motion.button 
                className="lg:hidden p-2.5 rounded-xl hover:bg-gray-100 transition-colors border border-gray-200"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                whileTap={{ scale: 0.95 }}
              >
                <AnimatePresence mode="wait">
                  {mobileMenuOpen ? (
                    <motion.div
                      key="close"
                      initial={{ rotate: -90, opacity: 0 }}
                      animate={{ rotate: 0, opacity: 1 }}
                      exit={{ rotate: 90, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <X size={22} />
                    </motion.div>
                  ) : (
                    <motion.div
                      key="menu"
                      initial={{ rotate: 90, opacity: 0 }}
                      animate={{ rotate: 0, opacity: 1 }}
                      exit={{ rotate: -90, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <Menu size={22} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.button>

              {/* User menu */}
              <div className="relative z-[10000]" ref={userMenuRef}>
                <motion.button 
                  onClick={(e) => {
                    e.stopPropagation();
                    setUserMenuOpen(!userMenuOpen);
                  }}
                  className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-gray-50 transition-colors border border-gray-200"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <div className="relative">
                    <img 
                      src={user?.photoURL || `https://ui-avatars.com/api/?name=${user?.displayName || 'User'}&background=f43f5e&color=fff`} 
                    alt={user?.displayName || 'User'} 
                      className="w-9 h-9 rounded-full object-cover ring-2 ring-rose-100"
                    onError={(e) => {
                        (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${user?.displayName || 'User'}&background=f43f5e&color=fff`;
                    }}
                  />
                    <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
                  </div>
                  <span className="hidden sm:block text-sm font-semibold text-gray-700">
                    {user?.displayName?.split(' ')[0] || 'User'}
                  </span>
                  <ChevronDown size={16} className={`text-gray-500 transition-transform duration-300 ${userMenuOpen ? 'rotate-180' : ''}`} />
                </motion.button>
                
                <AnimatePresence>
                  {userMenuOpen && (
                    <motion.div 
                      className="fixed md:absolute right-4 md:right-0 top-20 md:top-auto md:mt-3 w-72 md:w-64 bg-white border border-gray-200 rounded-2xl shadow-2xl overflow-hidden z-[9999]"
                      initial={{ opacity: 0, scale: 0.95, y: -10 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, y: -10 }}
                      transition={{ duration: 0.2, type: "spring" }}
                    >
                      <div className="p-5 border-b border-gray-100 bg-gradient-to-br from-rose-50 to-pink-50 pointer-events-none">
                        <p className="text-base font-bold text-gray-900">{user?.displayName}</p>
                        <p className="text-sm text-gray-600 truncate mt-1">{user?.email}</p>
                      </div>
                      
                      <div className="p-3">
                        <button 
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleTabChange('profile');
                            setUserMenuOpen(false);
                          }}
                          className="flex items-center gap-3 w-full p-4 text-left text-gray-700 hover:bg-rose-50 rounded-xl transition-colors text-sm font-semibold cursor-pointer active:bg-rose-100 touch-manipulation"
                        >
                          <Settings size={20} className="text-rose-600" />
                          <span>Profile Settings</span>
                        </button>
                        
                        <button 
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleTabChange('notifications');
                            setUserMenuOpen(false);
                          }}
                          className="flex items-center gap-3 w-full p-4 text-left text-gray-700 hover:bg-purple-50 rounded-xl transition-colors text-sm font-semibold cursor-pointer active:bg-purple-100 touch-manipulation"
                        >
                          <Bell size={20} className="text-purple-600" />
                          <span>Notifications</span>
                        </button>
                        
                        <button 
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            logout();
                            setUserMenuOpen(false);
                          }}
                          className="flex items-center gap-3 w-full p-4 text-left text-gray-700 hover:bg-red-50 rounded-xl transition-colors text-sm font-semibold mt-1 cursor-pointer active:bg-red-100 touch-manipulation"
                        >
                          <LogOut size={20} className="text-red-600" />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* Mobile navigation */}
          <AnimatePresence>
            {mobileMenuOpen && (
              <motion.nav 
                className="lg:hidden mt-5 pt-5 border-t border-gray-200"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3, type: "spring" }}
              >
                <div className="grid grid-cols-2 gap-3">
                  {tabs.map((tab, index) => {
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.id;
                    return (
                      <motion.button
                        key={tab.id}
                        onClick={() => handleTabChange(tab.id)}
                        className={`flex items-center gap-3 p-4 rounded-2xl transition-all duration-300 text-left ${
                          isActive
                            ? 'bg-gradient-to-br from-rose-50 to-pink-50 text-rose-700 border-2 border-rose-300 shadow-md'
                            : 'text-gray-700 hover:bg-gray-50 border-2 border-gray-200'
                        }`}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.05 }}
                        whileTap={{ scale: 0.95 }}
                      >
                        <Icon size={22} className={isActive ? 'text-rose-600' : ''} />
                        <span className="text-sm font-semibold">{tab.label}</span>
                      </motion.button>
                    );
                  })}
                </div>
              </motion.nav>
            )}
          </AnimatePresence>
        </div>
      </header>
      
      {/* Backdrop for user menu */}
      <AnimatePresence>
        {userMenuOpen && (
          <motion.div 
            className="fixed inset-0 z-[9998] bg-black/10"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setUserMenuOpen(false)}
            onTouchStart={() => setUserMenuOpen(false)}
          />
        )}
      </AnimatePresence>
    </>
  );
};

export default Header;