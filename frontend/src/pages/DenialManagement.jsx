import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  RefreshCw, 
  BarChart3, 
  Clock, 
  Search, 
  Filter, 
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  DollarSign,
  FileText,
  Users,
  ChevronDown,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Loader2
} from 'lucide-react';

import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Checkbox } from '../components/ui/checkbox';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../components/ui/collapsible';
import { ScrollArea } from '../components/ui/scroll-area';
import { Separator } from '../components/ui/separator';
import { Progress } from '../components/ui/progress';

import { 
  formatCurrency, 
  formatCurrencyDetailed,
  formatDate, 
  getDaysSince, 
  getAgingBucket, 
  getAgingColor,
  getStatusLabel,
  getStatusColor,
  groupDenialsByPatient,
  groupDenialsByYearMonth,
  cn
} from '../lib/utils';

import { PatientCard } from '../components/PatientCard';
import { MetricCard } from '../components/MetricCard';
import { AgingDashboard } from '../components/AgingDashboard';
import { BulkActionBar } from '../components/BulkActionBar';
import { PatientNameModal } from '../components/PatientNameModal';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const STATUSES = [
  { value: 'all', label: 'All Statuses' },
  { value: 'INITIAL_DENIAL', label: 'Initial Denial' },
  { value: 'DENIED_REBILLED', label: 'Denied - Rebilled' },
  { value: 'REBILL_DENIED', label: 'Rebill Denied' },
  { value: 'REBILL_PAID', label: 'Rebill Paid' },
  { value: 'APPEALING', label: 'Appealing' },
  { value: 'FOLLOWING_UP', label: 'Following Up' },
  { value: 'WRITTEN_OFF', label: 'Written Off' },
  { value: 'DUPLICATE', label: 'Duplicate' },
];

const FOLLOW_UP_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'with', label: 'With follow-up' },
  { value: 'needs', label: 'Needs follow-up' },
];

const SORT_OPTIONS = [
  { value: 'revenue_desc', label: 'Revenue Impact (High to Low)' },
  { value: 'revenue_asc', label: 'Revenue Impact (Low to High)' },
  { value: 'date_desc', label: 'Denial Date (Newest)' },
  { value: 'date_asc', label: 'Denial Date (Oldest)' },
  { value: 'patient_asc', label: 'Patient Name (A-Z)' },
  { value: 'patient_desc', label: 'Patient Name (Z-A)' },
];

export default function DenialManagement() {
  // Data states
  const [denials, setDenials] = useState([]);
  const [financialMetrics, setFinancialMetrics] = useState(null);
  const [stats, setStats] = useState(null);
  const [remittances, setRemittances] = useState([]);
  const [patientNames, setPatientNames] = useState([]);
  
  // UI states
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [asyncStatus, setAsyncStatus] = useState({ status: 'idle', progress: 0 });
  
  // Filter states
  const [viewMode, setViewMode] = useState('all'); // 'all', 'remittance', 'patient'
  const [selectedRemittance, setSelectedRemittance] = useState('all');
  const [selectedPatient, setSelectedPatient] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [followUpFilter, setFollowUpFilter] = useState('all');
  const [sortBy, setSortBy] = useState('revenue_desc');
  const [selectedAgingBucket, setSelectedAgingBucket] = useState(null);
  
  // Selection states
  const [selectedDenials, setSelectedDenials] = useState(new Set());
  
  // Modal states
  const [patientNameModal, setPatientNameModal] = useState({ open: false, denial: null });

  // Fetch all data
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [denialsRes, metricsRes, statsRes, remittancesRes, patientsRes] = await Promise.all([
        axios.get(`${API}/denial-cases/all?includeResolved=true`),
        axios.get(`${API}/financial-metrics/latest`),
        axios.get(`${API}/fast-denials/stats`),
        axios.get(`${API}/financial-metrics/remittances`),
        axios.get(`${API}/fast-denials/all`),
      ]);
      
      setDenials(denialsRes.data);
      setFinancialMetrics(metricsRes.data);
      setStats(statsRes.data);
      setRemittances(remittancesRes.data);
      setPatientNames(patientsRes.data.patient_names || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load denial data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Refresh handler
  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
    toast.success('Data refreshed');
  };

  // Trigger async status update
  const handleAsyncUpdate = async () => {
    try {
      await axios.post(`${API}/async-status-update/trigger`);
      toast.info('Status sync started...');
      
      // Poll for progress
      const pollInterval = setInterval(async () => {
        const res = await axios.get(`${API}/async-status-update/status`);
        setAsyncStatus(res.data);
        
        if (res.data.status === 'completed') {
          clearInterval(pollInterval);
          toast.success('Status sync completed');
          fetchData();
        }
      }, 1000);
    } catch (error) {
      toast.error('Failed to start status sync');
    }
  };

  // Filter denials
  const filteredDenials = denials.filter(denial => {
    // View mode filter
    if (viewMode === 'remittance' && selectedRemittance !== 'all') {
      if (denial.remittance_id !== selectedRemittance) return false;
    }
    if (viewMode === 'patient' && selectedPatient !== 'all') {
      if (denial.patient_name !== selectedPatient) return false;
    }
    
    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchesSearch = 
        denial.patient_name.toLowerCase().includes(query) ||
        denial.claim_number.toLowerCase().includes(query) ||
        denial.service_code.toLowerCase().includes(query) ||
        denial.denial_reason.toLowerCase().includes(query);
      if (!matchesSearch) return false;
    }
    
    // Status filter
    if (statusFilter !== 'all' && denial.status !== statusFilter) return false;
    
    // Follow-up filter
    if (followUpFilter === 'with' && !denial.follow_up_initiated) return false;
    if (followUpFilter === 'needs' && denial.follow_up_initiated) return false;
    
    // Aging bucket filter
    if (selectedAgingBucket) {
      const bucket = getAgingBucket(denial.denial_date);
      if (bucket !== selectedAgingBucket) return false;
    }
    
    return true;
  });

  // Sort denials
  const sortedDenials = [...filteredDenials].sort((a, b) => {
    switch (sortBy) {
      case 'revenue_desc':
        return b.outstanding_amount - a.outstanding_amount;
      case 'revenue_asc':
        return a.outstanding_amount - b.outstanding_amount;
      case 'date_desc':
        return new Date(b.denial_date) - new Date(a.denial_date);
      case 'date_asc':
        return new Date(a.denial_date) - new Date(b.denial_date);
      case 'patient_asc':
        return a.patient_name.localeCompare(b.patient_name);
      case 'patient_desc':
        return b.patient_name.localeCompare(a.patient_name);
      default:
        return 0;
    }
  });

  // Group by patient
  const groupedDenials = groupDenialsByPatient(sortedDenials);

  // Calculate aging buckets
  const agingBuckets = {
    '0-30': { count: 0, amount: 0 },
    '31-60': { count: 0, amount: 0 },
    '61-90': { count: 0, amount: 0 },
    '90+': { count: 0, amount: 0 },
  };
  
  denials.forEach(denial => {
    const bucket = getAgingBucket(denial.denial_date);
    agingBuckets[bucket].count += 1;
    agingBuckets[bucket].amount += denial.outstanding_amount;
  });

  // Selection handlers
  const handleSelectDenial = (denialId) => {
    const newSelected = new Set(selectedDenials);
    if (newSelected.has(denialId)) {
      newSelected.delete(denialId);
    } else {
      newSelected.add(denialId);
    }
    setSelectedDenials(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedDenials.size === sortedDenials.length) {
      setSelectedDenials(new Set());
    } else {
      setSelectedDenials(new Set(sortedDenials.map(d => d.id)));
    }
  };

  // Bulk action handler
  const handleBulkAction = async (action) => {
    const statusMap = {
      'rebill': 'DENIED_REBILLED',
      'appeal': 'APPEALING',
      'writeoff': 'WRITTEN_OFF',
      'duplicate': 'DUPLICATE',
      'resolve': 'RESOLVED',
    };
    
    const newStatus = statusMap[action];
    if (!newStatus) return;
    
    try {
      const promises = Array.from(selectedDenials).map(id =>
        axios.put(`${API}/fast-denials/${id}/status`, { status: newStatus })
      );
      await Promise.all(promises);
      
      toast.success(`Updated ${selectedDenials.size} denials to ${getStatusLabel(newStatus)}`);
      setSelectedDenials(new Set());
      fetchData();
    } catch (error) {
      toast.error('Failed to update some denials');
    }
  };

  // Status update handler
  const handleStatusUpdate = async (denialId, newStatus) => {
    try {
      await axios.put(`${API}/denial-cases/${denialId}/status`, { status: newStatus });
      toast.success('Status updated');
      fetchData();
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  // Follow-up toggle handler
  const handleFollowUpToggle = async (denialId, initiated) => {
    try {
      await axios.put(`${API}/fast-denials/${denialId}/follow-up`, {
        followUpInitiated: initiated,
        followUpNotes: '',
      });
      toast.success(initiated ? 'Follow-up started' : 'Follow-up removed');
      fetchData();
    } catch (error) {
      toast.error('Failed to update follow-up');
    }
  };

  // Add note handler
  const handleAddNote = async (denialId, note) => {
    try {
      await axios.post(`${API}/denial-cases/${denialId}/notes`, { note });
      toast.success('Note added');
      fetchData();
    } catch (error) {
      toast.error('Failed to add note');
    }
  };

  // Patient name update handler
  const handlePatientNameUpdate = async (denialId, newName) => {
    try {
      await axios.put(`${API}/fast-denials/${denialId}/patient-name`, { patient_name: newName });
      toast.success('Patient name updated');
      setPatientNameModal({ open: false, denial: null });
      fetchData();
    } catch (error) {
      toast.error('Failed to update patient name');
    }
  };

  // Summary metrics for current view
  const summaryMetrics = {
    totalDenials: filteredDenials.length,
    revenueAtRisk: filteredDenials.reduce((sum, d) => sum + d.outstanding_amount, 0),
    urgentDenials: filteredDenials.filter(d => d.is_urgent).length,
    rebillableDenials: filteredDenials.filter(d => d.is_rebillable).length,
    inAppeal: {
      count: filteredDenials.filter(d => d.status === 'APPEALING').length,
      amount: filteredDenials.filter(d => d.status === 'APPEALING').reduce((sum, d) => sum + d.outstanding_amount, 0),
    },
    followingUp: {
      count: filteredDenials.filter(d => d.follow_up_initiated).length,
      amount: filteredDenials.filter(d => d.follow_up_initiated).reduce((sum, d) => sum + d.outstanding_amount, 0),
    },
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FDFBF7] flex items-center justify-center" data-testid="loading-screen">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-[#2D3142]" />
          <p className="text-gray-600 font-medium">Loading denial data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FDFBF7]" data-testid="denial-management-page">
      {/* Noise overlay */}
      <div className="noise-overlay" />
      
      {/* Header */}
      <header className="sticky-header px-6 py-4" data-testid="header">
        <div className="max-w-[1800px] mx-auto">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold text-[#1A1A1A] tracking-tight" style={{ fontFamily: 'Manrope, sans-serif' }}>
                Advanced Denial Management
              </h1>
              <p className="text-sm text-gray-500 mt-1">Revenue recovery and denial analytics</p>
            </div>
            
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={handleRefresh}
                disabled={refreshing}
                data-testid="refresh-btn"
              >
                <RefreshCw className={cn("w-4 h-4 mr-2", refreshing && "animate-spin")} />
                Refresh
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => toast.info('Analytics loaded')}
                data-testid="analytics-btn"
              >
                <BarChart3 className="w-4 h-4 mr-2" />
                Analytics
              </Button>
              
              <Button
                variant="default"
                size="sm"
                onClick={handleAsyncUpdate}
                disabled={asyncStatus.status === 'in_progress'}
                data-testid="update-status-btn"
                className="bg-[#2D3142] hover:bg-[#2D3142]/90"
              >
                <Clock className="w-4 h-4 mr-2" />
                Update Status
              </Button>
            </div>
          </div>
          
          {/* Async update progress */}
          {asyncStatus.status === 'in_progress' && (
            <div className="mb-4 p-3 bg-blue-50 rounded-md border border-blue-200" data-testid="async-progress">
              <div className="flex items-center gap-3">
                <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                <span className="text-sm text-blue-800">Syncing denial data...</span>
                <Progress value={asyncStatus.progress} className="flex-1 h-2" />
                <span className="text-sm font-medium text-blue-800">{asyncStatus.progress}%</span>
              </div>
            </div>
          )}
          
          {/* View Mode Tabs */}
          <div className="flex items-center gap-4 mb-4">
            <div className="flex items-center gap-2 bg-gray-100 p-1 rounded-md">
              <button
                onClick={() => setViewMode('all')}
                className={cn(
                  "px-3 py-1.5 text-sm font-medium rounded transition-colors",
                  viewMode === 'all' ? "bg-white shadow-sm text-[#1A1A1A]" : "text-gray-600 hover:text-gray-900"
                )}
                data-testid="view-all-btn"
              >
                All Denials
              </button>
              <button
                onClick={() => setViewMode('remittance')}
                className={cn(
                  "px-3 py-1.5 text-sm font-medium rounded transition-colors",
                  viewMode === 'remittance' ? "bg-white shadow-sm text-[#1A1A1A]" : "text-gray-600 hover:text-gray-900"
                )}
                data-testid="view-remittance-btn"
              >
                By Remittance
              </button>
              <button
                onClick={() => setViewMode('patient')}
                className={cn(
                  "px-3 py-1.5 text-sm font-medium rounded transition-colors",
                  viewMode === 'patient' ? "bg-white shadow-sm text-[#1A1A1A]" : "text-gray-600 hover:text-gray-900"
                )}
                data-testid="view-patient-btn"
              >
                By Patient
              </button>
            </div>
            
            {viewMode === 'remittance' && (
              <Select value={selectedRemittance} onValueChange={setSelectedRemittance}>
                <SelectTrigger className="w-[300px]" data-testid="remittance-select">
                  <SelectValue placeholder="Select remittance" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Remittances</SelectItem>
                  {remittances.map(rem => (
                    <SelectItem key={rem.id} value={rem.id}>
                      {rem.payment_number} - {formatDate(rem.payment_date)} ({formatCurrency(rem.denied_amount)} denied)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            
            {viewMode === 'patient' && (
              <Select value={selectedPatient} onValueChange={setSelectedPatient}>
                <SelectTrigger className="w-[250px]" data-testid="patient-select">
                  <SelectValue placeholder="Select patient" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Patients</SelectItem>
                  {patientNames.map(name => (
                    <SelectItem key={name} value={name}>{name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        </div>
      </header>
      
      <main className="px-6 py-6 max-w-[1800px] mx-auto">
        {/* Global Metrics */}
        {financialMetrics && (
          <section className="mb-8 animate-fade-in-up" data-testid="global-metrics">
            <h2 className="text-lg font-semibold text-[#1A1A1A] mb-4" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Global Financial Metrics
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              <MetricCard
                label="Claims Submitted"
                value={financialMetrics.claims.submitted}
                icon={FileText}
                testId="metric-submitted"
              />
              <MetricCard
                label="Collected"
                value={formatCurrency(financialMetrics.claims.collected)}
                icon={DollarSign}
                trend="up"
                testId="metric-collected"
              />
              <MetricCard
                label="Outstanding"
                value={formatCurrency(financialMetrics.claims.outstanding)}
                icon={AlertCircle}
                variant="warning"
                testId="metric-outstanding"
              />
              <MetricCard
                label="Active Denials"
                value={financialMetrics.denials.active.count}
                subValue={formatCurrency(financialMetrics.denials.active.amount)}
                icon={XCircle}
                variant="danger"
                testId="metric-active"
              />
              <MetricCard
                label="Recovered"
                value={financialMetrics.denials.recovered.count}
                subValue={formatCurrency(financialMetrics.denials.recovered.amount)}
                icon={CheckCircle2}
                variant="success"
                testId="metric-recovered"
              />
              <MetricCard
                label="Written Off"
                value={financialMetrics.denials.written_off.count}
                subValue={formatCurrency(financialMetrics.denials.written_off.amount)}
                icon={XCircle}
                testId="metric-written-off"
              />
            </div>
            
            {/* Performance metrics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
              <div className="bg-white border border-gray-200 rounded-md p-4">
                <p className="text-sm text-gray-500">Denial Rate</p>
                <p className="text-2xl font-bold text-[#1A1A1A]" style={{ fontFamily: 'Manrope, sans-serif' }}>
                  {financialMetrics.performance.denial_rate}%
                </p>
              </div>
              <div className="bg-white border border-gray-200 rounded-md p-4">
                <p className="text-sm text-gray-500">Recovery Rate</p>
                <p className="text-2xl font-bold text-emerald-600" style={{ fontFamily: 'Manrope, sans-serif' }}>
                  {financialMetrics.performance.recovery_rate}%
                </p>
              </div>
              <div className="bg-white border border-gray-200 rounded-md p-4">
                <p className="text-sm text-gray-500">Collection Rate</p>
                <p className="text-2xl font-bold text-[#1A1A1A]" style={{ fontFamily: 'Manrope, sans-serif' }}>
                  {financialMetrics.performance.collection_rate}%
                </p>
              </div>
              <div className="bg-white border border-gray-200 rounded-md p-4">
                <p className="text-sm text-gray-500">Avg Days to Resolution</p>
                <p className="text-2xl font-bold text-[#1A1A1A]" style={{ fontFamily: 'Manrope, sans-serif' }}>
                  {financialMetrics.performance.avg_days_to_resolution}
                </p>
              </div>
            </div>
          </section>
        )}
        
        {/* Summary Metrics for Current View */}
        <section className="mb-8 animate-fade-in-up stagger-1" data-testid="summary-metrics">
          <h2 className="text-lg font-semibold text-[#1A1A1A] mb-4" style={{ fontFamily: 'Manrope, sans-serif' }}>
            Current View Summary
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="bg-white border border-gray-200 rounded-md p-4">
              <p className="text-sm text-gray-500">Total Denials</p>
              <p className="text-3xl font-bold text-[#1A1A1A]" style={{ fontFamily: 'Manrope, sans-serif' }}>
                {summaryMetrics.totalDenials}
              </p>
            </div>
            <div className="bg-white border border-gray-200 rounded-md p-4 border-l-4 border-l-[#E11D48]">
              <p className="text-sm text-gray-500">Revenue at Risk</p>
              <p className="text-3xl font-bold text-[#E11D48]" style={{ fontFamily: 'Manrope, sans-serif' }}>
                {formatCurrency(summaryMetrics.revenueAtRisk)}
              </p>
            </div>
            <div className="bg-white border border-gray-200 rounded-md p-4">
              <p className="text-sm text-gray-500 flex items-center gap-1">
                Urgent Denials
                <AlertTriangle className="w-3 h-3 text-amber-500" />
              </p>
              <p className="text-3xl font-bold text-amber-600" style={{ fontFamily: 'Manrope, sans-serif' }}>
                {summaryMetrics.urgentDenials}
              </p>
            </div>
            <div className="bg-white border border-gray-200 rounded-md p-4">
              <p className="text-sm text-gray-500">Rebillable</p>
              <p className="text-3xl font-bold text-blue-600" style={{ fontFamily: 'Manrope, sans-serif' }}>
                {summaryMetrics.rebillableDenials}
              </p>
            </div>
            <div className="bg-white border border-gray-200 rounded-md p-4">
              <p className="text-sm text-gray-500">In Appeal</p>
              <p className="text-2xl font-bold text-purple-600" style={{ fontFamily: 'Manrope, sans-serif' }}>
                {summaryMetrics.inAppeal.count}
              </p>
              <p className="text-sm text-gray-500">{formatCurrency(summaryMetrics.inAppeal.amount)}</p>
            </div>
            <div className="bg-white border border-gray-200 rounded-md p-4">
              <p className="text-sm text-gray-500">Following Up</p>
              <p className="text-2xl font-bold text-indigo-600" style={{ fontFamily: 'Manrope, sans-serif' }}>
                {summaryMetrics.followingUp.count}
              </p>
              <p className="text-sm text-gray-500">{formatCurrency(summaryMetrics.followingUp.amount)}</p>
            </div>
          </div>
        </section>
        
        {/* Aging Dashboard */}
        <AgingDashboard 
          buckets={agingBuckets}
          selectedBucket={selectedAgingBucket}
          onSelectBucket={setSelectedAgingBucket}
        />
        
        {/* Filters and Search */}
        <section className="mb-6 animate-fade-in-up stagger-3" data-testid="filters-section">
          <div className="flex flex-wrap items-center gap-4">
            {/* Search */}
            <div className="relative flex-1 min-w-[250px] max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search patient, claim, service code, reason..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                data-testid="search-input"
              />
            </div>
            
            {/* Status filter */}
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]" data-testid="status-filter">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                {STATUSES.map(status => (
                  <SelectItem key={status.value} value={status.value}>{status.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            {/* Follow-up filter */}
            <Select value={followUpFilter} onValueChange={setFollowUpFilter}>
              <SelectTrigger className="w-[160px]" data-testid="followup-filter">
                <SelectValue placeholder="Follow-up" />
              </SelectTrigger>
              <SelectContent>
                {FOLLOW_UP_OPTIONS.map(opt => (
                  <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            {/* Sort */}
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-[220px]" data-testid="sort-select">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                {SORT_OPTIONS.map(opt => (
                  <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            {/* Clear filters */}
            {(searchQuery || statusFilter !== 'all' || followUpFilter !== 'all' || selectedAgingBucket) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                  setFollowUpFilter('all');
                  setSelectedAgingBucket(null);
                }}
                data-testid="clear-filters-btn"
              >
                Clear filters
              </Button>
            )}
          </div>
          
          {/* Selection bar */}
          <div className="flex items-center gap-4 mt-4">
            <div className="flex items-center gap-2">
              <Checkbox
                checked={selectedDenials.size === sortedDenials.length && sortedDenials.length > 0}
                onCheckedChange={handleSelectAll}
                data-testid="select-all-checkbox"
              />
              <span className="text-sm text-gray-600">
                {selectedDenials.size > 0 
                  ? `${selectedDenials.size} selected` 
                  : `${sortedDenials.length} denials`}
              </span>
            </div>
          </div>
        </section>
        
        {/* Denial Cards */}
        <section className="animate-fade-in-up stagger-4" data-testid="denial-cards-section">
          <ScrollArea className="h-[calc(100vh-500px)] min-h-[400px]">
            <div className="space-y-4 pr-4">
              {groupedDenials.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-md border border-gray-200">
                  <Users className="w-12 h-12 mx-auto text-gray-300 mb-4" />
                  <p className="text-gray-500">No denials match your filters</p>
                </div>
              ) : (
                groupedDenials.map((group, idx) => (
                  <PatientCard
                    key={group.patient_name}
                    group={group}
                    selectedDenials={selectedDenials}
                    onSelectDenial={handleSelectDenial}
                    onStatusUpdate={handleStatusUpdate}
                    onFollowUpToggle={handleFollowUpToggle}
                    onAddNote={handleAddNote}
                    onIdentifyPatient={(denial) => setPatientNameModal({ open: true, denial })}
                    className={`stagger-${Math.min(idx + 1, 5)}`}
                  />
                ))
              )}
            </div>
          </ScrollArea>
        </section>
      </main>
      
      {/* Bulk Action Bar */}
      {selectedDenials.size > 0 && (
        <BulkActionBar
          selectedCount={selectedDenials.size}
          onAction={handleBulkAction}
          onClear={() => setSelectedDenials(new Set())}
        />
      )}
      
      {/* Patient Name Modal */}
      <PatientNameModal
        open={patientNameModal.open}
        denial={patientNameModal.denial}
        onClose={() => setPatientNameModal({ open: false, denial: null })}
        onSave={handlePatientNameUpdate}
      />
    </div>
  );
}
