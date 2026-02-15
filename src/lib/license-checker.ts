import { LicenseConflict } from './types';
import { normalizeLicense, isCopyleftLicense } from './utils';
import spdxLicenseList from 'spdx-license-list';

const spdxIds = Object.keys(spdxLicenseList);

export function validateLicenseCompatibility(
  dependencies: Array<{ id: string; name: string; license?: string }>,
  projectType: 'proprietary' | 'oss'
): LicenseConflict[] {
  const conflicts: LicenseConflict[] = [];
  
  for (const dep of dependencies) {
    if (!dep.license) {
      conflicts.push({
        dependencyId: dep.id,
        dependencyName: dep.name,
        detectedLicense: 'Unknown',
        conflictType: 'unrecognized',
        severity: 'medium',
        message: `No license detected for ${dep.name}. This may pose legal risks.`,
      });
      continue;
    }
    
    const normalized = normalizeLicense(dep.license);
    if (!normalized) continue;
    
    if (!spdxIds.includes(normalized)) {
      conflicts.push({
        dependencyId: dep.id,
        dependencyName: dep.name,
        detectedLicense: normalized,
        conflictType: 'unrecognized',
        severity: 'low',
        message: `License "${normalized}" is not a standard SPDX identifier for ${dep.name}.`,
      });
      continue;
    }
    
    if (projectType === 'proprietary' && isCopyleftLicense(normalized)) {
      conflicts.push({
        dependencyId: dep.id,
        dependencyName: dep.name,
        detectedLicense: normalized,
        conflictType: 'proprietary_violation',
        severity: normalized.includes('GPL') ? 'critical' : 'high',
        message: `Copyleft license ${normalized} in ${dep.name} may require disclosing proprietary source code.`,
      });
    }
    
    if (projectType === 'oss') {
      if (normalized === 'Proprietary') {
        conflicts.push({
          dependencyId: dep.id,
          dependencyName: dep.name,
          detectedLicense: normalized,
          conflictType: 'incompatible',
          severity: 'high',
          message: `Proprietary license in ${dep.name} is incompatible with open source distribution.`,
        });
      }
    }
  }
  
  return conflicts;
}

export function getLicenseRiskLevel(license: string | undefined): 'low' | 'medium' | 'high' {
  if (!license) return 'high';
  
  const normalized = normalizeLicense(license);
  if (!normalized) return 'medium';
  
  if (['MIT', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause', 'ISC', 'Unlicense'].includes(normalized)) {
    return 'low';
  }
  
  if (isCopyleftLicense(normalized)) {
    return 'high';
  }
  
  return 'medium';
}