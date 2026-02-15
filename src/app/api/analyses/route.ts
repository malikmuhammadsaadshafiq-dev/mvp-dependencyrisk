import { NextRequest, NextResponse } from 'next/server';
import { AnalysisJob, Ecosystem, ParsedDependency } from '@/lib/types';
import { generateId } from '@/lib/utils';
import { parsePackageJson, parseRequirementsTxt } from '@/lib/parsers';

const jobs = new Map<string, AnalysisJob>();

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const ecosystem = formData.get('ecosystem') as Ecosystem | null;
    
    if (!file || !ecosystem) {
      return NextResponse.json(
        { error: 'Missing required fields: file and ecosystem' },
        { status: 400 }
      );
    }
    
    if (!['npm', 'pip'].includes(ecosystem)) {
      return NextResponse.json(
        { error: 'Invalid ecosystem. Must be npm or pip' },
        { status: 400 }
      );
    }
    
    const content = await file.text();
    let parsedDependencies: ParsedDependency[] = [];
    
    try {
      if (ecosystem === 'npm') {
        parsedDependencies = parsePackageJson(content);
      } else {
        parsedDependencies = parseRequirementsTxt(content);
      }
    } catch (parseError) {
      return NextResponse.json(
        { error: `Failed to parse file: ${parseError instanceof Error ? parseError.message : 'Unknown error'}` },
        { status: 400 }
      );
    }
    
    if (parsedDependencies.length === 0) {
      return NextResponse.json(
        { error: 'No dependencies found in file' },
        { status: 400 }
      );
    }
    
    const job: AnalysisJob = {
      id: generateId(),
      ecosystem,
      parsedDependencies,
      status: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    jobs.set(job.id, job);
    
    processAnalysis(job.id);
    
    return NextResponse.json({ jobId: job.id, status: job.status }, { status: 202 });
  } catch (error) {
    console.error('Analysis creation error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

async function processAnalysis(jobId: string) {
  const job = jobs.get(jobId);
  if (!job) return;
  
  job.status = 'processing';
  job.updatedAt = new Date().toISOString();
  
  try {
    await fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/analyses/${jobId}/process`, {
      method: 'POST',
    });
  } catch (error) {
    console.error('Failed to trigger processing:', error);
    job.status = 'failed';
    job.error = 'Failed to start processing';
    job.updatedAt = new Date().toISOString();
  }
}

export function getJob(jobId: string): AnalysisJob | undefined {
  return jobs.get(jobId);
}

export function updateJob(jobId: string, updates: Partial<AnalysisJob>): void {
  const job = jobs.get(jobId);
  if (job) {
    Object.assign(job, updates);
    job.updatedAt = new Date().toISOString();
  }
}

export function getAllJobs(): AnalysisJob[] {
  return Array.from(jobs.values());
}