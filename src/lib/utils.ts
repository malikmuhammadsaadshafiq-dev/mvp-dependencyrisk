import { type ClassValue, clsx } from 'clsx';

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function parseSemver(version: string): { major: number; minor: number; patch: number } {
  const clean = version.replace(/^[^0-9]/, '');
  const [major = 0, minor = 0, patch = 0] = clean.split('.').map(v => parseInt(v, 10) || 0);
  return { major, minor, patch };
}

export function calculateDaysSince(dateString: string): number {
  const date = new Date(dateString);
  const now = new Date();
  const diffTime = Math.abs(now.getTime() - date.getTime());
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

export function normalizeLicense(license: string | undefined): string | undefined {
  if (!license) return undefined;
  
  const normalized = license.trim().toUpperCase();
  
  const commonMappings: Record<string, string> = {
    'MIT': 'MIT',
    'MIT LICENSE': 'MIT',
    'APACHE-2.0': 'Apache-2.0',
    'APACHE 2.0': 'Apache-2.0',
    'GPL-3.0': 'GPL-3.0',
    'GPLV3': 'GPL-3.0',
    'GPL-2.0': 'GPL-2.0',
    'BSD-3-CLAUSE': 'BSD-3-Clause',
    'BSD-2-CLAUSE': 'BSD-2-Clause',
    'ISC': 'ISC',
    'UNLICENSED': 'UNLICENSED',
    'UNLICENSE': 'Unlicense',
  };
  
  return commonMappings[normalized] || license;
}

export function isCopyleftLicense(spdxId: string): boolean {
  const copyleftLicenses = [
    'GPL-1.0', 'GPL-2.0', 'GPL-3.0',
    'GPL-1.0-only', 'GPL-2.0-only', 'GPL-3.0-only',
    'GPL-1.0-or-later', 'GPL-2.0-or-later', 'GPL-3.0-or-later',
    'AGPL-1.0', 'AGPL-3.0', 'AGPL-3.0-only', 'AGPL-3.0-or-later',
    'LGPL-2.0', 'LGPL-2.1', 'LGPL-3.0',
    'LGPL-2.0-only', 'LGPL-2.1-only', 'LGPL-3.0-only',
    'LGPL-2.0-or-later', 'LGPL-2.1-or-later', 'LGPL-3.0-or-later',
    'MPL-1.0', 'MPL-1.1', 'MPL-2.0',
    'EPL-1.0', 'EPL-2.0',
    'CPL-1.0',
    'OSL-1.0', 'OSL-2.0', 'OSL-2.1', 'OSL-3.0',
    'EUPL-1.0', 'EUPL-1.1', 'EUPL-1.2',
  ];
  
  return copyleftLicenses.includes(spdxId);
}

export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}