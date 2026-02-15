import { ParsedDependency, Ecosystem } from './types';

export function parsePackageJson(content: string): ParsedDependency[] {
  try {
    const pkg = JSON.parse(content);
    const deps: ParsedDependency[] = [];
    
    const extractDeps = (obj: Record<string, string> | undefined) => {
      if (!obj) return;
      for (const [name, version] of Object.entries(obj)) {
        deps.push({
          name,
          version: typeof version === 'string' ? version.replace(/^[\^~>=<]+/, '') : 'latest',
          rawSpec: typeof version === 'string' ? version : '*',
        });
      }
    };
    
    extractDeps(pkg.dependencies);
    extractDeps(pkg.devDependencies);
    extractDeps(pkg.peerDependencies);
    extractDeps(pkg.optionalDependencies);
    
    return deps;
  } catch (error) {
    throw new Error(`Failed to parse package.json: ${error instanceof Error ? error.message : 'Invalid JSON'}`);
  }
}

export function parseRequirementsTxt(content: string): ParsedDependency[] {
  const deps: ParsedDependency[] = [];
  const lines = content.split('\n');
  
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('-')) continue;
    
    const match = trimmed.match(/^([a-zA-Z0-9_-]+)\s*(.*)$/);
    if (match) {
      const [, name, spec] = match;
      let version = 'latest';
      
      if (spec) {
        const versionMatch = spec.match(/[=<>!~]+\s*([\d.]+)/);
        if (versionMatch) {
          version = versionMatch[1];
        }
      }
      
      deps.push({
        name: name.toLowerCase(),
        version,
        rawSpec: spec || '*',
      });
    }
  }
  
  return deps;
}

export async function resolveNpmDependency(name: string, version: string): Promise<{ dependencies?: Record<string, string>; repository?: { url?: string }; license?: string }> {
  try {
    const encodedName = name.includes('/') ? `@${encodeURIComponent(name.slice(1))}` : encodeURIComponent(name);
    const response = await fetch(`https://registry.npmjs.org/${encodedName}/${version}`, {
      headers: { 'Accept': 'application/json' },
      next: { revalidate: 3600 }
    });
    
    if (!response.ok) {
      throw new Error(`npm registry returned ${response.status}`);
    }
    
    const data = await response.json();
    return {
      dependencies: data.dependencies || {},
      repository: data.repository,
      license: data.license || (data.licenses && data.licenses[0]?.type),
    };
  } catch (error) {
    console.error(`Failed to resolve npm dependency ${name}@${version}:`, error);
    return {};
  }
}

export async function resolvePipDependency(name: string): Promise<{ requires_dist?: string[]; license?: string; project_urls?: Record<string, string> }> {
  try {
    const response = await fetch(`https://pypi.org/pypi/${encodeURIComponent(name)}/json`, {
      headers: { 'Accept': 'application/json' },
      next: { revalidate: 3600 }
    });
    
    if (!response.ok) {
      throw new Error(`PyPI returned ${response.status}`);
    }
    
    const data = await response.json();
    const info = data.info || {};
    
    return {
      requires_dist: info.requires_dist || [],
      license: info.license,
      project_urls: info.project_urls || {},
    };
  } catch (error) {
    console.error(`Failed to resolve pip dependency ${name}:`, error);
    return {};
  }
}

export function extractRepoUrl(repository: { url?: string } | undefined, projectUrls?: Record<string, string>): string | undefined {
  if (repository?.url) {
    return repository.url.replace(/^git\+/, '').replace(/\.git$/, '');
  }
  
  if (projectUrls) {
    const candidates = [
      projectUrls['Source'],
      projectUrls['Source Code'],
      projectUrls['Repository'],
      projectUrls['Homepage'],
    ];
    
    for (const url of candidates) {
      if (url && url.includes('github.com')) {
        return url;
      }
    }
  }
  
  return undefined;
}