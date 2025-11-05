import React, { useState, useCallback, useEffect } from 'react';
import { GameMetrics, Situation } from '../types';
import { getGameUpdate, generateImageForSituation, generateVideoForSituation } from '../services/geminiService';
import LoadingSpinner from './LoadingSpinner';

const initialMetrics: GameMetrics = { revenue: 0, cash: 10000, users: 0, engagement: 0 };
const initialSituation: Situation = {
  situationText: 'Welcome, Founder. Your journey begins now. You have $10,000 in cash to start. What kind of business will you build?',
  choices: [],
};

const MetricCard: React.FC<{ label: string; value: string; icon: string }> = ({ label, value, icon }) => (
    <div className="bg-gray-800 p-4 rounded-lg flex items-center">
        <div className="p-3 mr-4 text-indigo-400 bg-gray-700 rounded-full">
           <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={icon} /></svg>
        </div>
        <div>
            <p className="text-sm font-medium text-gray-400">{label}</p>
            <p className="text-xl font-semibold text-white">{value}</p>
        </div>
    </div>
);

const GameView: React.FC = () => {
  const [businessType, setBusinessType] = useState('');
  const [hasStarted, setHasStarted] = useState(false);
  const [metrics, setMetrics] = useState<GameMetrics>(initialMetrics);
  const [situation, setSituation] = useState<Situation>(initialSituation);
  const [storyHistory, setStoryHistory] = useState<string[]>([]);
  const [currentImageUrl, setCurrentImageUrl] = useState<string | null>(null);
  const [currentVideoUrl, setCurrentVideoUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [customChoice, setCustomChoice] = useState('');

  const handleStartGame = () => {
    if (businessType.trim()) {
      handleChoice(businessType.trim());
      setHasStarted(true);
    }
  };

  const handleCustomChoiceSubmit = () => {
    if (customChoice.trim() && !isLoading) {
        handleChoice(customChoice.trim());
        setCustomChoice('');
    }
  };

  const checkVeoKey = async () => {
    try {
      if (window.aistudio && await window.aistudio.hasSelectedApiKey()) {
        return true;
      } else {
        setShowKeyModal(true);
        return false;
      }
    } catch (e) {
      console.error("Error checking VEO API key:", e);
      setShowKeyModal(true);
      return false;
    }
  };

  const handleGenerateVideo = async () => {
      if (!(await checkVeoKey())) return;
      
      setIsGeneratingVideo(true);
      setError(null);
      setCurrentVideoUrl(null);
      try {
        const url = await generateVideoForSituation(situation.situationText, '16:9');
        setCurrentVideoUrl(url);
      } catch (e: any) {
        setError(e.message || "Failed to generate video.");
        if (e.message?.includes("Requested entity was not found")) {
            setShowKeyModal(true);
        }
      } finally {
        setIsGeneratingVideo(false);
      }
  };

  const handleChoice = useCallback(async (choice: string) => {
    setIsLoading(true);
    setError(null);
    setCurrentImageUrl(null);
    setCurrentVideoUrl(null);
    
    const newHistory = [...storyHistory, `> ${choice}`];

    try {
      const updatePromise = getGameUpdate(businessType || choice, newHistory, metrics, choice);
      const [update] = await Promise.all([updatePromise]);
      
      setMetrics(update.newMetrics);
      setSituation({ situationText: update.situationText, choices: update.choices });
      setStoryHistory([...newHistory, update.situationText]);
      if(!businessType) setBusinessType(choice);

      // Generate image in parallel but don't block UI update
      generateImageForSituation(update.situationText).then(setCurrentImageUrl).catch(console.error);

    } catch (e: any) {
      setError('An AI error occurred. Please try again.');
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  }, [businessType, metrics, storyHistory]);


  return (
    <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
      {showKeyModal && (
          <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
              <div className="bg-gray-800 p-8 rounded-lg shadow-xl text-center">
                  <h2 className="text-2xl font-bold mb-4">VEO API Key Required</h2>
                  <p className="text-gray-300 mb-6">Video generation requires a user-selected API key. Please select your key to proceed.</p>
                  <p className="text-xs text-gray-400 mb-6">For more information on billing, visit <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:underline">ai.google.dev/gemini-api/docs/billing</a>.</p>
                  <button onClick={async () => {
                      await window.aistudio.openSelectKey();
                      setShowKeyModal(false);
                      handleGenerateVideo();
                  }} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded-lg transition-colors">Select API Key</button>
                   <button onClick={() => setShowKeyModal(false)} className="ml-4 bg-gray-600 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded-lg transition-colors">Cancel</button>
              </div>
          </div>
      )}
      {/* Metrics Column */}
      <div className="lg:col-span-1 space-y-4">
        <h2 className="text-2xl font-bold text-gray-100 border-b-2 border-gray-700 pb-2">Key Metrics</h2>
        <MetricCard label="Revenue" value={`$${metrics.revenue.toLocaleString()}`} icon="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v.01" />
        <MetricCard label="Cash on Hand" value={`$${metrics.cash.toLocaleString()}`} icon="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
        <MetricCard label="Active Users" value={metrics.users.toLocaleString()} icon="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
        <MetricCard label="Engagement" value={`${metrics.engagement}%`} icon="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </div>

      {/* Game Story Column */}
      <div className="lg:col-span-2 bg-gray-800 p-6 rounded-lg shadow-2xl">
        <h2 className="text-3xl font-bold text-gray-100 mb-4">The Journey</h2>
        {error && <div className="bg-red-500 text-white p-3 rounded-md mb-4">{error}</div>}
        
        <div className="mb-6 space-y-4">
            <p className="text-gray-300 leading-relaxed">{situation.situationText}</p>
            {isLoading && <LoadingSpinner text="AI is crafting your next chapter..." />}
        </div>
        
        {!isLoading && currentImageUrl && (
            <div className="mb-6 rounded-lg overflow-hidden border-2 border-gray-700">
                <img src={currentImageUrl} alt="AI-generated scene" className="w-full h-auto object-cover"/>
            </div>
        )}

        {isGeneratingVideo && <LoadingSpinner text="Directing your video... this may take a couple of minutes." />}

        {currentVideoUrl && (
             <div className="mb-6 rounded-lg overflow-hidden border-2 border-gray-700">
                <video src={currentVideoUrl} controls autoPlay className="w-full"></video>
            </div>
        )}

        {!hasStarted ? (
          <div className="mt-6">
            <input 
              type="text" 
              value={businessType}
              onChange={(e) => setBusinessType(e.target.value)}
              placeholder="e.g., AI-powered coffee delivery"
              className="w-full bg-gray-700 text-white p-3 rounded-md border border-gray-600 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
            <button
              onClick={handleStartGame}
              disabled={!businessType.trim()}
              className="mt-4 w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-500 text-white font-bold py-3 px-4 rounded-lg transition-colors text-lg"
            >
              Start My Empire
            </button>
          </div>
        ) : (
          !isLoading && (
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-gray-200">What's your next move?</h3>
              {situation.choices.map((choice, index) => (
                <button
                  key={index}
                  onClick={() => handleChoice(choice)}
                  className="w-full text-left bg-gray-700 hover:bg-indigo-500 text-white p-4 rounded-lg transition-colors duration-200"
                >
                  {choice}
                </button>
              ))}
              <div className="flex items-center pt-2">
                <hr className="flex-grow border-gray-600" />
                <span className="px-2 text-gray-400 text-sm">OR</span>
                <hr className="flex-grow border-gray-600" />
              </div>
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={customChoice}
                  onChange={(e) => setCustomChoice(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleCustomChoiceSubmit()}
                  placeholder="Enter your own strategy..."
                  className="flex-1 bg-gray-700 text-white p-3 rounded-md border border-gray-600 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  disabled={isLoading}
                />
                <button
                  onClick={handleCustomChoiceSubmit}
                  disabled={!customChoice.trim() || isLoading}
                  className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-500 text-white font-bold py-3 px-5 rounded-md transition-colors"
                >
                  Submit
                </button>
              </div>
              {!isGeneratingVideo && currentImageUrl && (
                  <button 
                    onClick={handleGenerateVideo}
                    className="w-full text-center bg-green-600 hover:bg-green-700 text-white p-4 rounded-lg transition-colors duration-200 font-semibold mt-4"
                  >
                    Generate Video of this Scene
                  </button>
              )}
            </div>
          )
        )}
      </div>
    </div>
  );
};

export default GameView;