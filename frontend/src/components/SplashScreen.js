import React from 'react';

const SplashScreen = () => {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-white z-50 overflow-hidden select-none">
      <div className="relative">
        {/* ANIMATION BREAKDOWN:
          - cinematicZoom: The name of the effect
          - 2.2s: Duration
          - forwards: Stays at the final big size
          - ease-in-out: Smooth start and end
        */}
        <img 
          src="/logo.jpg" 
          alt="Krisha Fire Logo" 
          className="h-64 w-auto animate-[cinematicZoom_2.2s_ease-in-out_forwards]" 
        />
      </div>

      {/* Adding the keyframes directly to the page so it MUST work */}
      <style>
        {`
          @keyframes cinematicZoom {
            0% { transform: scale(0.6); opacity: 0; }
            20% { transform: scale(1); opacity: 1; }
            70% { transform: scale(1.4); opacity: 1; }
            100% { transform: scale(20); opacity: 0; }
          }
        `}
      </style>
    </div>
  );
};

export default SplashScreen;