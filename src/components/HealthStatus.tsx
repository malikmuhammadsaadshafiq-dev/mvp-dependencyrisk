'use client';

import { useState, useEffect } from 'react';

interface RateLimitStatus {
  status: 'healthy' | 'degraded' | 'critical' | 'unknown';
  remaining: number;
  limit: number;
  resetAt: string;
  minutesUntilReset: number;
  authenticated: boolean;
}

export default function HealthStatus() {
  const [status, setStatus] = useState<RateLimitStatus | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHealth = async () => {
      try {
        const response = await fetch('/api/health/github-rate-limit');
        const data = await response.json();
        setStatus(data);
      } catch (error) {
        console.error('Failed to fetch health status:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchHealth();
    const interval = setInterval(fetchHealth, 60000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="card animate-pulse">
        <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
        <div className="h-4 bg-gray-200 rounded w-1/2"></div>
      </div>
    );
  }

  if (!status) {
    return null;
  }

  const statusColors = {
    healthy: 'bg-green-100 text-green-800 border-green-200',
    degraded: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    critical: 'bg-red-100 text-red-800 border-red-200',
    unknown: 'bg-gray-100 text-gray-800 border-gray-200',
  };

  return (
    <div className="card">
      <h3 className="font-semibold text-gray-900 mb-3">GitHub API Status</h3>
      
      <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border mb-4 ${statusColors[status.status]}`}>
        <span className={`w-2 h-2 rounded-full mr-2 ${
          status.status === 'healthy' ? 'bg-green-500' :
          status.status === 'degraded' ? 'bg-yellow-500' :
          status.status === 'critical' ? 'bg-red-500' : 'bg-gray-500'
        }`}></span>
        {status.status.charAt(0).toUpperCase() + status.status.slice(1)}
      </div>

      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-600">Rate Limit Remaining:</span>
          <span className="font-medium">{status.remaining} / {status.limit}</span>
        </div>
        
        <div className="flex justify-between">
          <span className="text-gray-600">Resets In:</span>
          <span className="font-medium">{status.minutesUntilReset} minutes</span>
        </div>

        <div className="flex justify-between">
          <span className="text-gray-600">Authentication:</span>
          <span className={`font-medium ${status.authenticated ? 'text-green-600' : 'text-yellow-600'}`}>
            {status.authenticated ? 'Token Set' : 'Anonymous'}
          </span>
        </div>
      </div>

      {!status.authenticated && (
        <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-800">
          <strong>Note:</strong> Set GITHUB_TOKEN environment variable for higher rate limits (5000 requests/hour vs 60/hour).
        </div>
      )}
    </div>
  );
}