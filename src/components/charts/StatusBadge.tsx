import { cn } from '@/lib/utils';
import {
  SIMULATION_STATUS_LABELS,
  SIMULATION_STATUS_COLORS,
} from '../../../shared/index.js';
import type { SimulationStatus } from '../../../shared/index.js';

interface StatusBadgeProps {
  status: SimulationStatus;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  className?: string;
}

const STATUS_ICON_PATHS: Record<SimulationStatus, string> = {
  pending_validation: 'M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5',
  parsing_params: 'M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15',
  beam_transport: 'M13 10V3L4 14h7v7l9-11h-7z',
  radiation_generation: 'M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z',
  saturation_evaluation: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z',
  completed: 'M5 13l4 4L19 7',
  awaiting_beam_approval: 'M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4',
  awaiting_radiation_approval: 'M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4',
  approved: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
  error: 'M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z',
  rolled_back: 'M12.066 11.2a1 1 0 000 1.6l5.334 4A1 1 0 0019 16V8a1 1 0 00-1.6-.8l-5.333 4zM4.066 11.2a1 1 0 000 1.6l5.334 4A1 1 0 0011 16V8a1 1 0 00-1.6-.8l-5.334 4z',
};

const SIZE_CLASSES: Record<string, { badge: string; dot: string; text: string }> = {
  sm: {
    badge: 'px-2 py-0.5 gap-1',
    dot: 'w-1.5 h-1.5',
    text: 'text-xs',
  },
  md: {
    badge: 'px-2.5 py-1 gap-1.5',
    dot: 'w-2 h-2',
    text: 'text-xs',
  },
  lg: {
    badge: 'px-3 py-1.5 gap-2',
    dot: 'w-2.5 h-2.5',
    text: 'text-sm',
  },
};

export default function StatusBadge({
  status,
  size = 'md',
  showLabel = true,
  className,
}: StatusBadgeProps) {
  const colorClass = SIMULATION_STATUS_COLORS[status];
  const label = SIMULATION_STATUS_LABELS[status];
  const sizeClasses = SIZE_CLASSES[size];

  const isRunning = [
    'parsing_params',
    'beam_transport',
    'radiation_generation',
    'saturation_evaluation',
  ].includes(status);

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full font-medium transition-all',
        'bg-[#334155]/50 text-[#F1F5F9]',
        sizeClasses.badge,
        className
      )}
    >
      <span className="relative flex h-full items-center">
        <span
          className={cn(
            'rounded-full transition-all',
            sizeClasses.dot,
            colorClass,
            isRunning && 'animate-pulse'
          )}
        />
        {isRunning && (
          <span
            className={cn(
              'absolute rounded-full animate-ping opacity-75',
              sizeClasses.dot,
              colorClass
            )}
          />
        )}
      </span>
      {showLabel && (
        <span className={cn(sizeClasses.text, 'leading-none')}>{label}</span>
      )}
    </span>
  );
}
