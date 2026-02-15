import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'DependencyRisk - Dependency Risk Analyzer',
  description: 'Analyze npm and pip dependencies for maintenance risk, bus factor, and license compatibility',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50">
        {children}
      </body>
    </html>
  );
}