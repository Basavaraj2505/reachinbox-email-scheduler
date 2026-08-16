import React from 'react';
import { Email, Pagination } from '../../types';
import { StatusBadge } from '../common/StatusBadge';
import { EmptyState } from '../common/EmptyState';
import { LoadingState } from '../common/LoadingState';
import { format } from 'date-fns';
import { ExternalLink, Eye, ChevronLeft, ChevronRight, Send, Mail, AlertTriangle } from 'lucide-react';

interface SentTableProps {
  emails: Email[];
  pagination: Pagination;
  loading: boolean;
  onPageChange: (page: number) => void;
  onViewDetails: (email: Email) => void;
  onComposeClick: () => void;
}

export const SentTable: React.FC<SentTableProps> = ({
  emails,
  pagination,
  loading,
  onPageChange,
  onViewDetails,
  onComposeClick,
}) => {
  if (loading && emails.length === 0) {
    return (
      <div className="glass-panel rounded-2xl p-8 border border-slate-800">
        <LoadingState message="Loading sent email logs..." />
      </div>
    );
  }

  if (!loading && emails.length === 0) {
    return (
      <EmptyState
        title="No dispatched emails yet"
        description="Emails processed by BullMQ workers and dispatched via Ethereal SMTP will appear here."
        actionText="Compose New Campaign"
        onAction={onComposeClick}
        icon={<Send className="w-8 h-8" />}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="glass-panel rounded-2xl border border-slate-800/80 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="text-xs uppercase bg-slate-900/80 text-slate-400 border-b border-slate-800 tracking-wider">
              <tr>
                <th scope="col" className="px-6 py-4 font-semibold">
                  Recipient
                </th>
                <th scope="col" className="px-6 py-4 font-semibold">
                  Subject
                </th>
                <th scope="col" className="px-6 py-4 font-semibold">
                  Processed Time
                </th>
                <th scope="col" className="px-6 py-4 font-semibold">
                  Status
                </th>
                <th scope="col" className="px-6 py-4 font-semibold">
                  Sender
                </th>
                <th scope="col" className="px-6 py-4 text-right font-semibold">
                  Actions & Preview
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {emails.map((email) => (
                <tr
                  key={email.id}
                  className="hover:bg-slate-800/40 transition-colors group"
                >
                  <td className="px-6 py-4 font-medium text-slate-100 flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-slate-800 text-slate-400 group-hover:text-emerald-400 transition-colors">
                      <Mail className="w-3.5 h-3.5" />
                    </div>
                    <span>{email.recipientEmail}</span>
                  </td>
                  <td className="px-6 py-4 max-w-xs truncate text-slate-300">
                    {email.subject}
                  </td>
                  <td className="px-6 py-4 text-xs font-mono text-slate-400">
                    {email.sentAt
                      ? format(new Date(email.sentAt), 'MMM dd, yyyy • hh:mm:ss a')
                      : email.failedAt
                      ? format(new Date(email.failedAt), 'MMM dd, yyyy • hh:mm:ss a')
                      : '-'}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1.5">
                      <StatusBadge status={email.status} size="sm" />
                      {email.status === 'FAILED' && email.errorMessage && (
                        <span
                          title={email.errorMessage}
                          className="p-1 text-rose-400 hover:text-rose-300 cursor-help"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-400">
                    {email.sender?.name ? (
                      <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 font-mono">
                        {email.sender.name}
                      </span>
                    ) : (
                      <span className="text-slate-500">-</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right space-x-2">
                    {email.previewUrl && (
                      <a
                        href={email.previewUrl}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 text-xs font-medium transition-colors shadow-sm"
                        title="Open Ethereal web preview"
                      >
                        <span>Ethereal Preview</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <button
                      onClick={() => onViewDetails(email)}
                      className="p-1.5 text-slate-400 hover:text-indigo-400 hover:bg-slate-800 rounded-lg transition-colors inline-flex items-center"
                      title="View Details"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-slate-800/80 bg-slate-900/40 text-xs text-slate-400">
            <div>
              Showing page <span className="font-semibold text-slate-200">{pagination.page}</span>{' '}
              of <span className="font-semibold text-slate-200">{pagination.totalPages}</span> ({pagination.total} total)
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => onPageChange(pagination.page - 1)}
                disabled={pagination.page <= 1}
                className="p-1.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-200 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => onPageChange(pagination.page + 1)}
                disabled={pagination.page >= pagination.totalPages}
                className="p-1.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-200 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
