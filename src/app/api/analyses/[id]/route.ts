import { NextRequest, NextResponse } from 'next/server';
import { AnalysisResult, Dependency, LicenseConflict } from '@/lib/types';
import { getJob, updateJob } from '../route';
import { 
  resolveNpmDependency, 
  resolvePipDependency, 
  extractRepoUrl 
} from '@/lib/parsers';
import { 
  parseGitHubUrl, 
  getRepoMetadata, 
  getContributors, 
  getCommitActivity,
  calculateBusFactor,
  calculateCommitFrequency90d 
} from '@/lib/github';
import { validateLicenseCompatibility } from '@/lib/license-checker';
import { calculateMaintenanceRisk, createRiskCalculation } from '@/lib/risk-calculator';
import { generateId } from '@/lib/utils';

const analysisResults = new Map<string, AnalysisResult>();

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const job = getJob(params.id);
    
    if (!job) {
      return NextResponse.json(
        { error: 'Analysis not found' },
        { status: 404 }
      );
    }
    
    if (job.status === 'pending' || job.status === 'processing') {
      return NextResponse.json({
        job: {
          id: job.id,
          status: job.status,
          createdAt: job.createdAt,
          updatedAt: job.updatedAt,
        },
        message: 'Analysis in progress',
      });
    }
    
    if (job.status === 'failed') {
      return NextResponse.json(
        { error: job.error || 'Analysis failed', job },
        { status: 500 }
      );
    }
    
    const result = analysisResults.get(params.id);
    
    if (!result) {
      return NextResponse.json(
        { error: 'Results not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json(result);
  } catch (error) {
    console.error('Error fetching analysis:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const job = getJob(params.id);
    if (!job) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }
    
    if (job.status !== 'pending' && job.status !== 'processing') {
      return NextResponse.json({ message: 'Already processed' });
    }
    
    const dependencies: Dependency[] = [];
    
    for (const parsedDep of job.parsedDependencies.slice(0, 50)) {
      try {
        const dep = await analyzeDependency(parsedDep, job.ecosystem);
        dependencies.push(dep);
      } catch (error) {
        console.error(`Failed to analyze ${parsedDep.name}:`, error);
        dependencies.push({
          id: generateId(),
          name: parsedDep.name,
          version: parsedDep.version,
          commitFrequency90d: 0,
          contributorCount: 0,
          busFactorScore: 0,
          maintenanceRiskScore: 100,
          transitiveDeps: [],
          riskFactors: [{
            type: 'archival_status',
            score: 100,
            description: 'Failed to analyze dependency',
          }],
          calculatedAt: new Date().toISOString(),
        });
      }
    }
    
    const licenseConflicts = validateLicenseCompatibility(
      dependencies.map(d => ({ id: d.id, name: d.name, license: d.license })),
      'proprietary'
    );
    
    const highRiskCount = dependencies.filter(d => d.maintenanceRiskScore >= 70).length;
    const mediumRiskCount = dependencies.filter(d => d.maintenanceRiskScore >= 40 && d.maintenanceRiskScore < 70).length;
    const lowRiskCount = dependencies.filter(d => d.maintenanceRiskScore < 40).length;
    const avgBusFactor = dependencies.length > 0 
      ? dependencies.reduce((sum, d) => sum + d.busFactorScore, 0) / dependencies.length 
      : 0;
    
    const result: AnalysisResult = {
      job,
      dependencies,
      licenseConflicts,
      summary: {
        totalDependencies: dependencies.length,
        highRiskCount,
        mediumRiskCount,
        lowRiskCount,
        licenseConflictCount: licenseConflicts.length,
        averageBusFactor: Math.round(avgBusFactor * 10) / 10,
      },
    };
    
    analysisResults.set(params.id, result);
    updateJob(params.id, { status: 'completed' });
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Processing error:', error);
    updateJob(params.id, { 
      status: 'failed', 
      error: error instanceof Error ? error.message : 'Processing failed' 
    });
    return NextResponse.json({ error: 'Processing failed' }, { status: 500 });
  }
}

async function analyzeDependency(
  parsedDep: { name: string; version: string },
  ecosystem: 'npm' | 'pip'
): Promise<Dependency> {
  let repoUrl: string | undefined;
  let license: string | undefined;
  let transitiveDeps: string[] = [];
  
  if (ecosystem === 'npm') {
    const npmData = await resolveNpmDependency(parsedDep.name, parsedDep.version);
    repoUrl = extractRepoUrl(npmData.repository);
    license = npmData.license;
    if (npmData.dependencies) {
      transitiveDeps = Object.keys(npmData.dependencies);
    }
  } else {
    const pipData = await resolvePipDependency(parsedDep.name);
    repoUrl = extractRepoUrl(undefined, pipData.project_urls);
    license = pipData.license;
    if (pipData.requires_dist) {
      transitiveDeps = pipData.requires_dist
        .map(req => req.split(' ')[0].split(';')[0].trim())
        .filter(name => name && !name.startsWith('extra'));
    }
  }
  
  let githubMetadata = null;
  let contributors: any[] = [];
  let commitActivity: any[] = [];
  
  if (repoUrl) {
    const parsed = parseGitHubUrl(repoUrl);
    if (parsed) {
      githubMetadata = await getRepoMetadata(parsed.owner, parsed.repo);
      contributors = await getContributors(parsed.owner, parsed.repo);
      commitActivity = await getCommitActivity(parsed.owner, parsed.repo);
    }
  }
  
  const busFactorScore = calculateBusFactor(contributors);
  const commitFrequency90d = calculateCommitFrequency90d(commitActivity);
  
  const { score: maintenanceRiskScore, factors } = calculateMaintenanceRisk(
    githubMetadata?.pushed_at,
    commitFrequency90d,
    busFactorScore,
    githubMetadata?.archived || false
  );
  
  const dep: Dependency = {
    id: generateId(),
    name: parsedDep.name,
    version: parsedDep.version,
    repoUrl: githubMetadata?.html_url || repoUrl,
    license: license || githubMetadata?.license?.spdx_id,
    lastCommitDate: githubMetadata?.pushed_at,
    commitFrequency90d,
    contributorCount: contributors.length,
    busFactorScore,
    maintenanceRiskScore,
    transitiveDeps,
    riskFactors: factors,
    calculatedAt: new Date().toISOString(),
  };
  
  return dep;
}