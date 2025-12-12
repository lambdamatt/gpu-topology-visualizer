import React from 'react';
import { Button } from '../ui/Button';
import type { EditMode } from '@/types/visualization';

interface EditToolbarProps {
  activeMode: EditMode;
  onModeChange: (mode: EditMode) => void;
  onDeleteSelected: () => void;
  hasSelection: boolean;
  colorByRail: boolean;
  onColorByRailChange: (value: boolean) => void;
}

export function EditToolbar({
  activeMode,
  onModeChange,
  onDeleteSelected,
  hasSelection,
  colorByRail,
  onColorByRailChange,
}: EditToolbarProps) {
  const modes: { mode: EditMode; label: string; icon: React.ReactNode }[] = [
    {
      mode: 'select',
      label: 'Select',
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" />
        </svg>
      ),
    },
    {
      mode: 'pan',
      label: 'Pan',
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 11.5V14m0-2.5v-6a1.5 1.5 0 113 0m-3 6a1.5 1.5 0 00-3 0v2a7.5 7.5 0 0015 0v-5a1.5 1.5 0 00-3 0m-6-3V11m0-5.5v-1a1.5 1.5 0 013 0v1m0 0V11m0-5.5a1.5 1.5 0 013 0v3m0 0V11" />
        </svg>
      ),
    },
  ];

  return (
    <div className="flex items-center gap-3 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-2">
      <div className="flex items-center gap-1">
        {modes.map(({ mode, label, icon }) => (
          <Button
            key={mode}
            variant={activeMode === mode ? 'primary' : 'ghost'}
            size="sm"
            onClick={() => onModeChange(mode)}
            title={label}
            className="px-3"
          >
            {icon}
            <span className="ml-1.5">{label}</span>
          </Button>
        ))}
      </div>

      <div className="w-px h-6 bg-slate-200 dark:bg-slate-700" />

      <Button
        variant="ghost"
        size="sm"
        onClick={onDeleteSelected}
        disabled={!hasSelection}
        title="Delete Selected"
        className="text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 disabled:text-slate-400"
      >
        <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
        </svg>
        Delete
      </Button>

      <div className="w-px h-6 bg-slate-200 dark:bg-slate-700" />

      <label className="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={colorByRail}
          onChange={(e) => onColorByRailChange(e.target.checked)}
          className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500 dark:bg-slate-700"
        />
        <span className="text-sm text-slate-700 dark:text-slate-300">Color by Rail</span>
      </label>
    </div>
  );
}
