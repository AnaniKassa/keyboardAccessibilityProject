import type { NavigationResult } from '../types';

interface ResultsViewProps {
  result: NavigationResult;
}

export function ResultsView({ result }: ResultsViewProps) {
  const { scoring, detection } = result;

  const getStatusColor = (passed: boolean, requiresManualCheck: boolean) => {
    if (requiresManualCheck) return 'text-yellow-800 bg-yellow-50 border-yellow-200';
    return passed ? 'text-green-800 bg-green-50 border-green-200' : 'text-red-800 bg-red-50 border-red-200';
  };

  const getStatusIcon = (passed: boolean, requiresManualCheck: boolean) => {
    if (requiresManualCheck) return '⚠';
    return passed ? '✓' : '✕';
  };

  const totalIssues = 
    detection.focusTraps.length + 
    detection.invisibleIndicators.length + 
    detection.nonFunctionalInteractions.length +
    (detection.missingSkipLink ? 1 : 0);

  return (
    <div className="mt-6 space-y-6">
      {/* Score Overview */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Accessibility Results</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="text-center p-4 bg-blue-50 rounded-lg">
            <div className="text-3xl font-bold text-blue-600">
              {scoring.summary.passedCriteria}/{scoring.summary.totalCriteria}
            </div>
            <p className="text-sm text-gray-600 mt-1">Criteria Passed</p>
          </div>
          <div className="text-center p-4 bg-red-50 rounded-lg">
            <div className="text-3xl font-bold text-red-600">{totalIssues}</div>
            <p className="text-sm text-gray-600 mt-1">Issues Detected</p>
          </div>
          <div className="text-center p-4 bg-yellow-50 rounded-lg">
            <div className="text-3xl font-bold text-yellow-600">
              {scoring.summary.manualCheckRequired}
            </div>
            <p className="text-sm text-gray-600 mt-1">Manual Checks</p>
          </div>
        </div>
      </div>

      {/* Criteria Results */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">
          Evaluation Criteria
        </h2>
        <div className="space-y-3">
          {scoring.criteria.map((criterion, index) => (
            <div
              key={index}
              className={`border rounded-md p-4 ${getStatusColor(criterion.passed, criterion.requiresManualCheck)}`}
            >
              <div className="flex items-start gap-3">
                <span className="text-2xl">
                  {getStatusIcon(criterion.passed, criterion.requiresManualCheck)}
                </span>
                <div className="flex-1">
                  <h3 className="font-semibold mb-1">{criterion.name}</h3>
                  {criterion.feedback.map((feedback, i) => (
                    <p key={i} className="text-sm mb-1">{feedback}</p>
                  ))}
                  {criterion.subsections.length > 0 && (
                    <div className="mt-3 space-y-2">
                      {criterion.subsections.map((sub, i) => (
                        <div key={i} className="text-xs bg-white bg-opacity-50 p-2 rounded">
                          <span className="font-semibold">{sub.name}:</span> {sub.description}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
