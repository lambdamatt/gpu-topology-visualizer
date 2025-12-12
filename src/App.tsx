import { useState, useCallback, useMemo } from 'react';
import { TopologyCanvas } from './components/topology/TopologyCanvas';
import { NodeCountInput } from './components/controls/NodeCountInput';
import { EditToolbar } from './components/controls/EditToolbar';
import { ThemeToggle } from './components/controls/ThemeToggle';
import { NodeDetails } from './components/details/NodeDetails';
import { TopologyStats } from './components/details/TopologyStats';
import { useDarkMode } from './hooks/useDarkMode';
import {
  generateFatTreeTopology,
  DEFAULT_CONFIG,
} from './lib/topology/fat-tree-generator';
import { calculateLayout } from './lib/topology/layout-engine';
import type { FatTreeTopology, TopologyConfig } from './types/topology';
import type { SelectionState, EditMode, D3Node } from './types/visualization';
import { CANVAS_WIDTH, CANVAS_HEIGHT, CANVAS_MARGIN } from './lib/utils/constants';

export default function App() {
  const { theme, setTheme } = useDarkMode();
  const [topology, setTopology] = useState<FatTreeTopology | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [editMode, setEditMode] = useState<EditMode>('select');
  const [colorByRail, setColorByRail] = useState(true);
  const [selection, setSelection] = useState<SelectionState>({
    selectedNodes: new Set(),
    selectedLinks: new Set(),
    hoveredNode: null,
    hoveredLink: null,
  });

  // Get the currently selected node for details panel
  const selectedNode = useMemo(() => {
    if (selection.selectedNodes.size !== 1 || !topology) return null;
    const nodeId = Array.from(selection.selectedNodes)[0];
    return topology.allNodes.find((n) => n.id === nodeId) ?? null;
  }, [selection.selectedNodes, topology]);

  // Generate topology from input
  const handleGenerate = useCallback(
    (input: { gpuNodeCount: number; gpusPerNode: number; switchArchitecture: 'HDR' | 'NDR' }) => {
      setIsGenerating(true);

      // Use setTimeout to allow UI to update
      setTimeout(() => {
        const isHDR = input.switchArchitecture === 'HDR';
        const switchPorts = isHDR ? 40 : 64;
        const linkBandwidth = isHDR ? 200 : 400;

        const config: TopologyConfig = {
          ...DEFAULT_CONFIG,
          gpuNodeCount: input.gpuNodeCount,
          gpusPerNode: input.gpusPerNode,
          railCount: input.gpusPerNode,
          leafSwitchPorts: switchPorts,
          spineSwitchPorts: switchPorts,
          coreSwitchPorts: switchPorts,
          linkBandwidth,
        };

        const rawTopology = generateFatTreeTopology(config);
        const layoutTopology = calculateLayout(rawTopology, {
          width: CANVAS_WIDTH,
          height: CANVAS_HEIGHT,
          margin: CANVAS_MARGIN,
        });

        setTopology(layoutTopology);
        setSelection({
          selectedNodes: new Set(),
          selectedLinks: new Set(),
          hoveredNode: null,
          hoveredLink: null,
        });
        setIsGenerating(false);
      }, 50);
    },
    []
  );

  // Handle node position updates from dragging
  const handleNodeUpdate = useCallback((updatedNode: D3Node, childNodes?: D3Node[]) => {
    setTopology((prev) => {
      if (!prev) return prev;

      // Build a map of all nodes that need updating (the dragged node + any children)
      const updatedPositions = new Map<string, { x: number; y: number }>();
      updatedPositions.set(updatedNode.id, { x: updatedNode.x, y: updatedNode.y });

      if (childNodes) {
        childNodes.forEach((child) => {
          updatedPositions.set(child.id, { x: child.x, y: child.y });
        });
      }

      const updateNode = <T extends { id: string; x: number; y: number }>(n: T): T => {
        const pos = updatedPositions.get(n.id);
        return pos ? { ...n, x: pos.x, y: pos.y } : n;
      };

      return {
        ...prev,
        allNodes: prev.allNodes.map(updateNode),
        gpuNodes: prev.gpuNodes.map(updateNode),
        gpus: prev.gpus.map(updateNode),
        leafSwitches: prev.leafSwitches.map(updateNode),
        spineSwitches: prev.spineSwitches.map(updateNode),
        coreSwitches: prev.coreSwitches.map(updateNode),
        modifiedAt: new Date(),
      };
    });
  }, []);

  // Delete selected nodes/links
  const handleDeleteSelected = useCallback(() => {
    if (!topology) return;

    const nodesToDelete = selection.selectedNodes;
    const linksToDelete = selection.selectedLinks;

    if (nodesToDelete.size === 0 && linksToDelete.size === 0) return;

    setTopology((prev) => {
      if (!prev) return prev;

      // Filter out deleted nodes
      const filterNodes = <T extends { id: string }>(nodes: T[]): T[] =>
        nodes.filter((n) => !nodesToDelete.has(n.id));

      // Filter out links connected to deleted nodes or explicitly deleted
      const filterLinks = prev.links.filter(
        (l) =>
          !linksToDelete.has(l.id) &&
          !nodesToDelete.has(l.source as string) &&
          !nodesToDelete.has(l.target as string)
      );

      const newTopology = {
        ...prev,
        gpuNodes: filterNodes(prev.gpuNodes),
        gpus: filterNodes(prev.gpus),
        leafSwitches: filterNodes(prev.leafSwitches),
        spineSwitches: filterNodes(prev.spineSwitches),
        coreSwitches: filterNodes(prev.coreSwitches),
        links: filterLinks,
        modifiedAt: new Date(),
      };

      // Update allNodes
      newTopology.allNodes = [
        ...newTopology.gpuNodes,
        ...(prev.config.showGPUDetail ? newTopology.gpus : []),
        ...newTopology.leafSwitches,
        ...newTopology.spineSwitches,
        ...newTopology.coreSwitches,
      ];

      return newTopology;
    });

    setSelection({
      selectedNodes: new Set(),
      selectedLinks: new Set(),
      hoveredNode: null,
      hoveredLink: null,
    });
  }, [topology, selection]);

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900 transition-colors">
      {/* Header */}
      <header className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
              <svg
                className="w-6 h-6 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z"
                />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                GPU Cluster Topology Visualizer
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Rail-optimized fat tree topology for HPC/AI clusters
              </p>
            </div>
          </div>
          <ThemeToggle theme={theme} setTheme={setTheme} />
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside className="w-80 bg-white dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 p-4 min-h-[calc(100vh-73px)] space-y-4">
          <NodeCountInput
            onGenerate={handleGenerate}
            isGenerating={isGenerating}
          />
          <TopologyStats topology={topology} />
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-4">
          {/* Edit Toolbar */}
          <div className="mb-4">
            <EditToolbar
              activeMode={editMode}
              onModeChange={setEditMode}
              onDeleteSelected={handleDeleteSelected}
              hasSelection={
                selection.selectedNodes.size > 0 ||
                selection.selectedLinks.size > 0
              }
              colorByRail={colorByRail}
              onColorByRailChange={setColorByRail}
            />
          </div>

          {/* Canvas */}
          <div
            className="relative"
            style={{ width: CANVAS_WIDTH, height: CANVAS_HEIGHT }}
          >
            <TopologyCanvas
              topology={topology}
              width={CANVAS_WIDTH}
              height={CANVAS_HEIGHT}
              selection={selection}
              onSelectionChange={setSelection}
              onNodeUpdate={handleNodeUpdate}
              colorByRail={colorByRail}
            />

            {/* Node Details Panel */}
            {selectedNode && (
              <div className="absolute top-4 right-4">
                <NodeDetails
                  node={selectedNode}
                  onClose={() =>
                    setSelection((s) => ({
                      ...s,
                      selectedNodes: new Set(),
                    }))
                  }
                />
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
