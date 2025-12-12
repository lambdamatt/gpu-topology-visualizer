import type { NodeType } from '@/types/topology';

export const NODE_COLORS: Record<NodeType, string> = {
  gpu: '#22c55e', // Green
  'gpu-node': '#16a34a', // Darker green
  'leaf-switch': '#3b82f6', // Blue
  'spine-switch': '#8b5cf6', // Purple
  'core-switch': '#f59e0b', // Amber
};

export const LINK_COLORS = {
  default: '#94a3b8',
  hover: '#64748b',
  selected: '#3b82f6',
  gpuToLeaf: '#22c55e',
  leafToSpine: '#3b82f6',
  spineToCore: '#8b5cf6',
};

export const RAIL_COLORS = [
  '#ef4444', // Red
  '#f97316', // Orange
  '#eab308', // Yellow
  '#22c55e', // Green
  '#14b8a6', // Teal
  '#3b82f6', // Blue
  '#8b5cf6', // Purple
  '#ec4899', // Pink
];

export function getNodeColor(type: NodeType): string {
  return NODE_COLORS[type] || '#6b7280';
}

export function getRailColor(railId: number): string {
  return RAIL_COLORS[railId % RAIL_COLORS.length];
}
