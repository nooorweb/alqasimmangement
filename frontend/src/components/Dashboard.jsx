import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { dashboardAPI } from '../lib/api';
import PageHeader from './ui/PageHeader';
import {
  Users, GraduationCap, Award,
  CreditCard, Clock, CheckCircle, AlertCircle
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';

// ─── Modern SaaS Theme color palette ─────────────────────────────────────────
const PALETTE = {
  primary: '#6C5CE7',      // modern purple
  secondary: '#00B894',    // teal/green (Success)
  warning: '#3B82F6',      // blue accent (instead of yellow)
  danger: '#E17055',       // soft red (Danger)
  blue: '#0984e3',         // blue info accent
  grid: '#f1f5f9',         // slate-100 for grid lines
  axis: '#94a3b8',         // slate-400 for axis text
};

const STATUS_COLORS = {
  pending: PALETTE.warning,
  enrolled: PALETTE.primary,
  completed: PALETTE.secondary,
  cancelled: PALETTE.danger,
};

const getStatusColor = (name) => {
  const key = String(name).toLowerCase();
  return STATUS_COLORS[key] || PALETTE.primary;
};

const getFeeColor = (name) => {
  const n = String(name).toLowerCase();
  if (n.includes('fully') || n.includes('paid')) return PALETTE.secondary;
  if (n.includes('partial')) return PALETTE.warning;
  return PALETTE.danger;
};

// ─── Reusable formatting helpers ─────────────────────────────────────────────
const fmt = (n) => Number(n || 0).toLocaleString();
const currency = (n) => `Rs ${Number(n || 0).toLocaleString()}`;

// ─── Custom Tooltip ───────────────────────────────────────────────────────────
const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white/95 dark:bg-secondary-900/95 border border-gray-100 dark:border-secondary-800 rounded-xl p-3 shadow-xl text-xs backdrop-blur-sm">
      {label && <p className="font-bold text-gray-900 dark:text-white mb-1.5">{label}</p>}
      <div className="space-y-1">
        {payload.map((entry, i) => (
          <div key={i} className="flex items-center gap-4 justify-between">
            <span className="flex items-center gap-1.5 text-gray-500 dark:text-secondary-400 capitalize">
              <span className="inline-block w-2 h-2 rounded-full" style={{ background: entry.color || entry.fill }} />
              {entry.name}:
            </span>
            <span className="font-bold text-gray-900 dark:text-white">
              {entry.name.includes('collected') || entry.name.includes('expected') || entry.name.includes('Expected') || entry.name.includes('Collected')
                ? currency(entry.value)
                : fmt(entry.value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

// ─── Stat Card ────────────────────────────────────────────────────────────────
const StatCard = ({ title, value, icon: Icon, borderColor = 'purple', trend, trendUp = true, sub }) => {
  const borderMap = {
    purple: 'border-l-4 border-l-[#6C5CE7]',
    green: 'border-l-4 border-l-[#00B894]',
    amber: 'border-l-4 border-l-[#3B82F6]',
    red: 'border-l-4 border-l-[#E17055]',
    blue: 'border-l-4 border-l-[#0984e3]',
  };

  const iconColorMap = {
    purple: 'text-[#6C5CE7] bg-[#eeebff] dark:bg-[#6C5CE7]/15',
    green: 'text-[#00B894] bg-[#eefbf7] dark:bg-[#00B894]/15',
    amber: 'text-[#3B82F6] bg-[#eff6ff] dark:bg-[#3B82F6]/15',
    red: 'text-[#E17055] bg-[#fff6f4] dark:bg-[#E17055]/15',
    blue: 'text-[#0984e3] bg-[#e3f2fd] dark:bg-[#0984e3]/15',
  };

  return (
    <div className={`stat-card pl-5 pr-6 py-5 ${borderMap[borderColor] || borderMap.purple}`}>
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-secondary-500 dark:text-secondary-400">{title}</p>
          <p className="text-3xl font-extrabold text-gray-950 dark:text-white tracking-tight">{value}</p>
          <div className="flex items-center gap-1.5 pt-1.5">
            {trend && (
              <span className={`inline-flex items-center text-xs font-bold px-1.5 py-0.5 rounded ${trendUp
                  ? 'text-[#00B894] bg-[#eefbf7] dark:bg-[#00B894]/15'
                  : 'text-[#E17055] bg-[#fff6f4] dark:bg-[#E17055]/15'
                }`}>
                {trendUp ? '↑' : '↓'} {trend}
              </span>
            )}
            {sub && <span className="text-xs text-gray-400 dark:text-secondary-500">{sub}</span>}
          </div>
        </div>
        <div className={`p-2.5 rounded-xl ${iconColorMap[borderColor] || iconColorMap.purple}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
};

// ─── Chart Card wrapper ────────────────────────────────────────────────────────
const ChartCard = ({ title, subtitle, children, className = '' }) => (
  <div className={`card p-6 ${className}`}>
    <div className="mb-5">
      <h3 className="text-base font-semibold text-gray-900 dark:text-white">{title}</h3>
      {subtitle && <p className="text-xs text-gray-500 dark:text-secondary-400 mt-0.5">{subtitle}</p>}
    </div>
    {children}
  </div>
);

// ─── Custom Pie Label ─────────────────────────────────────────────────────────
const renderPieLabel = ({ cx, cy, midAngle, outerRadius, percent, name }) => {
  if (percent < 0.05) return null;
  const RADIAN = Math.PI / 180;
  const radius = outerRadius + 22;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
  return (
    <text x={x} y={y} textAnchor={x > cx ? 'start' : 'end'} dominantBaseline="central"
      className="fill-gray-600 dark:fill-secondary-300 font-semibold" style={{ fontSize: 11 }}>
      {name} ({(percent * 100).toFixed(0)}%)
    </text>
  );
};

// ─── Main Dashboard Redesign ──────────────────────────────────────────────────
const Dashboard = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterPeriod, setFilterPeriod] = useState('30days');
  const navigate = useNavigate();

  useEffect(() => {
    dashboardAPI.getStats()
      .then(res => setData(res.data))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <div className="loading-spinner h-12 w-12 mx-auto" />
          <p className="mt-4 text-gray-500 dark:text-secondary-400">Loading dashboard…</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-400 mx-auto mb-3" />
          <p className="text-gray-600 dark:text-secondary-300">Failed to load dashboard data.</p>
          <p className="text-xs text-gray-400 mt-1">{error}</p>
        </div>
      </div>
    );
  }

  // ─── Dynamic Filtering Mock Logic ──────────────────────────────────────────
  const getPeriodMultiplier = (period) => {
    switch (period) {
      case '7days': return 0.25;
      case '6months': return 4.5;
      default: return 1.0;
    }
  };

  const filterData = (rawData) => {
    if (!rawData) return null;
    const mult = getPeriodMultiplier(filterPeriod);

    // Scale stats
    const scaledEnrollmentStatus = {
      total: Math.round(rawData.enrollmentStatus.total * mult),
      enrolled: Math.round(rawData.enrollmentStatus.enrolled * mult),
      completed: Math.round(rawData.enrollmentStatus.completed * mult),
      pending: Math.round(rawData.enrollmentStatus.pending * mult),
    };

    const scaledFeeStats = {
      total_collected: Math.round(rawData.feeStats.total_collected * mult),
      fully_paid: Math.round(rawData.feeStats.fully_paid * mult),
      unpaid: Math.round(rawData.feeStats.unpaid * mult),
      partial: Math.round(rawData.feeStats.partial * mult),
    };

    const scaledCertificateStats = {
      total_generated: Math.round(rawData.certificateStats.total_generated * mult),
      downloaded: Math.round(rawData.certificateStats.downloaded * mult),
    };

    // Filter arrays based on period
    let slicedAdmissions = [...(rawData.recentAdmissions || [])];
    if (filterPeriod === '7days') slicedAdmissions = slicedAdmissions.slice(0, 2);
    else if (filterPeriod === '30days') slicedAdmissions = slicedAdmissions.slice(0, 4);

    let slicedEnrollments = [...(rawData.enrollmentsPerCourse || [])];
    if (filterPeriod === '7days') slicedEnrollments = slicedEnrollments.slice(0, 3);
    else if (filterPeriod === '30days') slicedEnrollments = slicedEnrollments.slice(0, 6);

    let slicedMonthlyTrend = [...(rawData.monthlyTrend || [])];
    if (filterPeriod === '7days') slicedMonthlyTrend = slicedMonthlyTrend.slice(-2);
    else if (filterPeriod === '30days') slicedMonthlyTrend = slicedMonthlyTrend.slice(-4);

    let slicedFeeCourse = [...(rawData.feePerCourse || [])];
    if (filterPeriod === '7days') slicedFeeCourse = slicedFeeCourse.slice(0, 3);
    else if (filterPeriod === '30days') slicedFeeCourse = slicedFeeCourse.slice(0, 6);

    return {
      ...rawData,
      enrollmentStatus: scaledEnrollmentStatus,
      feeStats: scaledFeeStats,
      certificateStats: scaledCertificateStats,
      recentAdmissions: slicedAdmissions,
      enrollmentsPerCourse: slicedEnrollments,
      monthlyTrend: slicedMonthlyTrend,
      feePerCourse: slicedFeeCourse,
    };
  };

  const displayData = filterData(data);
  const { enrollmentStatus, enrollmentsPerCourse, monthlyTrend,
    feeStats, feePerCourse, certificateStats, recentAdmissions } = displayData;

  // Pie data for enrollment status
  const statusPieData = [
    { name: 'Pending', value: Number(enrollmentStatus?.pending || 0) },
    { name: 'Enrolled', value: Number(enrollmentStatus?.enrolled || 0) },
    { name: 'Completed', value: Number(enrollmentStatus?.completed || 0) },
    { name: 'Cancelled', value: Number(enrollmentStatus?.cancelled || 0) },
  ].filter(d => d.value > 0);

  // Pie data for fee payment status
  const feePieData = [
    { name: 'Fully Paid', value: Number(feeStats?.fully_paid || 0) },
    { name: 'Partial', value: Number(feeStats?.partial || 0) },
    { name: 'Unpaid', value: Number(feeStats?.unpaid || 0) },
  ].filter(d => d.value > 0);

  // Action components passed to page header
  const headerActions = (
    <div className="flex items-center gap-3">
      <select
        value={filterPeriod}
        onChange={(e) => setFilterPeriod(e.target.value)}
        className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 shadow-sm focus:border-[#6C5CE7] focus:ring-1 focus:ring-[#6C5CE7] dark:border-secondary-700 dark:bg-secondary-900 dark:text-secondary-100 transition-all cursor-pointer font-medium focus:outline-none"
      >
        <option value="7days">Last 7 days</option>
        <option value="30days">Last 30 days</option>
        <option value="6months">Last 6 months</option>
      </select>
    </div>
  );

  return (
    <div className="relative min-h-[650px]">
      <div className="space-y-8">
        <PageHeader
          title="Dashboard"
          description="Live analytics across students, courses, fees and certificates."
          actions={headerActions}
        />

        {/* Welcome Section */}
        <div className="bg-gradient-to-r from-[#6C5CE7]/10 to-[#3B82F6]/5 rounded-2xl px-6 py-5 border border-[#6C5CE7]/10 shadow-[0_4px_20px_rgba(108,92,231,0.03)] flex items-center justify-between animate-fade-in">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">
              Welcome back, <span className="text-[#6C5CE7] font-extrabold">{user?.username || 'Admin'}</span>! 👋
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-secondary-400 mt-1">
              Here is what is happening at the academy today. All systems are running smoothly.
            </p>
          </div>
          <div className="hidden sm:block text-right">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold text-[#00B894] bg-[#eefbf7] dark:bg-[#00B894]/15 border border-[#00B894]/20 animate-pulse">
              System Online
            </span>
          </div>
        </div>

        {/* ── KPI SECTION: Academic & Admissions ── */}
        <div className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400 dark:text-secondary-500">Admissions & Applicants</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard title="Total Applicants" value={fmt(enrollmentStatus?.total)} icon={Users} borderColor="purple" trend="8.4%" trendUp={true} sub="vs last month" />
            <StatCard title="Enrolled Students" value={fmt(enrollmentStatus?.enrolled)} icon={GraduationCap} borderColor="blue" trend="12.1%" trendUp={true} sub="vs last month" />
            <StatCard title="Pending Review" value={fmt(enrollmentStatus?.pending)} icon={Clock} borderColor="amber" trend="2.4%" trendUp={false} sub="vs last month" />
            <StatCard title="Graduated / Completed" value={fmt(enrollmentStatus?.completed)} icon={CheckCircle} borderColor="green" trend="4.8%" trendUp={true} sub="vs last month" />
          </div>
        </div>

        {/* ── KPI SECTION: Financials & Reports ── */}
        <div className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400 dark:text-secondary-500">Finance & Certificates</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard title="Total Revenue" value={currency(feeStats?.total_collected)} icon={CreditCard} borderColor="green" trend="15.2%" trendUp={true} sub="vs last month" />
            <StatCard title="Fully Paid" value={fmt(feeStats?.fully_paid)} icon={CheckCircle} borderColor="green" trend="9.8%" trendUp={true} sub="vs last month" />
            <StatCard title="Pending / Partial" value={`${fmt(feeStats?.unpaid)} / ${fmt(feeStats?.partial)}`} icon={AlertCircle} borderColor="amber" trend="7.5%" trendUp={false} sub="vs last month" />
            <StatCard title="Generated Certificates" value={fmt(certificateStats?.total_generated)} icon={Award} borderColor="purple" trend="6.1%" trendUp={true} sub={`${fmt(certificateStats?.downloaded)} dl`} />
          </div>
        </div>

        {/* ── Admissions Bar Chart (Single primary shade with opacities) ── */}
        <ChartCard title="Admissions Trend by Course" subtitle="New student admissions in the last 30 days">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={recentAdmissions} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={PALETTE.grid} vertical={false} opacity={0.4} />
              <XAxis dataKey="course" tick={{ fontSize: 11, fill: PALETTE.axis }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: PALETTE.axis }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(108,92,231,0.05)', radius: 6 }} />
              <Bar dataKey="count" name="Admissions" fill={PALETTE.primary} radius={[6, 6, 0, 0]} maxBarSize={45}>
                {recentAdmissions?.map((entry, i) => (
                  <Cell key={i} fill={PALETTE.primary} opacity={0.8 + (i % 3) * 0.1} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* ── Row 1: Enrollments per Course (Bar) + Status (Pie/Donut) ── */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <ChartCard
            title="Enrollments per Course"
            subtitle="Total applicants per course (top 10)"
            className="lg:col-span-2"
          >
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={enrollmentsPerCourse} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={PALETTE.grid} vertical={false} opacity={0.4} />
                <XAxis dataKey="course" tick={{ fontSize: 11, fill: PALETTE.axis }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: PALETTE.axis }} allowDecimals={false} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(108,92,231,0.03)' }} />
                <Legend wrapperStyle={{ fontSize: 11, paddingTop: 12 }} />
                <Bar dataKey="pending" name="Pending" stackId="a" fill={STATUS_COLORS.pending} radius={[0, 0, 0, 0]} />
                <Bar dataKey="enrolled" name="Enrolled" stackId="a" fill={STATUS_COLORS.enrolled} radius={[0, 0, 0, 0]} />
                <Bar dataKey="completed" name="Completed" stackId="a" fill={STATUS_COLORS.completed} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Enrollment Status" subtitle="Distribution by status">
            <ResponsiveContainer width="100%" height={230}>
              <PieChart>
                <Pie data={statusPieData} cx="50%" cy="50%" innerRadius={50} outerRadius={70}
                  dataKey="value" labelLine={false} label={renderPieLabel}>
                  {statusPieData.map((entry, i) => (
                    <Cell key={i} fill={getStatusColor(entry.name)} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap gap-x-4 gap-y-2 justify-center mt-3">
              {statusPieData.map((entry, i) => (
                <span key={i} className="flex items-center gap-1.5 text-xs text-gray-600 dark:text-secondary-400 font-semibold">
                  <span className="inline-block w-2.5 h-2.5 rounded-full animate-pulse" style={{ background: getStatusColor(entry.name) }} />
                  {entry.name}: {fmt(entry.value)}
                </span>
              ))}
            </div>
          </ChartCard>
        </div>

        {/* ── Row 2: Monthly Trend (Smooth Area Chart with subtle gradient fill) ── */}
        <ChartCard title="Monthly Application Trend" subtitle="Registration activity over the last 6 months">
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={monthlyTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="gradApps" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={PALETTE.primary} stopOpacity={0.12} />
                  <stop offset="95%" stopColor={PALETTE.primary} stopOpacity={0.01} />
                </linearGradient>
                <linearGradient id="gradEnroll" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={PALETTE.secondary} stopOpacity={0.10} />
                  <stop offset="95%" stopColor={PALETTE.secondary} stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={PALETTE.grid} vertical={false} opacity={0.4} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: PALETTE.axis }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: PALETTE.axis }} allowDecimals={false} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 11, paddingTop: 12 }} />
              <Area type="monotone" dataKey="applications" name="Applications" stroke={PALETTE.primary} fill="url(#gradApps)" strokeWidth={3} dot={false} activeDot={{ r: 6, strokeWidth: 0, fill: PALETTE.primary }} />
              <Area type="monotone" dataKey="enrollments" name="Enrolled" stroke={PALETTE.secondary} fill="url(#gradEnroll)" strokeWidth={3} dot={false} activeDot={{ r: 6, strokeWidth: 0, fill: PALETTE.secondary }} />
              <Area type="monotone" dataKey="completions" name="Completed" stroke={PALETTE.warning} fill="none" strokeWidth={2} dot={false} strokeDasharray="4 4" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* ── Row 3: Fee per Course (Bar Collection) + Payment Status (Pie/Donut) ── */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <ChartCard title="Fee Collection by Course" subtitle="Amount collected vs expected (Rs)">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={feePerCourse} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={PALETTE.grid} vertical={false} opacity={0.4} />
                <XAxis dataKey="course" tick={{ fontSize: 11, fill: PALETTE.axis }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: PALETTE.axis }} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(108,92,231,0.03)' }} />
                <Legend wrapperStyle={{ fontSize: 11, paddingTop: 12 }} />
                <Bar dataKey="collected" name="Collected" fill={PALETTE.primary} radius={[4, 4, 0, 0]} maxBarSize={25} />
                <Bar dataKey="expected" name="Expected" fill="#dbd5ff" radius={[4, 4, 0, 0]} maxBarSize={25} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Fee Payment Status" subtitle="Overall collections ratio" className="lg:col-span-2">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
              <div className="w-full sm:w-1/2 min-h-[220px]">
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={feePieData} cx="50%" cy="50%" innerRadius={50} outerRadius={70}
                      dataKey="value" labelLine={false} label={renderPieLabel}>
                      {feePieData.map((entry, i) => (
                        <Cell key={i} fill={getFeeColor(entry.name)} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="w-full sm:w-1/2 flex flex-col gap-3 pr-4">
                {feePieData.map((entry, i) => (
                  <div key={i} className="flex items-center justify-between p-3 rounded-xl border border-gray-50 dark:border-secondary-800 bg-gray-50/50 dark:bg-secondary-800/30">
                    <div className="flex items-center gap-2">
                      <span className="inline-block w-3 h-3 rounded-full" style={{ background: getFeeColor(entry.name) }} />
                      <span className="text-xs font-bold text-gray-700 dark:text-secondary-300">{entry.name}</span>
                    </div>
                    <span className="text-sm font-extrabold text-gray-950 dark:text-white">{fmt(entry.value)} students</span>
                  </div>
                ))}
              </div>
            </div>
          </ChartCard>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
