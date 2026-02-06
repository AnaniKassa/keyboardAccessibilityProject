export function EmptyState() {
  return (
    <div className="mt-12 text-center">
      <div className="inline-block p-8 bg-white rounded-lg shadow-md">
        <div className="w-24 h-24 mx-auto mb-6 bg-blue-50 rounded-full flex items-center justify-center">
          <svg
            className="w-12 h-12 text-blue-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
        </div>
        
        <h2 className="text-2xl font-bold text-gray-900 mb-3">
          Test Keyboard Accessibility
        </h2>
        
        <p className="text-gray-600 mb-6 max-w-md">
          Enter a website URL above to analyze its keyboard navigation and detect accessibility barriers
        </p>

        <div className="space-y-3 text-left bg-gray-50 p-4 rounded-md">
          <div className="flex items-start gap-3">
            <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-sm font-bold flex-shrink-0">
              1
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900">Enter URL</p>
              <p className="text-xs text-gray-600">Provide the website you want to test</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-sm font-bold flex-shrink-0">
              2
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900">Automatic Analysis</p>
              <p className="text-xs text-gray-600">Backend performs automated keyboard tests</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-sm font-bold flex-shrink-0">
              3
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900">View Results</p>
              <p className="text-xs text-gray-600">See visual representation and detected issues</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
