'use client';

interface RiskBadgeProps {
  score: number;
  size?: 'sm' | 'md';
}

export default function RiskBadge({ score, size = 'md' }: RiskBadgeProps) {
  let colorClass = '';
  let label = '';
  
  if (score >= 70) {
    colorClass = 'bg-red-100 text-red-800 border-red-200';
    label = 'High';
  } else if (score >= 40) {
    colorClass = 'bg-yellow-100 text-yellow-800 border-yellow-200';
    label = 'Medium';
  } else {
    colorClass = 'bg-green-100 text-green-800 border-green-200';
    label = 'Low';
  }
  
  const sizeClass = size === 'sm' ? 'text-xs px-2 py-0.5' : 'text-sm px-2.5 py-0.5';
  
  return (
    <span className={`inline-flex items-center rounded-full border font-medium ${colorClass} ${sizeClass}`}>
      {label} ({score})
    </span>
  );
}