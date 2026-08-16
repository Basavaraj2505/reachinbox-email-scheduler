import React from 'react';
import { Mail, Plus } from 'lucide-react';
import { Button } from './Button';

interface EmptyStateProps {
  title: string;
  description: string;
  actionText?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  actionText,
  onAction,
  icon,
}) => {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center border border-dashed border-slate-800 rounded-2xl bg-slate-900/30">
      <div className="p-4 rounded-2xl bg-indigo-600/10 text-indigo-400 mb-4 border border-indigo-500/20">
        {icon || <Mail className="w-8 h-8" />}
      </div>
      <h4 className="text-base font-bold text-slate-100">{title}</h4>
      <p className="mt-1 text-sm text-slate-400 max-w-sm">{description}</p>
      {actionText && onAction && (
        <div className="mt-6">
          <Button variant="gradient" size="sm" icon={<Plus className="w-4 h-4" />} onClick={onAction}>
            {actionText}
          </Button>
        </div>
      )}
    </div>
  );
};
