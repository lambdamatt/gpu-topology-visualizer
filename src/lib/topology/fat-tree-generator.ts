import type {
  FatTreeTopology,
  TopologyConfig,
  GPUNode,
  GPU,
  Switch,
  TopologyLink,
  TopologyNode,
} from '@/types/topology';

let idCounter = 0;

function generateId(prefix: string): string {
  return `${prefix}-${++idCounter}`;
}

export function resetIdCounter(): void {
  idCounter = 0;
}

/**
 * Rail-optimized Fat Tree Generator
 *
 * Architecture:
 * - GPU nodes at bottom, each with N GPUs (e.g., 8 for DGX)
 * - Rail-optimized: GPU[i] from ALL nodes connects to Rail i's leaf switch(es)
 * - Leaf switches: per-rail, handle downlinks to GPUs
 * - Spine switches: SHARED across all rails, provide full mesh connectivity
 *
 * Non-blocking requirements:
 * - Symmetric bandwidth: if leaf has N downlinks to GPUs, it needs N uplinks to spines
 * - Full mesh: every leaf can reach every other leaf through any spine
 *
 * For NDR (64-port switches):
 * - 32 ports down, 32 ports up
 * - One leaf per rail can support up to 32 nodes
 * - Need 32 spine switches for full non-blocking (one per leaf uplink)
 *
 * For HDR (40-port switches):
 * - 20 ports down, 20 ports up
 * - One leaf per rail can support up to 20 nodes
 * - Need 20 spine switches for full non-blocking
 */
export class FatTreeGenerator {
  private config: TopologyConfig;
  private portsPerDirection: number;

  constructor(config: TopologyConfig) {
    this.config = config;
    this.portsPerDirection = Math.floor(config.leafSwitchPorts / 2);
  }

  generate(): FatTreeTopology {
    resetIdCounter();

    const gpuNodes = this.generateGPUNodes();
    const gpus = this.generateGPUs(gpuNodes);

    // Calculate topology structure
    const leafSwitchesPerRail = Math.ceil(this.config.gpuNodeCount / this.portsPerDirection);
    const totalLeafSwitches = leafSwitchesPerRail * this.config.railCount;

    // Spine switches: need enough to provide full bandwidth
    // For non-blocking: spines = portsPerDirection (each leaf uplink goes to different spine)
    // But we can scale down for smaller clusters
    const spineSwitchCount = this.calculateSpineCount(leafSwitchesPerRail, totalLeafSwitches);

    // Core switches: only needed for very large topologies
    // when spine layer can't handle all leaf connections
    const needsCore = totalLeafSwitches > this.portsPerDirection;
    const coreSwitchCount = needsCore ? this.calculateCoreCount(spineSwitchCount) : 0;

    const leafSwitches = this.generateLeafSwitches(leafSwitchesPerRail);
    const spineSwitches = this.generateSpineSwitches(spineSwitchCount);
    const coreSwitches = this.generateCoreSwitches(coreSwitchCount);

    const links = this.generateLinks(
      gpus,
      leafSwitches,
      spineSwitches,
      coreSwitches
    );

    const allNodes: TopologyNode[] = [
      ...gpuNodes,
      ...(this.config.showGPUDetail ? gpus : []),
      ...leafSwitches,
      ...spineSwitches,
      ...coreSwitches,
    ];

    return {
      id: generateId('topology'),
      name: `${this.config.gpuNodeCount}-node Fat Tree`,
      config: this.config,
      gpuNodes,
      gpus,
      leafSwitches,
      spineSwitches,
      coreSwitches,
      allNodes,
      links,
      createdAt: new Date(),
      modifiedAt: new Date(),
    };
  }

  /**
   * Calculate number of spine switches needed
   * For non-blocking: each leaf uplink goes to a different spine
   * Spines are shared across ALL rails
   */
  private calculateSpineCount(_leafSwitchesPerRail: number, _totalLeafSwitches: number): number {
    // Each leaf has portsPerDirection uplinks
    // For full non-blocking within a pod: need portsPerDirection spines
    // But each spine can handle portsPerDirection downlinks from leaves

    // Minimum spines needed = max(leafSwitchesPerRail, enough to handle all leaf uplinks)
    // Each spine connects to one leaf per rail (if we have 8 rails, each spine has 8 downlinks used)

    // For proper fat tree: spines = portsPerDirection (to match leaf uplink capacity)
    // But we can reduce for smaller clusters where we don't need full bisection

    // Practical calculation: we need enough spines so each leaf can have
    // at least as many uplinks as it has downlinks (for non-blocking)
    const gpusPerLeaf = Math.min(this.config.gpuNodeCount, this.portsPerDirection);

    // Number of spines = number of uplinks each leaf needs = gpusPerLeaf (to match downlink count)
    // But also limited by: each spine can only connect to portsPerDirection leaves
    const spinesNeeded = Math.min(
      gpusPerLeaf, // Match downlink bandwidth
      this.portsPerDirection // Max useful spines (one per leaf uplink port)
    );

    return Math.max(1, spinesNeeded);
  }

  private calculateCoreCount(spineSwitchCount: number): number {
    // Core switches connect spine switches when spine layer is oversubscribed
    return Math.ceil(spineSwitchCount / this.portsPerDirection);
  }

  private generateGPUNodes(): GPUNode[] {
    const nodes: GPUNode[] = [];

    for (let i = 0; i < this.config.gpuNodeCount; i++) {
      const gpuIds = Array.from(
        { length: this.config.gpusPerNode },
        (_, j) => `gpu-${i}-${j}`
      );

      nodes.push({
        id: `gpu-node-${i}`,
        type: 'gpu-node',
        label: `Node ${i}`,
        gpuCount: this.config.gpusPerNode,
        gpuIds,
        tier: 0,
        x: 0,
        y: 0,
      });
    }

    return nodes;
  }

  private generateGPUs(gpuNodes: GPUNode[]): GPU[] {
    const gpus: GPU[] = [];

    for (const node of gpuNodes) {
      for (let i = 0; i < this.config.gpusPerNode; i++) {
        gpus.push({
          id: node.gpuIds[i],
          type: 'gpu',
          label: `${i}`,
          railId: i,
          parentNodeId: node.id,
          gpuIndex: i,
          tier: 0,
          x: 0,
          y: 0,
        });
      }
    }

    return gpus;
  }

  /**
   * Generate leaf switches - one set per rail
   */
  private generateLeafSwitches(leafSwitchesPerRail: number): Switch[] {
    const switches: Switch[] = [];

    for (let rail = 0; rail < this.config.railCount; rail++) {
      for (let i = 0; i < leafSwitchesPerRail; i++) {
        switches.push({
          id: `leaf-r${rail}-${i}`,
          type: 'leaf-switch',
          label: `L${rail}${leafSwitchesPerRail > 1 ? `.${i}` : ''}`,
          tier: 1,
          railId: rail,
          portCount: this.config.leafSwitchPorts,
          usedPorts: 0,
          x: 0,
          y: 0,
        });
      }
    }

    return switches;
  }

  /**
   * Generate spine switches - SHARED across all rails
   * These provide connectivity between all leaves
   */
  private generateSpineSwitches(count: number): Switch[] {
    const switches: Switch[] = [];

    for (let i = 0; i < count; i++) {
      switches.push({
        id: `spine-${i}`,
        type: 'spine-switch',
        label: `S${i}`,
        tier: 2,
        // No railId - spines are shared across all rails
        portCount: this.config.spineSwitchPorts,
        usedPorts: 0,
        x: 0,
        y: 0,
      });
    }

    return switches;
  }

  /**
   * Generate core switches (super-spines) for very large topologies
   */
  private generateCoreSwitches(count: number): Switch[] {
    const switches: Switch[] = [];

    for (let i = 0; i < count; i++) {
      switches.push({
        id: `core-${i}`,
        type: 'core-switch',
        label: `C${i}`,
        tier: 3,
        portCount: this.config.coreSwitchPorts,
        usedPorts: 0,
        x: 0,
        y: 0,
      });
    }

    return switches;
  }

  /**
   * Generate all links
   */
  private generateLinks(
    gpus: GPU[],
    leafSwitches: Switch[],
    spineSwitches: Switch[],
    coreSwitches: Switch[]
  ): TopologyLink[] {
    const links: TopologyLink[] = [];

    // GPU to Leaf links
    // Each GPU connects to its rail's leaf switch
    for (const gpu of gpus) {
      const railLeaves = leafSwitches.filter((s) => s.railId === gpu.railId);
      if (railLeaves.length > 0) {
        const parentIndex = parseInt(gpu.parentNodeId.split('-')[2]);
        const leafIndex = Math.floor(parentIndex / this.portsPerDirection);
        const targetLeaf = railLeaves[Math.min(leafIndex, railLeaves.length - 1)];

        links.push({
          id: `link-${gpu.id}-${targetLeaf.id}`,
          source: gpu.id,
          target: targetLeaf.id,
          bandwidth: this.config.linkBandwidth,
          railId: gpu.railId,
          linkType: 'gpu-to-leaf',
        });
      }
    }

    // Leaf to Spine links
    // Each leaf connects to ALL spine switches (full mesh)
    // This provides non-blocking connectivity between any two leaves
    for (const leaf of leafSwitches) {
      for (const spine of spineSwitches) {
        links.push({
          id: `link-${leaf.id}-${spine.id}`,
          source: leaf.id,
          target: spine.id,
          bandwidth: this.config.linkBandwidth,
          railId: leaf.railId,
          linkType: 'leaf-to-spine',
        });
      }
    }

    // Spine to Core links (if core exists)
    if (coreSwitches.length > 0) {
      for (const spine of spineSwitches) {
        for (const core of coreSwitches) {
          links.push({
            id: `link-${spine.id}-${core.id}`,
            source: spine.id,
            target: core.id,
            bandwidth: this.config.linkBandwidth,
            linkType: 'spine-to-core',
          });
        }
      }
    }

    return links;
  }
}

// Factory function
export function generateFatTreeTopology(
  config: TopologyConfig
): FatTreeTopology {
  const generator = new FatTreeGenerator(config);
  return generator.generate();
}

// Default configuration
export const DEFAULT_CONFIG: TopologyConfig = {
  gpuNodeCount: 8,
  gpusPerNode: 8,
  railCount: 8,
  leafSwitchPorts: 64,
  spineSwitchPorts: 64,
  coreSwitchPorts: 64,
  linkBandwidth: 400,
  showGPUDetail: true,
};

/**
 * Calculate topology capacity info
 */
export function getTopologyCapacity(config: TopologyConfig) {
  const portsPerDirection = Math.floor(config.leafSwitchPorts / 2);

  // Max nodes with single leaf per rail
  const maxNodesPerLeaf = portsPerDirection;

  // With multiple leaves per rail, limited by spine capacity
  const maxLeavesPerRail = portsPerDirection; // spine has this many ports per rail
  const maxNodes = maxNodesPerLeaf * maxLeavesPerRail;

  const leafSwitchesPerRail = Math.ceil(config.gpuNodeCount / portsPerDirection);
  const totalLeaves = leafSwitchesPerRail * config.railCount;
  const needsCore = totalLeaves > portsPerDirection;

  return {
    portsPerDirection,
    maxNodesPerLeaf,
    maxNodes,
    needsCore,
    currentTiers: needsCore ? 3 : 2,
  };
}
