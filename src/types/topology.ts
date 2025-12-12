// Node types in the fat tree topology
export type NodeType = 'gpu' | 'gpu-node' | 'leaf-switch' | 'spine-switch' | 'core-switch';

// Rail identifier (0-7 for 8-GPU systems)
export type RailId = number;

// Unique identifiers
export type NodeId = string;
export type LinkId = string;

// Base node interface
export interface TopologyNode {
  id: NodeId;
  type: NodeType;
  label: string;
  railId?: RailId;
  tier: number; // 0=GPU/GPU-node, 1=leaf, 2=spine, 3=core
  x: number;
  y: number;
  metadata?: Record<string, unknown>;
}

// GPU compute node (contains multiple GPUs)
export interface GPUNode extends TopologyNode {
  type: 'gpu-node';
  gpuCount: number;
  gpuIds: NodeId[];
}

// Individual GPU
export interface GPU extends TopologyNode {
  type: 'gpu';
  railId: RailId;
  parentNodeId: NodeId;
  gpuIndex: number;
}

// Network switch
export interface Switch extends TopologyNode {
  type: 'leaf-switch' | 'spine-switch' | 'core-switch';
  railId?: RailId;
  portCount: number;
  usedPorts: number;
}

// Connection between nodes
export interface TopologyLink {
  id: LinkId;
  source: NodeId;
  target: NodeId;
  bandwidth?: number; // In Gbps
  latency?: number; // In nanoseconds
  railId?: RailId;
  linkType: 'gpu-to-leaf' | 'leaf-to-spine' | 'spine-to-core' | 'intra-node';
}

// Complete topology structure
export interface FatTreeTopology {
  id: string;
  name: string;
  config: TopologyConfig;
  gpuNodes: GPUNode[];
  gpus: GPU[];
  leafSwitches: Switch[];
  spineSwitches: Switch[];
  coreSwitches: Switch[];
  allNodes: TopologyNode[];
  links: TopologyLink[];
  createdAt: Date;
  modifiedAt: Date;
}

// User input configuration
export interface TopologyConfig {
  gpuNodeCount: number;
  gpusPerNode: number;
  railCount: number;
  leafSwitchPorts: number;
  spineSwitchPorts: number;
  coreSwitchPorts: number;
  linkBandwidth: number;
  showGPUDetail: boolean;
}
