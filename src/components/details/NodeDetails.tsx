import { Card } from '../ui/Card';
import type { TopologyNode } from '@/types/topology';
import { getNodeColor, getRailColor } from '@/lib/utils/colors';

interface NodeDetailsProps {
  node: TopologyNode | null;
  onClose: () => void;
}

export function NodeDetails({ node, onClose }: NodeDetailsProps) {
  if (!node) return null;

  const nodeTypeLabels: Record<string, string> = {
    gpu: 'GPU',
    'gpu-node': 'GPU Node',
    'leaf-switch': 'Leaf Switch',
    'spine-switch': 'Spine Switch',
    'core-switch': 'Core Switch',
  };

  const color = getNodeColor(node.type);
  const railColor =
    node.railId !== undefined ? getRailColor(node.railId) : null;

  return (
    <Card className="w-72 shadow-lg">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: color }}
          />
          <h3 className="font-semibold text-slate-900 dark:text-white">Node Details</h3>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <dl className="space-y-3 text-sm">
        <div className="flex justify-between">
          <dt className="text-slate-500 dark:text-slate-400">Type</dt>
          <dd className="font-medium text-slate-900 dark:text-white">
            {nodeTypeLabels[node.type] || node.type}
          </dd>
        </div>

        <div className="flex justify-between">
          <dt className="text-slate-500 dark:text-slate-400">Label</dt>
          <dd className="font-medium text-slate-900 dark:text-white">{node.label}</dd>
        </div>

        <div className="flex justify-between">
          <dt className="text-slate-500 dark:text-slate-400">ID</dt>
          <dd className="font-mono text-xs text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded">
            {node.id}
          </dd>
        </div>

        <div className="flex justify-between">
          <dt className="text-slate-500 dark:text-slate-400">Tier</dt>
          <dd className="font-medium text-slate-900 dark:text-white">{node.tier}</dd>
        </div>

        {node.railId !== undefined && (
          <div className="flex justify-between items-center">
            <dt className="text-slate-500 dark:text-slate-400">Rail</dt>
            <dd className="flex items-center gap-2">
              <div
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: railColor || undefined }}
              />
              <span className="font-medium text-slate-900 dark:text-white">Rail {node.railId}</span>
            </dd>
          </div>
        )}

        <div className="flex justify-between">
          <dt className="text-slate-500 dark:text-slate-400">Position</dt>
          <dd className="font-mono text-xs text-slate-700 dark:text-slate-300">
            ({Math.round(node.x)}, {Math.round(node.y)})
          </dd>
        </div>

        {node.type === 'gpu' && (
          <div className="flex justify-between">
            <dt className="text-slate-500 dark:text-slate-400">GPU Index</dt>
            <dd className="font-medium text-slate-900 dark:text-white">
              {(node as { gpuIndex?: number }).gpuIndex}
            </dd>
          </div>
        )}

        {node.type === 'gpu-node' && (
          <div className="flex justify-between">
            <dt className="text-slate-500 dark:text-slate-400">GPU Count</dt>
            <dd className="font-medium text-slate-900 dark:text-white">
              {(node as { gpuCount?: number }).gpuCount}
            </dd>
          </div>
        )}

        {(node.type === 'leaf-switch' ||
          node.type === 'spine-switch' ||
          node.type === 'core-switch') && (
          <div className="flex justify-between">
            <dt className="text-slate-500 dark:text-slate-400">Port Count</dt>
            <dd className="font-medium text-slate-900 dark:text-white">
              {(node as { portCount?: number }).portCount}
            </dd>
          </div>
        )}
      </dl>
    </Card>
  );
}
