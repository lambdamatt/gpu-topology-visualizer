import { useCallback, useState } from 'react';
import { useD3Graph } from '@/hooks/useD3Graph';
import { TooltipOverlay } from './TooltipOverlay';
import { ZoomControls } from '../controls/ZoomControls';
import type { FatTreeTopology } from '@/types/topology';
import type { D3Node, D3Link, SelectionState } from '@/types/visualization';

interface TopologyCanvasProps {
  topology: FatTreeTopology | null;
  width: number;
  height: number;
  selection: SelectionState;
  onSelectionChange: (selection: SelectionState) => void;
  onNodeUpdate: (node: D3Node, childNodes?: D3Node[]) => void;
  colorByRail: boolean;
}

export function TopologyCanvas({
  topology,
  width,
  height,
  selection,
  onSelectionChange,
  onNodeUpdate,
  colorByRail,
}: TopologyCanvasProps) {
  const [hoveredNode, setHoveredNode] = useState<D3Node | null>(null);
  const [hoveredLink, setHoveredLink] = useState<D3Link | null>(null);
  const [tooltipPosition, setTooltipPosition] = useState({ x: 0, y: 0 });

  const handleNodeClick = useCallback(
    (node: D3Node | null) => {
      if (!node) {
        // Clear selection
        onSelectionChange({
          ...selection,
          selectedNodes: new Set(),
          selectedLinks: new Set(),
        });
        return;
      }

      const newSelected = new Set(selection.selectedNodes);
      if (newSelected.has(node.id)) {
        newSelected.delete(node.id);
      } else {
        newSelected.clear(); // Single selection for now
        newSelected.add(node.id);
      }
      onSelectionChange({ ...selection, selectedNodes: newSelected });
    },
    [selection, onSelectionChange]
  );

  const handleNodeHover = useCallback(
    (node: D3Node | null) => {
      setHoveredNode(node);
      onSelectionChange({ ...selection, hoveredNode: node?.id ?? null });
    },
    [selection, onSelectionChange]
  );

  const handleLinkClick = useCallback(
    (link: D3Link) => {
      const newSelected = new Set(selection.selectedLinks);
      if (newSelected.has(link.id)) {
        newSelected.delete(link.id);
      } else {
        newSelected.clear();
        newSelected.add(link.id);
      }
      onSelectionChange({
        ...selection,
        selectedLinks: newSelected,
        selectedNodes: new Set(),
      });
    },
    [selection, onSelectionChange]
  );

  const handleLinkHover = useCallback(
    (link: D3Link | null) => {
      setHoveredLink(link);
      onSelectionChange({ ...selection, hoveredLink: link?.id ?? null });
    },
    [selection, onSelectionChange]
  );

  const handleNodeDragEnd = useCallback(
    (node: D3Node, childNodes?: D3Node[]) => {
      onNodeUpdate(node, childNodes);
    },
    [onNodeUpdate]
  );

  const { svgRef, zoomIn, zoomOut, resetView, fitToView } = useD3Graph(
    topology,
    {
      width,
      height,
      onNodeClick: handleNodeClick,
      onNodeHover: handleNodeHover,
      onLinkClick: handleLinkClick,
      onLinkHover: handleLinkHover,
      onNodeDragEnd: handleNodeDragEnd,
      selectedNodes: selection.selectedNodes,
      selectedLinks: selection.selectedLinks,
      colorByRail,
    }
  );

  return (
    <div className="relative w-full h-full bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700">
      {/* Background pattern */}
      <div
        className="absolute inset-0 opacity-30 dark:opacity-20"
        style={{
          backgroundImage: `radial-gradient(circle, #cbd5e1 1px, transparent 1px)`,
          backgroundSize: '24px 24px',
        }}
      />

      {/* SVG Canvas */}
      <svg
        ref={svgRef}
        width={width}
        height={height}
        className="w-full h-full relative z-10"
        onMouseMove={(e) =>
          setTooltipPosition({ x: e.clientX, y: e.clientY })
        }
      />

      {/* Zoom Controls */}
      <ZoomControls
        onZoomIn={zoomIn}
        onZoomOut={zoomOut}
        onReset={resetView}
        onFitToView={fitToView}
        className="absolute bottom-4 right-4 z-30"
      />

      {/* Tooltip */}
      <TooltipOverlay
        node={hoveredNode}
        link={hoveredLink}
        position={tooltipPosition}
      />

      {/* Empty state */}
      {!topology && (
        <div className="absolute inset-0 flex items-center justify-center z-20">
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-slate-200 dark:bg-slate-700 flex items-center justify-center">
              <svg
                className="w-8 h-8 text-slate-400 dark:text-slate-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z"
                />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-300 mb-1">
              No Topology Generated
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Configure your cluster and click "Generate Topology" to begin
            </p>
          </div>
        </div>
      )}

      {/* Legend */}
      {topology && (
        <div className="absolute top-4 left-4 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 p-3">
          <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">Legend</h4>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-sm bg-topo-gpu" />
              <span className="text-xs text-slate-600 dark:text-slate-400">GPU</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-2.5 rounded bg-topo-gpu-node" />
              <span className="text-xs text-slate-600 dark:text-slate-400">GPU Node</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-topo-leaf" />
              <span className="text-xs text-slate-600 dark:text-slate-400">Leaf Switch</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3.5 h-3.5 rounded-full bg-topo-spine" />
              <span className="text-xs text-slate-600 dark:text-slate-400">Spine Switch</span>
            </div>
            {topology.coreSwitches.length > 0 && (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-topo-core" />
                <span className="text-xs text-slate-600 dark:text-slate-400">Core Switch</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
