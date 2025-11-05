
import React from 'react';

const LoadingSpinner: React.FC<{ text?: string }> = ({ text = "Loading..." }) => {
  return (
    <div className="flex flex-col items-center justify-center p-4">
      <div className="w-8 h-8 border-4 border-t-indigo-500 border-gray-600 rounded-full animate-spin mb-2"></div>
      <p className="text-sm text-gray-400">{text}</p>
    </div>
  );
};

export default LoadingSpinner;
