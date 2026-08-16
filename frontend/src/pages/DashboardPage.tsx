import React, { useState, useEffect, useCallback } from 'react';
import { Header } from '../components/dashboard/Header';
import { StatsOverview } from '../components/dashboard/StatsOverview';
import { NavigationTabs } from '../components/dashboard/NavigationTabs';
import { ScheduledTable } from '../components/dashboard/ScheduledTable';
import { SentTable } from '../components/dashboard/SentTable';
import { ComposeModal } from '../components/dashboard/ComposeModal';
import { EmailDetailModal } from '../components/dashboard/EmailDetailModal';
import { emailService } from '../services/emailService';
import { Email, EmailStats, Pagination } from '../types';
import { useToast } from '../context/ToastContext';
import { RefreshCw } from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const { success, error } = useToast();

  const [activeTab, setActiveTab] = useState<'scheduled' | 'sent'>('scheduled');
  const [stats, setStats] = useState<EmailStats | null>(null);

  // Scheduled table state
  const [scheduledEmails, setScheduledEmails] = useState<Email[]>([]);
  const [scheduledPagination, setScheduledPagination] = useState<Pagination>({
    page: 1,
    limit: 50,
    total: 0,
    totalPages: 1,
  });
  const [scheduledLoading, setScheduledLoading] = useState(false);

  // Sent table state
  const [sentEmails, setSentEmails] = useState<Email[]>([]);
  const [sentPagination, setSentPagination] = useState<Pagination>({
    page: 1,
    limit: 50,
    total: 0,
    totalPages: 1,
  });
  const [sentLoading, setSentLoading] = useState(false);

  // Modals state
  const [composeModalOpen, setComposeModalOpen] = useState(false);
  const [composeLoading, setComposeLoading] = useState(false);
  const [selectedEmail, setSelectedEmail] = useState<Email | null>(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);

  // Data Fetching
  const fetchStats = useCallback(async () => {
    try {
      const statsData = await emailService.getStats();
      setStats(statsData);
    } catch {
      // Background polling failure
    }
  }, []);

  const fetchScheduled = useCallback(async (page: number = 1) => {
    setScheduledLoading(true);
    try {
      const data = await emailService.getScheduled(page);
      setScheduledEmails(data.emails);
      setScheduledPagination(data.pagination);
    } catch (err: any) {
      error(err.message || 'Failed to fetch scheduled emails');
    } finally {
      setScheduledLoading(false);
    }
  }, [error]);

  const fetchSent = useCallback(async (page: number = 1) => {
    setSentLoading(true);
    try {
      const data = await emailService.getSent(page);
      setSentEmails(data.emails);
      setSentPagination(data.pagination);
    } catch (err: any) {
      error(err.message || 'Failed to fetch sent emails');
    } finally {
      setSentLoading(false);
    }
  }, [error]);

  const refreshAll = useCallback(() => {
    fetchStats();
    if (activeTab === 'scheduled') {
      fetchScheduled(scheduledPagination.page);
    } else {
      fetchSent(sentPagination.page);
    }
  }, [activeTab, fetchStats, fetchScheduled, fetchSent, scheduledPagination.page, sentPagination.page]);

  // Initial Load
  useEffect(() => {
    fetchStats();
    fetchScheduled(1);
    fetchSent(1);
  }, [fetchStats, fetchScheduled, fetchSent]);

  // Tab switch
  useEffect(() => {
    if (activeTab === 'scheduled') {
      fetchScheduled(scheduledPagination.page);
    } else {
      fetchSent(sentPagination.page);
    }
  }, [activeTab, fetchScheduled, fetchSent, scheduledPagination.page, sentPagination.page]);

  // Polling every 5 seconds for live status transitions
  useEffect(() => {
    const interval = setInterval(() => {
      fetchStats();
      if (activeTab === 'scheduled') {
        emailService.getScheduled(scheduledPagination.page).then((data) => {
          setScheduledEmails(data.emails);
          setScheduledPagination(data.pagination);
        }).catch(() => {});
      } else {
        emailService.getSent(sentPagination.page).then((data) => {
          setSentEmails(data.emails);
          setSentPagination(data.pagination);
        }).catch(() => {});
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [activeTab, fetchStats, scheduledPagination.page, sentPagination.page]);

  const handleScheduleSubmit = async (scheduleData: {
    subject: string;
    body: string;
    recipients: string[];
    startTime: string;
    delayBetweenEmails: number;
    hourlyLimit: number;
  }) => {
    setComposeLoading(true);
    try {
      const result = await emailService.scheduleEmails(scheduleData);
      success(
        `Scheduled ${result.scheduledCount} email(s) into BullMQ queue.`,
        'Campaign Scheduled'
      );
      setComposeModalOpen(false);
      refreshAll();
    } catch (err: any) {
      throw err;
    } finally {
      setComposeLoading(false);
    }
  };

  const handleViewDetails = (email: Email) => {
    setSelectedEmail(email);
    setDetailModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100 flex flex-col">
      <Header activeSendersCount={stats?.activeSendersCount || 2} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Top Metric Cards */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Campaign Analytics & Queue
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Live Redis & PostgreSQL distributed state
            </p>
          </div>
          <button
            onClick={refreshAll}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-medium text-slate-300 hover:text-white hover:border-slate-700 transition-colors shadow-sm"
            title="Refresh live data"
          >
            <RefreshCw className="w-3.5 h-3.5 text-indigo-400" />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>

        <StatsOverview stats={stats} />

        {/* Navigation & Actions */}
        <NavigationTabs
          activeTab={activeTab}
          onTabChange={setActiveTab}
          scheduledCount={stats?.scheduled || scheduledPagination.total || 0}
          sentCount={stats?.sent || sentPagination.total || 0}
          onComposeClick={() => setComposeModalOpen(true)}
        />

        {/* Main Content Area */}
        <div className="pt-2">
          {activeTab === 'scheduled' ? (
            <ScheduledTable
              emails={scheduledEmails}
              pagination={scheduledPagination}
              loading={scheduledLoading}
              onPageChange={(page) => fetchScheduled(page)}
              onViewDetails={handleViewDetails}
              onComposeClick={() => setComposeModalOpen(true)}
            />
          ) : (
            <SentTable
              emails={sentEmails}
              pagination={sentPagination}
              loading={sentLoading}
              onPageChange={(page) => fetchSent(page)}
              onViewDetails={handleViewDetails}
              onComposeClick={() => setComposeModalOpen(true)}
            />
          )}
        </div>
      </main>

      {/* Compose Campaign Modal */}
      <ComposeModal
        isOpen={composeModalOpen}
        onClose={() => setComposeModalOpen(false)}
        onSchedule={handleScheduleSubmit}
        loading={composeLoading}
      />

      {/* Email Details Modal */}
      <EmailDetailModal
        isOpen={detailModalOpen}
        onClose={() => {
          setDetailModalOpen(false);
          setSelectedEmail(null);
        }}
        email={selectedEmail}
      />
    </div>
  );
};
