export type Ecosystem = 'npm' | 'pip';

export interface AnalysisJob {
  id: string;
  ecosystem: Ecosystem;
  parsedDependencies: ParsedDependency[];
  status: 'pending' | 'processing' | 'completed' | 'failed';
  createdAt: string;
  updatedAt: string;
  error?: string;
}

export interface ParsedDependency {
  name: string;
  version: string;
  rawSpec: string;
}

export interface Dependency {
  id: string;
  name: string;
  version: string;
  repoUrl?: string;
  license?: string;
  lastCommitDate?: string;
  commitFrequency90d: number;
  contributorCount: number;
  busFactorScore: number;
  maintenanceRiskScore: number;
  transitiveDeps: string[];
  riskFactors: RiskFactor[];
  calculatedAt: string;
}

export interface RiskFactor {
  type: 'commit_cadence' | 'issue_velocity' | 'release_frequency' | 'archival_status' | 'bus_factor';
  score: number;
  description: string;
}

export interface LicenseConflict {
  dependencyId: string;
  dependencyName: string;
  detectedLicense: string;
  conflictType: 'incompatible' | 'unrecognized' | 'proprietary_violation';
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
}

export interface RiskCalculation {
  dependencyId: string;
  factors: RiskFactor[];
  weightedScore: number;
  calculatedAt: string;
}

export interface AnalysisResult {
  job: AnalysisJob;
  dependencies: Dependency[];
  licenseConflicts: LicenseConflict[];
  summary: {
    totalDependencies: number;
    highRiskCount: number;
    mediumRiskCount: number;
    lowRiskCount: number;
    licenseConflictCount: number;
    averageBusFactor: number;
  };
}

export interface GitHubRepoMetadata {
  full_name: string;
  html_url: string;
  archived: boolean;
  pushed_at: string;
  license?: {
    spdx_id: string;
    name: string;
  };
}

export interface GitHubContributor {
  login: string;
  contributions: number;
}

export interface GitHubCommitActivity {
  days: number[];
  total: number;
  week: number;
}

export interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
}