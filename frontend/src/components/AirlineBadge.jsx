import React from 'react';
import { Plane } from 'lucide-react';

export default function AirlineBadge({ name, code, color = '#0284c7', size = 'md' }) {
  const dims = size === 'sm' ? 'h-8 w-8 text-[10px]' : 'h-10 w-10 text-xs';
  const label = code || (name ? name.slice(0, 2).toUpperCase() : 'FL');

  return (
    <div
      className={`${dims} shrink-0 rounded-xl flex items-center justify-center font-bold text-white shadow-sm`}
      style={{ backgroundColor: color || '#0284c7' }}
      title={name}
    >
      {label ? label.slice(0, 3) : <Plane className="h-4 w-4" />}
    </div>
  );
}
