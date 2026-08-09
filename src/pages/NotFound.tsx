import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import Footer from "@/components/Footer";
import { motion } from "framer-motion";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname
    );
  }, [location.pathname]);

  return (
    <div className="min-h-dvh bg-surface flex flex-col">
      <main className="flex-1 flex items-center justify-center mobile-container md:p-4">
        <motion.div 
          className="text-center"
          initial={{ opacity: 0, y: 20, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, type: "spring", stiffness: 300 }}
        >
          <motion.div 
            className="w-20 h-20 md:w-16 md:h-16 bg-rose-500 rounded-2xl flex items-center justify-center mx-auto mb-6"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring", stiffness: 400 }}
            whileHover={{ rotate: 180, scale: 1.1 }}
          >
            <span className="text-2xl md:text-xl text-white font-bold">404</span>
          </motion.div>

          <motion.h1 
            className="mobile-heading-1 md:text-4xl font-bold mb-4 text-foreground"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            Page Not Found
          </motion.h1>
          
          <motion.p 
            className="mobile-body-large md:text-xl text-muted-foreground mb-8"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            Oops! The page you're looking for doesn't exist.
          </motion.p>
          
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Link
              to="/"
              className="inline-flex items-center gap-2 bg-rose-500 hover:bg-rose-600 text-white mobile-body-small md:text-sm font-medium mobile-large-touch md:px-6 md:py-3 rounded-xl transition-all duration-200 hover:shadow-lg mobile-tap-highlight"
            >
              Return to Home
            </Link>
          </motion.div>
        </motion.div>
      </main>
      
      <Footer />
    </div>
  );
};

export default NotFound;
