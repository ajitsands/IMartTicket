import React, { useEffect, useState } from 'react';
import { Plane } from 'lucide-react';

export default function AirlineBadge({ name, code, color = '#0284c7', logo = '', size = 'md' }) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [logo]);

  const dims = size === 'sm' ? 'h-8 w-8 text-[10px]' : 'h-10 w-10 text-xs';
  const label = code || (name ? name.slice(0, 2).toUpperCase() : 'FL');

  if (logo && !imgFailed) {
    return (
      <div
        className={`${dims} shrink-0 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center overflow-hidden shadow-xs p-0.5`}
        title={name}
      >
        <img
          src={logo}
          alt={name || code || 'Airline'}
          onError={() => setImgFailed(true)}
          className="h-full w-full object-contain rounded-lg"
        />
      </div>
    );
  }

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
