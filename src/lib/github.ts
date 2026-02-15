import { GitHubRepoMetadata, GitHubContributor, GitHubCommitActivity } from './types';
import { apiCache } from './cache';

const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const BASE_URL = 'https://api.github.com';

function getHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    'Accept': 'application/vnd.github.v3+json',
    'User-Agent': 'DependencyRisk-Analyzer',
  };
  
  if (GITHUB_TOKEN) {
    headers['Authorization'] = `token ${GITHUB_TOKEN}`;
  }
  
  return headers;
}

export async function getRateLimitStatus(): Promise<{ remaining: number; limit: number; reset: number }> {
  try {
    const response = await fetch(`${BASE_URL}/rate_limit`, {
      headers: getHeaders(),
    });
    
    if (!response.ok) {
      throw new Error(`GitHub API returned ${response.status}`);
    }
    
    const data = await response.json();
    return {
      remaining: data.rate.remaining,
      limit: data.rate.limit,
      reset: data.rate.reset,
    };
  } catch (error) {
    console.error('Failed to fetch rate limit:', error);
    return { remaining: 0, limit: 0, reset: 0 };
  }
}

export function parseGitHubUrl(url: string): { owner: string; repo: string } | null {
  const match = url.match(/github\.com[/:]([^/]+)\/([^/]+?)(?:\.git)?$/);
  if (match) {
    return { owner: match[1], repo: match[2] };
  }
  return null;
}

export async function getRepoMetadata(owner: string, repo: string): Promise<GitHubRepoMetadata | null> {
  const cacheKey = `repo-meta-${owner}-${repo}`;
  const cached = apiCache.get<GitHubRepoMetadata>(cacheKey);
  if (cached) return cached;
  
  try {
    const response = await fetch(`${BASE_URL}/repos/${owner}/${repo}`, {
      headers: getHeaders(),
    });
    
    if (response.status === 404) return null;
    if (!response.ok) {
      throw new Error(`GitHub API returned ${response.status}`);
    }
    
    const data = await response.json();
    const metadata: GitHubRepoMetadata = {
      full_name: data.full_name,
      html_url: data.html_url,
      archived: data.archived,
      pushed_at: data.pushed_at,
      license: data.license ? {
        spdx_id: data.license.spdx_id,
        name: data.license.name,
      } : undefined,
    };
    
    apiCache.set(cacheKey, metadata, 30);
    return metadata;
  } catch (error) {
    console.error(`Failed to fetch repo metadata for ${owner}/${repo}:`, error);
    return null;
  }
}

export async function getContributors(owner: string, repo: string): Promise<GitHubContributor[]> {
  const cacheKey = `contributors-${owner}-${repo}`;
  const cached = apiCache.get<GitHubContributor[]>(cacheKey);
  if (cached) return cached;
  
  try {
    const response = await fetch(`${BASE_URL}/repos/${owner}/${repo}/contributors?per_page=100`, {
      headers: getHeaders(),
    });
    
    if (!response.ok) {
      throw new Error(`GitHub API returned ${response.status}`);
    }
    
    const data = await response.json();
    const contributors: GitHubContributor[] = data.map((c: any) => ({
      login: c.login,
      contributions: c.contributions,
    }));
    
    apiCache.set(cacheKey, contributors, 60);
    return contributors;
  } catch (error) {
    console.error(`Failed to fetch contributors for ${owner}/${repo}:`, error);
    return [];
  }
}

export async function getCommitActivity(owner: string, repo: string): Promise<GitHubCommitActivity[]> {
  const cacheKey = `activity-${owner}-${repo}`;
  const cached = apiCache.get<GitHubCommitActivity[]>(cacheKey);
  if (cached) return cached;
  
  try {
    const response = await fetch(`${BASE_URL}/repos/${owner}/${repo}/stats/commit_activity`, {
      headers: getHeaders(),
    });
    
    if (response.status === 202) {
      return [];
    }
    
    if (!response.ok) {
      throw new Error(`GitHub API returned ${response.status}`);
    }
    
    const data = await response.json();
    const activity: GitHubCommitActivity[] = data.map((week: any) => ({
      days: week.days,
      total: week.total,
      week: week.week,
    }));
    
    apiCache.set(cacheKey, activity, 60);
    return activity;
  } catch (error) {
    console.error(`Failed to fetch commit activity for ${owner}/${repo}:`, error);
    return [];
  }
}

export function calculateBusFactor(contributors: GitHubContributor[]): number {
  if (contributors.length === 0) return 0;
  if (contributors.length === 1) return 1;
  
  const totalContributions = contributors.reduce((sum, c) => sum + c.contributions, 0);
  if (totalContributions === 0) return contributors.length;
  
  const sorted = [...contributors].sort((a, b) => b.contributions - a.contributions);
  
  let cumulative = 0;
  let busFactor = 0;
  const threshold = totalContributions * 0.5;
  
  for (const contributor of sorted) {
    cumulative += contributor.contributions;
    busFactor++;
    if (cumulative >= threshold) break;
  }
  
  return busFactor;
}

export function calculateCommitFrequency90d(activity: GitHubCommitActivity[]): number {
  if (!activity || activity.length === 0) return 0;
  
  const now = Date.now() / 1000;
  const ninetyDaysAgo = now - (90 * 24 * 60 * 60);
  
  const recentWeeks = activity.filter(week => week.week > ninetyDaysAgo);
  const totalCommits = recentWeeks.reduce((sum, week) => sum + week.total, 0);
  
  return totalCommits;
}