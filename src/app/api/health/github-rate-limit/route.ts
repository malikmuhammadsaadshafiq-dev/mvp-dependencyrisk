import { NextResponse } from 'next/server';
import { getRateLimitStatus } from '@/lib/github';

export async function GET() {
  try {
    const status = await getRateLimitStatus();
    
    const resetDate = new Date(status.reset * 1000);
    const now = new Date();
    const minutesUntilReset = Math.ceil((resetDate.getTime() - now.getTime()) / (1000 * 60));
    
    const health = {
      status: status.remaining > 100 ? 'healthy' : status.remaining > 10 ? 'degraded' : 'critical',
      remaining: status.remaining,
      limit: status.limit,
      resetAt: resetDate.toISOString(),
      minutesUntilReset: Math.max(0, minutesUntilReset),
      authenticated: !!process.env.GITHUB_TOKEN,
    };
    
    return NextResponse.json(health);
  } catch (error) {
    console.error('Health check error:', error);
    return NextResponse.json(
      { 
        status: 'unknown',
        error: 'Failed to check GitHub API status',
        authenticated: !!process.env.GITHUB_TOKEN 
      },
      { status: 503 }
    );
  }
}