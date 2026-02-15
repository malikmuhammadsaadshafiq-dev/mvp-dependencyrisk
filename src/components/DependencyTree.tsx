'use client';

import { useState, useEffect } from 'react';
import { Dependency } from '@/lib/types';
import RiskBadge from './RiskBadge';

interface DependencyTreeProps {
  jobId: string;
  dependency: Dependency;
  onClose: () => void;
}

export default function DependencyTree({ jobId, dependency, onClose }: DependencyTreeProps) {
  const [transitiveDeps, setTransitiveDeps] = useState<Dependency[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchTransitive = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/analyses/${jobId}/dependencies/${encodeURIComponent(dependency.name)}/transitive`);
        
        if (!response.ok) {
          throw new Error('Failed to fetch transitive dependencies');
        }
        
        const data = await response.json();
        setTransitiveDeps(data.transitiveDependencies || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    };

    fetchTransitive();
  }, [jobId, dependency.name]);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        <div className="p-6 border-b border-gray-200 flex justify-between items-start">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">{dependency.name}</h2>
            <p className="text-gray-600 mt-1">Transitive Dependency Tree</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          <div className="mb-6 bg-gray-50 p-4 rounded-lg">
            <h3 className="font-semibold text-gray-900 mb-2">Direct Dependency</h3>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">{dependency.name}@{dependency.version}</p>
                <p className="text-sm text-gray-600">{dependency.transitiveDeps.length} transitive dependencies</p>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-xs text-gray-500">Risk Score</p>
                  <RiskBadge score={dependency.maintenanceRiskScore} />
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-500">Bus Factor</p>
                  <p className="font-medium">{dependency.busFactorScore}</p>
                </div>
              </div>
            </div>
          </div>

          {loading && (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-lg">
              {error}
            </div>
          )}

          {!loading && !error && transitiveDeps.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              No transitive dependencies found or unable to resolve tree.
            </div>
          )}

          {!loading && !error && transitiveDeps.length > 0 && (
            <div>
              <h3 className="font-semibold text-gray-900 mb-4">Transitive Dependencies ({transitiveDeps.length})</h3>
              <div className="space-y-2">
                {transitiveDeps.map((dep, idx) => (
                  <div 
                    key={dep.id} 
                    className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg hover:shadow-sm transition-shadow"
                    style={{ marginLeft: `${(idx % 3) * 20}px` }}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 rounded-full bg-gray-400"></div>
                      <div>
                        <p className="font-medium text-sm">{dep.name}</p>
                        <p className="text-xs text-gray-500">{dep.version}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      {dep.license && (
                        <span className="text-xs text-gray-600 bg-gray-100 px-2 py-1 rounded">
                          {dep.license}
                        </span>
                      )}
                      <RiskBadge score={dep.maintenanceRiskScore} size="sm" />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                <h4 className="font-medium text-blue-900 mb-2">Inherited Risk Analysis</h4>
                <p className="text-sm text-blue-800">
                  This dependency tree contains {transitiveDeps.filter(d => d.maintenanceRiskScore > 70).length} high-risk 
                  transitive packages that may affect the stability of {dependency.name}.
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-gray-200 bg-gray-50 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 transition-colors font-medium"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}