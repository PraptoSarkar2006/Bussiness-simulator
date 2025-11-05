
import React from 'react';
import { AppView } from '../types';

interface HeaderProps {
  currentView: AppView;
  setView: (view: AppView) => void;
}

const NavButton: React.FC<{
  label: string;
  viewName: AppView;
  currentView: AppView;
  setView: (view: AppView) => void;
}> = ({ label, viewName, currentView, setView }) => {
  const isActive = currentView === viewName;
  const baseClasses = "px-4 py-2 rounded-md text-sm font-medium transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-indigo-500";
  const activeClasses = "bg-indigo-600 text-white";
  const inactiveClasses = "text-gray-300 hover:bg-gray-700 hover:text-white";

  return (
    <button
      onClick={() => setView(viewName)}
      className={`${baseClasses} ${isActive ? activeClasses : inactiveClasses}`}
    >
      {label}
    </button>
  );
};

const Header: React.FC<HeaderProps> = ({ currentView, setView }) => {
  return (
    <header className="bg-gray-800 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center">
            <h1 className="text-xl font-bold text-white">Founder's Journey</h1>
          </div>
          <nav className="flex space-x-4">
            <NavButton label="Business Game" viewName="game" currentView={currentView} setView={setView} />
            <NavButton label="AI Advisor" viewName="chat" currentView={currentView} setView={setView} />
            <NavButton label="Creative Studio" viewName="studio" currentView={currentView} setView={setView} />
          </nav>
        </div>
      </div>
    </header>
  );
};

export default Header;
