import React from 'react';
import { Clock, Send, Plus } from 'lucide-react';
import { Button } from '../common/Button';

interface NavigationTabsProps {
  activeTab: 'scheduled' | 'sent';
  onTabChange: (tab: 'scheduled' | 'sent') => void;
  scheduledCount: number;
  sentCount: number;
  onComposeClick: () => void;
}

export const NavigationTabs: React.FC<NavigationTabsProps> = ({
  activeTab,
  onTabChange,
  scheduledCount,
  sentCount,
  onComposeClick,
}) => {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 py-2">
      {/* Tabs */}
      <div className="flex items-center space-x-2 p-1 rounded-2xl bg-slate-900/90 border border-slate-800/80 shadow-inner">
        <button
          onClick={() => onTabChange('scheduled')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 ${
            activeTab === 'scheduled'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>Scheduled Emails</span>
          <span
            className={`px-2 py-0.5 rounded-full text-xs font-bold ${
              activeTab === 'scheduled'
                ? 'bg-indigo-700/80 text-white'
                : 'bg-slate-800 text-slate-400'
            }`}
          >
            {scheduledCount}
          </span>
        </button>

        <button
          onClick={() => onTabChange('sent')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 ${
            activeTab === 'sent'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
          }`}
        >
          <Send className="w-4 h-4" />
          <span>Sent Emails</span>
          <span
            className={`px-2 py-0.5 rounded-full text-xs font-bold ${
              activeTab === 'sent'
                ? 'bg-indigo-700/80 text-white'
                : 'bg-slate-800 text-slate-400'
            }`}
          >
            {sentCount}
          </span>
        </button>
      </div>

      {/* Primary Compose CTA */}
      <Button
        variant="gradient"
        icon={<Plus className="w-4 h-4" />}
        onClick={onComposeClick}
        className="w-full sm:w-auto shadow-lg"
      >
        Compose New Email
      </Button>
    </div>
  );
};
