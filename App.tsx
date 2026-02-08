import React, { useMemo } from 'react';
import { RetroScene } from './components/RetroScene';

const App: React.FC = () => {
  return (
    <div className="w-full h-screen relative overflow-hidden bg-neutral-900">
        <RetroScene />
        
        {/* Overlay UI for "Art Gallery" feel, positioned absolutely on the viewport */}
        <div className="absolute bottom-6 right-6 text-[#e6d3a3] opacity-60 text-xs font-mono select-none pointer-events-none mix-blend-screen">
            SVG RECREATION // 198X
        </div>
    </div>
  );
};

export default App;