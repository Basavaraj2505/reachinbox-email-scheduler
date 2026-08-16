import React from 'react';
import { Modal } from '../common/Modal';
import { Email } from '../../types';
import { StatusBadge } from '../common/StatusBadge';
import { format } from 'date-fns';
import { ExternalLink, Hash, Server, Clock, CheckCircle2, AlertCircle } from 'lucide-react';

interface EmailDetailModalProps {
  email: Email | null;
  isOpen: boolean;
  onClose: () => void;
}

export const EmailDetailModal: React.FC<EmailDetailModalProps> = ({
  email,
  isOpen,
  onClose,
}) => {
  if (!email) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Email Job Details"
      subtitle={`ID: ${email.id}`}
      maxWidth="xl"
    >
      <div className="space-y-5">
        {/* Status & Timing Overview */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-slate-900/60 border border-slate-800">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
              Current Status
            </span>
            <StatusBadge status={email.status} />
          </div>

          <div className="space-y-1 text-right">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
              Attempt Count
            </span>
            <span className="text-sm font-mono font-bold text-slate-200">
              {email.attemptCount} attempt(s)
            </span>
          </div>
        </div>

        {/* Key Metadata Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-1">
            <span className="text-slate-400 font-medium flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-indigo-400" />
              Scheduled Time
            </span>
            <p className="font-mono text-slate-200">
              {format(new Date(email.scheduledAt), 'MMM dd, yyyy • hh:mm:ss a')}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-1">
            <span className="text-slate-400 font-medium flex items-center gap-1.5">
              {email.status === 'SENT' ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
              )}
              {email.status === 'SENT' ? 'Sent Time' : 'Failed Time'}
            </span>
            <p className="font-mono text-slate-200">
              {email.sentAt
                ? format(new Date(email.sentAt), 'MMM dd, yyyy • hh:mm:ss a')
                : email.failedAt
                ? format(new Date(email.failedAt), 'MMM dd, yyyy • hh:mm:ss a')
                : 'Pending Execution'}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-1">
            <span className="text-slate-400 font-medium flex items-center gap-1.5">
              <Server className="w-3.5 h-3.5 text-indigo-400" />
              SMTP Sender
            </span>
            <p className="font-mono text-slate-200">
              {email.sender?.name ? `${email.sender.name} (${email.sender.email})` : 'Auto Round-Robin'}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-1">
            <span className="text-slate-400 font-medium flex items-center gap-1.5">
              <Hash className="w-3.5 h-3.5 text-indigo-400" />
              BullMQ Job ID
            </span>
            <p className="font-mono text-slate-200 truncate" title={email.bullmqJobId || 'N/A'}>
              {email.bullmqJobId || 'Pending Queue Creation'}
            </p>
          </div>
        </div>

        {/* Recipient & Subject */}
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
              Recipient Email
            </label>
            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-sm font-mono text-indigo-300">
              {email.recipientEmail}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
              Subject
            </label>
            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-sm font-semibold text-slate-200">
              {email.subject}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
              Body Message
            </label>
            <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 text-sm text-slate-300 whitespace-pre-wrap max-h-48 overflow-y-auto leading-relaxed">
              {email.body}
            </div>
          </div>
        </div>

        {/* Failure Error Message Banner */}
        {email.status === 'FAILED' && email.errorMessage && (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider">Failure Error Details</p>
            <p className="text-xs font-mono">{email.errorMessage}</p>
          </div>
        )}

        {/* Ethereal Preview Button */}
        {email.previewUrl && (
          <div className="pt-2">
            <a
              href={email.previewUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold shadow-lg shadow-indigo-600/30 transition-colors"
            >
              <span>Open Ethereal Rendered Preview</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        )}
      </div>
    </Modal>
  );
};
