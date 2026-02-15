'use client';

import { useState } from 'react';
import FileUpload from '@/components/FileUpload';
import AnalysisResults from '@/components/AnalysisResults';
import HealthStatus from '@/components/HealthStatus';
import { AnalysisResult } from '@/lib/types';

export default function Home() {
  const [currentAnalysis, setCurrentAnalysis] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAnalysisComplete = (result: AnalysisResult) => {
    setCurrentAnalysis(result);
    setLoading(false);
    setError(null);
  };

  const handleError = (message: string) => {
    setError(message);
    setLoading(false);
  };

  const handleLoading = () => {
    setLoading(true);
    setError(null);
  };

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">DependencyRisk</h1>
          <p className="text-lg text-gray-600">
            Analyze dependency trees for maintenance risk, bus factor, and license compatibility
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1 space-y-6">
            <div className="card">
              <h2 className="text-xl font-semibold mb-4">Upload Dependencies</h2>
              <FileUpload 
                onAnalysisComplete={handleAnalysisComplete}
                onError={handleError}
                onLoading={handleLoading}
              />
            </div>

            <HealthStatus />
          </div>

          <div className="lg:col-span-2">
            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800">
                <h3 className="font-semibold mb-1">Error</h3>
                <p>{error}</p>
              </div>
            )}

            {loading && (
              <div className="card flex items-center justify-center py-12">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                  <p className="text-gray-600">Analyzing dependencies...</p>
                  <p className="text-sm text-gray-500 mt-2">This may take a moment while we query registries and GitHub</p>
                </div>
              </div>
            )}

            {!loading && !error && currentAnalysis && (
              <AnalysisResults result={currentAnalysis} />
            )}

            {!loading && !error && !currentAnalysis && (
              <div className="card flex items-center justify-center py-16 text-center">
                <div>
                  <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No Analysis Yet</h3>
                  <p className="text-gray-500 max-w-sm">
                    Upload a package.json or requirements.txt file to analyze your dependency risks
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}