import type { NavigationResult } from '../types';

interface VisualizationProps {
  result: NavigationResult;
}

export function Visualization({ result }: VisualizationProps) {
  const { tabOrder, focusPath } = result;

  return (
    <div className="mt-6 bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold text-gray-900 mb-4">
        Website Visual & Tab Order
      </h2>
      
      {/* Visual representation of the tested website */}
      <div className="border-2 border-gray-300 rounded-lg p-6 bg-gray-50 min-h-[400px]">
        <div className="space-y-4">
          {/* Simulated website content with tab order markers */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-sm">
              1
            </div>
            <div className="flex-1 border-2 border-blue-400 rounded-md p-3 bg-white">
              <div className="text-sm text-gray-600">Navigation Link</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-sm">
              2
            </div>
            <div className="flex-1 border-2 border-blue-400 rounded-md p-3 bg-white">
              <div className="text-sm text-gray-600">Search Input</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-red-600 text-white flex items-center justify-center font-bold text-sm">
              3
            </div>
            <div className="flex-1 border-2 border-red-400 rounded-md p-3 bg-white relative">
              <div className="text-sm text-gray-600">Button (Focus Trap Detected)</div>
              <div className="absolute -top-2 -right-2 bg-red-600 text-white text-xs px-2 py-1 rounded">
                ✕ Issue
              </div>
            </div>
          </div>

          {/* Placeholder for actual visualization */}
          <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-md">
            <p className="text-sm text-blue-800">
              <strong>Tab Order:</strong> {tabOrder?.length || 0} elements detected
            </p>
            <p className="text-sm text-blue-800 mt-1">
              <strong>Focus Path:</strong> {focusPath?.length || 0} transitions recorded
            </p>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-4 flex gap-6 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-blue-600"></div>
          <span className="text-gray-600">Accessible</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-yellow-600"></div>
          <span className="text-gray-600">Warning</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-red-600"></div>
          <span className="text-gray-600">Critical Issue</span>
        </div>
      </div>
    </div>
  );
}
