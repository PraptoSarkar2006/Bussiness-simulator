
import React, { useState } from 'react';
import { CreativeStudioTool } from '../types';
import { generateImage, editImage, analyzeImage, generateVideoFromImage } from '../services/geminiService';
import LoadingSpinner from './LoadingSpinner';

const ToolButton: React.FC<{
  label: string;
  toolName: CreativeStudioTool;
  activeTool: CreativeStudioTool;
  setTool: (tool: CreativeStudioTool) => void;
  // FIX: Changed type from JSX.Element to React.ReactNode to resolve "Cannot find namespace 'JSX'" error.
  icon: React.ReactNode;
}> = ({ label, toolName, activeTool, setTool, icon }) => {
  const isActive = activeTool === toolName;
  return (
    <button
      onClick={() => setTool(toolName)}
      className={`flex items-center space-x-2 w-full text-left p-3 rounded-md transition-colors ${
        isActive ? 'bg-indigo-600 text-white' : 'hover:bg-gray-700'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
};

const CreativeStudioView: React.FC = () => {
  const [activeTool, setActiveTool] = useState<CreativeStudioTool>('generateImage');
  const [prompt, setPrompt] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');
  const [showKeyModal, setShowKeyModal] = useState(false);


  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setResult(null); // Clear previous result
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


  const handleSubmit = async () => {
    setIsLoading(true);
    setError(null);
    setResult(null);
    
    // FIX: Removed redundant check.
    if (activeTool === 'generateVideo') {
       if (!(await checkVeoKey())) {
           setIsLoading(false);
           return;
       }
    }

    try {
      let response: string | null = null;
      switch (activeTool) {
        case 'generateImage':
          if (!prompt) throw new Error('Prompt is required.');
          response = await generateImage(prompt);
          break;
        case 'editImage':
          if (!imageFile || !prompt) throw new Error('Image and prompt are required.');
          response = await editImage(imageFile, prompt);
          break;
        case 'analyzeImage':
          if (!imageFile || !prompt) throw new Error('Image and prompt are required.');
          response = await analyzeImage(imageFile, prompt);
          break;
        case 'generateVideo':
          if (!imageFile || !prompt) throw new Error('Image and prompt are required.');
          response = await generateVideoFromImage(imageFile, prompt, aspectRatio);
          break;
      }
      setResult(response);
    } catch (e: any) {
      setError(e.message || 'An unexpected error occurred.');
      if (e.message?.includes("Requested entity was not found")) {
            setShowKeyModal(true);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const isSubmitDisabled = () => {
    if (isLoading) return true;
    if (activeTool === 'generateImage' && !prompt) return true;
    if ((activeTool === 'editImage' || activeTool === 'analyzeImage' || activeTool === 'generateVideo') && (!imageFile || !prompt)) return true;
    return false;
  };
  
  const needsFileUpload = activeTool === 'editImage' || activeTool === 'analyzeImage' || activeTool === 'generateVideo';

  const renderResult = () => {
    if (!result) return null;
    if (activeTool === 'analyzeImage') {
      return <div className="bg-gray-900 p-4 rounded-md text-gray-300 whitespace-pre-wrap">{result}</div>;
    }
    if (activeTool === 'generateVideo') {
      return <video src={result} controls autoPlay className="w-full rounded-lg"></video>;
    }
    return <img src={result} alt="Generated result" className="rounded-lg w-full" />;
  };

  return (
    <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8">
       {showKeyModal && (
          <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
              <div className="bg-gray-800 p-8 rounded-lg shadow-xl text-center">
                  <h2 className="text-2xl font-bold mb-4">VEO API Key Required</h2>
                  <p className="text-gray-300 mb-6">Video generation requires a user-selected API key. Please select your key to proceed.</p>
                  <p className="text-xs text-gray-400 mb-6">For more information on billing, visit <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:underline">ai.google.dev/gemini-api/docs/billing</a>.</p>
                  <button onClick={async () => {
                      await window.aistudio.openSelectKey();
                      setShowKeyModal(false);
                      handleSubmit();
                  }} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded-lg transition-colors">Select API Key</button>
                   <button onClick={() => setShowKeyModal(false)} className="ml-4 bg-gray-600 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded-lg transition-colors">Cancel</button>
              </div>
          </div>
      )}
      <div className="md:col-span-1 bg-gray-800 p-4 rounded-lg">
        <h2 className="text-xl font-bold mb-4">Tools</h2>
        <div className="space-y-2">
          <ToolButton label="Generate Image" toolName="generateImage" activeTool={activeTool} setTool={setActiveTool} icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" /></svg>} />
          <ToolButton label="Edit Image" toolName="editImage" activeTool={activeTool} setTool={setActiveTool} icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z" /><path fillRule="evenodd" d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" clipRule="evenodd" /></svg>} />
          <ToolButton label="Analyze Image" toolName="analyzeImage" activeTool={activeTool} setTool={setActiveTool} icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" /></svg>} />
          <ToolButton label="Generate Video" toolName="generateVideo" activeTool={activeTool} setTool={setActiveTool} icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M2 6a2 2 0 012-2h6a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM14.553 7.106A1 1 0 0014 8v4a1 1 0 001.553.832l3-2a1 1 0 000-1.664l-3-2z" /></svg>} />
        </div>
      </div>

      <div className="md:col-span-3 bg-gray-800 p-6 rounded-lg">
        <div className="space-y-4">
          {needsFileUpload && (
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Upload Image</label>
              <input type="file" onChange={handleFileChange} accept="image/*" className="block w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"/>
            </div>
          )}
           {activeTool === 'generateVideo' && (
             <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Aspect Ratio</label>
                <select value={aspectRatio} onChange={(e) => setAspectRatio(e.target.value as '16:9' | '9:16')} className="w-full bg-gray-700 text-white p-2 rounded-md border border-gray-600">
                    <option value="16:9">16:9 (Landscape)</option>
                    <option value="9:16">9:16 (Portrait)</option>
                </select>
             </div>
           )}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Prompt</label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={ activeTool === 'generateImage' ? 'A futuristic cityscape at dusk...' : 'Add a retro filter...' }
              className="w-full h-24 bg-gray-700 text-white p-3 rounded-md border border-gray-600 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>
          <button onClick={handleSubmit} disabled={isSubmitDisabled()} className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-500 text-white font-bold py-3 px-4 rounded-lg transition-colors">
            {isLoading ? 'Generating...' : 'Generate'}
          </button>
        </div>

        {error && <div className="mt-4 bg-red-500 text-white p-3 rounded-md">{error}</div>}

        <div className="mt-6">
          <h3 className="text-lg font-semibold mb-4">Result</h3>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
              {needsFileUpload && previewUrl && (
                <div className="space-y-2">
                    <h4 className="text-sm font-medium text-gray-400">Original</h4>
                    <img src={previewUrl} alt="Preview" className="rounded-lg w-full" />
                </div>
              )}
              <div className="space-y-2">
                {result && <h4 className="text-sm font-medium text-gray-400">Generated</h4>}
                {isLoading ? <LoadingSpinner text={activeTool === 'generateVideo' ? 'Generating video...' : 'Generating...'} /> : renderResult()}
              </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreativeStudioView;
