
import React from 'react';
import { LogoutIcon } from './icons/LogoutIcon';

interface HeaderProps {
  onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onLogout }) => (
  <header className="bg-white/60 backdrop-blur-sm shadow-md sticky top-0 z-10 border-b border-gray-200">
    <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
      <div className="flex flex-col items-center text-center">
        <h1 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
          Atelier Valeria
        </h1>
        <p className="mt-1 text-lg text-gray-600">AI Model Photoshoot Generator</p>
      </div>
      <button 
        onClick={onLogout} 
        className="absolute top-1/2 -translate-y-1/2 right-4 sm:right-6 lg:right-8 flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 bg-gray-100/80 rounded-lg hover:bg-gray-200/80 transition-colors"
        aria-label="Logout"
      >
        <LogoutIcon className="w-5 h-5" />
        <span className="hidden sm:inline">Logout</span>
      </button>
    </div>
  </header>
);
