import { NextRequest, NextResponse } from 'next/server';
import { LicenseConflict } from '@/lib/types';
import { validateLicenseCompatibility, getLicenseRiskLevel } from '@/lib/license-checker';
import { generateId } from '@/lib/utils';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { licenses, projectType } = body;
    
    if (!Array.isArray(licenses)) {
      return NextResponse.json(
        { error: 'licenses must be an array' },
        { status: 400 }
      );
    }
    
    if (!projectType || !['proprietary', 'oss'].includes(projectType)) {
      return NextResponse.json(
        { error: 'projectType must be "proprietary" or "oss"' },
        { status: 400 }
      );
    }
    
    const dependencies = licenses.map((lic: any) => ({
      id: generateId(),
      name: lic.name || 'Unknown',
      license: lic.spdxId || lic.license,
    }));
    
    const conflicts = validateLicenseCompatibility(dependencies, projectType);
    
    const riskAssessment = dependencies.map((dep: any) => ({
      name: dep.name,
      license: dep.license,
      riskLevel: getLicenseRiskLevel(dep.license),
      spdxCompliant: !!dep.license && dep.license !== 'Unknown',
    }));
    
    const summary = {
      total: dependencies.length,
      conflicts: conflicts.length,
      highRiskLicenses: riskAssessment.filter((r: any) => r.riskLevel === 'high').length,
      compliant: conflicts.length === 0,
    };
    
    return NextResponse.json({
      conflicts,
      riskAssessment,
      summary,
      projectType,
    });
  } catch (error) {
    console.error('License validation error:', error);
    return NextResponse.json(
      { error: 'Failed to validate licenses' },
      { status: 500 }
    );
  }
}