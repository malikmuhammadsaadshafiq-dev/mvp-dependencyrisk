import { Dependency, RiskFactor, RiskCalculation } from './types';
import { calculateDaysSince } from './utils';

export function calculateMaintenanceRisk(
  lastCommitDate: string | undefined,
  commitFrequency90d: number,
  busFactorScore: number,
  isArchived: boolean
): { score: number; factors: RiskFactor[] } {
  const factors: RiskFactor[] = [];
  let totalScore = 0;
  
  if (isArchived) {
    factors.push({
      type: 'archival_status',
      score: 100,
      description: 'Repository is archived and no longer maintained',
    });
    totalScore += 100;
    return { score: Math.min(100, totalScore), factors };
  }
  
  if (lastCommitDate) {
    const daysSince = calculateDaysSince(lastCommitDate);
    let commitScore = 0;
    
    if (daysSince > 365) {
      commitScore = 100;
    } else if (daysSince > 180) {
      commitScore = 70;
    } else if (daysSince > 90) {
      commitScore = 40;
    } else if (daysSince > 30) {
      commitScore = 20;
    } else {
      commitScore = 0;
    }
    
    factors.push({
      type: 'commit_cadence',
      score: commitScore,
      description: `Last commit ${daysSince} days ago`,
    });
    totalScore += commitScore * 0.4;
  } else {
    factors.push({
      type: 'commit_cadence',
      score: 50,
      description: 'Unable to determine last commit date',
    });
    totalScore += 20;
  }
  
  let freqScore = 0;
  if (commitFrequency90d === 0) {
    freqScore = 100;
  } else if (commitFrequency90d < 5) {
    freqScore = 60;
  } else if (commitFrequency90d < 10) {
    freqScore = 40;
  } else if (commitFrequency90d < 20) {
    freqScore = 20;
  } else {
    freqScore = 0;
  }
  
  factors.push({
    type: 'release_frequency',
    score: freqScore,
    description: `${commitFrequency90d} commits in last 90 days`,
  });
  totalScore += freqScore * 0.3;
  
  let busRiskScore = 0;
  if (busFactorScore === 1) {
    busRiskScore = 100;
  } else if (busFactorScore === 2) {
    busRiskScore = 50;
  } else if (busFactorScore >= 3) {
    busRiskScore = 0;
  } else {
    busRiskScore = 75;
  }
  
  factors.push({
    type: 'bus_factor',
    score: busRiskScore,
    description: `Bus factor: ${busFactorScore} ${busFactorScore === 1 ? '(single maintainer)' : ''}`,
  });
  totalScore += busRiskScore * 0.3;
  
  return {
    score: Math.min(100, Math.round(totalScore)),
    factors,
  };
}

export function aggregateTransitiveRisk(
  directDep: Dependency,
  transitiveDeps: Dependency[]
): Dependency {
  if (transitiveDeps.length === 0) return directDep;
  
  const maxTransitiveRisk = Math.max(...transitiveDeps.map(d => d.maintenanceRiskScore));
  const avgBusFactor = transitiveDeps.reduce((sum, d) => sum + d.busFactorScore, 0) / transitiveDeps.length;
  
  const inheritedRisk = maxTransitiveRisk > directDep.maintenanceRiskScore 
    ? Math.round((directDep.maintenanceRiskScore + maxTransitiveRisk) / 2)
    : directDep.maintenanceRiskScore;
  
  return {
    ...directDep,
    maintenanceRiskScore: inheritedRisk,
    riskFactors: [
      ...directDep.riskFactors,
      {
        type: 'issue_velocity',
        score: maxTransitiveRisk > 70 ? 50 : 0,
        description: `Transitive dependency risk: ${transitiveDeps.filter(d => d.maintenanceRiskScore > 70).length} high-risk packages`,
      },
    ],
  };
}

export function createRiskCalculation(dep: Dependency): RiskCalculation {
  return {
    dependencyId: dep.id,
    factors: dep.riskFactors,
    weightedScore: dep.maintenanceRiskScore,
    calculatedAt: new Date().toISOString(),
  };
}