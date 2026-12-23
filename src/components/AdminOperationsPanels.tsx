import { AdminImageUpload } from './AdminImageUpload';
import { FormEvent, Fragment, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  BarChart3,
  Bell,
  Calendar,
  Check,
  CheckCheck,
  CheckCircle2,
  Database,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  Gift,
  Globe,
  Image,
  Mail,
  MapPin,
  MessageSquare,
  Package,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Star,
  Tag,
  Trash2,
  TrendingUp,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  AdminActivityLog,
  AdminNotificationRecord,
  AdminNotificationType,
  BookingOrderStatus,
  BookingPaymentMethod,
  BookingPaymentStatus,
  BookingRecord,
  CustomerSummaryRecord,
  PaymentRecord,
  RevenueReportSummary,
  ScratchAdminOverview,
  SupportChatStatus,
  SupportConversationRecord,
  SupportInquiryRecord,
  SupportInquiryStatus,
} from '../types/offers';
import {
  CustomerReview,
  CustomerReviewSource,
  CustomerReviewStatus,
  ManagedGalleryAsset,
  ManagedSafariPackage,
  SiteSettings,
  SupportMessage,
} from '../types/site';
import { calculatePackagePricing } from '../config/package-data';
import { formatDubaiDateTimeLabel, getDubaiDateIso } from '../lib/dubai-time';
import { CustomSelect } from './CustomSelect';
import { downloadCsvFile, downloadExcelFile } from '../utils/csv-export';
import { WhatsAppIcon } from './WhatsAppIcon';
import { subscribeAdminSupportMessages } from '../services/firebase-service';

export interface AdminBookingStats {
  totalBookings: number;
  pendingBookings: number;
  confirmedBookings: number;
  completedBookings: number;
  cancelledBookings: number;
  grossRevenueAed: number;
  collectedRevenueAed: number;
  totalCouponDiscountsAed: number;
  uniqueCustomers: number;
}

function bookingStatusBadgeClass(status: BookingOrderStatus): string {
  switch (status) {
    case 'confirmed':
      return 'border-[#116B3C]/30 bg-[#116B3C]/10 text-[#116B3C]';
    case 'completed':
      return 'border-[#0369A1]/30 bg-[#0369A1]/10 text-[#0369A1]';
    case 'cancelled':
      return 'border-[#B91C1C]/30 bg-[#FEF2F2] text-[#991B1B]';
    default:
      return 'border-[#B45309]/30 bg-[#FEF3C7] text-[#92400E]';
  }
}

function paymentStatusBadgeClass(status: BookingPaymentStatus): string {
  switch (status) {
    case 'paid':
      return 'border-[#116B3C]/30 bg-[#116B3C]/10 text-[#116B3C]';
    case 'deposit_paid':
      return 'border-[#0369A1]/30 bg-[#0369A1]/10 text-[#0369A1]';
    case 'refunded':
      return 'border-[#B91C1C]/30 bg-[#FEF2F2] text-[#991B1B]';
    default:
      return 'border-[#D2C0A4] bg-[#FAF7F2] text-[#5D554B]';
  }
}

export type AdminConsoleTab =
  | 'dashboard'
  | 'bookings'
  | 'customers'
  | 'packages'
  | 'offers'
  | 'scratch'
  | 'live_chat'
  | 'support'
  | 'reviews'
  | 'gallery'
  | 'notifications'
  | 'reports'
  | 'logs'
  | 'settings';

function notificationTypeStyle(type: AdminNotificationType): string {
  switch (type) {
    case 'booking':
      return 'border-[#116B3C]/30 bg-[#116B3C]/10 text-[#116B3C]';
    case 'support':
      return 'border-[#B8531E]/30 bg-[#B8531E]/10 text-[#943F13]';
    case 'review':
      return 'border-[#B45309]/40 bg-[#FEF3C7] text-[#92400E]';
    case 'coupon':
      return 'border-[#C68B3C]/40 bg-[#FEF3C7] text-[#92400E]';
    default:
      return 'border-[#D2C0A4] bg-[#FAF7F2] text-[#5D554B]';
  }
}

export function AdminDashboardOverviewPanel({
  stats,
  bookings,
  supportInquiries,
  supportConversationsCount = 0,
  scratchOverview,
  revenueReport,
  notifications = [],
  pendingReviewsCount = 0,
  activeOffersCount,
  onNavigateTab,
}: {
  stats: AdminBookingStats | null;
  bookings: BookingRecord[];
  supportInquiries: SupportInquiryRecord[];
  supportConversationsCount?: number;
  scratchOverview: ScratchAdminOverview | null;
  revenueReport?: RevenueReportSummary | null;
  notifications?: AdminNotificationRecord[];
  pendingReviewsCount?: number;
  activeOffersCount: number;
  onNavigateTab: (tab: AdminConsoleTab) => void;
}) {
  const newSupportCount = supportInquiries.filter((i) => i.status === 'new').length;
  const unreadAlertsCount = notifications.filter((n) => !n.isRead).length;
  const recentAlerts = notifications.slice(0, 5);
  const recentBookings = bookings.slice(0, 6);

  const dubaiToday = useMemo(() => getDubaiDateIso(new Date()), []);
  const todaysBookings = useMemo(
    () => bookings.filter((b) => getDubaiDateIso(new Date(b.createdAt)) === dubaiToday),
    [bookings, dubaiToday]
  );
  const todaysRevenueAed = useMemo(
    () =>
      todaysBookings
        .filter((b) => b.bookingStatus !== 'cancelled')
        .reduce((sum, b) => sum + (Number(b.finalAmountAed) || 0), 0),
    [todaysBookings]
  );

  // Build real 14-day revenue & booking trend strictly from actual records
  const chartSeries = useMemo(() => {
    if (revenueReport?.dailyTrend && revenueReport.dailyTrend.length > 0) {
      return revenueReport.dailyTrend.slice(0, 14).reverse();
    }
    const map = new Map<string, { date: string; bookingsCount: number; revenueAed: number }>();
    for (const b of bookings) {
      if (b.bookingStatus === 'cancelled') continue;
      const d = getDubaiDateIso(new Date(b.createdAt));
      const cur = map.get(d) || { date: d, bookingsCount: 0, revenueAed: 0 };
      cur.bookingsCount += 1;
      cur.revenueAed += Number(b.finalAmountAed) || 0;
      map.set(d, cur);
    }
    return [...map.values()].sort((a, b) => a.date.localeCompare(b.date)).slice(-14);
  }, [bookings, revenueReport]);

  const maxChartRev = useMemo(
    () => Math.max(1, ...chartSeries.map((c) => c.revenueAed)),
    [chartSeries]
  );

  const statusBreakdown = useMemo(() => {
    const total = Math.max(1, bookings.length);
    const items = [
      { label: 'Pending', count: stats?.pendingBookings ?? 0, color: '#D97706' },
      { label: 'Confirmed', count: stats?.confirmedBookings ?? 0, color: '#116B3C' },
      { label: 'Completed', count: stats?.completedBookings ?? 0, color: '#0369A1' },
      { label: 'Cancelled', count: stats?.cancelledBookings ?? 0, color: '#B91C1C' },
    ];
    return items.map((item) => ({
      ...item,
      pct: bookings.length > 0 ? Math.round((item.count / total) * 100) : 0,
    }));
  }, [bookings.length, stats]);

  return (
    <div className="space-y-6">
      {/* Operational Revenue & Funnel KPIs (Strictly Real Data) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <div className="rounded-xl border border-[#D2C0A4] bg-white p-5">
          <p className="text-xs font-medium text-[#5D554B]">Today&apos;s Bookings (Dubai)</p>
          <p className="mt-1.5 text-2xl font-semibold text-[#141210] tabular-nums">
            {todaysBookings.length}
          </p>
          <p className="mt-1 text-[11px] text-[#116B3C] tabular-nums">
            Today&apos;s Value: AED {todaysRevenueAed.toLocaleString('en-US')}
          </p>
        </div>

        <div className="rounded-xl border border-[#D2C0A4] bg-white p-5">
          <p className="text-xs font-medium text-[#5D554B]">Total Bookings</p>
          <p className="mt-1.5 text-2xl font-semibold text-[#141210] tabular-nums">
            {stats?.totalBookings ?? 0}
          </p>
          <p className="mt-1 text-[11px] text-[#5D554B] tabular-nums">
            Pending: <strong className="text-[#B45309]">{stats?.pendingBookings ?? 0}</strong> ·
            Confirmed: <strong className="text-[#116B3C]">{stats?.confirmedBookings ?? 0}</strong>
          </p>
        </div>

        <div className="rounded-xl border border-[#D2C0A4] bg-white p-5">
          <p className="text-xs font-medium text-[#5D554B]">Received Revenue</p>
          <p className="mt-1.5 text-2xl font-semibold text-[#116B3C] tabular-nums">
            AED {(stats?.collectedRevenueAed ?? 0).toLocaleString('en-US')}
          </p>
          <p className="mt-1 text-[11px] text-[#5D554B] tabular-nums">
            Gross Active: AED {(stats?.grossRevenueAed ?? 0).toLocaleString('en-US')}
          </p>
        </div>

        <div className="rounded-xl border border-[#D2C0A4] bg-white p-5">
          <p className="text-xs font-medium text-[#5D554B]">Offers &amp; Scratch Claims</p>
          <p className="mt-1.5 text-2xl font-semibold text-[#141210] tabular-nums">
            {scratchOverview?.claimsCountToday ?? 0} today
          </p>
          <p className="mt-1 text-[11px] text-[#5D554B] tabular-nums">
            Live Offers: {activeOffersCount} · Savings: AED{' '}
            {(stats?.totalCouponDiscountsAed ?? 0).toLocaleString('en-US')}
          </p>
        </div>

        <div className="rounded-xl border border-[#D2C0A4] bg-white p-5">
          <p className="text-xs font-medium text-[#5D554B]">Support, Reviews &amp; Alerts</p>
          <p className="mt-1.5 text-2xl font-semibold text-[#141210] tabular-nums">
            {newSupportCount + supportConversationsCount} threads
          </p>
          <p className="mt-1 text-[11px] font-semibold text-[#B8531E] tabular-nums">
            {pendingReviewsCount} pending reviews · {unreadAlertsCount} unread alerts
          </p>
        </div>
      </div>

      {/* Live Analytics Charts (Rendered Directly from Recorded Data) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-xl border border-[#D2C0A4] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#141210]">
                Bookings &amp; Revenue Trend
              </h2>
              <p className="text-[11px] text-[#5D554B]">
                Live daily totals from actual recorded reservations (cancelled excluded)
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('reports')}
              className="text-xs font-semibold text-[#B8531E] hover:underline cursor-pointer"
            >
              Full Revenue Ledger
            </button>
          </div>

          {chartSeries.length === 0 ? (
            <div className="flex h-44 items-center justify-center rounded-lg border border-dashed border-[#D2C0A4] bg-[#FAF7F2] text-xs text-[#5D554B]">
              No bookings recorded yet. Real daily revenue bars appear automatically as orders arrive.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <svg
                viewBox="0 0 640 200"
                className="w-full min-w-[460px] h-48"
                role="img"
                aria-label="Daily Safari booking revenue bar chart"
              >
                {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                  const y = 165 - ratio * 135;
                  return (
                    <line
                      key={ratio}
                      x1="40"
                      y1={y}
                      x2="625"
                      y2={y}
                      stroke="#E5DAC8"
                      strokeDasharray={ratio === 0 ? undefined : '3 3'}
                    />
                  );
                })}
                {chartSeries.map((point, idx) => {
                  const slotWidth = 580 / Math.max(1, chartSeries.length);
                  const barWidth = Math.min(34, Math.max(12, slotWidth * 0.6));
                  const x = 44 + idx * slotWidth + (slotWidth - barWidth) / 2;
                  const barHeight = Math.max(4, (point.revenueAed / maxChartRev) * 130);
                  const y = 165 - barHeight;
                  return (
                    <g key={point.date}>
                      <rect
                        x={x}
                        y={y}
                        width={barWidth}
                        height={barHeight}
                        rx="4"
                        fill="#B8531E"
                      />
                      <text
                        x={x + barWidth / 2}
                        y={y - 5}
                        textAnchor="middle"
                        fontSize="10"
                        fill="#141210"
                        fontWeight="600"
                      >
                        {point.revenueAed >= 1000
                          ? `${(point.revenueAed / 1000).toFixed(1)}k`
                          : point.revenueAed}
                      </text>
                      <text
                        x={x + barWidth / 2}
                        y="184"
                        textAnchor="middle"
                        fontSize="10"
                        fill="#5D554B"
                      >
                        {point.date.slice(5)}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 rounded-xl border border-[#D2C0A4] bg-white p-5 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#141210]">
            Order Fulfillment Mix
          </h2>
          {bookings.length === 0 ? (
            <p className="py-12 text-center text-xs text-[#5D554B]">
              No booking statuses recorded yet.
            </p>
          ) : (
            <div className="space-y-3 text-xs tabular-nums">
              {statusBreakdown.map((row) => (
                <div key={row.label}>
                  <div className="flex justify-between mb-1">
                    <span className="font-semibold text-[#141210]">{row.label}</span>
                    <span className="text-[#5D554B]">
                      {row.count} ({row.pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F2ECE1]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${row.pct}%`, backgroundColor: row.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Action Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigateTab('bookings')}
          className="rounded-xl border border-[#D2C0A4] bg-white p-4 text-start transition-colors hover:border-[#B8531E] cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#B8531E]">
              Bookings Queue
            </span>
            <Calendar className="h-4 w-4 text-[#B8531E]" aria-hidden="true" />
          </div>
          <p className="mt-1.5 text-sm font-semibold text-[#141210]">
            Manage {stats?.pendingBookings ?? 0} Pending Bookings
          </p>
          <p className="mt-0.5 text-xs text-[#5D554B]">
            Confirm pickups, update payments, and export manifests.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('packages')}
          className="rounded-xl border border-[#D2C0A4] bg-white p-4 text-start transition-colors hover:border-[#B8531E] cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#B8531E]">
              Packages &amp; Rates
            </span>
            <Package className="h-4 w-4 text-[#B8531E]" aria-hidden="true" />
          </div>
          <p className="mt-1.5 text-sm font-semibold text-[#141210]">
            Update Live Safari Pricing
          </p>
          <p className="mt-0.5 text-xs text-[#5D554B]">
            Adjust base AED rates, sale tags, and availability live.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('reports')}
          className="rounded-xl border border-[#D2C0A4] bg-white p-4 text-start transition-colors hover:border-[#B8531E] cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#B8531E]">
              Revenue Reports
            </span>
            <TrendingUp className="h-4 w-4 text-[#116B3C]" aria-hidden="true" />
          </div>
          <p className="mt-1.5 text-sm font-semibold text-[#141210]">
            Channel &amp; Package ROI
          </p>
          <p className="mt-0.5 text-xs text-[#5D554B]">
            Inspect paid vs pickup collection, WhatsApp mix, and CSVs.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('settings')}
          className="rounded-xl border border-[#D2C0A4] bg-white p-4 text-start transition-colors hover:border-[#B8531E] cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#B8531E]">
              Website Settings
            </span>
            <Settings className="h-4 w-4 text-[#141210]" aria-hidden="true" />
          </div>
          <p className="mt-1.5 text-sm font-semibold text-[#141210]">
            Brand, WhatsApp &amp; Banner
          </p>
          <p className="mt-0.5 text-xs text-[#5D554B]">
            Configure announcement bar, contact channels, and hero text.
          </p>
        </button>
      </div>

      {/* Recent Alerts Feed */}
      <div className="rounded-xl border border-[#D2C0A4] bg-white shadow-xs overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#E5DAC8] px-5 py-4">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-[#B8531E]" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-[#141210]">
              Recent Operational Alerts
            </h2>
            {unreadAlertsCount > 0 && (
              <span className="rounded border border-[#B8531E]/30 bg-[#B8531E]/10 px-2 py-0.5 text-[11px] font-semibold text-[#B8531E] tabular-nums">
                {unreadAlertsCount} unread
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('notifications')}
            className="text-xs font-semibold text-[#B8531E] hover:underline cursor-pointer"
          >
            Open Notifications Center
          </button>
        </div>

        {recentAlerts.length === 0 ? (
          <div className="p-6 text-center text-xs text-[#5D554B]">
            No alerts yet. New bookings, support messages, and scratch coupon redemptions generate instant alerts here.
          </div>
        ) : (
          <div className="divide-y divide-[#E5DAC8]">
            {recentAlerts.map((alert) => (
              <div
                key={alert.id}
                className={`flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between ${
                  alert.isRead ? 'bg-white' : 'bg-[#FAF7F2]/80'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase ${notificationTypeStyle(
                        alert.type
                      )}`}
                    >
                      {alert.type}
                    </span>
                    <p className="text-xs font-semibold text-[#141210]">{alert.title}</p>
                    {!alert.isRead && (
                      <span className="h-2 w-2 rounded-full bg-[#B8531E]" aria-label="Unread alert" />
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-[#5D554B] truncate">{alert.message}</p>
                </div>
                <span className="shrink-0 text-[11px] text-[#5D554B] tabular-nums">
                  {alert.createdAt.slice(0, 16).replace('T', ' ')}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Latest Bookings Preview */}
      <div className="rounded-xl border border-[#D2C0A4] bg-white shadow-xs overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#E5DAC8] px-5 py-4">
          <h2 className="font-display text-xl font-semibold text-[#141210]">
            Recent Safari Bookings
          </h2>
          <button
            type="button"
            onClick={() => onNavigateTab('bookings')}
            className="text-xs font-semibold text-[#B8531E] hover:underline cursor-pointer"
          >
            View All Orders
          </button>
        </div>

        {recentBookings.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#5D554B]">
            No bookings recorded yet. Submitted bookings from the storefront appear here in real time.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs tabular-nums">
              <thead className="border-b border-[#E5DAC8] bg-[#FAF7F2] text-[11px] font-semibold uppercase tracking-wider text-[#5D554B]">
                <tr>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Guest</th>
                  <th className="px-4 py-3">Package</th>
                  <th className="px-4 py-3">Tour Date</th>
                  <th className="px-4 py-3">Final Total</th>
                  <th className="px-4 py-3">Order Status</th>
                  <th className="px-4 py-3">Payment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DAC8]">
                {recentBookings.map((b) => (
                  <tr key={b.id} className="hover:bg-[#FAF7F2]/60">
                    <td className="px-4 py-3 font-mono font-semibold text-[#141210]">
                      {b.bookingReference}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#141210]">{b.customerName}</p>
                      <p className="text-[11px] text-[#5D554B]">{b.customerPhone}</p>
                    </td>
                    <td className="px-4 py-3 max-w-[220px] truncate">{b.packageName}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{b.travelDate}</td>
                    <td className="px-4 py-3 font-semibold text-[#116B3C]">
                      AED {b.finalAmountAed.toLocaleString('en-US')}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded border px-2 py-0.5 text-[10px] font-semibold uppercase ${bookingStatusBadgeClass(
                          b.bookingStatus
                        )}`}
                      >
                        {b.bookingStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded border px-2 py-0.5 text-[10px] font-semibold uppercase ${paymentStatusBadgeClass(
                          b.paymentStatus
                        )}`}
                      >
                        {b.paymentStatus.replace('_', ' ')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function AdminBookingsOrdersPanel({
  bookings,
  onUpdateBooking,
}: {
  bookings: BookingRecord[];
  onUpdateBooking: (
    id: string,
    patch: {
      bookingStatus?: BookingOrderStatus;
      paymentStatus?: BookingPaymentStatus;
      paymentMethod?: BookingPaymentMethod;
      adminNotes?: string;
    }
  ) => Promise<void>;
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | BookingOrderStatus>('all');
  const [paymentFilter, setPaymentFilter] = useState<'all' | BookingPaymentStatus>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<BookingRecord | null>(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== 'all' && b.bookingStatus !== statusFilter) return false;
      if (paymentFilter !== 'all' && b.paymentStatus !== paymentFilter) return false;
      if (fromDate && b.travelDate < fromDate) return false;
      if (toDate && b.travelDate > toDate) return false;
      if (!q) return true;
      return (
        b.bookingReference.toLowerCase().includes(q) ||
        b.customerName.toLowerCase().includes(q) ||
        b.customerPhone.toLowerCase().includes(q) ||
        b.pickupLocation.toLowerCase().includes(q) ||
        b.packageName.toLowerCase().includes(q) ||
        (b.couponCode || '').toLowerCase().includes(q)
      );
    });
  }, [bookings, search, statusFilter, paymentFilter, fromDate, toDate]);

  const exportHeaders = [
    'Booking Reference',
    'Channel',
    'Created At',
    'Customer Name',
    'Phone / WhatsApp',
    'Email',
    'Package',
    'Travel Date',
    'Slot',
    'Paying Guests',
    'Children 1-5 (Free)',
    'Private Vehicle',
    'Pickup Location',
    'Original AED',
    'Package Discount AED',
    'Coupon Discount AED',
    'Coupon Code',
    'Final Total AED',
    'Order Status',
    'Payment Status',
    'Payment Method',
    'Admin Notes',
  ];

  const exportRows = () =>
    filtered.map((b) => [
      b.bookingReference,
      b.bookingChannel === 'whatsapp_inquiry' ? 'WhatsApp Inquiry' : 'Direct Request',
      b.createdAt,
      b.customerName,
      b.customerPhone,
      b.customerEmail,
      b.packageName,
      b.travelDate,
      b.preferredTime,
      b.adults + (b.olderChildren || 0),
      b.smallChildren,
      b.privateVehicle ? 'Yes' : 'No',
      b.pickupLocation,
      b.originalAmountAed,
      b.packageDiscountAed,
      b.promoDiscountAed,
      b.couponCode || '',
      b.finalAmountAed,
      b.bookingStatus,
      b.paymentStatus,
      b.paymentMethod,
      b.adminNotes,
    ]);

  const handleExportCsv = () => {
    downloadCsvFile(
      `dubai-safari-bookings-${new Date().toISOString().slice(0, 10)}.csv`,
      exportHeaders,
      exportRows()
    );
  };

  const handleExportExcel = () => {
    downloadExcelFile(
      `dubai-safari-bookings-${new Date().toISOString().slice(0, 10)}.xlsx`,
      'Bookings',
      exportHeaders,
      exportRows()
    );
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-[#D2C0A4] bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#141210]">
              Bookings &amp; Orders Management
            </h2>
            <p className="text-xs text-[#5D554B] tabular-nums">
              Showing {filtered.length} of {bookings.length} recorded reservations
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3.5 py-2 text-xs font-semibold text-[#141210] hover:bg-[#F2ECE1] transition-colors cursor-pointer min-h-[38px]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#116B3C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0C502C] transition-colors cursor-pointer min-h-[38px]"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export Excel (.xlsx)</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search
              className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5D554B]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ref, guest, phone, hotel, coupon..."
              className="w-full rounded-xl border border-[#D2C0A4] bg-[#FAF7F2] ps-8 pe-3 py-2 text-xs text-[#141210] min-h-[40px]"
            />
          </div>

          <CustomSelect
            size="sm"
            label="Order Status Filter"
            value={statusFilter}
            onChange={(v) => setStatusFilter(v as 'all' | BookingOrderStatus)}
            options={[
              { value: 'all', label: 'All Order Statuses' },
              { value: 'pending', label: 'Pending' },
              { value: 'confirmed', label: 'Confirmed' },
              { value: 'completed', label: 'Completed' },
              { value: 'cancelled', label: 'Cancelled' },
            ]}
          />

          <CustomSelect
            size="sm"
            label="Payment Status Filter"
            value={paymentFilter}
            onChange={(v) => setPaymentFilter(v as 'all' | BookingPaymentStatus)}
            options={[
              { value: 'all', label: 'All Payment Statuses' },
              { value: 'unpaid', label: 'Unpaid' },
              { value: 'deposit_paid', label: 'Deposit Paid' },
              { value: 'paid', label: 'Paid' },
              { value: 'refunded', label: 'Refunded' },
            ]}
          />

          <div className="flex items-center gap-1.5">
            <input
              type="date"
              aria-label="Tour date from"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full rounded-xl border border-[#D2C0A4] bg-[#FAF7F2] px-2.5 py-1.5 text-xs text-[#141210] min-h-[38px]"
            />
            <input
              type="date"
              aria-label="Tour date to"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full rounded-xl border border-[#D2C0A4] bg-[#FAF7F2] px-2.5 py-1.5 text-xs text-[#141210] min-h-[38px]"
            />
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-[#D2C0A4] bg-white shadow-xs overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-[#5D554B]">
            No bookings match your current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs tabular-nums">
              <thead className="border-b border-[#E5DAC8] bg-[#FAF7F2] text-[11px] font-semibold uppercase tracking-wider text-[#5D554B]">
                <tr>
                  <th className="px-4 py-3">Booking</th>
                  <th className="px-4 py-3">Customer &amp; Pickup</th>
                  <th className="px-4 py-3">Tour &amp; Guests</th>
                  <th className="px-4 py-3">Fare Breakdown</th>
                  <th className="px-4 py-3 min-w-[140px]">Order Status</th>
                  <th className="px-4 py-3 min-w-[145px]">Payment</th>
                  <th className="px-4 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DAC8]">
                {filtered.map((b) => (
                  <tr key={b.id} className="hover:bg-[#FAF7F2]/60 align-top">
                    <td className="px-4 py-3.5">
                      <span className="block font-mono font-bold text-[#141210]">
                        {b.bookingReference}
                      </span>
                      <span className="mt-0.5 block text-[11px] text-[#5D554B]">
                        {b.createdAt.slice(0, 10)}
                      </span>
                      <span
                        className={`mt-1 inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                          b.bookingChannel === 'whatsapp_inquiry'
                            ? 'border-[#116B3C]/35 bg-[#116B3C]/10 text-[#116B3C]'
                            : 'border-[#B8531E]/35 bg-[#B8531E]/10 text-[#943F13]'
                        }`}
                      >
                        {b.bookingChannel === 'whatsapp_inquiry' ? 'WhatsApp Inquiry' : 'Direct Request'}
                      </span>
                      {b.couponCode && (
                        <span className="mt-1 inline-block rounded border border-[#C68B3C]/60 bg-[#FAF7F2] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#943F13]">
                          {b.couponCode}
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3.5 max-w-[240px]">
                      <p className="font-semibold text-[#141210]">{b.customerName}</p>
                      <p className="text-[11px] text-[#5D554B]">{b.customerPhone}</p>
                      {b.customerEmail && (
                        <p className="text-[11px] text-[#5D554B] truncate">{b.customerEmail}</p>
                      )}
                      <p className="mt-1 flex items-start gap-1 text-[11px] text-[#221E1A]">
                        <MapPin className="h-3 w-3 shrink-0 mt-0.5 text-[#B8531E]" aria-hidden="true" />
                        <span>{b.pickupLocation}</span>
                      </p>
                    </td>

                    <td className="px-4 py-3.5 max-w-[220px]">
                      <p className="font-semibold text-[#141210]">{b.packageName}</p>
                      <p className="text-[11px] text-[#5D554B]">
                        {b.travelDate} · {b.preferredTime}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#221E1A]">
                        {b.adults + (b.olderChildren || 0)} Guests
                        {b.smallChildren > 0 ? `, ${b.smallChildren} Free (1–5)` : ''}
                        {b.privateVehicle ? ' · Private 4x4' : ''}
                      </p>
                    </td>

                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="block text-[11px] text-[#5D554B]">
                        Orig: AED {b.originalAmountAed.toLocaleString('en-US')}
                      </span>
                      {b.promoDiscountAed > 0 && (
                        <span className="block text-[11px] font-semibold text-[#B8531E]">
                          Coupon: -AED {b.promoDiscountAed.toLocaleString('en-US')}
                        </span>
                      )}
                      <span className="mt-0.5 block text-sm font-semibold text-[#116B3C]">
                        AED {b.finalAmountAed.toLocaleString('en-US')}
                      </span>
                    </td>

                    <td className="px-4 py-3.5">
                      <CustomSelect
                        size="sm"
                        ariaLabel={`Order status for ${b.bookingReference}`}
                        disabled={savingId === b.id}
                        value={b.bookingStatus}
                        onChange={async (val) => {
                          setSavingId(b.id);
                          try {
                            await onUpdateBooking(b.id, {
                              bookingStatus: val as BookingOrderStatus,
                            });
                          } finally {
                            setSavingId(null);
                          }
                        }}
                        options={[
                          { value: 'pending', label: 'Pending' },
                          { value: 'confirmed', label: 'Confirmed' },
                          { value: 'completed', label: 'Completed' },
                          { value: 'cancelled', label: 'Cancelled' },
                        ]}
                      />
                    </td>

                    <td className="px-4 py-3.5">
                      <CustomSelect
                        size="sm"
                        ariaLabel={`Payment status for ${b.bookingReference}`}
                        disabled={savingId === b.id}
                        value={b.paymentStatus}
                        onChange={async (val) => {
                          setSavingId(b.id);
                          try {
                            await onUpdateBooking(b.id, {
                              paymentStatus: val as BookingPaymentStatus,
                            });
                          } finally {
                            setSavingId(null);
                          }
                        }}
                        options={[
                          { value: 'unpaid', label: 'Unpaid' },
                          { value: 'deposit_paid', label: 'Deposit Paid' },
                          { value: 'paid', label: 'Paid' },
                          { value: 'refunded', label: 'Refunded' },
                        ]}
                      />
                    </td>

                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedOrder(b);
                          setNotesDraft(b.adminNotes || '');
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-2.5 py-1.5 text-xs font-semibold text-[#141210] hover:bg-[#F2ECE1] cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Inspect</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Order ${selectedOrder.bookingReference}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#141210]/70 p-4 overflow-y-auto"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-2xl border border-[#D2C0A4] bg-white p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-start justify-between border-b border-[#E5DAC8] pb-4">
              <div>
                <p className="font-mono text-xs font-bold text-[#B8531E]">
                  {selectedOrder.bookingReference}
                </p>
                <h3 className="font-display text-2xl font-semibold text-[#141210]">
                  {selectedOrder.customerName}
                </h3>
                <p className="text-xs text-[#5D554B] tabular-nums">
                  {selectedOrder.customerPhone}
                  {selectedOrder.customerEmail ? ` · ${selectedOrder.customerEmail}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="rounded-lg border border-[#D2C0A4] p-1.5 text-[#5D554B] hover:text-[#141210] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
              <div className="rounded-xl border border-[#E5DAC8] bg-[#FAF7F2] p-3.5 space-y-1">
                <p className="font-semibold uppercase tracking-wider text-[#5D554B]">
                  Safari Details
                </p>
                <p className="font-semibold text-[#141210]">{selectedOrder.packageName}</p>
                <p className="tabular-nums">
                  Date: {selectedOrder.travelDate} ({selectedOrder.preferredTime})
                </p>
                <p className="tabular-nums">
                  Channel:{' '}
                  <strong>
                    {selectedOrder.bookingChannel === 'whatsapp_inquiry'
                      ? 'WhatsApp Inquiry'
                      : 'Direct Booking Request'}
                  </strong>
                </p>
                <p className="tabular-nums">
                  Guests: {selectedOrder.adults + (selectedOrder.olderChildren || 0)} Paying Guests ·{' '}
                  {selectedOrder.smallChildren} Free Children (1–5 yrs)
                </p>
                <p className="tabular-nums">
                  Vehicles: {selectedOrder.vehiclesCount}{' '}
                  {selectedOrder.privateVehicle ? '(Private 4x4)' : '(Shared/Standard)'}
                </p>
              </div>

              <div className="rounded-xl border border-[#E5DAC8] bg-[#FAF7F2] p-3.5 space-y-1">
                <p className="font-semibold uppercase tracking-wider text-[#5D554B]">
                  Pickup &amp; Requests
                </p>
                <p className="font-semibold text-[#141210]">{selectedOrder.pickupLocation}</p>
                {selectedOrder.pickupDetails && <p>{selectedOrder.pickupDetails}</p>}
                {selectedOrder.specialRequests && (
                  <p className="italic text-[#5D554B]">“{selectedOrder.specialRequests}”</p>
                )}
                {selectedOrder.selectedAddOns.length > 0 && (
                  <p className="pt-1 font-medium text-[#B8531E]">
                    Add-ons:{' '}
                    {selectedOrder.selectedAddOns
                      .map((a) => `${a.name} (+AED ${a.priceAed})`)
                      .join(', ')}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#5D554B] mb-1">
                  Payment Method
                </label>
                <CustomSelect
                  size="sm"
                  value={selectedOrder.paymentMethod}
                  onChange={async (val) => {
                    await onUpdateBooking(selectedOrder.id, {
                      paymentMethod: val as BookingPaymentMethod,
                    });
                    setSelectedOrder((prev) =>
                      prev ? { ...prev, paymentMethod: val as BookingPaymentMethod } : prev
                    );
                  }}
                  options={[
                    { value: 'pay_on_pickup', label: 'Pay on Pickup' },
                    { value: 'cash', label: 'Cash (AED)' },
                    { value: 'card', label: 'Card / POS Link' },
                    { value: 'bank_transfer', label: 'Bank Transfer' },
                  ]}
                />
              </div>

              <div className="rounded-xl border border-[#E5DAC8] bg-[#FAF7F2] p-3 text-xs tabular-nums">
                <div className="flex justify-between">
                  <span className="text-[#5D554B]">Original Amount</span>
                  <span>AED {selectedOrder.originalAmountAed.toLocaleString('en-US')}</span>
                </div>
                <div className="flex justify-between text-[#B8531E]">
                  <span>Package + Coupon Savings</span>
                  <span>
                    -AED{' '}
                    {(
                      selectedOrder.packageDiscountAed + selectedOrder.promoDiscountAed
                    ).toLocaleString('en-US')}
                  </span>
                </div>
                <div className="mt-1 flex justify-between border-t border-[#E5DAC8] pt-1 font-bold text-[#116B3C]">
                  <span>Final Payable Total</span>
                  <span>AED {selectedOrder.finalAmountAed.toLocaleString('en-US')}</span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5D554B]">
                Internal Dispatch / Driver Notes
              </label>
              <textarea
                rows={2}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                placeholder="Assign driver name, pickup vehicle number, or VIP request notes..."
                className="mt-1.5 w-full rounded-xl border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-xs text-[#141210]"
              />
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-[#E5DAC8] pt-4">
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="rounded-lg border border-[#D2C0A4] px-4 py-2 text-xs font-semibold text-[#141210] cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onUpdateBooking(selectedOrder.id, { adminNotes: notesDraft });
                  setSelectedOrder(null);
                }}
                className="rounded-lg bg-[#B8531E] px-5 py-2 text-xs font-semibold text-white hover:bg-[#943F13] cursor-pointer"
              >
                Save Notes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminCustomersCrmPanel({
  customers,
  bookings = [],
}: {
  customers: CustomerSummaryRecord[];
  bookings?: BookingRecord[];
}) {
  const [search, setSearch] = useState('');
  const [expandedKey, setExpandedKey] = useState<string | null>(null);

  const bookingsByRef = useMemo(() => {
    const map = new Map<string, BookingRecord>();
    for (const b of bookings) {
      map.set(b.bookingReference, b);
    }
    return map;
  }, [bookings]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.customerName.toLowerCase().includes(q) ||
        c.customerPhone.toLowerCase().includes(q) ||
        c.customerEmail.toLowerCase().includes(q) ||
        c.bookingReferences.some((r) => r.toLowerCase().includes(q))
    );
  }, [customers, search]);

  return (
    <div className="rounded-xl border border-[#D2C0A4] bg-white shadow-xs overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-[#E5DAC8] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#141210] flex items-center gap-2">
            <Users className="h-5 w-5 text-[#B8531E]" aria-hidden="true" />
            <span>Customers &amp; Booking History</span>
          </h2>
          <p className="text-xs text-[#5D554B] tabular-nums">
            {customers.length} unique guest profiles linked to Safari orders
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5D554B]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search guest, phone, ref..."
              className="w-full rounded-xl border border-[#D2C0A4] bg-[#FAF7F2] ps-8 pe-3 py-1.5 text-xs text-[#141210] min-h-[38px]"
            />
          </div>
          <button
            type="button"
            onClick={() =>
              downloadCsvFile(
                `dubai-safari-customers-${new Date().toISOString().slice(0, 10)}.csv`,
                [
                  'Customer Name',
                  'Phone / WhatsApp',
                  'Email',
                  'Total Bookings',
                  'Confirmed Bookings',
                  'Total Spent AED',
                  'Total Saved AED',
                  'Last Tour Date',
                  'Booking References',
                ],
                filtered.map((c) => [
                  c.customerName,
                  c.customerPhone,
                  c.customerEmail,
                  c.bookingsCount,
                  c.confirmedBookingsCount,
                  c.totalSpentAed,
                  c.totalSavedAed,
                  c.lastTourDate,
                  c.bookingReferences.join(' | '),
                ])
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3.5 py-2 text-xs font-semibold text-[#141210] hover:bg-[#F2ECE1] cursor-pointer min-h-[38px]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={() =>
              downloadExcelFile(
                `dubai-safari-customers-${new Date().toISOString().slice(0, 10)}.xlsx`,
                'Customers',
                [
                  'Customer Name',
                  'Phone / WhatsApp',
                  'Email',
                  'Total Bookings',
                  'Confirmed Bookings',
                  'Total Spent AED',
                  'Total Saved AED',
                  'Last Tour Date',
                  'Booking References',
                ],
                filtered.map((c) => [
                  c.customerName,
                  c.customerPhone,
                  c.customerEmail,
                  c.bookingsCount,
                  c.confirmedBookingsCount,
                  c.totalSpentAed,
                  c.totalSavedAed,
                  c.lastTourDate,
                  c.bookingReferences.join(' | '),
                ])
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#116B3C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0C502C] cursor-pointer min-h-[38px]"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export Excel (.xlsx)</span>
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-10 text-center text-xs text-[#5D554B]">
          No customer records found yet.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="border-b border-[#E5DAC8] bg-[#FAF7F2] text-[11px] font-semibold uppercase tracking-wider text-[#5D554B]">
              <tr>
                <th className="px-4 py-3">Guest Name</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Bookings</th>
                <th className="px-4 py-3">Total Spent</th>
                <th className="px-4 py-3">Total Saved</th>
                <th className="px-4 py-3">Last Tour Date</th>
                <th className="px-4 py-3">Booking Refs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DAC8]">
              {filtered.map((c) => {
                const isOpen = expandedKey === c.key;
                const linkedBookings = c.bookingReferences
                  .map((ref) => bookingsByRef.get(ref))
                  .filter((b): b is BookingRecord => Boolean(b))
                  .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
                return (
                  <Fragment key={c.key}>
                    <tr
                      onClick={() => setExpandedKey(isOpen ? null : c.key)}
                      className="hover:bg-[#FAF7F2]/60 cursor-pointer"
                    >
                      <td className="px-4 py-3 font-semibold text-[#141210]">{c.customerName}</td>
                      <td className="px-4 py-3">
                        <span className="flex items-center gap-1">
                          <Phone className="h-3 w-3 text-[#B8531E]" aria-hidden="true" />
                          <span>{c.customerPhone}</span>
                        </span>
                        {c.customerEmail && (
                          <span className="flex items-center gap-1 text-[11px] text-[#5D554B]">
                            <Mail className="h-3 w-3" aria-hidden="true" />
                            <span>{c.customerEmail}</span>
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-semibold">
                        {c.bookingsCount} ({c.confirmedBookingsCount} confirmed)
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#116B3C]">
                        AED {c.totalSpentAed.toLocaleString('en-US')}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#B8531E]">
                        AED {c.totalSavedAed.toLocaleString('en-US')}
                      </td>
                      <td className="px-4 py-3">{c.lastTourDate}</td>
                      <td className="px-4 py-3 font-mono text-[11px] text-[#5D554B]">
                        {c.bookingReferences.slice(0, 3).join(', ')}
                        {c.bookingReferences.length > 3 ? ` +${c.bookingReferences.length - 3}` : ''}
                      </td>
                    </tr>
                    {isOpen && linkedBookings.length > 0 && (
                      <tr className="bg-[#FAF7F2]/80">
                        <td colSpan={7} className="px-4 py-3">
                          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#5D554B]">
                            Booking History ({linkedBookings.length})
                          </p>
                          <div className="overflow-x-auto rounded-lg border border-[#E5DAC8] bg-white">
                            <table className="w-full text-left text-[11px] tabular-nums">
                              <thead className="border-b border-[#E5DAC8] bg-[#FAF7F2] text-[#5D554B]">
                                <tr>
                                  <th className="px-3 py-2">Ref</th>
                                  <th className="px-3 py-2">Package</th>
                                  <th className="px-3 py-2">Tour Date</th>
                                  <th className="px-3 py-2">Status</th>
                                  <th className="px-3 py-2">Payment</th>
                                  <th className="px-3 py-2">Discount</th>
                                  <th className="px-3 py-2">Total</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#E5DAC8]">
                                {linkedBookings.map((b) => (
                                  <tr key={b.id}>
                                    <td className="px-3 py-2 font-mono text-[#141210]">{b.bookingReference}</td>
                                    <td className="px-3 py-2">{b.packageName}</td>
                                    <td className="px-3 py-2">{b.travelDate}</td>
                                    <td className="px-3 py-2 capitalize">{b.bookingStatus}</td>
                                    <td className="px-3 py-2 capitalize">{b.paymentStatus.replace('_', ' ')}</td>
                                    <td className="px-3 py-2 text-[#B8531E]">
                                      AED {(b.packageDiscountAed + b.promoDiscountAed).toLocaleString('en-US')}
                                    </td>
                                    <td className="px-3 py-2 font-semibold text-[#116B3C]">
                                      AED {b.finalAmountAed.toLocaleString('en-US')}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export interface AdminSupportThreadItem extends SupportConversationRecord {
  messages?: SupportMessage[];
}

const ADMIN_QUICK_REPLY_TEMPLATES = [
  {
    label: 'Pickup Window',
    text: 'Hotel pickup in Dubai takes place between 2:30 PM and 3:15 PM for Evening Safari (8:00 AM–8:30 AM for Morning Safari). Exact driver details arrive via WhatsApp beforehand.',
  },
  {
    label: 'Private 4x4 Rate',
    text: 'A Private 4x4 Land Cruiser can be reserved exclusively for your party for up to 6 guests with custom pickup timing and direct dune routing.',
  },
  {
    label: 'Dietary & BBQ',
    text: 'Our evening desert camp buffet includes fresh vegetarian, vegan, gluten-free, and Halal grilled dishes at no extra charge.',
  },
  {
    label: 'Free Reschedule',
    text: 'You can reschedule or cancel free of charge up to 24 hours before your safari pickup time. Let us know your preferred new date or booking reference.',
  },
  {
    label: 'Booking Help',
    text: 'Happy to check that for you! Could you please share your booking reference or preferred tour date and number of guests?',
  },
];

function isRecentIso(iso?: string | null, maxAgeMs = 6500): boolean {
  if (!iso) return false;
  const parsed = Date.parse(iso);
  return Number.isFinite(parsed) && Date.now() - parsed < maxAgeMs;
}

function normalizeLiveChatStatus(raw?: string): SupportChatStatus {
  if (raw === 'resolved') return 'resolved';
  if (raw === 'pending' || raw === 'read') return 'pending';
  return 'open';
}

export function AdminLiveChatPanel({
  conversations,
  supportOnline,
  onToggleOnline,
  onSendReply,
  onUpdateStatus,
  onMarkSeen,
  onAdminTyping,
}: {
  conversations: AdminSupportThreadItem[];
  supportOnline: boolean;
  onToggleOnline: (nextOnline: boolean) => Promise<void>;
  onSendReply: (
    conversationId: string,
    text: string,
    status?: SupportChatStatus
  ) => Promise<void>;
  onUpdateStatus: (conversationId: string, status: SupportChatStatus) => Promise<void>;
  onMarkSeen: (conversationId: string) => Promise<void>;
  onAdminTyping: (conversationId: string, isTyping: boolean) => void;
}) {
  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | SupportChatStatus>('all');
  const [search, setSearch] = useState('');
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [togglingOnline, setTogglingOnline] = useState(false);
  const [liveMessages, setLiveMessages] = useState<SupportMessage[]>([]);
  const [, setTick] = useState(0);

  // Periodically refresh typing indicator expiration
  useEffect(() => {
    const id = window.setInterval(() => setTick((n) => n + 1), 2000);
    return () => window.clearInterval(id);
  }, []);

  // Pick initial or preserve selected conversation
  useEffect(() => {
    if (conversations.length === 0) {
      setSelectedConvId(null);
      return;
    }
    if (!selectedConvId || !conversations.some((c) => c.id === selectedConvId)) {
      setSelectedConvId(conversations[0].id);
    }
  }, [conversations, selectedConvId]);

  const activeConv = useMemo(
    () => conversations.find((c) => c.id === selectedConvId) || null,
    [conversations, selectedConvId]
  );

  // Subscribe to Cloud Firestore real-time support messages when active
  useEffect(() => {
    if (!selectedConvId) {
      setLiveMessages([]);
      return;
    }
    return subscribeAdminSupportMessages(selectedConvId, (msgs) => {
      if (msgs.length > 0) {
        setLiveMessages(msgs);
      }
    });
  }, [selectedConvId]);

  // Mark customer messages seen automatically when opening a thread with unread items
  useEffect(() => {
    if (!activeConv) return;
    const hasUnread =
      (Number(activeConv.unreadCount) || 0) > 0 ||
      Boolean(activeConv.unreadByAdmin) ||
      (activeConv.messages || []).some((m) => m.sender === 'customer' && m.status !== 'seen');
    if (hasUnread) {
      void onMarkSeen(activeConv.id);
    }
  }, [activeConv?.id, activeConv?.unreadCount, activeConv?.unreadByAdmin, onMarkSeen]);

  const counts = useMemo(() => {
    let open = 0;
    let pending = 0;
    let resolved = 0;
    let unreadTotal = 0;
    for (const c of conversations) {
      const st = normalizeLiveChatStatus(c.status);
      if (st === 'open') open += 1;
      else if (st === 'pending') pending += 1;
      else resolved += 1;
      unreadTotal += Number(c.unreadCount) || (c.unreadByAdmin ? 1 : 0);
    }
    return { all: conversations.length, open, pending, resolved, unreadTotal };
  }, [conversations]);

  const filteredConversations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return conversations.filter((conv) => {
      const st = normalizeLiveChatStatus(conv.status);
      if (statusFilter !== 'all' && st !== statusFilter) return false;
      if (!q) return true;
      return (
        conv.customerName.toLowerCase().includes(q) ||
        conv.customerEmail.toLowerCase().includes(q) ||
        conv.id.toLowerCase().includes(q) ||
        (conv.lastMessageText || '').toLowerCase().includes(q) ||
        (conv.messages || []).some((m) => m.text.toLowerCase().includes(q))
      );
    });
  }, [conversations, statusFilter, search]);

  const displayedMessages = useMemo(() => {
    if (!activeConv) return [];
    const base = activeConv.messages && activeConv.messages.length > 0 ? activeConv.messages : [];
    if (liveMessages.length > base.length) {
      return liveMessages;
    }
    return base;
  }, [activeConv, liveMessages]);

  const statusPillClass = (status: SupportChatStatus) => {
    if (status === 'resolved') return 'border-[#116B3C]/35 bg-[#116B3C]/10 text-[#116B3C]';
    if (status === 'pending') return 'border-[#B45309]/35 bg-[#FEF3C7] text-[#92400E]';
    return 'border-[#B8531E]/35 bg-[#B8531E]/10 text-[#943F13]';
  };

  const handleReplyInput = (val: string) => {
    setReplyText(val);
    if (activeConv) {
      onAdminTyping(activeConv.id, val.trim().length > 0);
    }
  };

  const handleSubmitReply = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeConv || sendingReply) return;
    const text = replyText.trim();
    if (!text) return;
    setSendingReply(true);
    try {
      onAdminTyping(activeConv.id, false);
      const nextStatus =
        normalizeLiveChatStatus(activeConv.status) === 'resolved' ? 'open' : normalizeLiveChatStatus(activeConv.status);
      await onSendReply(activeConv.id, text, nextStatus);
      setReplyText('');
    } finally {
      setSendingReply(false);
    }
  };

  return (
    <div className="rounded-xl border border-[#D2C0A4] bg-white shadow-xs overflow-hidden">
      {/* Header Toolbar */}
      <div className="flex flex-col gap-3 border-b border-[#E5DAC8] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#141210] flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-[#B8531E]" aria-hidden="true" />
            <span>Live Chat</span>
            {counts.unreadTotal > 0 && (
              <span className="rounded-full bg-[#B8531E] px-2 py-0.5 text-[11px] font-semibold text-white tabular-nums">
                {counts.unreadTotal} unread
              </span>
            )}
          </h2>
          <p className="text-xs text-[#5D554B] tabular-nums">
            {counts.open} open · {counts.pending} pending · {counts.resolved} resolved
          </p>
        </div>

        {/* Online / Offline Availability Toggle */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={togglingOnline}
            onClick={async () => {
              setTogglingOnline(true);
              try {
                await onToggleOnline(!supportOnline);
              } finally {
                setTogglingOnline(false);
              }
            }}
            className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              supportOnline
                ? 'border-[#116B3C]/40 bg-[#116B3C]/10 text-[#116B3C] hover:bg-[#116B3C]/15'
                : 'border-[#D2C0A4] bg-[#FAF7F2] text-[#5D554B] hover:bg-[#F2ECE1]'
            }`}
          >
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                supportOnline ? 'bg-[#16A34A]' : 'bg-[#9CA3AF]'
              }`}
              aria-hidden="true"
            />
            <span>Support Status: {supportOnline ? 'Online' : 'Offline'}</span>
          </button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col gap-3 border-b border-[#E5DAC8] bg-[#FAF7F2]/60 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: `All (${counts.all})` },
              { id: 'open', label: `Open (${counts.open})` },
              { id: 'pending', label: `Pending (${counts.pending})` },
              { id: 'resolved', label: `Resolved (${counts.resolved})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
                statusFilter === tab.id
                  ? 'bg-[#141210] text-white'
                  : 'border border-[#E5DAC8] bg-white text-[#5D554B] hover:bg-[#F2ECE1]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5D554B]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer, email, ID, message..."
            className="w-full rounded-xl border border-[#D2C0A4] bg-white ps-8 pe-3 py-1.5 text-xs text-[#141210] min-h-[36px]"
          />
        </div>
      </div>

      {/* Split Inbox & Conversation View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[540px]">
        {/* Thread List */}
        <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#E5DAC8] divide-y divide-[#E5DAC8] max-h-[580px] overflow-y-auto">
          {filteredConversations.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#5D554B]">
              {conversations.length === 0
                ? 'No customer live chats yet. Conversations started via the Support button appear here in real time.'
                : 'No conversations match your current filter or search.'}
            </div>
          ) : (
            filteredConversations.map((conv) => {
              const st = normalizeLiveChatStatus(conv.status);
              const unread = Number(conv.unreadCount) || (conv.unreadByAdmin ? 1 : 0);
              const customerTyping = isRecentIso(conv.customerTypingAt);
              const selected = selectedConvId === conv.id;
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => setSelectedConvId(conv.id)}
                  className={`w-full text-start p-4 transition-colors cursor-pointer ${
                    selected ? 'bg-[#FAF7F2] border-s-2 border-s-[#B8531E]' : 'bg-white hover:bg-[#FAF7F2]/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-xs text-[#141210] truncate">
                      {conv.customerName}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {unread > 0 && (
                        <span className="rounded-full bg-[#B8531E] px-1.5 py-0.5 text-[10px] font-semibold text-white tabular-nums">
                          {unread}
                        </span>
                      )}
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold capitalize ${statusPillClass(
                          st
                        )}`}
                      >
                        {st}
                      </span>
                    </div>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#5D554B] truncate">{conv.customerEmail}</p>
                  <div className="mt-1 flex items-center justify-between gap-2 text-[10px] text-[#78716C]">
                    <span className="font-mono truncate">ID: {conv.id.slice(-10)}</span>
                    <span className="tabular-nums shrink-0">
                      {formatDubaiDateTimeLabel(conv.updatedAt)}
                    </span>
                  </div>
                  <p
                    className={`mt-1.5 text-xs truncate ${
                      customerTyping ? 'italic font-medium text-[#B8531E]' : 'text-[#5D554B]'
                    }`}
                  >
                    {customerTyping ? 'Customer is typing...' : conv.lastMessageText || 'Conversation opened'}
                  </p>
                </button>
              );
            })
          )}
        </div>

        {/* Active Conversation Pane */}
        <div className="lg:col-span-8 flex flex-col bg-white">
          {!activeConv ? (
            <div className="flex-1 flex items-center justify-center p-10 text-xs text-[#5D554B]">
              Select a conversation to view messages and reply.
            </div>
          ) : (
            <>
              {/* Active Customer Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5DAC8] bg-[#FAF7F2] px-5 py-3.5 text-xs">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-[#141210]">
                      {activeConv.customerName}
                    </span>
                    <span className="rounded border border-[#D2C0A4] bg-white px-2 py-0.5 font-mono text-[10px] text-[#5D554B]">
                      {activeConv.id}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#5D554B]">
                    {activeConv.customerEmail}
                    {isRecentIso(activeConv.customerTypingAt) && (
                      <span className="ms-2 font-semibold italic text-[#B8531E]">
                        · Typing...
                      </span>
                    )}
                  </p>
                </div>

                {/* Open / Pending / Resolved Status Actions */}
                <div className="inline-flex rounded-lg border border-[#D2C0A4] bg-white p-0.5">
                  {(['open', 'pending', 'resolved'] as SupportChatStatus[]).map((st) => {
                    const current = normalizeLiveChatStatus(activeConv.status);
                    const activeBtn = current === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => void onUpdateStatus(activeConv.id, st)}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-semibold capitalize cursor-pointer transition-colors ${
                          activeBtn
                            ? st === 'resolved'
                              ? 'bg-[#116B3C] text-white'
                              : st === 'pending'
                              ? 'bg-[#B45309] text-white'
                              : 'bg-[#141210] text-white'
                            : 'text-[#5D554B] hover:text-[#141210]'
                        }`}
                      >
                        {st}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Message Feed */}
              <div className="flex-1 max-h-[340px] overflow-y-auto p-5 space-y-3 bg-[#FAF7F2]/40">
                {displayedMessages.length === 0 ? (
                  <div className="rounded-lg border border-[#E5DAC8] bg-white p-4 text-xs text-[#5D554B]">
                    Waiting for customer&apos;s first message...
                  </div>
                ) : (
                  displayedMessages.map((m) => {
                    const isAgent = m.sender === 'agent';
                    return (
                      <div
                        key={m.id}
                        className={`flex flex-col ${isAgent ? 'items-end' : 'items-start'}`}
                      >
                        <span className="text-[10px] font-medium text-[#5D554B] mb-0.5">
                          {isAgent
                            ? m.isAutoAck
                              ? 'Auto Acknowledgment'
                              : 'Support (You)'
                            : activeConv.customerName}
                        </span>
                        <div
                          className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                            isAgent
                              ? 'rounded-be-sm bg-[#141210] text-white'
                              : 'rounded-bs-sm border border-[#D2C0A4] bg-white text-[#141210]'
                          }`}
                        >
                          {m.text}
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 text-[10px] text-[#5D554B] tabular-nums">
                          <span>{formatDubaiDateTimeLabel(m.timestamp)}</span>
                          {isAgent && (
                            <span className="inline-flex items-center gap-0.5">
                              {m.status === 'seen' ? (
                                <>
                                  <CheckCheck className="h-3 w-3 text-[#116B3C]" aria-hidden="true" />
                                  <span className="text-[#116B3C] font-semibold">Seen</span>
                                </>
                              ) : (
                                <>
                                  <Check className="h-3 w-3 text-[#78716C]" aria-hidden="true" />
                                  <span>Delivered</span>
                                </>
                              )}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}

                {isRecentIso(activeConv.customerTypingAt) && (
                  <div className="flex flex-col items-start">
                    <span className="text-[10px] font-medium text-[#5D554B] mb-0.5">
                      {activeConv.customerName}
                    </span>
                    <div className="rounded-2xl rounded-bs-sm border border-[#D2C0A4] bg-white px-3.5 py-2 text-xs italic text-[#5D554B]">
                      {activeConv.customerName} is typing...
                    </div>
                  </div>
                )}
              </div>

              {/* Quick Reply Templates + Reply Form */}
              <div className="border-t border-[#E5DAC8] bg-white p-4 space-y-3">
                <div>
                  <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#5D554B]">
                    Quick Reply Templates
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {ADMIN_QUICK_REPLY_TEMPLATES.map((tpl) => (
                      <button
                        key={tpl.label}
                        type="button"
                        onClick={() => handleReplyInput(tpl.text)}
                        className="rounded-md border border-[#D2C0A4] bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-semibold text-[#141210] hover:border-[#B8531E] cursor-pointer"
                      >
                        {tpl.label}
                      </button>
                    ))}
                  </div>
                </div>

                <form onSubmit={handleSubmitReply} className="flex gap-2">
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => handleReplyInput(e.target.value)}
                    placeholder={`Reply to ${activeConv.customerName}...`}
                    className="flex-1 rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2.5 text-xs text-[#141210]"
                  />
                  <button
                    type="submit"
                    disabled={sendingReply || !replyText.trim()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#B8531E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#943F13] cursor-pointer disabled:opacity-55"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{sendingReply ? 'Sending...' : 'Send Reply'}</span>
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminSupportInboxPanel({
  inquiries,
  onUpdateInquiry,
  supportConversations = [],
  onSendSupportReply,
  onUpdateSupportConvStatus,
}: {
  inquiries: SupportInquiryRecord[];
  onUpdateInquiry: (
    id: string,
    patch: { status?: SupportInquiryStatus; adminReply?: string }
  ) => Promise<void>;
  supportConversations?: SupportConversationRecord[];
  onSendSupportReply?: (
    conversationId: string,
    text: string,
    status: SupportInquiryStatus
  ) => Promise<void>;
  onUpdateSupportConvStatus?: (
    conversationId: string,
    status: SupportInquiryStatus
  ) => Promise<void>;
}) {
  const [viewMode, setViewMode] = useState<'inquiries' | 'live_chat'>('inquiries');
  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);
  const [liveMessages, setLiveMessages] = useState<SupportMessage[]>([]);
  const [liveReplyText, setLiveReplyText] = useState('');
  const [sendingLiveReply, setSendingLiveReply] = useState(false);

  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | SupportInquiryStatus>('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!selectedConvId && supportConversations.length > 0) {
      setSelectedConvId(supportConversations[0].id);
    }
  }, [selectedConvId, supportConversations]);

  useEffect(() => {
    if (viewMode !== 'live_chat' || !selectedConvId) {
      setLiveMessages([]);
      return;
    }
    return subscribeAdminSupportMessages(selectedConvId, (msgs) => {
      setLiveMessages(msgs);
    });
  }, [viewMode, selectedConvId]);

  const activeConv = useMemo(
    () => supportConversations.find((c) => c.id === selectedConvId) || null,
    [supportConversations, selectedConvId]
  );

  const counts = useMemo(
    () => ({
      all: inquiries.length,
      new: inquiries.filter((i) => i.status === 'new').length,
      read: inquiries.filter((i) => i.status === 'read').length,
      resolved: inquiries.filter((i) => i.status === 'resolved').length,
    }),
    [inquiries]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inquiries.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        (item.inquiryReference || item.id).toLowerCase().includes(q) ||
        item.customerName.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q) ||
        item.customerPhone.toLowerCase().includes(q) ||
        item.customerEmail.toLowerCase().includes(q)
      );
    });
  }, [inquiries, statusFilter, search]);

  const statusBadgeClass = (status: SupportInquiryStatus) => {
    switch (status) {
      case 'resolved':
        return 'border-[#116B3C]/30 bg-[#116B3C]/10 text-[#116B3C]';
      case 'read':
        return 'border-[#0369A1]/30 bg-[#0369A1]/10 text-[#0369A1]';
      case 'in_progress':
        return 'border-[#B45309]/30 bg-[#FEF3C7] text-[#92400E]';
      default:
        return 'border-[#B8531E]/40 bg-[#B8531E]/10 text-[#943F13]';
    }
  };

  const statusLabel = (status: SupportInquiryStatus) => {
    if (status === 'read') return 'Read';
    if (status === 'resolved') return 'Resolved';
    if (status === 'in_progress') return 'In Progress';
    return 'New';
  };

  const exportInquiriesRows = () =>
    filtered.map((item) => [
      item.inquiryReference || item.id,
      item.source,
      item.status,
      item.customerName,
      item.customerEmail,
      item.customerPhone,
      item.topic,
      item.message,
      item.adminReply,
      item.createdAt,
    ]);

  return (
    <div className="rounded-xl border border-[#D2C0A4] bg-white shadow-xs overflow-hidden">
      <div className="border-b border-[#E5DAC8] p-5 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#141210] flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-[#B8531E]" aria-hidden="true" />
              <span>Contact Inquiries &amp; Live Support</span>
            </h2>
            <p className="text-xs text-[#5D554B] tabular-nums">
              {counts.new} new inquiries · {supportConversations.length} real-time support chats
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setViewMode('inquiries')}
                className={`rounded-md px-3 py-1.5 font-semibold cursor-pointer ${
                  viewMode === 'inquiries' ? 'bg-[#141210] text-white' : 'text-[#5D554B]'
                }`}
              >
                Inquiries ({inquiries.length})
              </button>
              <button
                type="button"
                onClick={() => setViewMode('live_chat')}
                className={`rounded-md px-3 py-1.5 font-semibold cursor-pointer ${
                  viewMode === 'live_chat' ? 'bg-[#141210] text-white' : 'text-[#5D554B]'
                }`}
              >
                Live Support ({supportConversations.length})
              </button>
            </div>

            {viewMode === 'inquiries' && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    downloadCsvFile(
                      `dubai-safari-inquiries-${new Date().toISOString().slice(0, 10)}.csv`,
                      ['Reference', 'Source', 'Status', 'Name', 'Email', 'Phone', 'Topic', 'Message', 'Admin Reply', 'Created At'],
                      exportInquiriesRows()
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-xs font-semibold text-[#141210] hover:bg-[#F2ECE1] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadExcelFile(
                      `dubai-safari-inquiries-${new Date().toISOString().slice(0, 10)}.xlsx`,
                      'Inquiries',
                      ['Reference', 'Source', 'Status', 'Name', 'Email', 'Phone', 'Topic', 'Message', 'Admin Reply', 'Created At'],
                      exportInquiriesRows()
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-[#116B3C] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0C502C] cursor-pointer"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Excel</span>
                </button>
              </>
            )}
          </div>
        </div>

        {viewMode === 'inquiries' && (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: `All (${counts.all})` },
                  { id: 'new', label: `New (${counts.new})` },
                  { id: 'read', label: `Read (${counts.read})` },
                  { id: 'resolved', label: `Resolved (${counts.resolved})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
                    statusFilter === tab.id
                      ? 'bg-[#141210] text-white'
                      : 'border border-[#E5DAC8] bg-[#FAF7F2] text-[#5D554B] hover:bg-[#F2ECE1]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-72">
              <Search
                className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5D554B]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search reference ID, guest, email, message..."
                className="w-full rounded-xl border border-[#D2C0A4] bg-[#FAF7F2] ps-8 pe-3 py-1.5 text-xs text-[#141210] min-h-[38px]"
              />
            </div>
          </div>
        )}
      </div>

      {viewMode === 'live_chat' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[420px]">
          <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#E5DAC8] divide-y divide-[#E5DAC8] max-h-[520px] overflow-y-auto">
            {supportConversations.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#5D554B]">
                No real-time support conversations yet. When visitors message on /support, threads appear here live.
              </div>
            ) : (
              supportConversations.map((conv) => (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => setSelectedConvId(conv.id)}
                  className={`w-full text-start p-4 transition-colors cursor-pointer ${
                    selectedConvId === conv.id ? 'bg-[#FAF7F2]' : 'bg-white hover:bg-[#FAF7F2]/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-xs text-[#141210] truncate">
                      {conv.customerName}
                    </span>
                    {conv.unreadByAdmin && (
                      <span className="rounded-full bg-[#B8531E] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                        New
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] font-medium text-[#B8531E] truncate">
                    {conv.topic}
                  </p>
                  <p className="mt-1 text-xs text-[#5D554B] truncate">{conv.lastMessageText}</p>
                </button>
              ))
            )}
          </div>

          <div className="lg:col-span-8 flex flex-col">
            {!activeConv ? (
              <div className="flex-1 flex items-center justify-center p-10 text-xs text-[#5D554B]">
                Select a customer support conversation to view live messages and reply.
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DAC8] bg-[#FAF7F2] px-5 py-3 text-xs">
                  <div>
                    <p className="font-semibold text-[#141210]">
                      {activeConv.customerName} · {activeConv.topic}
                    </p>
                    <p className="text-[11px] text-[#5D554B]">
                      {activeConv.customerEmail || 'No email'}
                      {activeConv.customerWhatsapp ? ` · ${activeConv.customerWhatsapp}` : ''}
                    </p>
                  </div>
                  {onUpdateSupportConvStatus && (
                    <button
                      type="button"
                      onClick={() =>
                        void onUpdateSupportConvStatus(
                          activeConv.id,
                          activeConv.status === 'resolved' ? 'in_progress' : 'resolved'
                        )
                      }
                      className="rounded-lg border border-[#116B3C]/40 bg-[#116B3C]/10 px-3 py-1.5 text-xs font-semibold text-[#116B3C] cursor-pointer"
                    >
                      {activeConv.status === 'resolved' ? 'Reopen Thread' : 'Mark Resolved'}
                    </button>
                  )}
                </div>

                <div className="flex-1 max-h-[340px] overflow-y-auto p-5 space-y-3 bg-[#FAF7F2]/40">
                  {liveMessages.length === 0 ? (
                    <div className="rounded-lg border border-[#E5DAC8] bg-white p-3 text-xs text-[#221E1A]">
                      {activeConv.lastMessageText}
                    </div>
                  ) : (
                    liveMessages.map((m) => (
                      <div
                        key={m.id}
                        className={`flex flex-col ${m.sender === 'agent' ? 'items-end' : 'items-start'}`}
                      >
                        <span className="text-[10px] font-medium text-[#5D554B] mb-0.5">
                          {m.sender === 'agent' ? 'Support (You)' : activeConv.customerName}
                        </span>
                        <div
                          className={`max-w-[80%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                            m.sender === 'agent'
                              ? 'bg-[#141210] text-white'
                              : 'border border-[#D2C0A4] bg-white text-[#141210]'
                          }`}
                        >
                          {m.text}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {onSendSupportReply && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const text = liveReplyText.trim();
                      if (!text || sendingLiveReply) return;
                      setSendingLiveReply(true);
                      try {
                        await onSendSupportReply(activeConv.id, text, 'in_progress');
                        setLiveReplyText('');
                      } finally {
                        setSendingLiveReply(false);
                      }
                    }}
                    className="flex gap-2 border-t border-[#E5DAC8] p-4 bg-white"
                  >
                    <input
                      type="text"
                      value={liveReplyText}
                      onChange={(e) => setLiveReplyText(e.target.value)}
                      placeholder="Reply to customer in real time..."
                      className="flex-1 rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-xs text-[#141210]"
                    />
                    <button
                      type="submit"
                      disabled={sendingLiveReply || !liveReplyText.trim()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#B8531E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#943F13] cursor-pointer disabled:opacity-60"
                    >
                      <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Send Reply</span>
                    </button>
                  </form>
                )}
              </>
            )}
          </div>
        </div>
      ) : (
        <>

      {filtered.length === 0 ? (
        <div className="p-10 text-center text-xs text-[#5D554B]">
          {inquiries.length === 0
            ? 'No customer inquiries submitted yet. Messages from the Contact and Support pages arrive here immediately.'
            : 'No inquiries match the selected status or search filter.'}
        </div>
      ) : (
        <div className="divide-y divide-[#E5DAC8]">
          {filtered.map((item) => {
            const draftVal = replyDrafts[item.id] ?? item.adminReply;
            const digitsPhone = item.customerPhone.replace(/\D/g, '');
            const referenceId = item.inquiryReference || item.id;
            const statusOptions = [
              { value: 'new', label: 'New' },
              { value: 'read', label: 'Read' },
              ...(item.status === 'in_progress'
                ? [{ value: 'in_progress', label: 'In Progress' }]
                : []),
              { value: 'resolved', label: 'Resolved' },
            ];
            return (
              <div key={item.id} className="p-5 space-y-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded border border-[#141210]/20 bg-[#141210] px-2 py-0.5 font-mono text-[11px] font-semibold text-white tabular-nums">
                        {referenceId}
                      </span>
                      <span className="font-semibold text-sm text-[#141210]">
                        {item.customerName}
                      </span>
                      <span
                        className={`rounded border px-2 py-0.5 text-[10px] font-semibold uppercase ${statusBadgeClass(
                          item.status
                        )}`}
                      >
                        {statusLabel(item.status)}
                      </span>
                      <span className="rounded border border-[#D2C0A4] bg-[#FAF7F2] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#5D554B]">
                        {item.source}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5D554B] tabular-nums">
                      <span>{formatDubaiDateTimeLabel(item.createdAt)}</span>
                      {item.customerEmail && (
                        <span className="font-medium text-[#141210] break-all">
                          {item.customerEmail}
                        </span>
                      )}
                      {item.customerPhone && <span>{item.customerPhone}</span>}
                      {item.topic && (
                        <span className="font-semibold text-[#B8531E]">{item.topic}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {item.status === 'new' && (
                      <button
                        type="button"
                        disabled={savingId === item.id}
                        onClick={async () => {
                          setSavingId(item.id);
                          try {
                            await onUpdateInquiry(item.id, { status: 'read' });
                          } finally {
                            setSavingId(null);
                          }
                        }}
                        className="rounded-lg border border-[#0369A1]/40 bg-[#0369A1]/10 px-3 py-1.5 text-xs font-semibold text-[#0369A1] hover:bg-[#0369A1]/20 cursor-pointer disabled:opacity-60"
                      >
                        Mark Read
                      </button>
                    )}
                    {item.status !== 'resolved' && (
                      <button
                        type="button"
                        disabled={savingId === item.id}
                        onClick={async () => {
                          setSavingId(item.id);
                          try {
                            await onUpdateInquiry(item.id, { status: 'resolved' });
                          } finally {
                            setSavingId(null);
                          }
                        }}
                        className="rounded-lg border border-[#116B3C]/40 bg-[#116B3C]/10 px-3 py-1.5 text-xs font-semibold text-[#116B3C] hover:bg-[#116B3C]/20 cursor-pointer disabled:opacity-60"
                      >
                        Mark Resolved
                      </button>
                    )}
                    <div className="min-w-[140px]">
                      <CustomSelect
                        size="sm"
                        disabled={savingId === item.id}
                        ariaLabel={`Status for ${item.customerName}`}
                        value={item.status}
                        onChange={async (val) => {
                          setSavingId(item.id);
                          try {
                            await onUpdateInquiry(item.id, {
                              status: val as SupportInquiryStatus,
                            });
                          } finally {
                            setSavingId(null);
                          }
                        }}
                        options={statusOptions}
                      />
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border border-[#E5DAC8] bg-[#FAF7F2] p-3.5 text-xs leading-relaxed text-[#221E1A] whitespace-pre-wrap break-words">
                  {item.message}
                </div>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <input
                    type="text"
                    value={draftVal}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                    placeholder="Add internal follow-up or resolution note..."
                    className="flex-1 rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-xs text-[#141210]"
                  />
                  <button
                    type="button"
                    disabled={savingId === item.id}
                    onClick={async () => {
                      setSavingId(item.id);
                      try {
                        await onUpdateInquiry(item.id, { adminReply: draftVal });
                      } finally {
                        setSavingId(null);
                      }
                    }}
                    className="rounded-lg bg-[#141210] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B8531E] cursor-pointer"
                  >
                    Save Note
                  </button>
                  {digitsPhone.length >= 7 && (
                    <a
                      href={`https://wa.me/${digitsPhone}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#116B3C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0C502C]"
                    >
                      <WhatsAppIcon className="h-3.5 w-3.5" />
                      <span>Reply on WhatsApp</span>
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
        </>
      )}
    </div>
  );
}

export function AdminPackagesCatalogPanel({
  packages,
  onSavePackage,
}: {
  packages: ManagedSafariPackage[];
  onSavePackage: (
    packageId: string,
    patch: {
      adultPrice: number;
      sellingPrice: number | null;
      privateVehiclePrice: number | null;
      availability: ManagedSafariPackage['availability'];
      featured: boolean;
      isPublished: boolean;
      sortOrder: number;
    }
  ) => Promise<void>;
}) {
  const [search, setSearch] = useState('');
  const [editingPkg, setEditingPkg] = useState<ManagedSafariPackage | null>(null);
  const [adultPriceDraft, setAdultPriceDraft] = useState('');
  const [sellingPriceDraft, setSellingPriceDraft] = useState('');
  const [privateVehicleDraft, setPrivateVehicleDraft] = useState('');
  const [availabilityDraft, setAvailabilityDraft] =
    useState<ManagedSafariPackage['availability']>('Daily');
  const [featuredDraft, setFeaturedDraft] = useState(false);
  const [publishedDraft, setPublishedDraft] = useState(true);
  const [sortOrderDraft, setSortOrderDraft] = useState('10');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return packages;
    return packages.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.subCategory || '').toLowerCase().includes(q)
    );
  }, [packages, search]);

  const openEditor = (pkg: ManagedSafariPackage) => {
    setEditingPkg(pkg);
    setAdultPriceDraft(String(pkg.adultPrice));
    setSellingPriceDraft(pkg.sellingPrice ? String(pkg.sellingPrice) : '');
    setPrivateVehicleDraft(pkg.privateVehiclePrice ? String(pkg.privateVehiclePrice) : '');
    setAvailabilityDraft(pkg.availability);
    setFeaturedDraft(Boolean(pkg.featured));
    setPublishedDraft(pkg.isPublished !== false);
    setSortOrderDraft(String(pkg.sortOrder ?? 100));
    setFormError('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingPkg) return;
    setFormError('');
    const adultNum = Math.round(Number(adultPriceDraft));
    if (!Number.isFinite(adultNum) || adultNum < 1) {
      setFormError('Base rate must be at least AED 1.');
      return;
    }
    const saleNum = sellingPriceDraft.trim() ? Math.round(Number(sellingPriceDraft)) : null;
    if (saleNum !== null && (!Number.isFinite(saleNum) || saleNum < 1 || saleNum > adultNum)) {
      setFormError('Sale rate must be between AED 1 and the base rate.');
      return;
    }
    const privNum = privateVehicleDraft.trim()
      ? Math.round(Number(privateVehicleDraft))
      : null;
    if (privNum !== null && privNum > 0 && privNum < 50) {
      setFormError('Private 4x4 price must be at least AED 50 or left blank.');
      return;
    }
    setSaving(true);
    try {
      await onSavePackage(editingPkg.id, {
        adultPrice: adultNum,
        sellingPrice: saleNum,
        privateVehiclePrice: privNum && privNum > 0 ? privNum : null,
        availability: availabilityDraft,
        featured: featuredDraft,
        isPublished: publishedDraft,
        sortOrder: Math.max(1, Math.round(Number(sortOrderDraft) || 10)),
      });
      setEditingPkg(null);
    } catch (err) {
      setFormError((err as Error).message || 'Could not update package pricing.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-xl border border-[#D2C0A4] bg-white shadow-xs overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-[#E5DAC8] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#141210] flex items-center gap-2">
            <Package className="h-5 w-5 text-[#B8531E]" aria-hidden="true" />
            <span>Safari Packages &amp; Live Rate Editor</span>
          </h2>
          <p className="text-xs text-[#5D554B]">
            Updates apply immediately across the storefront catalog and server checkout validation.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5D554B]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter packages or category..."
            className="w-full rounded-xl border border-[#D2C0A4] bg-[#FAF7F2] ps-8 pe-3 py-1.5 text-xs text-[#141210] min-h-[38px]"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs tabular-nums">
          <thead className="border-b border-[#E5DAC8] bg-[#FAF7F2] text-[11px] font-semibold uppercase tracking-wider text-[#5D554B]">
            <tr>
              <th className="px-4 py-3">Package</th>
              <th className="px-4 py-3">Pricing Mode</th>
              <th className="px-4 py-3">Base Rate</th>
              <th className="px-4 py-3">Sale Rate</th>
              <th className="px-4 py-3">Private 4x4</th>
              <th className="px-4 py-3">Status &amp; Availability</th>
              <th className="px-4 py-3 text-right">Edit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5DAC8]">
            {filtered.map((pkg) => {
              const priced = calculatePackagePricing(pkg);
              return (
                <tr key={pkg.id} className="hover:bg-[#FAF7F2]/60">
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="font-semibold text-[#141210]">{pkg.name}</p>
                      {pkg.featured && (
                        <span className="rounded border border-[#C68B3C]/50 bg-[#FEF3C7] px-1.5 py-0.5 text-[10px] font-semibold text-[#92400E]">
                          Featured
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#5D554B]">
                      {pkg.subCategory || pkg.category} · {pkg.duration} · Order #{pkg.sortOrder}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    {priced.isFixedPackage ? 'Per Vehicle / Unit' : 'Per Guest'}
                  </td>
                  <td className="px-4 py-3 text-[#5D554B]">
                    AED {priced.originalPrice.toLocaleString('en-US')}
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-semibold text-[#116B3C]">
                      AED {priced.finalPrice.toLocaleString('en-US')}
                    </span>
                    {priced.discountPercentage > 0 && (
                      <span className="ms-1.5 text-[10px] font-semibold text-[#B8531E]">
                        (-{priced.discountPercentage}%)
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {pkg.privateVehiclePrice
                      ? `AED ${pkg.privateVehiclePrice.toLocaleString('en-US')}`
                      : 'Included / Standard'}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded border border-[#116B3C]/30 bg-[#116B3C]/10 px-2 py-0.5 text-[10px] font-semibold text-[#116B3C]">
                        {pkg.availability}
                      </span>
                      <span
                        className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${
                          pkg.isPublished !== false
                            ? 'border-[#D2C0A4] bg-[#FAF7F2] text-[#141210]'
                            : 'border-[#B91C1C]/30 bg-[#FEF2F2] text-[#991B1B]'
                        }`}
                      >
                        {pkg.isPublished !== false ? 'Published' : 'Hidden'}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => openEditor(pkg)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-2.5 py-1.5 text-xs font-semibold text-[#141210] hover:bg-[#F2ECE1] cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit Rate</span>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {editingPkg && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Edit rates for ${editingPkg.name}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#141210]/70 p-4 overflow-y-auto"
          onClick={() => setEditingPkg(null)}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-[#D2C0A4] bg-white p-6 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-start justify-between border-b border-[#E5DAC8] pb-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#B8531E]">
                  Live Package Pricing
                </p>
                <h3 className="font-display text-xl font-semibold text-[#141210]">
                  {editingPkg.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingPkg(null)}
                className="rounded-lg border border-[#D2C0A4] p-1.5 text-[#5D554B] hover:text-[#141210] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
                  Base Rate (AED) *
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={50000}
                  value={adultPriceDraft}
                  onChange={(e) => setAdultPriceDraft(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm tabular-nums"
                />
              </div>

              <div>
                <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
                  Sale Rate (AED Optional)
                </label>
                <input
                  type="number"
                  min={1}
                  max={50000}
                  value={sellingPriceDraft}
                  onChange={(e) => setSellingPriceDraft(e.target.value)}
                  placeholder="No discount"
                  className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm tabular-nums"
                />
              </div>

              <div>
                <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
                  Private 4x4 Rate (AED)
                </label>
                <input
                  type="number"
                  min={0}
                  max={50000}
                  value={privateVehicleDraft}
                  onChange={(e) => setPrivateVehicleDraft(e.target.value)}
                  placeholder="Standard / Included"
                  className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm tabular-nums"
                />
              </div>

              <div>
                <CustomSelect
                  label="Availability"
                  value={availabilityDraft}
                  onChange={(val) =>
                    setAvailabilityDraft(val as ManagedSafariPackage['availability'])
                  }
                  options={[
                    { value: 'Daily', label: 'Daily' },
                    { value: 'Morning Only', label: 'Morning Only' },
                    { value: 'Seasonal', label: 'Seasonal' },
                    { value: 'Limited', label: 'Limited' },
                  ]}
                />
              </div>

              <div>
                <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
                  Catalog Sort Order
                </label>
                <input
                  type="number"
                  min={1}
                  max={10000}
                  value={sortOrderDraft}
                  onChange={(e) => setSortOrderDraft(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm tabular-nums"
                />
              </div>

              <div className="flex flex-col justify-end gap-2 pb-1">
                <label className="inline-flex items-center gap-2 font-semibold text-[#141210] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={featuredDraft}
                    onChange={(e) => setFeaturedDraft(e.target.checked)}
                    className="h-4 w-4 accent-[#B8531E]"
                  />
                  <span>Featured on Homepage</span>
                </label>
                <label className="inline-flex items-center gap-2 font-semibold text-[#141210] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={publishedDraft}
                    onChange={(e) => setPublishedDraft(e.target.checked)}
                    className="h-4 w-4 accent-[#B8531E]"
                  />
                  <span>Published on Storefront</span>
                </label>
              </div>
            </div>

            {formError && (
              <p role="alert" className="text-xs font-semibold text-[#B91C1C]">
                {formError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 border-t border-[#E5DAC8] pt-4">
              <button
                type="button"
                onClick={() => setEditingPkg(null)}
                className="rounded-lg border border-[#D2C0A4] px-4 py-2 text-xs font-semibold text-[#141210] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-[#B8531E] px-5 py-2 text-xs font-semibold text-white hover:bg-[#943F13] cursor-pointer disabled:opacity-60"
              >
                {saving ? 'Saving…' : 'Save & Sync Live'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export function AdminNotificationsPanel({
  notifications,
  onMarkRead,
  onMarkAllRead,
  onNavigateTab,
}: {
  notifications: AdminNotificationRecord[];
  onMarkRead: (id: string, isRead: boolean) => Promise<void>;
  onMarkAllRead: () => Promise<void>;
  onNavigateTab: (tab: AdminConsoleTab) => void;
}) {
  const [filter, setFilter] = useState<'all' | 'unread' | AdminNotificationType>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const filtered = useMemo(() => {
    if (filter === 'all') return notifications;
    if (filter === 'unread') return notifications.filter((n) => !n.isRead);
    return notifications.filter((n) => n.type === filter);
  }, [notifications, filter]);

  const jumpForType = (type: AdminNotificationType) => {
    if (type === 'booking') onNavigateTab('bookings');
    else if (type === 'support') onNavigateTab('support');
    else if (type === 'review') onNavigateTab('reviews');
    else if (type === 'coupon') onNavigateTab('scratch');
    else onNavigateTab('settings');
  };

  return (
    <div className="rounded-xl border border-[#D2C0A4] bg-white shadow-xs overflow-hidden">
      <div className="border-b border-[#E5DAC8] p-5 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#141210] flex items-center gap-2">
              <Bell className="h-5 w-5 text-[#B8531E]" aria-hidden="true" />
              <span>Admin Notifications &amp; Activity Feed</span>
            </h2>
            <p className="text-xs text-[#5D554B] tabular-nums">
              {unreadCount} unread alerts · {notifications.length} total recorded events
            </p>
          </div>

          <button
            type="button"
            disabled={unreadCount === 0 || busyId === 'all'}
            onClick={async () => {
              setBusyId('all');
              try {
                await onMarkAllRead();
              } finally {
                setBusyId(null);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#141210] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B8531E] cursor-pointer disabled:opacity-50 min-h-[38px]"
          >
            <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Mark All Read</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: `All (${notifications.length})` },
              { id: 'unread', label: `Unread (${unreadCount})` },
              { id: 'support', label: 'Inquiries' },
              { id: 'review', label: 'Reviews' },
              { id: 'booking', label: 'Bookings' },
              { id: 'coupon', label: 'Coupons' },
              { id: 'system', label: 'System' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                filter === tab.id
                  ? 'bg-[#141210] text-white'
                  : 'border border-[#E5DAC8] bg-[#FAF7F2] text-[#5D554B] hover:bg-[#F2ECE1]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-10 text-center text-xs text-[#5D554B]">
          No notifications in this category yet.
        </div>
      ) : (
        <div className="divide-y divide-[#E5DAC8]">
          {filtered.map((item) => {
            const Icon =
              item.type === 'booking'
                ? Calendar
                : item.type === 'support'
                ? MessageSquare
                : item.type === 'review'
                ? Star
                : item.type === 'coupon'
                ? Gift
                : AlertCircle;
            return (
              <div
                key={item.id}
                className={`flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between ${
                  item.isRead ? 'bg-white' : 'bg-[#FAF7F2]'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${notificationTypeStyle(
                      item.type
                    )}`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase ${notificationTypeStyle(
                          item.type
                        )}`}
                      >
                        {item.type}
                      </span>
                      <p className="text-sm font-semibold text-[#141210]">{item.title}</p>
                      {!item.isRead && (
                        <span className="rounded bg-[#B8531E] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                          New
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#221E1A] whitespace-pre-wrap break-words">
                      {item.message}
                    </p>
                    <p className="mt-1 text-[11px] text-[#5D554B] tabular-nums">
                      {formatDubaiDateTimeLabel(item.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => jumpForType(item.type)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#D2C0A4] bg-white px-3 py-1.5 text-xs font-semibold text-[#141210] hover:bg-[#F2ECE1] cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Open</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={async () => {
                      setBusyId(item.id);
                      try {
                        await onMarkRead(item.id, !item.isRead);
                      } finally {
                        setBusyId(null);
                      }
                    }}
                    className="rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-1.5 text-xs font-semibold text-[#5D554B] hover:text-[#141210] cursor-pointer"
                  >
                    {item.isRead ? 'Mark Unread' : 'Mark Read'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function AdminRevenueReportsPanel({
  report,
  paymentRecords = [],
}: {
  report: RevenueReportSummary | null;
  paymentRecords?: PaymentRecord[];
}) {
  const maxDailyRev = useMemo(
    () => Math.max(1, ...(report?.dailyTrend || []).map((d) => d.revenueAed)),
    [report]
  );

  if (!report) {
    return (
      <div className="rounded-xl border border-[#D2C0A4] bg-white p-10 text-center text-xs text-[#5D554B]">
        Loading revenue and channel metrics...
      </div>
    );
  }

  const totalDiscounts = report.packageDiscountsAed + report.couponDiscountsAed;
  const directPct =
    report.grossRevenueAed > 0
      ? Math.round((report.directRevenueAed / report.grossRevenueAed) * 100)
      : 0;
  const whatsappPct = Math.max(0, 100 - directPct);

  const revenueHeaders = ['Package', 'Bookings', 'Guests', 'Coupon Savings AED', 'Net Revenue AED'];
  const revenueRows = report.byPackage.map((row) => [
    row.packageName,
    row.bookingsCount,
    row.guestsCount,
    row.couponSavingsAed,
    row.revenueAed,
  ]);

  const handleExportRevenueCsv = () => {
    downloadCsvFile(
      `dubai-safari-revenue-report-${new Date().toISOString().slice(0, 10)}.csv`,
      revenueHeaders,
      revenueRows
    );
  };

  const handleExportRevenueExcel = () => {
    downloadExcelFile(
      `dubai-safari-revenue-report-${new Date().toISOString().slice(0, 10)}.xlsx`,
      'Package Revenue',
      revenueHeaders,
      revenueRows
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D2C0A4] bg-white p-5">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#141210] flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-[#B8531E]" aria-hidden="true" />
            <span>Revenue, Collections &amp; Payment Ledger</span>
          </h2>
          <p className="text-xs text-[#5D554B] tabular-nums">
            Calculated from {report.activeBookings} active bookings ({report.cancelledBookings}{' '}
            cancelled excluded from net gross)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportRevenueCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3.5 py-2 text-xs font-semibold text-[#141210] hover:bg-[#F2ECE1] cursor-pointer min-h-[38px]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExportRevenueExcel}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#116B3C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0C502C] cursor-pointer min-h-[38px]"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export Excel (.xlsx)</span>
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-[#D2C0A4] bg-white p-5">
          <p className="text-xs font-medium text-[#5D554B]">Gross Active Revenue</p>
          <p className="mt-1.5 text-2xl font-semibold text-[#141210] tabular-nums">
            AED {report.grossRevenueAed.toLocaleString('en-US')}
          </p>
          <p className="mt-1 text-[11px] text-[#5D554B] tabular-nums">
            {report.activeBookings} active reservations
          </p>
        </div>

        <div className="rounded-xl border border-[#D2C0A4] bg-white p-5">
          <p className="text-xs font-medium text-[#5D554B]">Collected Paid</p>
          <p className="mt-1.5 text-2xl font-semibold text-[#116B3C] tabular-nums">
            AED {report.collectedRevenueAed.toLocaleString('en-US')}
          </p>
          <p className="mt-1 text-[11px] text-[#5D554B] tabular-nums">
            Refunded: AED {report.refundedAmountAed.toLocaleString('en-US')}
          </p>
        </div>

        <div className="rounded-xl border border-[#D2C0A4] bg-white p-5">
          <p className="text-xs font-medium text-[#5D554B]">Pending Pickup Collection</p>
          <p className="mt-1.5 text-2xl font-semibold text-[#B45309] tabular-nums">
            AED {report.pendingCollectionAed.toLocaleString('en-US')}
          </p>
          <p className="mt-1 text-[11px] text-[#5D554B]">Unpaid &amp; deposit balance due</p>
        </div>

        <div className="rounded-xl border border-[#D2C0A4] bg-white p-5">
          <p className="text-xs font-medium text-[#5D554B]">Discounts &amp; Coupons Granted</p>
          <p className="mt-1.5 text-2xl font-semibold text-[#B8531E] tabular-nums">
            AED {totalDiscounts.toLocaleString('en-US')}
          </p>
          <p className="mt-1 text-[11px] text-[#5D554B] tabular-nums">
            Pkg: AED {report.packageDiscountsAed.toLocaleString('en-US')} · Coupon: AED{' '}
            {report.couponDiscountsAed.toLocaleString('en-US')}
          </p>
        </div>
      </div>

      {/* Booking Channels + Daily Trend */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-xl border border-[#D2C0A4] bg-white p-5 space-y-4">
          <h3 className="font-display text-lg font-semibold text-[#141210]">
            Booking Channel Split
          </h3>

          <div className="space-y-3 text-xs tabular-nums">
            <div>
              <div className="flex justify-between mb-1">
                <span className="font-semibold text-[#141210]">
                  Direct Booking Request ({report.directBookingsCount})
                </span>
                <span className="font-semibold text-[#B8531E]">
                  AED {report.directRevenueAed.toLocaleString('en-US')} ({directPct}%)
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F2ECE1]">
                <div
                  className="h-full rounded-full bg-[#B8531E]"
                  style={{ width: `${directPct}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="font-semibold text-[#141210]">
                  WhatsApp Inquiry ({report.whatsappBookingsCount})
                </span>
                <span className="font-semibold text-[#116B3C]">
                  AED {report.whatsappRevenueAed.toLocaleString('en-US')} ({whatsappPct}%)
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F2ECE1]">
                <div
                  className="h-full rounded-full bg-[#116B3C]"
                  style={{ width: `${whatsappPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 border-t border-[#E5DAC8] pt-4 text-xs tabular-nums">
            <div>
              <p className="font-semibold uppercase tracking-wider text-[11px] text-[#5D554B] mb-2">
                By Payment Status
              </p>
              <ul className="space-y-1.5">
                {report.byPaymentStatus.map((row) => (
                  <li key={row.status} className="flex justify-between">
                    <span className="capitalize text-[#221E1A]">{row.status.replace('_', ' ')}</span>
                    <span className="font-semibold">
                      {row.count} · AED {row.amountAed.toLocaleString('en-US')}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="font-semibold uppercase tracking-wider text-[11px] text-[#5D554B] mb-2">
                By Payment Method
              </p>
              <ul className="space-y-1.5">
                {report.byPaymentMethod.map((row) => (
                  <li key={row.method} className="flex justify-between">
                    <span className="capitalize text-[#221E1A]">{row.method.replace('_', ' ')}</span>
                    <span className="font-semibold">
                      {row.count} · AED {row.amountAed.toLocaleString('en-US')}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#D2C0A4] bg-white p-5 space-y-4">
          <h3 className="font-display text-lg font-semibold text-[#141210]">
            Daily Revenue Trend (Last 14 Active Days)
          </h3>

          {report.dailyTrend.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#5D554B]">
              No active booking revenue recorded yet.
            </p>
          ) : (
            <div className="space-y-2 text-xs tabular-nums">
              {report.dailyTrend.map((day) => {
                const widthPct = Math.max(6, Math.round((day.revenueAed / maxDailyRev) * 100));
                return (
                  <div key={day.date} className="flex items-center gap-3">
                    <span className="w-20 shrink-0 font-mono text-[11px] text-[#5D554B]">
                      {day.date}
                    </span>
                    <div className="flex-1 h-5 rounded bg-[#FAF7F2] overflow-hidden border border-[#E5DAC8]">
                      <div
                        className="h-full bg-[#B8531E]/85 transition-all"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                    <span className="w-28 shrink-0 text-right font-semibold text-[#141210]">
                      AED {day.revenueAed.toLocaleString('en-US')} ({day.bookingsCount})
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Package Revenue Breakdown Table */}
      <div className="rounded-xl border border-[#D2C0A4] bg-white shadow-xs overflow-hidden">
        <div className="border-b border-[#E5DAC8] px-5 py-4">
          <h3 className="font-display text-lg font-semibold text-[#141210]">
            Revenue &amp; Guests by Safari Package
          </h3>
        </div>
        {report.byPackage.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#5D554B]">
            No package revenue recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs tabular-nums">
              <thead className="border-b border-[#E5DAC8] bg-[#FAF7F2] text-[11px] font-semibold uppercase tracking-wider text-[#5D554B]">
                <tr>
                  <th className="px-4 py-3">Package</th>
                  <th className="px-4 py-3">Bookings</th>
                  <th className="px-4 py-3">Total Guests</th>
                  <th className="px-4 py-3">Coupon Savings</th>
                  <th className="px-4 py-3">Net Revenue</th>
                  <th className="px-4 py-3">Revenue Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DAC8]">
                {report.byPackage.map((row) => {
                  const sharePct =
                    report.grossRevenueAed > 0
                      ? Math.round((row.revenueAed / report.grossRevenueAed) * 100)
                      : 0;
                  return (
                    <tr key={row.packageId} className="hover:bg-[#FAF7F2]/60">
                      <td className="px-4 py-3 font-semibold text-[#141210]">{row.packageName}</td>
                      <td className="px-4 py-3">{row.bookingsCount}</td>
                      <td className="px-4 py-3">{row.guestsCount}</td>
                      <td className="px-4 py-3 text-[#B8531E] font-semibold">
                        AED {row.couponSavingsAed.toLocaleString('en-US')}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#116B3C]">
                        AED {row.revenueAed.toLocaleString('en-US')}
                      </td>
                      <td className="px-4 py-3 w-40">
                        <div className="flex items-center gap-2">
                          <div className="h-2 flex-1 rounded-full bg-[#F2ECE1] overflow-hidden">
                            <div
                              className="h-full bg-[#116B3C]"
                              style={{ width: `${sharePct}%` }}
                            />
                          </div>
                          <span className="w-8 text-right text-[11px]">{sharePct}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Payment & Collection Ledger */}
      <div className="rounded-xl border border-[#D2C0A4] bg-white shadow-xs overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DAC8] px-5 py-4">
          <div>
            <h3 className="font-display text-lg font-semibold text-[#141210]">
              Payment &amp; Collection Records
            </h3>
            <p className="text-xs text-[#5D554B] tabular-nums">
              {paymentRecords.length} payment ledger entries synchronized with orders
            </p>
          </div>
          {paymentRecords.length > 0 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  downloadCsvFile(
                    `dubai-safari-payments-${new Date().toISOString().slice(0, 10)}.csv`,
                    ['Payment ID', 'Booking Ref', 'Customer', 'Amount AED', 'Discount AED', 'Method', 'Status', 'Paid At', 'Created At'],
                    paymentRecords.map((p) => [
                      p.id,
                      p.bookingReference,
                      p.customerName,
                      p.amountAed,
                      p.discountAed,
                      p.paymentMethod,
                      p.paymentStatus,
                      p.paidAt || '',
                      p.createdAt,
                    ])
                  )
                }
                className="inline-flex items-center gap-1 rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-1.5 text-xs font-semibold text-[#141210] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadExcelFile(
                    `dubai-safari-payments-${new Date().toISOString().slice(0, 10)}.xlsx`,
                    'Payments',
                    ['Payment ID', 'Booking Ref', 'Customer', 'Amount AED', 'Discount AED', 'Method', 'Status', 'Paid At', 'Created At'],
                    paymentRecords.map((p) => [
                      p.id,
                      p.bookingReference,
                      p.customerName,
                      p.amountAed,
                      p.discountAed,
                      p.paymentMethod,
                      p.paymentStatus,
                      p.paidAt || '',
                      p.createdAt,
                    ])
                  )
                }
                className="inline-flex items-center gap-1 rounded-lg bg-[#116B3C] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Excel</span>
              </button>
            </div>
          )}
        </div>
        {paymentRecords.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#5D554B]">
            No payment records logged yet. New bookings and payment status updates generate ledger entries automatically.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs tabular-nums">
              <thead className="border-b border-[#E5DAC8] bg-[#FAF7F2] text-[11px] font-semibold uppercase tracking-wider text-[#5D554B]">
                <tr>
                  <th className="px-4 py-3">Booking Ref</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Discounts</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DAC8]">
                {paymentRecords.slice(0, 100).map((p) => (
                  <tr key={p.id} className="hover:bg-[#FAF7F2]/60">
                    <td className="px-4 py-3 font-mono font-semibold text-[#141210]">
                      {p.bookingReference}
                    </td>
                    <td className="px-4 py-3">{p.customerName}</td>
                    <td className="px-4 py-3 font-semibold text-[#116B3C]">
                      AED {p.amountAed.toLocaleString('en-US')}
                    </td>
                    <td className="px-4 py-3 text-[#B8531E]">
                      AED {p.discountAed.toLocaleString('en-US')}
                    </td>
                    <td className="px-4 py-3 capitalize">{p.paymentMethod.replace('_', ' ')}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded border px-2 py-0.5 text-[10px] font-semibold uppercase ${paymentStatusBadgeClass(
                          p.paymentStatus
                        )}`}
                      >
                        {p.paymentStatus.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[#5D554B]">
                      {formatDubaiDateTimeLabel(p.updatedAt || p.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function AdminWebsiteSettingsPanel({
  settings,
  onSaveSettings,
  databaseStatus,
  onTestDatabase,
  onSyncDefaults,
  syncingDefaults = false,
}: {
  settings: SiteSettings | null;
  onSaveSettings: (patch: Partial<SiteSettings>) => Promise<void>;
  databaseStatus?: {
    connected: boolean;
    storageMode: string;
    message?: string | null;
  };
  onTestDatabase?: () => Promise<void>;
  onSyncDefaults?: () => Promise<void>;
  syncingDefaults?: boolean;
}) {
  const [draft, setDraft] = useState<Partial<SiteSettings>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (settings) {
      setDraft({ ...settings });
    }
  }, [settings]);

  if (!settings) {
    return (
      <div className="rounded-xl border border-[#D2C0A4] bg-white p-10 text-center text-xs text-[#5D554B]">
        Loading website configuration...
      </div>
    );
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveSettings(draft);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D2C0A4] bg-white p-5">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#141210] flex items-center gap-2">
            <Globe className="h-5 w-5 text-[#B8531E]" aria-hidden="true" />
            <span>Website &amp; Storefront Settings</span>
          </h2>
          <p className="text-xs text-[#5D554B]">
            Configure live business contact details, WhatsApp number, top announcement bar, and hero messaging.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#B8531E] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#943F13] cursor-pointer disabled:opacity-60 min-h-[38px]"
        >
          <Settings className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{saving ? 'Saving Settings…' : 'Save & Sync Storefront'}</span>
        </button>
      </div>

      {/* Brand & Contact Channels */}
      <div className="rounded-xl border border-[#D2C0A4] bg-white p-5 space-y-4">
        <h3 className="font-display text-lg font-semibold text-[#141210] border-b border-[#E5DAC8] pb-2">
          Brand Identity &amp; Support Contact
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
              Brand Name
            </label>
            <input
              type="text"
              required
              value={draft.brandName || ''}
              onChange={(e) => setDraft((p) => ({ ...p, brandName: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm text-[#141210]"
            />
          </div>
          <div>
            <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
              Legal / Business Name
            </label>
            <input
              type="text"
              required
              value={draft.businessName || ''}
              onChange={(e) => setDraft((p) => ({ ...p, businessName: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm text-[#141210]"
            />
          </div>
          <div>
            <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
              Tagline
            </label>
            <input
              type="text"
              value={draft.tagline || ''}
              onChange={(e) => setDraft((p) => ({ ...p, tagline: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm text-[#141210]"
            />
          </div>

          <div>
            <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
              WhatsApp Number (Digits Only)
            </label>
            <input
              type="text"
              required
              value={draft.whatsappNumber || ''}
              onChange={(e) => setDraft((p) => ({ ...p, whatsappNumber: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm font-mono tabular-nums"
            />
          </div>
          <div>
            <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
              WhatsApp Display Format
            </label>
            <input
              type="text"
              value={draft.whatsappDisplay || ''}
              onChange={(e) => setDraft((p) => ({ ...p, whatsappDisplay: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
              Support Phone Display
            </label>
            <input
              type="text"
              value={draft.phoneDisplay || ''}
              onChange={(e) => setDraft((p) => ({ ...p, phoneDisplay: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm tabular-nums"
            />
          </div>

          <div>
            <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
              Business Email
            </label>
            <input
              type="email"
              value={draft.businessEmail || ''}
              onChange={(e) => setDraft((p) => ({ ...p, businessEmail: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm text-[#141210]"
            />
          </div>
          <div>
            <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
              Operating Hours
            </label>
            <input
              type="text"
              value={draft.operatingHours || ''}
              onChange={(e) => setDraft((p) => ({ ...p, operatingHours: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm text-[#141210]"
            />
          </div>
          <div>
            <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
              Location Label
            </label>
            <input
              type="text"
              value={draft.locationLabel || ''}
              onChange={(e) => setDraft((p) => ({ ...p, locationLabel: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm text-[#141210]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
              Default WhatsApp Greeting Message
            </label>
            <input
              type="text"
              value={draft.whatsappDefaultMessage || ''}
              onChange={(e) => setDraft((p) => ({ ...p, whatsappDefaultMessage: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm text-[#141210]"
            />
          </div>

          <div>
            <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
              Google Review URL
            </label>
            <input
              type="url"
              value={draft.googleReviewUrl || ''}
              onChange={(e) => setDraft((p) => ({ ...p, googleReviewUrl: e.target.value }))}
              placeholder="https://g.page/r/..."
              className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm text-[#141210]"
            />
          </div>
        </div>
      </div>

      {/* Storefront Announcement Bar & Hero Messaging */}
      <div className="rounded-xl border border-[#D2C0A4] bg-white p-5 space-y-4">
        <h3 className="font-display text-lg font-semibold text-[#141210] border-b border-[#E5DAC8] pb-2">
          Announcement Bar, Hero Copy &amp; Child Policy
        </h3>

        <label className="inline-flex items-center gap-2.5 rounded-lg border border-[#E5DAC8] bg-[#FAF7F2] px-3.5 py-2.5 font-semibold text-[#141210] cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(draft.announcementEnabled)}
            onChange={(e) =>
              setDraft((p) => ({ ...p, announcementEnabled: e.target.checked }))
            }
            className="h-4 w-4 accent-[#B8531E]"
          />
          <span>Display Top Storefront Announcement Bar</span>
        </label>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
              Announcement Text
            </label>
            <input
              type="text"
              value={draft.announcementText || ''}
              onChange={(e) => setDraft((p) => ({ ...p, announcementText: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm text-[#141210]"
            />
          </div>
          <div>
            <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
              Announcement Link
            </label>
            <input
              type="text"
              value={draft.announcementLink || ''}
              onChange={(e) => setDraft((p) => ({ ...p, announcementLink: e.target.value }))}
              placeholder="/packages"
              className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm text-[#141210]"
            />
          </div>

          <div>
            <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
              Hero Eyebrow Override
            </label>
            <input
              type="text"
              value={draft.heroEyebrow || ''}
              onChange={(e) => setDraft((p) => ({ ...p, heroEyebrow: e.target.value }))}
              placeholder="Leave blank for default"
              className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm text-[#141210]"
            />
          </div>
          <div>
            <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
              Hero Headline Line 1 Override
            </label>
            <input
              type="text"
              value={draft.heroHeadlineLine1 || ''}
              onChange={(e) => setDraft((p) => ({ ...p, heroHeadlineLine1: e.target.value }))}
              placeholder="Leave blank for default"
              className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm text-[#141210]"
            />
          </div>
          <div>
            <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
              Hero Headline Line 2 Override
            </label>
            <input
              type="text"
              value={draft.heroHeadlineLine2 || ''}
              onChange={(e) => setDraft((p) => ({ ...p, heroHeadlineLine2: e.target.value }))}
              placeholder="Leave blank for default"
              className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm text-[#141210]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
              Hero Supporting Text Override
            </label>
            <input
              type="text"
              value={draft.heroSupporting || ''}
              onChange={(e) => setDraft((p) => ({ ...p, heroSupporting: e.target.value }))}
              placeholder="Leave blank for default"
              className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm text-[#141210]"
            />
          </div>

          <div>
            <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
              Free Child Max Age (Default 5)
            </label>
            <input
              type="number"
              min={1}
              max={12}
              value={draft.childFreeMaxAge ?? 5}
              onChange={(e) =>
                setDraft((p) => ({ ...p, childFreeMaxAge: Number(e.target.value) || 5 }))
              }
              className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm tabular-nums"
            />
            <p className="mt-1 text-[11px] text-[#5D554B]">
              Children aged 1–{draft.childFreeMaxAge ?? 5} ride free; older guests pay regular fare.
            </p>
          </div>
        </div>
      </div>

      {/* Cloud Sync & Backup Verification */}
      {databaseStatus && (
        <div className="rounded-xl border border-[#D2C0A4] bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5DAC8] pb-3">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#141210] flex items-center gap-2">
                <Database className="h-4 w-4 text-[#B8531E]" aria-hidden="true" />
                <span>Cloud Sync Status</span>
              </h3>
              <p className="text-xs text-[#5D554B]">
                Check live Firebase Firestore connectivity and safely initialize missing default records without overwriting existing entries.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {onTestDatabase && (
                <button
                  type="button"
                  onClick={() => void onTestDatabase()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3.5 py-2 text-xs font-semibold text-[#141210] hover:bg-[#F2ECE1] cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Check Connection</span>
                </button>
              )}
              {onSyncDefaults && (
                <button
                  type="button"
                  disabled={syncingDefaults}
                  onClick={() => void onSyncDefaults()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#141210] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B8531E] cursor-pointer disabled:opacity-60"
                >
                  <Database className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {syncingDefaults ? 'Syncing Records…' : 'Sync Default Records'}
                  </span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
            <div className="rounded-lg border border-[#E5DAC8] bg-[#FAF7F2] p-3">
              <p className="font-semibold text-[#5D554B]">Cloud Database</p>
              <p
                className={`mt-1 font-semibold ${
                  databaseStatus.connected ? 'text-[#116B3C]' : 'text-[#92400E]'
                }`}
              >
                {databaseStatus.connected
                  ? 'Connected (Firebase)'
                  : 'Standby (Local storage active)'}
              </p>
            </div>
            <div className="rounded-lg border border-[#E5DAC8] bg-[#FAF7F2] p-3">
              <p className="font-semibold text-[#5D554B]">Session Verification</p>
              <p className="mt-1 font-semibold text-[#116B3C]">Active</p>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}

export interface AdminHistoricalReviewImportInput {
  customerName: string;
  customerLocation?: string;
  source: CustomerReviewSource;
  rating: number;
  reviewText: string;
  submittedAt: string;
  packageId?: string;
  packageName?: string;
  travelDate?: string;
  travelerType?: string;
  bookingReference?: string;
  isVerifiedBooking?: boolean;
  isFeatured?: boolean;
  status?: CustomerReviewStatus;
}

export function AdminReviewsModerationPanel({
  reviews,
  packages,
  onUpdateReview,
  onImportReviews,
  onDeleteReview,
}: {
  reviews: CustomerReview[];
  packages: ManagedSafariPackage[];
  onUpdateReview: (
    id: string,
    patch: { status?: CustomerReviewStatus; isFeatured?: boolean }
  ) => Promise<void>;
  onImportReviews: (items: AdminHistoricalReviewImportInput[]) => Promise<{ insertedCount: number }>;
  onDeleteReview: (id: string) => Promise<void>;
}) {
  const [filter, setFilter] = useState<
    'all' | 'pending' | 'approved' | 'rejected' | 'company' | 'google' | 'featured'
  >('all');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [importMode, setImportMode] = useState<'single' | 'json'>('single');
  const [importing, setImporting] = useState(false);
  const [importFeedback, setImportFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  // Single historical import state
  const [impSource, setImpSource] = useState<CustomerReviewSource>('company');
  const [impName, setImpName] = useState('');
  const [impLocation, setImpLocation] = useState('');
  const [impRating, setImpRating] = useState('5');
  const [impSubmittedAt, setImpSubmittedAt] = useState('');
  const [impPackageId, setImpPackageId] = useState('');
  const [impTravelerType, setImpTravelerType] = useState('');
  const [impVerified, setImpVerified] = useState(false);
  const [impFeatured, setImpFeatured] = useState(false);
  const [impReviewText, setImpReviewText] = useState('');
  const [jsonBatchInput, setJsonBatchInput] = useState('');

  const counts = useMemo(() => {
    const pending = reviews.filter((r) => (r.status || 'approved') === 'pending').length;
    const approved = reviews.filter((r) => (r.status || 'approved') === 'approved').length;
    const rejected = reviews.filter((r) => r.status === 'rejected').length;
    const company = reviews.filter((r) => (r.source || 'company') === 'company').length;
    const google = reviews.filter((r) => r.source === 'google').length;
    const featured = reviews.filter(
      (r) => Boolean(r.isFeatured) && (r.status || 'approved') === 'approved'
    ).length;
    return { all: reviews.length, pending, approved, rejected, company, google, featured };
  }, [reviews]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reviews.filter((rev) => {
      const status = rev.status || 'approved';
      const source = rev.source || 'company';
      if (filter === 'pending' && status !== 'pending') return false;
      if (filter === 'approved' && status !== 'approved') return false;
      if (filter === 'rejected' && status !== 'rejected') return false;
      if (filter === 'company' && source !== 'company') return false;
      if (filter === 'google' && source !== 'google') return false;
      if (filter === 'featured' && !(rev.isFeatured && status === 'approved')) return false;
      if (!q) return true;
      return (
        rev.customerName.toLowerCase().includes(q) ||
        rev.reviewText.toLowerCase().includes(q) ||
        (rev.customerLocation || '').toLowerCase().includes(q) ||
        (rev.packageName || '').toLowerCase().includes(q)
      );
    });
  }, [reviews, filter, search]);

  const handleSingleImport = async (e: FormEvent) => {
    e.preventDefault();
    setImportFeedback(null);
    if (!impSubmittedAt) {
      setImportFeedback({
        type: 'err',
        text: 'Original submission date is required for historical reviews.',
      });
      return;
    }
    const chosenPkg = packages.find((p) => p.id === impPackageId);
    setImporting(true);
    try {
      const res = await onImportReviews([
        {
          customerName: impName.trim(),
          customerLocation: impLocation.trim() || undefined,
          source: impSource,
          rating: Number(impRating),
          reviewText: impReviewText.trim(),
          submittedAt: new Date(`${impSubmittedAt}T12:00:00Z`).toISOString(),
          packageId: chosenPkg?.id || undefined,
          packageName: chosenPkg?.name || undefined,
          travelerType: impTravelerType || undefined,
          isVerifiedBooking: impVerified,
          isFeatured: impFeatured,
          status: 'approved',
        },
      ]);
      setImportFeedback({
        type: 'ok',
        text: `Imported ${res.insertedCount} verified historical review cleanly.`,
      });
      setImpName('');
      setImpLocation('');
      setImpSubmittedAt('');
      setImpPackageId('');
      setImpTravelerType('');
      setImpVerified(false);
      setImpFeatured(false);
      setImpReviewText('');
    } catch (err) {
      setImportFeedback({ type: 'err', text: (err as Error).message });
    } finally {
      setImporting(false);
    }
  };

  const handleBatchImport = async (e: FormEvent) => {
    e.preventDefault();
    setImportFeedback(null);
    setImporting(true);
    try {
      const parsed = JSON.parse(jsonBatchInput);
      const items = Array.isArray(parsed) ? parsed : [parsed];
      const res = await onImportReviews(items as AdminHistoricalReviewImportInput[]);
      setImportFeedback({
        type: 'ok',
        text: `Imported ${res.insertedCount} historical review(s) preserving original dates & sources.`,
      });
      setJsonBatchInput('');
    } catch (err) {
      setImportFeedback({
        type: 'err',
        text: (err as Error).message || 'Invalid JSON array.',
      });
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-[#D2C0A4] bg-white shadow-xs overflow-hidden">
        <div className="border-b border-[#E5DAC8] p-5 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#141210] flex items-center gap-2">
                <Star className="h-5 w-5 text-[#B8531E]" aria-hidden="true" />
                <span>Customer Reviews Moderation &amp; Source Manager</span>
              </h2>
              <p className="text-xs text-[#5D554B] tabular-nums">
                {counts.pending} awaiting approval · {counts.approved} published ·{' '}
                {counts.featured}/5 homepage featured · Company ({counts.company}) &amp; Google (
                {counts.google}) kept separate
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-56">
                <Search
                  className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5D554B]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search reviewer or text..."
                  className="w-full rounded-xl border border-[#D2C0A4] bg-[#FAF7F2] ps-8 pe-3 py-1.5 text-xs text-[#141210] min-h-[38px]"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  setImportOpen((p) => !p);
                  setImportFeedback(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#B8531E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#943F13] cursor-pointer min-h-[38px]"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{importOpen ? 'Close Import' : 'Import Historical Reviews'}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: `All (${counts.all})` },
                { id: 'pending', label: `Pending Approval (${counts.pending})` },
                { id: 'approved', label: `Approved (${counts.approved})` },
                { id: 'featured', label: `Featured (${counts.featured}/5)` },
                { id: 'company', label: `Company Reviews (${counts.company})` },
                { id: 'google', label: `Google Reviews (${counts.google})` },
                { id: 'rejected', label: `Rejected (${counts.rejected})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
                  filter === tab.id
                    ? 'bg-[#141210] text-white'
                    : 'border border-[#E5DAC8] bg-[#FAF7F2] text-[#5D554B] hover:bg-[#F2ECE1]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Historical Import Drawer */}
        {importOpen && (
          <div className="border-b border-[#E5DAC8] bg-[#FAF7F2] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[#141210]">
                  Import Genuine Historical Customer Feedback
                </h3>
                <p className="text-xs text-[#5D554B]">
                  Preserve original submission dates and classify Company vs Google reviews separately.
                </p>
              </div>
              <div className="inline-flex rounded-lg border border-[#D2C0A4] bg-white p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setImportMode('single')}
                  className={`rounded-md px-3 py-1 font-semibold cursor-pointer ${
                    importMode === 'single' ? 'bg-[#141210] text-white' : 'text-[#5D554B]'
                  }`}
                >
                  Single Entry
                </button>
                <button
                  type="button"
                  onClick={() => setImportMode('json')}
                  className={`rounded-md px-3 py-1 font-semibold cursor-pointer ${
                    importMode === 'json' ? 'bg-[#141210] text-white' : 'text-[#5D554B]'
                  }`}
                >
                  Batch JSON
                </button>
              </div>
            </div>

            {importFeedback && (
              <div
                role="status"
                className={`rounded-lg border px-3.5 py-2.5 text-xs font-semibold ${
                  importFeedback.type === 'ok'
                    ? 'border-[#116B3C]/30 bg-[#116B3C]/10 text-[#116B3C]'
                    : 'border-[#B91C1C]/30 bg-[#FEF2F2] text-[#B91C1C]'
                }`}
              >
                {importFeedback.text}
              </div>
            )}

            {importMode === 'single' ? (
              <form onSubmit={handleSingleImport} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <CustomSelect
                      label="Review Source *"
                      value={impSource}
                      onChange={(val) => setImpSource(val as CustomerReviewSource)}
                      options={[
                        { value: 'company', label: 'Company-Owned Review' },
                        { value: 'google', label: 'Google-Sourced Review' },
                      ]}
                    />
                  </div>
                  <div>
                    <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
                      Customer Name *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={impName}
                      onChange={(e) => setImpName(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-white px-3 py-2 text-sm text-[#141210] min-h-[40px]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
                      Location (Optional)
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      value={impLocation}
                      onChange={(e) => setImpLocation(e.target.value)}
                      placeholder="City / Country"
                      className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-white px-3 py-2 text-sm text-[#141210] min-h-[40px]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                  <div>
                    <CustomSelect
                      label="Star Rating *"
                      value={impRating}
                      onChange={setImpRating}
                      options={[
                        { value: '5', label: '5 Stars' },
                        { value: '4', label: '4 Stars' },
                        { value: '3', label: '3 Stars' },
                        { value: '2', label: '2 Stars' },
                        { value: '1', label: '1 Star' },
                      ]}
                    />
                  </div>
                  <div>
                    <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
                      Original Date *
                    </label>
                    <input
                      type="date"
                      required
                      max={new Date().toISOString().slice(0, 10)}
                      value={impSubmittedAt}
                      onChange={(e) => setImpSubmittedAt(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-white px-3 py-2 text-sm text-[#141210] min-h-[40px]"
                    />
                  </div>
                  <div>
                    <CustomSelect
                      label="Package (Optional)"
                      value={impPackageId}
                      onChange={setImpPackageId}
                      options={[
                        { value: '', label: 'General Safari' },
                        ...packages.map((p) => ({ value: p.id, label: p.name })),
                      ]}
                    />
                  </div>
                  <div>
                    <CustomSelect
                      label="Traveler Type"
                      value={impTravelerType}
                      onChange={setImpTravelerType}
                      options={[
                        { value: '', label: 'Unspecified' },
                        { value: 'couple', label: 'Couple' },
                        { value: 'family', label: 'Family' },
                        { value: 'solo', label: 'Solo' },
                        { value: 'group', label: 'Group' },
                      ]}
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
                    Genuine Customer Feedback *
                  </label>
                  <textarea
                    rows={3}
                    required
                    maxLength={2000}
                    value={impReviewText}
                    onChange={(e) => setImpReviewText(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-white px-3 py-2 text-sm text-[#141210]"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-4">
                    <label className="inline-flex items-center gap-2 font-semibold text-[#141210] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={impVerified}
                        onChange={(e) => setImpVerified(e.target.checked)}
                        className="h-4 w-4 accent-[#B8531E]"
                      />
                      <span>Verified Guest</span>
                    </label>
                    <label className="inline-flex items-center gap-2 font-semibold text-[#141210] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={impFeatured}
                        onChange={(e) => setImpFeatured(e.target.checked)}
                        className="h-4 w-4 accent-[#B8531E]"
                      />
                      <span>Feature on Homepage (max 5)</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={importing}
                    className="rounded-lg bg-[#141210] px-5 py-2 text-xs font-semibold text-white hover:bg-[#B8531E] cursor-pointer disabled:opacity-60"
                  >
                    {importing ? 'Importing…' : 'Save Historical Review'}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleBatchImport} className="space-y-3 text-xs">
                <p className="text-[#5D554B]">
                  Paste a JSON array of real exported reviews. Required keys per item:{' '}
                  <code className="rounded bg-white px-1 py-0.5 font-mono">customerName</code>,{' '}
                  <code className="rounded bg-white px-1 py-0.5 font-mono">
                    source (&quot;company&quot; | &quot;google&quot;)
                  </code>
                  , <code className="rounded bg-white px-1 py-0.5 font-mono">rating (1-5)</code>,{' '}
                  <code className="rounded bg-white px-1 py-0.5 font-mono">
                    submittedAt (ISO/YYYY-MM-DD)
                  </code>
                  , <code className="rounded bg-white px-1 py-0.5 font-mono">reviewText</code>.
                </p>
                <textarea
                  rows={5}
                  required
                  value={jsonBatchInput}
                  onChange={(e) => setJsonBatchInput(e.target.value)}
                  placeholder='[{"customerName":"...","source":"google","rating":5,"submittedAt":"2024-11-18","reviewText":"...","isFeatured":false}]'
                  className="w-full rounded-lg border border-[#D2C0A4] bg-white p-3 font-mono text-xs text-[#141210]"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={importing}
                    className="rounded-lg bg-[#141210] px-5 py-2 text-xs font-semibold text-white hover:bg-[#B8531E] cursor-pointer disabled:opacity-60"
                  >
                    {importing ? 'Importing Batch…' : 'Import JSON Batch'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* Reviews Queue & Catalog */}
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-[#5D554B]">
            {reviews.length === 0
              ? 'No customer reviews recorded yet. Newly submitted reviews appear here for moderation, and historical reviews can be imported above.'
              : 'No reviews match the selected filter or search.'}
          </div>
        ) : (
          <div className="divide-y divide-[#E5DAC8]">
            {filtered.map((rev) => {
              const status = rev.status || 'approved';
              const source = rev.source || 'company';
              const originalDate = formatDubaiDateTimeLabel(rev.submittedAt || rev.createdAt);
              return (
                <div key={rev.id} className="p-5 space-y-3">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm text-[#141210]">
                          {rev.customerName}
                        </span>
                        <span
                          className={`rounded border px-2 py-0.5 text-[10px] font-semibold uppercase ${
                            source === 'google'
                              ? 'border-[#1A73E8]/30 bg-[#1A73E8]/10 text-[#1A73E8]'
                              : 'border-[#B8531E]/30 bg-[#FAF7F2] text-[#943F13]'
                          }`}
                        >
                          {source === 'google' ? 'Google Review' : 'Company Review'}
                        </span>
                        <span
                          className={`rounded border px-2 py-0.5 text-[10px] font-semibold uppercase ${
                            status === 'approved'
                              ? 'border-[#116B3C]/30 bg-[#116B3C]/10 text-[#116B3C]'
                              : status === 'rejected'
                              ? 'border-[#B91C1C]/30 bg-[#FEF2F2] text-[#991B1B]'
                              : 'border-[#B45309]/40 bg-[#FEF3C7] text-[#92400E]'
                          }`}
                        >
                          {status}
                        </span>
                        {rev.isFeatured && status === 'approved' && (
                          <span className="rounded border border-[#C68B3C]/50 bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-semibold text-[#92400E]">
                            Homepage Featured
                          </span>
                        )}
                        {rev.isVerifiedBooking && (
                          <span className="inline-flex items-center gap-1 rounded border border-[#116B3C]/30 bg-[#116B3C]/10 px-2 py-0.5 text-[10px] font-semibold text-[#116B3C]">
                            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                            Verified
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5D554B] tabular-nums">
                        <span className="font-semibold text-[#B45309]">{rev.rating} ★</span>
                        <span>Original Date: {originalDate}</span>
                        {rev.customerLocation && <span>{rev.customerLocation}</span>}
                        {rev.packageName && <span>{rev.packageName}</span>}
                        {rev.bookingReference && (
                          <span className="font-mono text-[#141210]">{rev.bookingReference}</span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {status !== 'approved' && (
                        <button
                          type="button"
                          disabled={busyId === rev.id}
                          onClick={async () => {
                            setBusyId(rev.id);
                            try {
                              await onUpdateReview(rev.id, { status: 'approved' });
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="rounded-lg bg-[#116B3C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0C502C] cursor-pointer disabled:opacity-60"
                        >
                          Approve
                        </button>
                      )}
                      {status !== 'rejected' && (
                        <button
                          type="button"
                          disabled={busyId === rev.id}
                          onClick={async () => {
                            setBusyId(rev.id);
                            try {
                              await onUpdateReview(rev.id, { status: 'rejected' });
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="rounded-lg border border-[#B91C1C]/30 bg-[#FEF2F2] px-3 py-1.5 text-xs font-semibold text-[#991B1B] hover:bg-[#FEE2E2] cursor-pointer disabled:opacity-60"
                        >
                          Reject
                        </button>
                      )}
                      {status === 'approved' && (
                        <button
                          type="button"
                          disabled={busyId === rev.id}
                          onClick={async () => {
                            setBusyId(rev.id);
                            try {
                              await onUpdateReview(rev.id, { isFeatured: !rev.isFeatured });
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-60 ${
                            rev.isFeatured
                              ? 'border-[#C68B3C] bg-[#FEF3C7] text-[#92400E]'
                              : 'border-[#D2C0A4] bg-[#FAF7F2] text-[#141210] hover:bg-[#F2ECE1]'
                          }`}
                        >
                          {rev.isFeatured ? 'Unfeature' : 'Feature on Home'}
                        </button>
                      )}
                      {confirmDeleteId === rev.id ? (
                        <button
                          type="button"
                          disabled={busyId === rev.id}
                          onClick={async () => {
                            setBusyId(rev.id);
                            try {
                              await onDeleteReview(rev.id);
                              setConfirmDeleteId(null);
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="rounded-lg bg-[#B91C1C] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                        >
                          Confirm Delete
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(rev.id)}
                          aria-label={`Delete review by ${rev.customerName}`}
                          className="rounded-lg border border-[#E5DAC8] p-1.5 text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="rounded-lg border border-[#E5DAC8] bg-[#FAF7F2] p-3 text-xs leading-relaxed text-[#221E1A] whitespace-pre-wrap break-words">
                    {rev.reviewText}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function AdminGalleryPanel({
  uploadToken,
  items,
  onSaveItem,
  onDeleteItem,
}: {
  items: ManagedGalleryAsset[];
  uploadToken?: string;
  onSaveItem: (item: {
    id?: string;
    src: string;
    alt: string;
    caption: string;
    category: ManagedGalleryAsset['category'];
    sortOrder: number;
    isPublished: boolean;
  }) => Promise<void>;
  onDeleteItem: (id: string) => Promise<void>;
}) {
  const [src, setSrc] = useState('');
  const [caption, setCaption] = useState('');
  const [alt, setAlt] = useState('');
  const [category, setCategory] = useState<ManagedGalleryAsset['category']>('landscapes');
  const [sortOrder, setSortOrder] = useState('10');
  const [isPublished, setIsPublished] = useState(true);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const resetForm = () => {
    setEditingId(undefined);
    setSrc('');
    setCaption('');
    setAlt('');
    setCategory('landscapes');
    setSortOrder('10');
    setIsPublished(true);
    setError('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!src.trim()) {
      setError('Enter a valid hosted image URL or site asset path.');
      return;
    }
    setSaving(true);
    try {
      await onSaveItem({
        id: editingId,
        src: src.trim(),
        alt: alt.trim() || caption.trim() || 'Dubai Desert Safari Gallery',
        caption: caption.trim() || alt.trim() || 'Lahbab Red Dunes',
        category,
        sortOrder: Number(sortOrder) || 100,
        isPublished,
      });
      resetForm();
    } catch (err) {
      setError((err as Error).message || 'Could not save gallery item.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="rounded-xl border border-[#D2C0A4] bg-white p-5 space-y-4 text-xs">
        <div className="flex items-center justify-between border-b border-[#E5DAC8] pb-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#141210] flex items-center gap-2">
              <Image className="h-5 w-5 text-[#B8531E]" aria-hidden="true" />
              <span>{editingId ? 'Edit Gallery Photo' : 'Add Gallery Photography'}</span>
            </h2>
            <p className="text-xs text-[#5D554B]">
              Attach hosted image URLs or website asset paths synced to the public gallery.
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border border-[#D2C0A4] px-3 py-1.5 font-semibold text-[#141210] cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
              Hosted Image URL or Asset Path *
            </label>
            {uploadToken && <AdminImageUpload token={uploadToken} folder="gallery" onUploaded={setSrc} />}
            <div className="mt-1">
              <input
                type="text"
                value={src}
                onChange={(e) => setSrc(e.target.value)}
                placeholder="https://... or /assets/..."
                className="w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-xs text-[#141210]"
              />
            </div>
          </div>

          <div>
            <CustomSelect
              label="Category"
              value={category}
              onChange={(v) => setCategory(v as ManagedGalleryAsset['category'])}
              options={[
                { value: 'landscapes', label: 'Red Dune Landscapes' },
                { value: 'vehicles', label: '4x4s, Buggies & Quads' },
                { value: 'camp', label: 'Desert Camp & BBQ' },
                { value: 'experiences', label: 'Camel & Sunset Experiences' },
              ]}
            />
          </div>

          <div>
            <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
              Caption
            </label>
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Golden Hour in Lahbab Red Dunes"
              className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-xs text-[#141210]"
            />
          </div>

          <div>
            <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
              Accessibility Alt Text
            </label>
            <input
              type="text"
              value={alt}
              onChange={(e) => setAlt(e.target.value)}
              placeholder="4x4 Land Cruiser crossing red sand dune crest at sunset"
              className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-xs text-[#141210]"
            />
          </div>

          <div className="flex items-end gap-3">
            <div className="w-24">
              <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
                Order
              </label>
              <input
                type="number"
                min={1}
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-xs tabular-nums"
              />
            </div>
            <label className="inline-flex items-center gap-2 pb-2 font-semibold text-[#141210] cursor-pointer">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="h-4 w-4 accent-[#B8531E]"
              />
              <span>Published</span>
            </label>
          </div>
        </div>

        {error && (
          <p role="alert" className="text-xs font-semibold text-[#B91C1C]">
            {error}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#B8531E] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#943F13] cursor-pointer disabled:opacity-60"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{saving ? 'Saving…' : editingId ? 'Update Photo' : 'Add to Gallery'}</span>
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="rounded-xl border border-[#D2C0A4] bg-white overflow-hidden shadow-xs flex flex-col"
          >
            <div className="aspect-[16/10] bg-[#141210]/10 overflow-hidden">
              <img
                src={item.src}
                alt={item.alt}
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="p-4 flex-1 flex flex-col justify-between gap-3 text-xs">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded border border-[#D2C0A4] bg-[#FAF7F2] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#5D554B]">
                    {item.category}
                  </span>
                  <span
                    className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${
                      item.isPublished !== false
                        ? 'border-[#116B3C]/30 bg-[#116B3C]/10 text-[#116B3C]'
                        : 'border-[#B91C1C]/30 bg-[#FEF2F2] text-[#991B1B]'
                    }`}
                  >
                    {item.isPublished !== false ? 'Published' : 'Hidden'}
                  </span>
                </div>
                <p className="mt-2 font-semibold text-[#141210]">{item.caption || item.title}</p>
                <p className="mt-0.5 text-[11px] text-[#5D554B] line-clamp-2">{item.alt}</p>
              </div>
              <div className="flex items-center justify-between border-t border-[#E5DAC8] pt-2.5">
                <span className="text-[11px] text-[#5D554B] tabular-nums">
                  Order #{item.sortOrder ?? 100}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(item.id);
                      setSrc(item.src);
                      setCaption(item.caption);
                      setAlt(item.alt);
                      setCategory(item.category);
                      setSortOrder(String(item.sortOrder ?? 100));
                      setIsPublished(item.isPublished !== false);
                    }}
                    className="rounded border border-[#D2C0A4] px-2.5 py-1 text-[11px] font-semibold text-[#141210] hover:bg-[#FAF7F2] cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDeleteItem(item.id)}
                    className="rounded border border-[#B91C1C]/30 bg-[#FEF2F2] px-2.5 py-1 text-[11px] font-semibold text-[#991B1B] hover:bg-[#FEE2E2] cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminActivityLogsPanel({ logs }: { logs: AdminActivityLog[] }) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter(
      (l) =>
        l.actorEmail.toLowerCase().includes(q) ||
        l.action.toLowerCase().includes(q) ||
        l.targetCollection.toLowerCase().includes(q) ||
        l.summary.toLowerCase().includes(q)
    );
  }, [logs, search]);

  const headers = ['Timestamp', 'Actor', 'Action', 'Collection', 'Target ID', 'Summary'];
  const rows = () =>
    filtered.map((l) => [
      l.createdAt,
      l.actorEmail,
      l.action,
      l.targetCollection,
      l.targetId || '',
      l.summary,
    ]);

  return (
    <div className="rounded-xl border border-[#D2C0A4] bg-white shadow-xs overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-[#E5DAC8] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#141210] flex items-center gap-2">
            <Activity className="h-5 w-5 text-[#B8531E]" aria-hidden="true" />
            <span>Admin Activity Audit Logs</span>
          </h2>
          <p className="text-xs text-[#5D554B] tabular-nums">
            {logs.length} immutable administrative actions logged
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5D554B]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter actor, action, collection..."
              className="w-full rounded-xl border border-[#D2C0A4] bg-[#FAF7F2] ps-8 pe-3 py-1.5 text-xs text-[#141210] min-h-[38px]"
            />
          </div>
          <button
            type="button"
            onClick={() =>
              downloadCsvFile(
                `dubai-safari-activity-logs-${new Date().toISOString().slice(0, 10)}.csv`,
                headers,
                rows()
              )
            }
            className="inline-flex items-center gap-1 rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-xs font-semibold text-[#141210] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={() =>
              downloadExcelFile(
                `dubai-safari-activity-logs-${new Date().toISOString().slice(0, 10)}.xlsx`,
                'Activity Logs',
                headers,
                rows()
              )
            }
            className="inline-flex items-center gap-1 rounded-lg bg-[#116B3C] px-3 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Excel</span>
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-10 text-center text-xs text-[#5D554B]">
          No administrative activity recorded yet. Changes to bookings, packages, gallery, settings, and reviews appear here.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="border-b border-[#E5DAC8] bg-[#FAF7F2] text-[11px] font-semibold uppercase tracking-wider text-[#5D554B]">
              <tr>
                <th className="px-4 py-3">Time (Dubai)</th>
                <th className="px-4 py-3">Admin</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Collection</th>
                <th className="px-4 py-3">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DAC8]">
              {filtered.map((log) => (
                <tr key={log.id} className="hover:bg-[#FAF7F2]/60">
                  <td className="px-4 py-3 whitespace-nowrap text-[#5D554B]">
                    {formatDubaiDateTimeLabel(log.createdAt)}
                  </td>
                  <td className="px-4 py-3 font-medium text-[#141210]">{log.actorEmail}</td>
                  <td className="px-4 py-3">
                    <span className="rounded border border-[#D2C0A4] bg-[#FAF7F2] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#141210]">
                      {log.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-[#5D554B]">
                    {log.targetCollection}
                  </td>
                  <td className="px-4 py-3 text-[#221E1A]">{log.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

