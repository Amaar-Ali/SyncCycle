import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

const blobs = [
  {
    style: {
      top: '8%', left: '5%', width: '320px', height: '220px',
    },
    gradient: {
      id: 'gradient1',
      colors: ['#FEE2E2', '#FB7185'],
      x1: '0%', y1: '0%', x2: '100%', y2: '100%'
    },
    d: 'M60,40 Q100,10 180,40 T260,120 Q240,200 160,180 T60,120 Q20,80 60,40Z',
    animationVariants: {
      initial: { y: 0, scale: 1, rotate: 0 },
      animate: { 
        y: [-30, 0, -30], 
        scale: [1, 1.04, 1],
        rotate: [0, 5, 0],
        transition: { 
          duration: 18, 
          ease: "easeInOut", 
          repeat: Infinity,
          times: [0, 0.5, 1]
        }
      }
    }
  },
  {
    style: {
      top: '60%', left: '10%', width: '260px', height: '180px',
    },
    gradient: {
      id: 'gradient2',
      colors: ['#FBCFE8', '#EC4899'],
      x1: '0%', y1: '100%', x2: '100%', y2: '0%'
    },
    d: 'M50,80 Q80,10 170,40 T210,120 Q200,170 120,160 T50,120 Q10,100 50,80Z',
    animationVariants: {
      initial: { y: 0, scale: 1, rotate: 0 },
      animate: { 
        y: [25, 0, 25], 
        scale: [1, 0.98, 1],
        rotate: [0, -3, 0],
        transition: { 
          duration: 22, 
          ease: "easeInOut", 
          repeat: Infinity,
          times: [0, 0.5, 1]
        }
      }
    }
  },
  {
    style: {
      top: '20%', right: '8%', width: '260px', height: '180px',
    },
    gradient: {
      id: 'gradient3',
      colors: ['#E9D5FF', '#A855F7'],
      x1: '0%', y1: '0%', x2: '100%', y2: '100%'
    },
    d: 'M60,60 Q100,10 180,40 T220,120 Q200,170 120,160 T60,120 Q20,100 60,60Z',
    animationVariants: {
      initial: { y: 0, scale: 1, rotate: 0 },
      animate: { 
        y: [-20, 0, -20], 
        scale: [1, 1.03, 1],
        rotate: [0, -5, 0],
        transition: { 
          duration: 20, 
          ease: "easeInOut", 
          repeat: Infinity,
          times: [0, 0.5, 1]
        }
      }
    }
  },
  {
    style: {
      bottom: '10%', right: '12%', width: '320px', height: '220px',
    },
    gradient: {
      id: 'gradient4',
      colors: ['#FCE7F3', '#DB2777'],
      x1: '100%', y1: '0%', x2: '0%', y2: '100%'
    },
    d: 'M80,60 Q120,10 200,40 T260,120 Q240,200 160,180 T80,120 Q40,100 80,60Z',
    animationVariants: {
      initial: { y: 0, scale: 1, rotate: 0 },
      animate: { 
        y: [35, 0, 35], 
        scale: [1, 1.01, 1],
        rotate: [0, 3, 0],
        transition: { 
          duration: 24, 
          ease: "easeInOut", 
          repeat: Infinity,
          times: [0, 0.5, 1]
        }
      }
    }
  },
  {
    style: {
      top: '40%', left: '45%', width: '180px', height: '120px',
    },
    gradient: {
      id: 'gradient5',
      colors: ['#DDD6FE', '#8B5CF6'],
      x1: '0%', y1: '0%', x2: '100%', y2: '100%'
    },
    d: 'M40,60 Q60,10 120,30 T160,80 Q150,110 90,100 T40,80 Q10,70 40,60Z',
    animationVariants: {
      initial: { y: 0, scale: 1, rotate: 0 },
      animate: { 
        y: [-20, 0, -20], 
        scale: [1, 1.02, 1],
        rotate: [0, 4, 0],
        transition: { 
          duration: 20, 
          ease: "easeInOut", 
          repeat: Infinity,
          times: [0, 0.5, 1]
        }
      }
    }
  },
  {
    style: {
      top: '75%', left: '35%', width: '240px', height: '160px',
    },
    gradient: {
      id: 'gradient6',
      colors: ['#F5D0FE', '#D946EF'],
      x1: '0%', y1: '100%', x2: '100%', y2: '0%'
    },
    d: 'M60,40 Q90,10 150,30 T200,100 Q180,150 120,140 T60,100 Q30,70 60,40Z',
    animationVariants: {
      initial: { y: 0, scale: 1, rotate: 0 },
      animate: { 
        y: [-25, 0, -25], 
        scale: [1, 1.03, 1],
        rotate: [0, -4, 0],
        transition: { 
          duration: 19, 
          ease: "easeInOut", 
          repeat: Infinity,
          times: [0, 0.5, 1]
        }
      }
    }
  },
  // New blobs for more dynamic background
  {
    style: {
      top: '30%', left: '65%', width: '200px', height: '140px',
    },
    gradient: {
      id: 'gradient7',
      colors: ['#FED7E2', '#F472B6'],
      x1: '0%', y1: '0%', x2: '100%', y2: '100%'
    },
    d: 'M50,40 Q80,10 140,30 T180,90 Q160,130 100,120 T50,90 Q20,70 50,40Z',
    animationVariants: {
      initial: { y: 0, scale: 1, rotate: 0 },
      animate: { 
        y: [15, 0, 15], 
        scale: [1, 1.05, 1],
        rotate: [0, 6, 0],
        transition: { 
          duration: 21, 
          ease: "easeInOut", 
          repeat: Infinity,
          times: [0, 0.5, 1]
        }
      }
    }
  },
  {
    style: {
      bottom: '35%', right: '30%', width: '180px', height: '130px',
    },
    gradient: {
      id: 'gradient8',
      colors: ['#FAE8FF', '#C084FC'],
      x1: '100%', y1: '0%', x2: '0%', y2: '100%'
    },
    d: 'M40,50 Q70,10 120,30 T160,80 Q140,120 90,110 T40,80 Q10,70 40,50Z',
    animationVariants: {
      initial: { y: 0, scale: 1, rotate: 0 },
      animate: { 
        y: [-22, 0, -22], 
        scale: [1, 0.97, 1],
        rotate: [0, -7, 0],
        transition: { 
          duration: 23, 
          ease: "easeInOut", 
          repeat: Infinity,
          times: [0, 0.5, 1]
        }
      }
    }
  },
  // Additional feminine blobs
  {
    style: {
      top: '15%', left: '28%', width: '220px', height: '150px',
    },
    gradient: {
      id: 'gradient9',
      colors: ['#FFE4E6', '#FDA4AF'],
      x1: '0%', y1: '0%', x2: '100%', y2: '100%'
    },
    d: 'M55,45 Q85,15 145,35 T185,95 Q165,135 105,125 T55,95 Q25,75 55,45Z',
    animationVariants: {
      initial: { y: 0, scale: 1, rotate: 0 },
      animate: { 
        y: [-18, 0, -18], 
        scale: [1, 1.04, 1],
        rotate: [0, 3, 0],
        transition: { 
          duration: 25, 
          ease: "easeInOut", 
          repeat: Infinity,
          times: [0, 0.5, 1]
        }
      }
    }
  },
  {
    style: {
      bottom: '20%', left: '60%', width: '240px', height: '160px',
    },
    gradient: {
      id: 'gradient10',
      colors: ['#FCE7F3', '#F9A8D4'],
      x1: '100%', y1: '0%', x2: '0%', y2: '100%'
    },
    d: 'M65,45 Q95,15 155,35 T195,95 Q175,135 115,125 T65,95 Q35,75 65,45Z',
    animationVariants: {
      initial: { y: 0, scale: 1, rotate: 0 },
      animate: { 
        y: [20, 0, 20], 
        scale: [1, 1.02, 1],
        rotate: [0, -4, 0],
        transition: { 
          duration: 22, 
          ease: "easeInOut", 
          repeat: Infinity,
          times: [0, 0.5, 1]
        }
      }
    }
  }
];

const BackgroundBlobs = () => {
  const [isMounted, setIsMounted] = useState(false);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  
  useEffect(() => {
    setIsMounted(true);
    
    const handleMouseMove = (e: MouseEvent) => {
      setMousePosition({
        x: e.clientX / window.innerWidth,
        y: e.clientY / window.innerHeight
      });
    };
    
    window.addEventListener('mousemove', handleMouseMove);
    
    return () => {
      setIsMounted(false);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);
  
  return (
    <>
      <style>{`
        .blob-bg {
          position: fixed;
          z-index: -10;
          pointer-events: none;
          filter: blur(18px);
          opacity: 0;
          transition: opacity 1.5s ease-in-out;
        }
        
        .blob-bg.visible {
          opacity: 0.7;
        }
        
        @media (prefers-reduced-motion) {
          .blob-bg {
            animation: none !important;
          }
        }
        
        .blob-container {
          overflow: hidden;
          height: 100%;
          width: 100%;
          max-width: 100%;
        }
        
        .blob-path {
          transition: all 0.5s ease;
        }
        
        .blob-path:hover {
          filter: drop-shadow(0px 8px 20px rgba(0, 0, 0, 0.15));
        }
      `}</style>
      <div className="blob-container">
        {blobs.map((blob, i) => (
          <motion.div
            key={i}
            className={`blob-bg ${isMounted ? 'visible' : ''}`}
            style={{
              position: 'fixed',
              ...blob.style,
              minWidth: blob.style.width,
              minHeight: blob.style.height,
              transitionDelay: `${i * 0.2}s`,
            }}
            initial="initial"
            animate="animate"
            variants={blob.animationVariants}
            // Subtle parallax effect based on mouse position
            whileHover={{
              x: mousePosition.x * 10 - 5,
              y: mousePosition.y * 10 - 5,
              transition: { duration: 0.3 }
            }}
          >
            <svg
              width={blob.style.width}
              height={blob.style.height}
              viewBox="0 0 280 220"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <linearGradient 
                  id={blob.gradient.id} 
                  x1={blob.gradient.x1} 
                  y1={blob.gradient.y1} 
                  x2={blob.gradient.x2} 
                  y2={blob.gradient.y2}
                >
                  <stop offset="0%" stopColor={blob.gradient.colors[0]} />
                  <stop offset="100%" stopColor={blob.gradient.colors[1]} />
                </linearGradient>
              </defs>
              {blob.d && <motion.path 
                className="blob-path"
                d={blob.d}
                fill={`url(#${blob.gradient.id})`}
                style={{
                  filter: 'drop-shadow(0px 5px 15px rgba(0, 0, 0, 0.1))'
                }}
                // Subtle morphing effect
                animate={{
                  d: blob.d ? [
                    blob.d,
                    blob.d.replace(/Q\d+,\d+/g, (match) => {
                      const [q, x, y] = match.split(/[Q,]/);
                      if (!x || !y) return match; // Skip if x or y is undefined
                      const newX = parseInt(x) + Math.random() * 10 - 5;
                      const newY = parseInt(y) + Math.random() * 10 - 5;
                      return `Q${newX},${newY}`;
                    }),
                    blob.d
                  ] : undefined
                }}
                transition={{
                  duration: 20 + i * 2,
                  ease: "easeInOut",
                  repeat: Infinity,
                  repeatType: "mirror"
                }}
                whileHover={{
                  scale: 1.05,
                  filter: 'drop-shadow(0px 10px 20px rgba(0, 0, 0, 0.15))'
                }}
              />}
            </svg>
          </motion.div>
        ))}
      </div>
      
      {/* Subtle grain overlay for texture */}
      <div 
        className="fixed inset-0 z-[-5] pointer-events-none opacity-[0.15]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
          backgroundRepeat: 'repeat',
          mixBlendMode: 'multiply'
        }}
      />
    </>
  );
};

export default BackgroundBlobs; 