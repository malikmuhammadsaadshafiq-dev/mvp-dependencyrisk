'use client';

import { useState, useCallback } from 'react';
import { AnalysisResult, Ecosystem } from '@/lib/types';

interface FileUploadProps {
  onAnalysisComplete: (result: AnalysisResult) => void;
  onError: (message: string) => void;
  onLoading: () => void;
}

export default function FileUpload({ onAnalysisComplete, onError, onLoading }: FileUploadProps) {
  const [ecosystem, setEcosystem] = useState<Ecosystem>('npm');
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const processFile = async (file: File) => {
    if (!file.name.endsWith('.json') && !file.name.endsWith('.txt')) {
      onError('Please upload a package.json or requirements.txt file');
      return;
    }

    setFileName(file.name);
    onLoading();

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('ecosystem', ecosystem);

      const response = await fetch('/api/analyses', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to upload file');
      }

      const { jobId } = await response.json();
      
      await pollForResults(jobId);
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Upload failed');
    }
  };

  const pollForResults = async (jobId: string) => {
    const maxAttempts = 60;
    let attempts = 0;

    while (attempts < maxAttempts) {
      try {
        const response = await fetch(`/api/analyses/${jobId}`);
        const data = await response.json();

        if (data.error) {
          throw new Error(data.error);
        }

        if (data.job?.status === 'completed' && data.dependencies) {
          onAnalysisComplete(data as AnalysisResult);
          return;
        }

        if (data.job?.status === 'failed') {
          throw new Error(data.job.error || 'Analysis failed');
        }

        await new Promise(resolve => setTimeout(resolve, 2000));
        attempts++;
      } catch (error) {
        throw error;
      }
    }

    throw new Error('Analysis timed out');
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      processFile(files[0]);
    }
  }, [ecosystem]);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      processFile(files[0]);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Ecosystem
        </label>
        <select
          value={ecosystem}
          onChange={(e) => setEcosystem(e.target.value as Ecosystem)}
          className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 border p-2"
        >
          <option value="npm">npm (Node.js)</option>
          <option value="pip">pip (Python)</option>
        </select>
      </div>

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`
          border-2 border-dashed rounded-lg p-8 text-center transition-colors
          ${isDragging ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-gray-400'}
        `}
      >
        <input
          type="file"
          accept=".json,.txt"
          onChange={handleFileInput}
          className="hidden"
          id="file-upload"
        />
        <label htmlFor="file-upload" className="cursor-pointer block">
          <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" stroke="currentColor" fill="none" viewBox="0 0 48 48">
            <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <p className="text-sm text-gray-600 mb-1">
            <span className="font-medium text-blue-600">Click to upload</span> or drag and drop
          </p>
          <p className="text-xs text-gray-500">
            {ecosystem === 'npm' ? 'package.json' : 'requirements.txt'}
          </p>
        </label>
      </div>

      {fileName && (
        <div className="flex items-center text-sm text-gray-600 bg-gray-50 p-2 rounded">
          <svg className="w-4 h-4 mr-2 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          {fileName}
        </div>
      )}

      <div className="text-xs text-gray-500 mt-4">
        <p className="font-medium mb-1">Supported formats:</p>
        <ul className="list-disc pl-4 space-y-1">
          <li>package.json (npm/yarn projects)</li>
          <li>requirements.txt (pip projects)</li>
        </ul>
      </div>
    </div>
  );
}