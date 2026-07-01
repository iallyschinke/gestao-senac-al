import React from 'react';
import { Camera, AlertCircle, CheckCircle, HelpCircle } from 'lucide-react';

interface FaceEnrollmentStatusProps {
  hasFaceEnrollment: boolean;
  photoUrl?: string;
  size?: 'sm' | 'md' | 'lg';
}

export default function FaceEnrollmentStatus({
  hasFaceEnrollment,
  photoUrl,
  size = 'md',
}: FaceEnrollmentStatusProps) {
  const isSm = size === 'sm';
  const isLg = size === 'lg';

  if (hasFaceEnrollment && photoUrl) {
    return (
      <div className="flex items-center gap-1.5" id="face-status-enrolled">
        <span className="flex h-2.5 w-2.5 relative">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-600"></span>
        </span>
        <span className={`font-bold text-green-700 uppercase tracking-wide ${isSm ? 'text-[9px]' : 'text-[10px]'}`}>
          Face Cadastrada
        </span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5" id="face-status-missing">
      <span className="h-2.5 w-2.5 rounded-full bg-red-500 inline-block"></span>
      <span className={`font-extrabold text-red-600 uppercase tracking-wide ${isSm ? 'text-[9px]' : 'text-[10px]'}`}>
        Sem face cadastrada
      </span>
    </div>
  );
}
