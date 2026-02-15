'use client';

import { useState } from 'react';
import { AnalysisResult, Dependency, LicenseConflict } from '@/lib/types';
import RiskBadge from './RiskBadge';
import DependencyTree from './DependencyTree';

interface AnalysisResultsProps {
  result: AnalysisResult;
}

export default function AnalysisResults({ result }: AnalysisResultsProps) {
  const [selectedDep, setSelectedDep] = useState<Dependency | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'dependencies' | 'licenses'>('overview');

  const { summary, dependencies, licenseConflicts } = result;

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="flex flex-wrap gap-4 border-b border-gray-200 pb-4 mb-4">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-4 py-2 font-medium rounded-md transition-colors ${
              activeTab === 'overview' ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab('dependencies')}
            className={`px-4 py-2 font-medium rounded-md transition-colors ${
              activeTab === 'dependencies' ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            Dependencies ({summary.totalDependencies})
          </button>
          <button
            onClick={() => setActiveTab('licenses')}
            className={`px-4 py-2 font-medium rounded-md transition-colors ${
              activeTab === 'licenses' ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            Licenses {summary.licenseConflictCount > 0 && (
              <span className="ml-1 bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">
                {summary.licenseConflictCount}
              </span>
            )}
          </button>
        </div>

        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Total Dependencies</p>
                <p className="text-2xl font-bold text-gray-900">{summary.totalDependencies}</p>
              </div>
              <div className="bg-red-50 p-4 rounded-lg">
                <p className="text-sm text-red-600 mb-1">High Risk</p>
                <p className="text-2xl font-bold text-red-700">{summary.highRiskCount}</p>
              </div>
              <div className="bg-yellow-50 p-4 rounded-lg">
                <p className="text-sm text-yellow-600 mb-1">Medium Risk</p>
                <p className="text-2xl font-bold text-yellow-700">{summary.mediumRiskCount}</p>
              </div>
              <div className="bg-green-50 p-4 rounded-lg">
                <p className="text-sm text-green-600 mb-1">Low Risk</p>
                <p className="text-2xl font-bold text-green-700">{summary.lowRiskCount}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-semibold text-gray-900 mb-3">Risk Distribution</h3>
                <div className="space-y-2">
                  <div className="flex items-center">
                    <div className="w-24 text-sm text-gray-600">High Risk</div>
                    <div className="flex-1 h-4 bg-gray-200 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-red-500 rounded-full"
                        style={{ width: `${(summary.highRiskCount / summary.totalDependencies) * 100}%` }}
                      />
                    </div>
                    <div className="w-12 text-right text-sm font-medium">{Math.round((summary.highRiskCount / summary.totalDependencies) * 100)}%</div>
                  </div>
                  <div className="flex items-center">
                    <div className="w-24 text-sm text-gray-600">Medium</div>
                    <div className="flex-1 h-4 bg-gray-200 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-yellow-500 rounded-full"
                        style={{ width: `${(summary.mediumRiskCount / summary.totalDependencies) * 100}%` }}
                      />
                    </div>
                    <div className="w-12 text-right text-sm font-medium">{Math.round((summary.mediumRiskCount / summary.totalDependencies) * 100)}%</div>
                  </div>
                  <div className="flex items-center">
                    <div className="w-24 text-sm text-gray-600">Low Risk</div>
                    <div className="flex-1 h-4 bg-gray-200 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-green-500 rounded-full"
                        style={{ width: `${(summary.lowRiskCount / summary.totalDependencies) * 100}%` }}
                      />
                    </div>
                    <div className="w-12 text-right text-sm font-medium">{Math.round((summary.lowRiskCount / summary.totalDependencies) * 100)}%</div>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-gray-900 mb-3">Bus Factor</h3>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-600">Average Bus Factor</span>
                    <span className="text-2xl font-bold text-gray-900">{summary.averageBusFactor}</span>
                  </div>
                  <p className="text-xs text-gray-500">
                    Average number of developers contributing 50% of commits
                  </p>
                  {summary.averageBusFactor < 2 && (
                    <div className="mt-2 p-2 bg-red-100 text-red-800 text-sm rounded">
                      ⚠️ Low bus factor detected - high risk of abandonment
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'dependencies' && (
          <div className="space-y-4">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Package</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Version</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Risk Score</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Bus Factor</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {dependencies.map((dep) => (
                    <tr key={dep.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="text-sm font-medium text-gray-900">{dep.name}</div>
                        {dep.license && (
                          <div className="text-xs text-gray-500">{dep.license}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">{dep.version}</td>
                      <td className="px-4 py-3">
                        <RiskBadge score={dep.maintenanceRiskScore} />
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          dep.busFactorScore === 1 ? 'bg-red-100 text-red-800' :
                          dep.busFactorScore === 2 ? 'bg-yellow-100 text-yellow-800' :
                          'bg-green-100 text-green-800'
                        }`}>
                          {dep.busFactorScore}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => setSelectedDep(dep)}
                          className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                        >
                          View Tree
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'licenses' && (
          <div className="space-y-4">
            {licenseConflicts.length === 0 ? (
              <div className="text-center py-8 text-green-600">
                <svg className="mx-auto h-12 w-12 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="font-medium">No license conflicts detected</p>
                <p className="text-sm text-gray-500 mt-1">All dependencies are compatible with proprietary use</p>
              </div>
            ) : (
              <div className="space-y-3">
                {licenseConflicts.map((conflict, idx) => (
                  <LicenseConflictAlert key={idx} conflict={conflict} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {selectedDep && (
        <DependencyTree 
          jobId={result.job.id}
          dependency={selectedDep}
          onClose={() => setSelectedDep(null)}
        />
      )}
    </div>
  );
}

function LicenseConflictAlert({ conflict }: { conflict: LicenseConflict }) {
  const colors = {
    critical: 'bg-red-50 border-red-400 text-red-800',
    high: 'bg-orange-50 border-orange-400 text-orange-800',
    medium: 'bg-yellow-50 border-yellow-400 text-yellow-800',
    low: 'bg-blue-50 border-blue-400 text-blue-800',
  };

  return (
    <div className={`border-l-4 p-4 rounded-r ${colors[conflict.severity]}`}>
      <div className="flex items-start">
        <div className="flex-shrink-0">
          <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
        </div>
        <div className="ml-3">
          <h3 className="text-sm font-medium">
            {conflict.dependencyName}: {conflict.detectedLicense}
          </h3>
          <p className="text-sm mt-1 opacity-90">{conflict.message}</p>
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-white bg-opacity-60 mt-2">
            {conflict.conflictType}
          </span>
        </div>
      </div>
    </div>
  );
}