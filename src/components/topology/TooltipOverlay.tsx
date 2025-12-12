import type { D3Node, D3Link } from '@/types/visualization';
import { getNodeColor, getRailColor } from '@/lib/utils/colors';

interface TooltipOverlayProps {
  node: D3Node | null;
  link: D3Link | null;
  position: { x: number; y: number };
}

export function TooltipOverlay({ node, link, position }: TooltipOverlayProps) {
  if (!node && !link) return null;

  const nodeTypeLabels: Record<string, string> = {
    gpu: 'GPU',
    'gpu-node': 'GPU Node',
    'leaf-switch': 'Leaf Switch',
    'spine-switch': 'Spine Switch',
    'core-switch': 'Core Switch',
  };

  return (
    <div
      className="fixed z-50 pointer-events-none"
      style={{
        left: position.x + 12,
        top: position.y + 12,
      }}
    >
      <div className="bg-slate-900 text-white text-xs rounded-lg px-3 py-2 shadow-xl max-w-xs">
        {node && (
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: getNodeColor(node.type) }}
              />
              <span className="font-semibold">
                {nodeTypeLabels[node.type] || node.type}
              </span>
            </div>
            <div className="text-slate-300">{node.label}</div>
            {node.railId !== undefined && (
              <div className="flex items-center gap-1 text-slate-300">
                <div
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: getRailColor(node.railId) }}
                />
                Rail {node.railId}
              </div>
            )}
          </div>
        )}
        {link && (
          <div className="space-y-1">
            <div className="font-semibold">Link</div>
            <div className="text-slate-300">
              {typeof link.source === 'object' ? link.source.label : link.source}
              {' → '}
              {typeof link.target === 'object' ? link.target.label : link.target}
            </div>
            {link.bandwidth && (
              <div className="text-slate-300">{link.bandwidth}G bandwidth</div>
            )}
            {link.railId !== undefined && (
              <div className="flex items-center gap-1 text-slate-300">
                <div
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: getRailColor(link.railId) }}
                />
                Rail {link.railId}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
