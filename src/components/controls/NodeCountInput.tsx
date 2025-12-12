import React, { useState } from 'react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Card } from '../ui/Card';

export type SwitchArchitecture = 'HDR' | 'NDR';

export interface GenerateConfig {
  gpuNodeCount: number;
  gpusPerNode: number;
  switchArchitecture: SwitchArchitecture;
}

interface NodeCountInputProps {
  onGenerate: (config: GenerateConfig) => void;
  isGenerating: boolean;
}

export function NodeCountInput({ onGenerate, isGenerating }: NodeCountInputProps) {
  const [nodeCount, setNodeCount] = useState(8);
  const [gpusPerNode, setGpusPerNode] = useState(8);
  const [switchArchitecture, setSwitchArchitecture] = useState<SwitchArchitecture>('NDR');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onGenerate({ gpuNodeCount: nodeCount, gpusPerNode, switchArchitecture });
  };

  const switchPorts = switchArchitecture === 'HDR' ? 40 : 64;
  const switchBandwidth = switchArchitecture === 'HDR' ? 200 : 400;

  return (
    <Card>
      <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">
        Cluster Configuration
      </h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            Number of GPU Nodes
          </label>
          <Input
            type="number"
            min={1}
            max={256}
            value={nodeCount}
            onChange={(e) => setNodeCount(Math.max(1, parseInt(e.target.value) || 1))}
          />
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Each node is a compute server (e.g., DGX H100)
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            GPUs per Node
          </label>
          <select
            value={gpusPerNode}
            onChange={(e) => setGpusPerNode(parseInt(e.target.value))}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value={4}>4 GPUs</option>
            <option value={8}>8 GPUs</option>
            <option value={16}>16 GPUs</option>
          </select>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Creates {gpusPerNode} rails for the fat tree topology
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            Switch Architecture
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setSwitchArchitecture('HDR')}
              className={`p-3 rounded-lg border-2 text-left transition-all ${
                switchArchitecture === 'HDR'
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30'
                  : 'border-slate-200 dark:border-slate-600 hover:border-slate-300 dark:hover:border-slate-500'
              }`}
            >
              <div className="font-semibold text-slate-900 dark:text-white">HDR</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">40 ports</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">200 Gb/s</div>
            </button>
            <button
              type="button"
              onClick={() => setSwitchArchitecture('NDR')}
              className={`p-3 rounded-lg border-2 text-left transition-all ${
                switchArchitecture === 'NDR'
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30'
                  : 'border-slate-200 dark:border-slate-600 hover:border-slate-300 dark:hover:border-slate-500'
              }`}
            >
              <div className="font-semibold text-slate-900 dark:text-white">NDR</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">64 ports</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">400 Gb/s</div>
            </button>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
            {switchPorts} port switches at {switchBandwidth}G per link
          </p>
        </div>

        <Button
          type="submit"
          disabled={isGenerating}
          className="w-full"
        >
          {isGenerating ? (
            <>
              <svg
                className="animate-spin -ml-1 mr-2 h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              Generating...
            </>
          ) : (
            'Generate Topology'
          )}
        </Button>
      </form>
    </Card>
  );
}
