import { useRef, useEffect, useCallback, useLayoutEffect } from 'react';
import * as d3 from 'd3';
import type { D3Node, D3Link } from '@/types/visualization';
import type { FatTreeTopology } from '@/types/topology';
import { getNodeColor, getRailColor } from '@/lib/utils/colors';
import { NODE_SIZES, ZOOM_LIMITS } from '@/lib/utils/constants';

interface UseD3GraphOptions {
  width: number;
  height: number;
  onNodeClick?: (node: D3Node | null) => void;
  onNodeHover?: (node: D3Node | null) => void;
  onLinkClick?: (link: D3Link) => void;
  onLinkHover?: (link: D3Link | null) => void;
  onNodeDragEnd?: (node: D3Node, childNodes?: D3Node[]) => void;
  selectedNodes?: Set<string>;
  selectedLinks?: Set<string>;
  colorByRail?: boolean;
}

// Store callbacks in refs to avoid triggering re-renders
interface CallbackRefs {
  onNodeClick?: (node: D3Node | null) => void;
  onNodeHover?: (node: D3Node | null) => void;
  onLinkClick?: (link: D3Link) => void;
  onLinkHover?: (link: D3Link | null) => void;
  onNodeDragEnd?: (node: D3Node, childNodes?: D3Node[]) => void;
}

function getSwitchRadius(type: string): number {
  if (type === 'leaf-switch') return NODE_SIZES['leaf-switch'].radius;
  if (type === 'spine-switch') return NODE_SIZES['spine-switch'].radius;
  if (type === 'core-switch') return NODE_SIZES['core-switch'].radius;
  return 18;
}

export function useD3Graph(
  topology: FatTreeTopology | null,
  options: UseD3GraphOptions
) {
  const svgRef = useRef<SVGSVGElement>(null);
  const zoomRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const transformRef = useRef<d3.ZoomTransform>(d3.zoomIdentity);
  const nodesRef = useRef<D3Node[]>([]);
  const linksRef = useRef<D3Link[]>([]);
  const lineElementsRef = useRef<SVGLineElement[]>([]);
  const nodeMapRef = useRef<Map<string, D3Node>>(new Map());
  const callbacksRef = useRef<CallbackRefs>({});
  const topologyIdRef = useRef<string | null>(null);

  const {
    width,
    height,
    onNodeClick,
    onNodeHover,
    onLinkClick,
    onLinkHover,
    onNodeDragEnd,
    colorByRail = false,
  } = options;

  // Keep callbacks in a ref so they don't trigger re-renders
  useLayoutEffect(() => {
    callbacksRef.current = {
      onNodeClick,
      onNodeHover,
      onLinkClick,
      onLinkHover,
      onNodeDragEnd,
    };
  });

  // Initialize D3 visualization - only when topology ID changes
  useEffect(() => {
    if (!svgRef.current || !topology) return;

    // Only rebuild if topology actually changed (new generation)
    if (topologyIdRef.current === topology.id) {
      return;
    }
    topologyIdRef.current = topology.id;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    // Create defs for gradients and filters
    const defs = svg.append('defs');

    // Glow filter for selection
    const filter = defs
      .append('filter')
      .attr('id', 'glow')
      .attr('x', '-50%')
      .attr('y', '-50%')
      .attr('width', '200%')
      .attr('height', '200%');

    filter
      .append('feGaussianBlur')
      .attr('stdDeviation', '3')
      .attr('result', 'coloredBlur');

    const feMerge = filter.append('feMerge');
    feMerge.append('feMergeNode').attr('in', 'coloredBlur');
    feMerge.append('feMergeNode').attr('in', 'SourceGraphic');

    // Create container group for zoom/pan FIRST
    const container = svg.append('g').attr('class', 'topology-container');
    container.attr('transform', transformRef.current.toString());

    // Create zoom behavior (now container exists)
    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([ZOOM_LIMITS.min, ZOOM_LIMITS.max])
      .on('zoom', (event) => {
        transformRef.current = event.transform;
        container.attr('transform', event.transform.toString());
      });

    zoomRef.current = zoom;
    svg.call(zoom);

    // Restore previous transform if exists
    if (transformRef.current !== d3.zoomIdentity) {
      svg.call(zoom.transform, transformRef.current);
    }

    // Prepare D3 data
    const nodes: D3Node[] = topology.allNodes.map((n) => ({ ...n }));
    const nodeMap = new Map(nodes.map((n) => [n.id, n]));
    nodesRef.current = nodes;
    nodeMapRef.current = nodeMap; // Store in ref for drag handler

    const links: D3Link[] = topology.links
      .map((l) => ({
        ...l,
        source: nodeMap.get(l.source as string)!,
        target: nodeMap.get(l.target as string)!,
      }))
      .filter((l) => l.source && l.target);
    linksRef.current = links;

    // Create link elements
    const linkGroup = container.append('g').attr('class', 'links');
    const linkSelection = linkGroup
      .selectAll<SVGLineElement, D3Link>('line')
      .data(links)
      .join('line')
      .attr('class', 'topology-link')
      .attr('data-source', (d) => d.source.id)
      .attr('data-target', (d) => d.target.id)
      .attr('stroke', (d) =>
        colorByRail && d.railId !== undefined
          ? getRailColor(d.railId)
          : '#64748b' // slate-500 for better visibility in both modes
      )
      .attr('stroke-width', 1.5)
      .attr('stroke-opacity', 0.6)
      .attr('x1', (d) => d.source.x)
      .attr('y1', (d) => d.source.y)
      .attr('x2', (d) => d.target.x)
      .attr('y2', (d) => d.target.y)
      .style('pointer-events', 'none'); // Links are not interactive - they just follow nodes

    // Store actual DOM elements in ref for drag handler
    lineElementsRef.current = linkSelection.nodes();

    // Find child GPUs for a gpu-node
    const getChildGpus = (nodeId: string): D3Node[] => {
      return nodes.filter((n) => {
        if (n.type !== 'gpu') return false;
        // parentNodeId is on GPU type, access via any since D3Node doesn't expose it
        const parentId = (n as unknown as { parentNodeId?: string }).parentNodeId;
        return parentId === nodeId;
      });
    };

    // Create node group and elements
    const nodeGroup = container.append('g').attr('class', 'nodes');
    const nodeElements = nodeGroup
      .selectAll<SVGGElement, D3Node>('g')
      .data(nodes)
      .join('g')
      .attr('class', 'topology-node')
      .attr('data-id', (d) => d.id)
      .attr('transform', (d) => `translate(${d.x},${d.y})`)
      .style('cursor', (d) => d.type === 'gpu' ? 'default' : 'grab')
      .on('click', (event, d) => {
        event.stopPropagation();
        callbacksRef.current.onNodeClick?.(d);
      })
      .on('mouseenter', (_event, d) => callbacksRef.current.onNodeHover?.(d))
      .on('mouseleave', () => callbacksRef.current.onNodeHover?.(null));

    // Drag behavior - defined after nodeGroup and linkElements exist
    // Only allow dragging of non-GPU nodes (GPUs move with their parent)
    const drag = d3
      .drag<SVGGElement, D3Node>()
      .filter((event, d) => {
        // Prevent dragging GPUs - they move with their parent node
        if (d.type === 'gpu') return false;
        // Allow default drag behavior for other nodes
        return !event.ctrlKey && !event.button;
      })
      .on('start', (_event, d) => {
        if (d.type === 'gpu') return; // Extra safety check
        d.fx = d.x;
        d.fy = d.y;
      })
      .on('drag', (event, d) => {
        if (d.type === 'gpu') return; // Extra safety check
        const dx = event.x - d.x;
        const dy = event.y - d.y;

        d.fx = event.x;
        d.fy = event.y;
        d.x = event.x;
        d.y = event.y;

        // Update this node position
        d3.select(event.sourceEvent.target.closest('.topology-node')).attr(
          'transform',
          `translate(${d.x},${d.y})`
        );

        // If this is a gpu-node, also move its child GPUs
        if (d.type === 'gpu-node') {
          const childGpus = getChildGpus(d.id);
          childGpus.forEach((gpu) => {
            gpu.x += dx;
            gpu.y += dy;

            // Update GPU element position
            const gpuElement = svgRef.current?.querySelector(`[data-id="${gpu.id}"]`);
            if (gpuElement) {
              gpuElement.setAttribute('transform', `translate(${gpu.x},${gpu.y})`);
            }
          });
        }

        // Update all link positions using D3 and current node positions from refs
        const currentNodeMap = nodeMapRef.current;
        d3.select(svgRef.current)
          .selectAll<SVGLineElement, unknown>('.links line')
          .each(function() {
            const line = d3.select(this);
            const sourceId = line.attr('data-source');
            const targetId = line.attr('data-target');

            if (sourceId) {
              const sourceNode = currentNodeMap.get(sourceId);
              if (sourceNode) {
                line.attr('x1', sourceNode.x).attr('y1', sourceNode.y);
              }
            }
            if (targetId) {
              const targetNode = currentNodeMap.get(targetId);
              if (targetNode) {
                line.attr('x2', targetNode.x).attr('y2', targetNode.y);
              }
            }
          });
      })
      .on('end', (_event, d) => {
        if (d.type === 'gpu') return; // Extra safety check

        const childGpus = d.type === 'gpu-node' ? getChildGpus(d.id) : [];
        callbacksRef.current.onNodeDragEnd?.(d, childGpus);
      });

    // Apply drag behavior to nodes
    nodeElements.call(drag);

    // Add node shapes based on type
    nodeElements.each(function (d) {
      const node = d3.select(this);
      const color =
        colorByRail && d.railId !== undefined
          ? getRailColor(d.railId)
          : getNodeColor(d.type);

      if (d.type === 'gpu') {
        const size = NODE_SIZES.gpu;
        node
          .append('rect')
          .attr('width', size.width)
          .attr('height', size.height)
          .attr('x', -size.width / 2)
          .attr('y', -size.height / 2)
          .attr('rx', 3)
          .attr('fill', color);
      } else if (d.type === 'gpu-node') {
        const size = NODE_SIZES['gpu-node'];
        node
          .append('rect')
          .attr('width', size.width)
          .attr('height', size.height)
          .attr('x', -size.width / 2)
          .attr('y', -size.height / 2)
          .attr('rx', 8)
          .attr('fill', color);

        node
          .append('text')
          .attr('text-anchor', 'middle')
          .attr('dy', 4)
          .attr('class', 'text-xs font-medium fill-white')
          .style('font-size', '11px')
          .style('fill', 'white')
          .style('pointer-events', 'none')
          .text(d.label);
      } else {
        // Switches (circles)
        const radius = getSwitchRadius(d.type);
        node
          .append('circle')
          .attr('r', radius)
          .attr('fill', color);

        node
          .append('text')
          .attr('text-anchor', 'middle')
          .attr('dy', 4)
          .style('font-size', '10px')
          .style('font-weight', '500')
          .style('fill', 'white')
          .style('pointer-events', 'none')
          .text(d.type === 'core-switch' ? 'C' : d.type === 'spine-switch' ? 'S' : 'L');
      }

      // Add label below node (except for gpu-node which has internal label)
      if (d.type !== 'gpu-node') {
        const labelOffset =
          d.type === 'gpu'
            ? 18
            : getSwitchRadius(d.type) + 14;

        node
          .append('text')
          .attr('text-anchor', 'middle')
          .attr('dy', labelOffset)
          .style('font-size', '10px')
          .style('fill', '#475569')
          .style('pointer-events', 'none')
          .text(d.label);
      }
    });

    // Clear selection on canvas click
    svg.on('click', () => {
      callbacksRef.current.onNodeClick?.(null);
    });

    // Cleanup
    return () => {
      // Preserve transform for next render
    };
    // Only depend on topology and dimensions. colorByRail is handled separately.
  }, [topology, width, height]);

  // Sync nodeMapRef positions AND link DOM when topology prop changes
  // This runs on every topology change, not just ID changes
  useEffect(() => {
    if (!topology || !svgRef.current) return;

    // Skip if this is a new topology (main effect will handle it)
    if (topologyIdRef.current !== topology.id) return;

    const svg = svgRef.current;
    const nodeMap = nodeMapRef.current;

    // Update our nodeMapRef with the latest positions from the topology prop
    // This ensures nodeMapRef stays in sync after setTopology creates new node objects
    for (const node of topology.allNodes) {
      const existingNode = nodeMap.get(node.id);
      if (existingNode) {
        // Update the existing node object's position (mutate in place)
        existingNode.x = node.x;
        existingNode.y = node.y;
      }
    }

    // Also update node DOM positions
    svg.querySelectorAll('.topology-node').forEach((el) => {
      const nodeId = el.getAttribute('data-id');
      if (nodeId) {
        const node = nodeMap.get(nodeId);
        if (node) {
          el.setAttribute('transform', `translate(${node.x},${node.y})`);
        }
      }
    });

    // Also update link DOM positions to match current node positions
    svg.querySelectorAll('.links line').forEach((line) => {
      const sourceId = line.getAttribute('data-source');
      const targetId = line.getAttribute('data-target');
      if (sourceId) {
        const node = nodeMap.get(sourceId);
        if (node) {
          line.setAttribute('x1', String(node.x));
          line.setAttribute('y1', String(node.y));
        }
      }
      if (targetId) {
        const node = nodeMap.get(targetId);
        if (node) {
          line.setAttribute('x2', String(node.x));
          line.setAttribute('y2', String(node.y));
        }
      }
    });
  }, [topology]);

  // Update colors when colorByRail changes (separate effect to avoid full rebuild)
  useEffect(() => {
    if (!svgRef.current || !topology) return;

    const svg = d3.select(svgRef.current);

    // Update link colors
    svg.selectAll<SVGLineElement, D3Link>('.topology-link')
      .attr('stroke', (d) =>
        colorByRail && d.railId !== undefined
          ? getRailColor(d.railId)
          : '#64748b' // slate-500 for better visibility in both modes
      );

    // Update node colors
    svg.selectAll<SVGGElement, D3Node>('.topology-node').each(function(d) {
      const node = d3.select(this);
      const color =
        colorByRail && d.railId !== undefined
          ? getRailColor(d.railId)
          : getNodeColor(d.type);

      // Update the fill of the shape (rect or circle)
      node.select('rect').attr('fill', color);
      node.select('circle').attr('fill', color);
    });
  }, [colorByRail, topology]);

  // Zoom controls
  const zoomIn = useCallback(() => {
    if (!svgRef.current || !zoomRef.current) return;
    d3.select(svgRef.current)
      .transition()
      .duration(300)
      .call(zoomRef.current.scaleBy, 1.3);
  }, []);

  const zoomOut = useCallback(() => {
    if (!svgRef.current || !zoomRef.current) return;
    d3.select(svgRef.current)
      .transition()
      .duration(300)
      .call(zoomRef.current.scaleBy, 0.7);
  }, []);

  const resetView = useCallback(() => {
    if (!svgRef.current || !zoomRef.current) return;
    d3.select(svgRef.current)
      .transition()
      .duration(300)
      .call(zoomRef.current.transform, d3.zoomIdentity);
  }, []);

  const fitToView = useCallback(() => {
    if (!svgRef.current || !zoomRef.current || !topology) return;

    const nodes = topology.allNodes;
    if (nodes.length === 0) return;

    const xExtent = d3.extent(nodes, (d) => d.x) as [number, number];
    const yExtent = d3.extent(nodes, (d) => d.y) as [number, number];

    const padding = 50;
    const dx = xExtent[1] - xExtent[0] + padding * 2;
    const dy = yExtent[1] - yExtent[0] + padding * 2;
    const x = (xExtent[0] + xExtent[1]) / 2;
    const y = (yExtent[0] + yExtent[1]) / 2;

    const scale = Math.min(width / dx, height / dy, 2);
    const translate = [width / 2 - scale * x, height / 2 - scale * y];

    d3.select(svgRef.current)
      .transition()
      .duration(500)
      .call(
        zoomRef.current.transform,
        d3.zoomIdentity.translate(translate[0], translate[1]).scale(scale)
      );
  }, [topology, width, height]);

  return {
    svgRef,
    zoomIn,
    zoomOut,
    resetView,
    fitToView,
  };
}
