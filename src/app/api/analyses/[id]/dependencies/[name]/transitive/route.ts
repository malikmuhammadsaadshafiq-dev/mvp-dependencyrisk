import { NextRequest, NextResponse } from 'next/server';
import { getJob } from '../../../../route';
import { analysisResults } from '../../../route';
import { Dependency } from '@/lib/types';
import { resolveNpmDependency, resolvePipDependency, extractRepoUrl } from '@/lib/parsers';
import { parseGitHubUrl, getRepoMetadata, getContributors, getCommitActivity, calculateBusFactor, calculateCommitFrequency90d } from '@/lib/github';
import { calculateMaintenanceRisk } from '@/lib/risk-calculator';
import { generateId } from '@/lib/utils';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string; name: string } }
) {
  try {
    const { id, name } = params;
    const decodedName = decodeURIComponent(name);
    
    const job = getJob(id);
    if (!job) {
      return NextResponse.json({ error: 'Analysis not found' }, { status: 404 });
    }
    
    const result = analysisResults.get(id);
    if (!result) {
      return NextResponse.json({ error: 'Results not ready' }, { status: 404 });
    }
    
    const parentDep = result.dependencies.find(d => d.name === decodedName);
    if (!parentDep) {
      return NextResponse.json({ error: 'Dependency not found' }, { status: 404 });
    }
    
    const transitiveTree = await buildTransitiveTree(
      parentDep.transitiveDeps.slice(0, 20),
      job.ecosystem,
      new Set([decodedName]),
      0,
      2
    );
    
    return NextResponse.json({
      parent: parentDep,
      transitiveDependencies: transitiveTree,
      totalTransitiveCount: parentDep.transitiveDeps.length,
    });
  } catch (error) {
    console.error('Transitive analysis error:', error);
    return NextResponse.json(
      { error: 'Failed to analyze transitive dependencies' },
      { status: 500 }
    );
  }
}

async function buildTransitiveTree(
  depNames: string[],
  ecosystem: 'npm' | 'pip',
  visited: Set<string>,
  depth: number,
  maxDepth: number
): Promise<Dependency[]> {
  if (depth >= maxDepth || depNames.length === 0) return [];
  
  const results: Dependency[] = [];
  
  for (const depName of depNames) {
    if (visited.has(depName)) continue;
    visited.add(depName);
    
    try {
      const dep = await analyzeTransitiveDependency(depName, ecosystem);
      results.push(dep);
      
      if (dep.transitiveDeps.length > 0 && depth < maxDepth - 1) {
        const children = await buildTransitiveTree(
          dep.transitiveDeps.slice(0, 10),
          ecosystem,
          visited,
          depth + 1,
          maxDepth
        );
        results.push(...children);
      }
    } catch (error) {
      console.error(`Failed to analyze transitive dep ${depName}:`, error);
    }
  }
  
  return results;
}

async function analyzeTransitiveDependency(name: string, ecosystem: 'npm' | 'pip'): Promise<Dependency> {
  let repoUrl: string | undefined;
  let license: string | undefined;
  let transitiveDeps: string[] = [];
  let version = 'latest';
  
  if (ecosystem === 'npm') {
    try {
      const npmData = await resolveNpmDependency(name, 'latest');
      repoUrl = extractRepoUrl(npmData.repository);
      license = npmData.license;
      if (npmData.dependencies) {
        transitiveDeps = Object.keys(npmData.dependencies);
      }
    } catch (e) {
      console.warn(`Failed to resolve npm transitive ${name}`);
    }
  } else {
    try {
      const pipData = await resolvePipDependency(name);
      repoUrl = extractRepoUrl(undefined, pipData.project_urls);
      license = pipData.license;
      if (pipData.requires_dist) {
        transitiveDeps = pipData.requires_dist
          .map(req => req.split(' ')[0].split(';')[0].trim())
          .filter(n => n && !n.startsWith('extra'));
      }
    } catch (e) {
      console.warn(`Failed to resolve pip transitive ${name}`);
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
  
  return {
    id: generateId(),
    name,
    version,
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
}