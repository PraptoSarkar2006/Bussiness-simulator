
import React, { useState } from 'react';
import Header from './components/Header';
import GameView from './components/GameView';
import ChatView from './components/ChatView';
import CreativeStudioView from './components/CreativeStudioView';
import { AppView } from './types';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<AppView>('game');

  const renderView = () => {
    switch (currentView) {
      case 'game':
        return <GameView />;
      case 'chat':
        return <ChatView />;
      case 'studio':
        return <CreativeStudioView />;
      default:
        return <GameView />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white font-sans">
      <Header currentView={currentView} setView={setCurrentView} />
      <main className="p-4 sm:p-6 lg:p-8">
        {renderView()}
      </main>
    </div>
  );
};

export default App;
