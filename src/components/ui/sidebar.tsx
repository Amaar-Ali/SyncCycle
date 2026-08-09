import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Calendar, 
  BarChart2, 
  Droplets, 
  Heart, 
  Settings, 
  User, 
  ChevronRight, 
  ChevronLeft,
  Sparkles,
  MessageSquarePlus,
  Crown,
  BookOpen,
  Zap
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { useMobile } from "@/hooks/use-mobile";

interface SidebarProps {
  className?: string;
  activeTab?: string;
  onTabChange?: (tab: string) => void;
}

export function Sidebar({ className, activeTab = "calendar", onTabChange }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [showFeatureSuggestion, setShowFeatureSuggestion] = useState(false);
  const isMobile = useMobile();
  
  const menuItems = [
    { id: "calendar", label: "Calendar", icon: <Calendar className="h-5 w-5" /> },
    { id: "entries", label: "Entries", icon: <BarChart2 className="h-5 w-5" /> },
    { id: "hydration", label: "Hydration", icon: <Droplets className="h-5 w-5" /> },
    { id: "predictions", label: "Predictions", icon: <Sparkles className="h-5 w-5" /> },
    { id: "relief", label: "Relief", icon: <Heart className="h-5 w-5" /> },
    { id: "profile", label: "Profile", icon: <User className="h-5 w-5" /> },
    { id: "settings", label: "Settings", icon: <Settings className="h-5 w-5" /> },
  ];
  
  const featureSuggestions = [
    { 
      title: "Community Forum", 
      description: "Connect with others and share experiences",
      icon: <MessageSquarePlus className="h-5 w-5 text-blue-500" />
    },
    { 
      title: "Health Insights", 
      description: "Get personalized health recommendations",
      icon: <BookOpen className="h-5 w-5 text-green-500" />
    },
    { 
      title: "Premium Features", 
      description: "Unlock advanced insights and personalized tips",
      icon: <Crown className="h-5 w-5 text-amber-500" />
    }
  ];
  
  // Don't render sidebar on mobile
  if (isMobile) return null;

  return (
    <motion.div
      className={cn(
        "flex flex-col h-screen bg-white border-r shadow-sm",
        collapsed ? "w-16" : "w-60",
        className
      )}
      animate={{ width: collapsed ? "64px" : "240px" }}
      transition={{ duration: 0.3, ease: "easeInOut" }}
    >
      <div className="flex items-center justify-between p-4 border-b">
        {!collapsed && (
          <motion.h2
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="text-xl font-semibold text-primary"
          >
            CycleSense
          </motion.h2>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCollapsed(!collapsed)}
          className="ml-auto"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </Button>
      </div>
      
      <div className="flex flex-col flex-grow py-4 overflow-y-auto">
        <nav className="px-2 space-y-1">
          {menuItems.map((item) => (
            <motion.button
              key={item.id}
              onClick={() => onTabChange && onTabChange(item.id)}
              className={cn(
                "flex items-center w-full p-2 rounded-lg transition-colors",
                activeTab === item.id
                  ? "bg-primary/10 text-primary"
                  : "text-gray-600 hover:bg-gray-100"
              )}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
            >
              <div className={cn("flex items-center", collapsed ? "justify-center" : "")}>
                {item.icon}
                <AnimatePresence>
                  {!collapsed && (
                    <motion.span
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      transition={{ duration: 0.2 }}
                      className="ml-3 font-medium"
                    >
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            </motion.button>
          ))}
        </nav>
      </div>
      
      <div className="p-2">
        <motion.div
          className={cn(
            "relative overflow-hidden rounded-lg bg-gradient-to-r from-pink-100 to-purple-100 p-4",
            collapsed ? "items-center justify-center" : ""
          )}
          whileHover={{ scale: 1.02 }}
          onClick={() => !collapsed && setShowFeatureSuggestion(!showFeatureSuggestion)}
        >
          {collapsed ? (
            <div className="flex justify-center">
              <Zap className="h-5 w-5 text-primary" />
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-medium text-sm">Upcoming Features</h3>
                <Zap className="h-4 w-4 text-primary" />
              </div>
              <AnimatePresence>
                {showFeatureSuggestion && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.3 }}
                    className="mt-2 space-y-2"
                  >
                    {featureSuggestions.map((feature, index) => (
                      <motion.div
                        key={index}
                        className="bg-white/80 backdrop-blur-sm rounded-md p-2 shadow-sm"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                        whileHover={{ backgroundColor: "rgba(255,255,255,0.95)" }}
                      >
                        <div className="flex items-center gap-2">
                          {feature.icon}
                          <div>
                            <h4 className="text-sm font-medium">{feature.title}</h4>
                            <p className="text-xs text-gray-500">{feature.description}</p>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
              {!showFeatureSuggestion && (
                <p className="text-xs text-gray-600">
                  Click to see what's coming soon!
                </p>
              )}
            </>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}
