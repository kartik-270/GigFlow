'use client';

import React from 'react';
import { Navbar } from '../components/Navbar';
import { useAuthStore } from '../store/authStore';
import { useRouter } from 'next/navigation';
import api from '../lib/api';
import { Lead, LeadsResponse, LeadStatus, LeadSource } from '../types';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Badge } from '../components/Badge';
import { LeadModal } from '../components/LeadModal';
import { useDebounce } from '../hooks/useDebounce';
import { 
  Plus, 
  Search, 
  Filter, 
  Download, 
  ChevronLeft, 
  ChevronRight, 
  Edit2, 
  Trash2,
  RefreshCcw
} from 'lucide-react';
import { cn } from '../lib/utils';

export default function DashboardPage() {
  const { isAuthenticated, user, hydrated } = useAuthStore();
  const router = useRouter();

  // State
  const [leads, setLeads] = React.useState<Lead[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [page, setPage] = React.useState(1);
  const [total, setTotal] = React.useState(0);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('');
  const [sourceFilter, setSourceFilter] = React.useState('');
  const [sortBy, setSortBy] = React.useState('-createdAt');

  // Modal State
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [currentLead, setCurrentLead] = React.useState<Lead | null>(null);
  const [selectedLeads, setSelectedLeads] = React.useState<string[]>([]);

  const debouncedSearch = useDebounce(searchTerm, 500);

  const fetchLeads = React.useCallback(async () => {
    setLoading(true);
    try {
      const params: any = {
        page,
        limit: 10,
        sort: sortBy,
      };

      if (debouncedSearch) params.search = debouncedSearch;
      if (statusFilter) params.status = statusFilter;
      if (sourceFilter) params.source = sourceFilter;

      const response = await api.get<LeadsResponse>('/leads', { params });
      setLeads(response.data.data);
      setTotal(response.data.total);
    } catch (err) {
      console.error('Failed to fetch leads:', err);
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, statusFilter, sourceFilter, sortBy]);

  React.useEffect(() => {
    if (hydrated) {
      if (!isAuthenticated) {
        router.push('/auth/login');
      } else {
        fetchLeads();
      }
    }
  }, [isAuthenticated, router, fetchLeads, hydrated]);

  const handleCreateLead = async (data: any) => {
    await api.post('/leads', data);
    fetchLeads();
  };

  const handleUpdateLead = async (data: any) => {
    if (currentLead) {
      const originalLeads = [...leads];
      // Optimistic update
      setLeads(leads.map(l => l._id === currentLead._id ? { ...l, ...data } : l));
      
      try {
        await api.put(`/leads/${currentLead._id}`, data);
      } catch (err) {
        setLeads(originalLeads); // Rollback
        console.error('Update failed:', err);
      }
    }
  };

  const updateLeadField = async (id: string, field: string, value: string) => {
    const originalLeads = [...leads];
    // Optimistic update
    setLeads(leads.map(l => l._id === id ? { ...l, [field]: value } : l));

    try {
      await api.put(`/leads/${id}`, { [field]: value });
    } catch (err) {
      setLeads(originalLeads); // Rollback
      console.error('Field update failed:', err);
    }
  };

  const handleDeleteLead = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this lead?')) {
      const originalLeads = [...leads];
      // Optimistic update
      setLeads(leads.filter(l => l._id !== id));
      
      try {
        await api.delete(`/leads/${id}`);
        setTotal(prev => prev - 1);
      } catch (err) {
        setLeads(originalLeads); // Rollback
        console.error('Delete failed:', err);
      }
    }
  };



  const handleSelectLead = (id: string) => {
    setSelectedLeads(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedLeads(leads.map(l => l._id));
    } else {
      setSelectedLeads([]);
    }
  };

  const handleBulkDelete = async () => {
    if (window.confirm(`Are you sure you want to delete ${selectedLeads.length} leads?`)) {
      const originalLeads = [...leads];
      const originalTotal = total;
      
      // Optimistic update
      setLeads(leads.filter(l => !selectedLeads.includes(l._id)));
      setTotal(prev => prev - selectedLeads.length);
      setSelectedLeads([]);

      try {
        await api.delete('/leads', { data: { ids: selectedLeads } });
      } catch (err) {
        setLeads(originalLeads); // Rollback
        setTotal(originalTotal);
        console.error('Bulk delete failed:', err);
      }
    }
  };

  const handleExport = async () => {
    try {
      const params: any = {};
      if (debouncedSearch) params.search = debouncedSearch;
      if (statusFilter) params.status = statusFilter;
      if (sourceFilter) params.source = sourceFilter;

      const response = await api.get('/leads/export', { 
        params,
        responseType: 'blob' 
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'leads.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error('Export failed:', err);
    }
  };

  const getStatusVariant = (status: LeadStatus) => {
    switch (status) {
      case LeadStatus.QUALIFIED: return 'success';
      case LeadStatus.CONTACTED: return 'info';
      case LeadStatus.LOST: return 'error';
      case LeadStatus.NEW: return 'warning';
      default: return 'default';
    }
  };

  if (!hydrated || !isAuthenticated) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted transition-colors duration-300">
      <Navbar />
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
            <div>
              <h1 className="text-3xl font-bold text-foreground">Leads Dashboard</h1>
              <p className="text-gray-500 dark:text-gray-400 mt-1">Manage and track your sales leads efficiently.</p>
            </div>
            <div className="flex gap-3">
              {selectedLeads.length > 0 && (
                <Button onClick={handleBulkDelete} variant="danger" className="gap-2 shadow-lg animate-in fade-in zoom-in duration-200">
                  <Trash2 className="h-4 w-4" />
                  Delete Selected ({selectedLeads.length})
                </Button>
              )}
              <Button onClick={handleExport} variant="outline" className="gap-2">
                <Download className="h-4 w-4" />
                Export CSV
              </Button>
              <Button onClick={() => { setCurrentLead(null); setIsModalOpen(true); }} className="gap-2">
                <Plus className="h-4 w-4" />
                Add Lead
              </Button>
            </div>
          </div>

          {/* Filters & Search */}
          <div className="bg-background p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 mb-6 space-y-4 transition-colors">
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search by name or email..."
                  className="w-full pl-10 pr-4 h-10 rounded-lg border border-gray-200 dark:border-gray-600 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="flex flex-wrap gap-3">
                <select 
                  className="h-10 rounded-lg border border-gray-200 dark:border-gray-600 bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="">All Statuses</option>
                  {Object.values(LeadStatus).map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                <select 
                  className="h-10 rounded-lg border border-gray-200 dark:border-gray-600 bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                  value={sourceFilter}
                  onChange={(e) => setSourceFilter(e.target.value)}
                >
                  <option value="">All Sources</option>
                  {Object.values(LeadSource).map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                <select 
                  className="h-10 rounded-lg border border-gray-200 dark:border-gray-600 bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value="-createdAt">Latest First</option>
                  <option value="createdAt">Oldest First</option>
                </select>
                <Button variant="ghost" size="sm" onClick={() => {
                  setSearchTerm('');
                  setStatusFilter('');
                  setSourceFilter('');
                  setSortBy('-createdAt');
                }}>
                  <RefreshCcw className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="bg-background shadow-sm rounded-xl border border-gray-100 dark:border-gray-700 overflow-hidden transition-colors">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-muted border-b border-gray-200 dark:border-gray-700">
                  <tr>
                    <th className="px-6 py-4 w-10">
                      <input 
                        type="checkbox" 
                        className="h-4 w-4 rounded border-gray-300 dark:border-gray-600 text-blue-600 focus:ring-blue-500 bg-background cursor-pointer" 
                        onChange={handleSelectAll}
                        checked={leads.length > 0 && selectedLeads.length === leads.length}
                      />
                    </th>
                    <th className="px-6 py-4 text-xs font-bold text-foreground uppercase tracking-wider">Lead Info</th>
                    <th className="px-6 py-4 text-xs font-bold text-foreground uppercase tracking-wider">Status</th>
                    <th className="px-6 py-4 text-xs font-bold text-foreground uppercase tracking-wider">Source</th>
                    {user?.role === 'ADMIN' && (
                      <th className="px-6 py-4 text-xs font-bold text-foreground uppercase tracking-wider">Owner</th>
                    )}
                    <th className="px-6 py-4 text-xs font-bold text-foreground uppercase tracking-wider">Created</th>
                    <th className="px-6 py-4 text-xs font-bold text-foreground uppercase tracking-wider text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {loading ? (
                    [...Array(5)].map((_, i) => (
                      <tr key={i} className="animate-pulse">
                        <td colSpan={6} className="px-6 py-8 h-16 bg-gray-50/50 dark:bg-gray-800/50"></td>
                      </tr>
                    ))
                  ) : leads.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-gray-500 dark:text-gray-400">
                        No leads found matching your criteria.
                      </td>
                    </tr>
                  ) : (
                    leads.map((lead) => (
                      <tr key={lead._id} className={cn(
                        "hover:bg-gray-50 dark:hover:bg-gray-300/50 transition-colors",
                        selectedLeads.includes(lead._id) && "bg-blue-50/50 dark:bg-blue-900/10"
                      )}>
                        <td className="px-6 py-4">
                          <input 
                            type="checkbox" 
                            className="h-4 w-4 rounded border-gray-300 dark:border-gray-600 text-blue-600 focus:ring-blue-500 bg-white dark:bg-gray-700 cursor-pointer" 
                            checked={selectedLeads.includes(lead._id)}
                            onChange={() => handleSelectLead(lead._id)}
                          />
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-medium text-foreground">{lead.name}</div>
                          <div className="text-sm text-gray-500 dark:text-gray-400">{lead.email}</div>
                        </td>
                        <td className="px-6 py-4">
                          <select
                            value={lead.status}
                            onChange={(e) => updateLeadField(lead._id, 'status', e.target.value)}
                            className={`text-xs font-medium px-2.5 py-0.5 rounded-full border-none focus:ring-2 focus:ring-blue-500 cursor-pointer transition-colors ${
                              lead.status === LeadStatus.QUALIFIED ? 'bg-green-100 text-green-900 dark:bg-green-900/30 dark:text-green-600' :
                              lead.status === LeadStatus.CONTACTED ? 'bg-blue-100 text-blue-900 dark:bg-blue-900/30 dark:text-blue-600' :
                              lead.status === LeadStatus.LOST ? 'bg-red-100 text-red-900 dark:bg-red-900/30 dark:text-red-600' :
                              'bg-yellow-100 text-yellow-900 dark:bg-yellow-900/30 dark:text-yellow-600'
                            }`}
                          >
                            {Object.values(LeadStatus).map(s => (
                              <option key={s} value={s} className="bg-background text-foreground">{s}</option>
                            ))}
                          </select>
                        </td>
                        <td className="px-6 py-4 text-sm text-foreground">
                          <select
                            value={lead.source}
                            onChange={(e) => updateLeadField(lead._id, 'source', e.target.value)}
                            className="text-sm text-gray-600 dark:text-gray-400 bg-transparent border-none focus:ring-0 cursor-pointer hover:text-blue-600 dark:hover:text-blue-400"
                          >
                            {Object.values(LeadSource).map(s => (
                              <option key={s} value={s} className="bg-background text-foreground">{s}</option>
                            ))}
                          </select>
                        </td>
                        {user?.role === 'ADMIN' && (
                          <td className="px-6 py-4 text-sm text-foreground">
                            {lead.createdBy?.name || 'Unknown'}
                          </td>
                        )}
                        <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">
                          {new Date(lead.createdAt).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex justify-end gap-2">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => { setCurrentLead(lead); setIsModalOpen(true); }}
                            >
                              <Edit2 className="h-4 w-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 gap-1"
                              onClick={() => handleDeleteLead(lead._id)}
                              title="Delete Lead"
                            >
                              <Trash2 className="h-4 w-4" />
                              <span className="hidden lg:inline">Delete</span>
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="bg-background px-6 py-4 border-t border-gray-100 dark:border-gray-700 flex items-center justify-between transition-colors">
              <div className="text-sm text-gray-500 dark:text-gray-400">
                Showing <span className="font-medium text-gray-900 dark:text-gray-500">{leads.length}</span> of <span className="font-medium text-gray-900 dark:text-gray-500">{total}</span> leads
              </div>
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  disabled={page === 1 || loading}
                  onClick={() => setPage(p => p - 1)}
                >
                  <ChevronLeft className="h-4 w-4 mr-1" /> Previous
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                  disabled={page * 10 >= total || loading}
                  onClick={() => setPage(p => p + 1)}
                >
                  Next <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </main>

      <LeadModal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); setCurrentLead(null); }}
        onSubmit={currentLead ? handleUpdateLead : handleCreateLead}
        lead={currentLead}
        title={currentLead ? 'Edit Lead' : 'Create New Lead'}
      />
    </div>
  );
}
