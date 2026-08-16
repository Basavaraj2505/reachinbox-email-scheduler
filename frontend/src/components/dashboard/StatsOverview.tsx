import React from 'react';
import { Clock, Send, CheckCircle2, AlertCircle, Layers } from 'lucide-react';
import { EmailStats } from '../../types';

interface StatsOverviewProps {
  stats: EmailStats | null;
}

export const StatsOverview: React.FC<StatsOverviewProps> = ({ stats }) => {
  const cards = [
    {
      title: 'Total Queued',
      value: stats ? stats.total : 0,
      icon: Layers,
      color: 'text-indigo-400',
      bgColor: 'bg-indigo-500/10',
      borderColor: 'border-indigo-500/20',
    },
    {
      title: 'Scheduled',
      value: stats ? stats.scheduled : 0,
      icon: Clock,
      color: 'text-amber-400',
      bgColor: 'bg-amber-500/10',
      borderColor: 'border-amber-500/20',
    },
    {
      title: 'In Processing',
      value: stats ? stats.processing : 0,
      icon: Send,
      color: 'text-sky-400',
      bgColor: 'bg-sky-500/10',
      borderColor: 'border-sky-500/20',
    },
    {
      title: 'Sent Successfully',
      value: stats ? stats.sent : 0,
      icon: CheckCircle2,
      color: 'text-emerald-400',
      bgColor: 'bg-emerald-500/10',
      borderColor: 'border-emerald-500/20',
    },
    {
      title: 'Failed',
      value: stats ? stats.failed : 0,
      icon: AlertCircle,
      color: 'text-rose-400',
      bgColor: 'bg-rose-500/10',
      borderColor: 'border-rose-500/20',
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <div
            key={idx}
            className="glass-panel rounded-2xl p-4 border transition-all duration-200 hover:border-slate-700/80 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                {card.title}
              </span>
              <div
                className={`p-2 rounded-xl ${card.bgColor} ${card.color} border ${card.borderColor}`}
              >
                <Icon className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-black tracking-tight text-slate-100">
                {card.value}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
};
