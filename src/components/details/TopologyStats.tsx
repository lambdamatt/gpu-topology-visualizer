import { Card } from '../ui/Card';
import type { FatTreeTopology } from '@/types/topology';
import { getTopologyCapacity } from '@/lib/topology/fat-tree-generator';

interface TopologyStatsProps {
  topology: FatTreeTopology | null;
}

export function TopologyStats({ topology }: TopologyStatsProps) {
  if (!topology) {
    return (
      <Card>
        <h3 className="font-semibold text-slate-900 dark:text-white mb-3">Topology Statistics</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Generate a topology to see statistics
        </p>
      </Card>
    );
  }

  const capacity = getTopologyCapacity(topology.config);
  const tierCount = topology.coreSwitches.length > 0 ? 3 : 2;

  const stats = [
    { label: 'GPU Nodes', value: topology.gpuNodes.length, color: 'bg-green-500' },
    { label: 'Total GPUs', value: topology.gpus.length, color: 'bg-green-400' },
    { label: 'Leaf Switches', value: topology.leafSwitches.length, color: 'bg-blue-500' },
    { label: 'Spine Switches', value: topology.spineSwitches.length, color: 'bg-purple-500' },
  ];

  if (topology.coreSwitches.length > 0) {
    stats.push({ label: 'Core Switches', value: topology.coreSwitches.length, color: 'bg-amber-500' });
  }

  stats.push({ label: 'Total Links', value: topology.links.length, color: 'bg-slate-400' });

  const totalBandwidth =
    topology.links.length * (topology.config.linkBandwidth || 400);

  const switchArch = topology.config.linkBandwidth === 200 ? 'HDR' : 'NDR';

  return (
    <Card>
      <h3 className="font-semibold text-slate-900 dark:text-white mb-4">Topology Statistics</h3>

      <div className="space-y-3">
        {stats.map(({ label, value, color }) => (
          <div key={label} className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${color}`} />
              <span className="text-sm text-slate-600 dark:text-slate-400">{label}</span>
            </div>
            <span className="text-sm font-semibold text-slate-900 dark:text-white">{value}</span>
          </div>
        ))}
      </div>

      <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm text-slate-600 dark:text-slate-400">Architecture</span>
          <span className="text-sm font-semibold text-slate-900 dark:text-white">
            {switchArch} ({topology.config.leafSwitchPorts} ports)
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-slate-600 dark:text-slate-400">Topology</span>
          <span className="text-sm font-semibold text-slate-900 dark:text-white">
            {tierCount}-tier fat tree
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-slate-600 dark:text-slate-400">Rails</span>
          <span className="text-sm font-semibold text-slate-900 dark:text-white">
            {topology.config.railCount}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-slate-600 dark:text-slate-400">Ports per direction</span>
          <span className="text-sm font-semibold text-slate-900 dark:text-white">
            {capacity.portsPerDirection}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-slate-600 dark:text-slate-400">Link Bandwidth</span>
          <span className="text-sm font-semibold text-slate-900 dark:text-white">
            {topology.config.linkBandwidth}G
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-slate-600 dark:text-slate-400">Aggregate Bandwidth</span>
          <span className="text-sm font-semibold text-slate-900 dark:text-white">
            {totalBandwidth >= 1000
              ? `${(totalBandwidth / 1000).toFixed(1)}T`
              : `${totalBandwidth}G`}
          </span>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Max {capacity.maxNodesPerLeaf} nodes/leaf, {capacity.maxNodes} total capacity
        </p>
      </div>
    </Card>
  );
}
