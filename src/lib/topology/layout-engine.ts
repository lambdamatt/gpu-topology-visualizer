import type { FatTreeTopology, TopologyNode } from '@/types/topology';
import type { CanvasDimensions } from '@/types/visualization';

export interface LayoutOptions {
  tierSpacing: number;
  nodeSpacing: number;
  railSpacing: number;
  groupByRail: boolean;
}

const DEFAULT_LAYOUT_OPTIONS: LayoutOptions = {
  tierSpacing: 150,
  nodeSpacing: 80,
  railSpacing: 40,
  groupByRail: true,
};

export function calculateLayout(
  topology: FatTreeTopology,
  dimensions: CanvasDimensions,
  options: LayoutOptions = DEFAULT_LAYOUT_OPTIONS
): FatTreeTopology {
  const { width, height, margin } = dimensions;
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  const updatedTopology = { ...topology };

  // Determine the number of tiers present
  const hasCoreLayer = topology.coreSwitches.length > 0;
  const tierCount = hasCoreLayer ? 4 : 3;

  // Calculate tier Y positions (bottom to top: GPU -> Leaf -> Spine -> Core)
  const tierHeight = innerHeight / tierCount;
  const tierY: Record<number, number> = {
    0: margin.top + innerHeight - tierHeight / 2, // GPU layer at bottom
    1: margin.top + innerHeight - tierHeight / 2 - tierHeight, // Leaf switches
    2: margin.top + innerHeight - tierHeight / 2 - tierHeight * 2, // Spine switches
  };

  if (hasCoreLayer) {
    tierY[3] = margin.top + tierHeight / 2; // Core switches at top
  }

  // Layout GPU nodes and individual GPUs
  if (topology.config.showGPUDetail) {
    layoutGPUsWithDetail(
      updatedTopology,
      innerWidth,
      margin.left,
      tierY[0],
      options
    );
  } else {
    layoutNodes(
      updatedTopology.gpuNodes,
      innerWidth,
      margin.left,
      tierY[0],
      options.nodeSpacing
    );
  }

  // Layout leaf switches by rail
  layoutSwitchesByRail(
    updatedTopology.leafSwitches,
    innerWidth,
    margin.left,
    tierY[1],
    topology.config.railCount,
    options
  );

  // Layout spine switches (centered - they're shared across all rails)
  layoutNodes(
    updatedTopology.spineSwitches,
    innerWidth,
    margin.left,
    tierY[2],
    options.nodeSpacing
  );

  // Layout core switches (centered, no rail grouping)
  if (hasCoreLayer) {
    layoutNodes(
      updatedTopology.coreSwitches,
      innerWidth,
      margin.left,
      tierY[3],
      options.nodeSpacing
    );
  }

  // Update allNodes with new positions
  updatedTopology.allNodes = [
    ...updatedTopology.gpuNodes,
    ...(topology.config.showGPUDetail ? updatedTopology.gpus : []),
    ...updatedTopology.leafSwitches,
    ...updatedTopology.spineSwitches,
    ...updatedTopology.coreSwitches,
  ];

  return updatedTopology;
}

function layoutNodes(
  nodes: TopologyNode[],
  width: number,
  offsetX: number,
  y: number,
  spacing: number
): void {
  if (nodes.length === 0) return;

  const totalWidth = nodes.length * spacing;
  const startX = offsetX + (width - totalWidth) / 2;

  nodes.forEach((node, i) => {
    node.x = startX + i * spacing + spacing / 2;
    node.y = y;
  });
}

function layoutGPUsWithDetail(
  topology: FatTreeTopology,
  width: number,
  offsetX: number,
  y: number,
  _options: LayoutOptions
): void {
  const { gpuNodes, gpus } = topology;
  const gpuSpacing = 24;
  const gpuNodeWidth = topology.config.gpusPerNode * gpuSpacing + 20;
  const totalWidth = gpuNodes.length * gpuNodeWidth;
  const startX = offsetX + (width - totalWidth) / 2;

  gpuNodes.forEach((node, nodeIndex) => {
    const nodeX = startX + nodeIndex * gpuNodeWidth + gpuNodeWidth / 2;
    node.x = nodeX;
    node.y = y + 50; // GPU nodes below individual GPUs

    // Position individual GPUs within this node
    const nodeGpus = gpus.filter((g) => g.parentNodeId === node.id);
    const gpuWidth = topology.config.gpusPerNode * gpuSpacing;
    const gpuStartX = nodeX - gpuWidth / 2;

    nodeGpus.forEach((gpu, gpuIndex) => {
      gpu.x = gpuStartX + gpuIndex * gpuSpacing + gpuSpacing / 2;
      gpu.y = y;
    });
  });
}

function layoutSwitchesByRail(
  switches: TopologyNode[],
  width: number,
  offsetX: number,
  y: number,
  railCount: number,
  options: LayoutOptions
): void {
  if (switches.length === 0) return;

  // Group switches by rail
  const byRail = new Map<number, TopologyNode[]>();
  for (let i = 0; i < railCount; i++) {
    byRail.set(i, []);
  }

  switches.forEach((sw) => {
    const railId = (sw as { railId?: number }).railId ?? 0;
    byRail.get(railId)?.push(sw);
  });

  // Calculate rail positions
  const railWidth = width / railCount;

  byRail.forEach((railSwitches, railId) => {
    const railStartX = offsetX + railId * railWidth;
    const railCenterX = railStartX + railWidth / 2;

    // Center switches within their rail
    const switchSpacing = Math.min(options.nodeSpacing, railWidth / (railSwitches.length + 1));
    const switchWidth = railSwitches.length * switchSpacing;
    const switchStartX = railCenterX - switchWidth / 2;

    railSwitches.forEach((sw, i) => {
      sw.x = switchStartX + i * switchSpacing + switchSpacing / 2;
      sw.y = y;
    });
  });
}
