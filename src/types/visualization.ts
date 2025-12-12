import type { TopologyNode, TopologyLink, NodeId, LinkId } from './topology';

// D3 simulation node with physics
export interface D3Node extends TopologyNode {
  vx?: number;
  vy?: number;
  fx?: number | null; // Fixed x position (for dragging)
  fy?: number | null; // Fixed y position
  index?: number;
}

// D3 link with source/target as objects
export interface D3Link extends Omit<TopologyLink, 'source' | 'target'> {
  source: D3Node;
  target: D3Node;
}

// Zoom/pan state
export interface ViewportState {
  x: number;
  y: number;
  scale: number;
}

// Selection state
export interface SelectionState {
  selectedNodes: Set<NodeId>;
  selectedLinks: Set<LinkId>;
  hoveredNode: NodeId | null;
  hoveredLink: LinkId | null;
}

// Edit mode
export type EditMode = 'select' | 'add-node' | 'add-link' | 'delete' | 'pan';

// Canvas dimensions
export interface CanvasDimensions {
  width: number;
  height: number;
  margin: { top: number; right: number; bottom: number; left: number };
}

// Color scheme for node types
export interface ColorScheme {
  gpu: string;
  'gpu-node': string;
  'leaf-switch': string;
  'spine-switch': string;
  'core-switch': string;
  link: string;
  linkHighlight: string;
  selection: string;
}
