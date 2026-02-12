import { useState } from 'react';
import { TestInput } from './components/TestInput';
import { ResultsView } from './components/ResultsView';
import { Visualization } from './components/Visualization';
import { EmptyState } from './components/EmptyState';
import type { NavigationResult } from './types';

function App() {
  const [result, setResult] = useState<NavigationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSubmitted, setHasSubmitted] = useState(false);

  const handleTest = async (url: string) => {
    setLoading(true);
    setError(null);
    setResult(null);
    setHasSubmitted(true);

    try {
      const response = await fetch('http://localhost:3001/api/test/url', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to test URL');
      }

      const data = await response.json();
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <h1 className="text-3xl font-bold text-gray-900">
            Keyboard Navigation Accessibility Tester
          </h1>
          <p className="mt-2 text-gray-600">
            Evaluate keyboard navigability and detect accessibility barriers
          </p>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <TestInput onTest={handleTest} loading={loading} />

        {error && (
          <div className="mt-6 bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        {!hasSubmitted && !loading && !result && <EmptyState />}

        {result && (
          <>
            <Visualization result={result} />
            <ResultsView result={result} />
          </>
        )}
      </main>
    </div>
  );
}

export default App;


