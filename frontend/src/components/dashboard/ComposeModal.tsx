import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { Input } from '../common/Input';
import { Textarea } from '../common/Textarea';
import { Button } from '../common/Button';
import { FileUploader } from '../common/FileUploader';
import { Calendar, Clock, Gauge, Send, Sparkles } from 'lucide-react';
import { format } from 'date-fns';

interface ComposeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSchedule: (data: {
    subject: string;
    body: string;
    recipients: string[];
    startTime: string;
    delayBetweenEmails: number;
    hourlyLimit: number;
  }) => Promise<void>;
  loading: boolean;
}

export const ComposeModal: React.FC<ComposeModalProps> = ({
  isOpen,
  onClose,
  onSchedule,
  loading,
}) => {
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [recipients, setRecipients] = useState<string[]>([]);
  
  // Format current local datetime for datetime-local input (YYYY-MM-DDTHH:mm)
  const getInitialStartTime = () => {
    const now = new Date(Date.now() + 60000); // 1 minute in future default
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  const [startTime, setStartTime] = useState(getInitialStartTime());
  const [delaySec, setDelaySec] = useState(2);
  const [hourlyLimit, setHourlyLimit] = useState(200);
  const [error, setError] = useState<string | null>(null);

  const delayPresets = [1, 2, 5, 10];

  const handleInsertTag = (tag: string) => {
    setBody((prev) => `${prev} {{${tag}}}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!subject.trim()) {
      setError('Please enter an email subject');
      return;
    }

    if (!body.trim()) {
      setError('Please enter an email body');
      return;
    }

    if (recipients.length === 0) {
      setError('Please upload or specify at least one recipient email address');
      return;
    }

    const startDate = new Date(startTime);
    if (isNaN(startDate.getTime())) {
      setError('Please enter a valid scheduled start time');
      return;
    }

    try {
      await onSchedule({
        subject,
        body,
        recipients,
        startTime: startDate.toISOString(),
        delayBetweenEmails: delaySec * 1000,
        hourlyLimit,
      });

      // Reset form on success
      setSubject('');
      setBody('');
      setRecipients([]);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to schedule emails');
    }
  };

  // Calculate estimated completion time
  const calculateEstimatedEnd = () => {
    if (recipients.length === 0) return null;
    const start = new Date(startTime).getTime();
    if (isNaN(start)) return null;
    const totalDurationMs = (recipients.length - 1) * delaySec * 1000;
    const end = new Date(start + totalDurationMs);
    return end;
  };

  const estimatedEnd = calculateEstimatedEnd();

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Compose & Schedule Campaign"
      subtitle="Configure recipients, content, and staggered delivery timing"
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm font-medium">
            {error}
          </div>
        )}

        {/* Recipients File Upload */}
        <FileUploader onEmailsParsed={(parsed) => setRecipients(parsed)} />

        {/* Subject */}
        <Input
          label="Email Subject"
          placeholder="e.g. Accelerate your pipeline with ReachInbox"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          required
        />

        {/* Body */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Email Body
            </label>
            <div className="flex items-center space-x-1 text-xs text-slate-400">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              <span>Insert Tag:</span>
              <button
                type="button"
                onClick={() => handleInsertTag('name')}
                className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-indigo-300 font-mono"
              >
                {`{{name}}`}
              </button>
              <button
                type="button"
                onClick={() => handleInsertTag('email')}
                className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-indigo-300 font-mono"
              >
                {`{{email}}`}
              </button>
            </div>
          </div>
          <Textarea
            rows={5}
            placeholder="Write your email template message here..."
            value={body}
            onChange={(e) => setBody(e.target.value)}
            required
          />
        </div>

        {/* Scheduling Settings */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-2xl bg-slate-900/60 border border-slate-800/80">
          {/* Start Time */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-indigo-400" />
              Start Time
            </label>
            <input
              type="datetime-local"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              required
            />
          </div>

          {/* Delay Between Sends */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-indigo-400" />
              Delay Between (s)
            </label>
            <div className="flex items-center space-x-1">
              {delayPresets.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setDelaySec(sec)}
                  className={`flex-1 py-1.5 text-xs font-semibold rounded-lg border transition-all ${
                    delaySec === sec
                      ? 'bg-indigo-600 border-indigo-500 text-white shadow-sm'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>
          </div>

          {/* Hourly Rate Limit */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5 text-indigo-400" />
              Hourly Limit
            </label>
            <input
              type="number"
              min={1}
              max={5000}
              value={hourlyLimit}
              onChange={(e) => setHourlyLimit(Number(e.target.value))}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Live Execution Plan Summary */}
        {recipients.length > 0 && estimatedEnd && (
          <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-xs text-indigo-300 flex items-center justify-between">
            <div className="space-y-0.5">
              <p className="font-semibold text-indigo-200">Execution Estimate</p>
              <p className="text-slate-400">
                Scheduling <span className="text-indigo-300 font-bold">{recipients.length}</span> emails staggered by{' '}
                <span className="text-indigo-300 font-bold">{delaySec}s</span> from{' '}
                {format(new Date(startTime), 'hh:mm a')} to {format(estimatedEnd, 'hh:mm a')}
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-indigo-950 text-indigo-300 border border-indigo-800/60 font-mono font-medium">
              ~{Math.ceil(((recipients.length - 1) * delaySec) / 60)} min(s)
            </span>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-800/80">
          <Button variant="ghost" type="button" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            variant="gradient"
            type="submit"
            loading={loading}
            icon={<Send className="w-4 h-4" />}
            disabled={recipients.length === 0}
          >
            Schedule {recipients.length > 0 ? `${recipients.length} Emails` : 'Campaign'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
