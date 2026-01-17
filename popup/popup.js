// Zoho CRM Data Extractor - React Popup Dashboard
// Uses React 18, TailwindCSS via CDN

const { useState, useEffect, useCallback } = React;

// ==================== ICONS ====================
const Icons = {
  Search: () => (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
    </svg>
  ),
  Trash: () => (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
    </svg>
  ),
  Download: () => (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
    </svg>
  ),
  Refresh: () => (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
    </svg>
  ),
  Users: () => (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
    </svg>
  ),
  Building: () => (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
    </svg>
  ),
  Currency: () => (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  Task: () => (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
    </svg>
  ),
  Contact: () => (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
    </svg>
  )
};

// ==================== UTILITY FUNCTIONS ====================
function formatDate(timestamp) {
  if (!timestamp) return 'Never';
  const date = new Date(timestamp);
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function formatCurrency(amount) {
  if (!amount && amount !== 0) return '-';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount);
}

// ==================== COMPONENTS ====================

// Tab Button Component
function TabButton({ active, onClick, icon, label, count }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg transition-all ${
        active
          ? 'bg-indigo-100 text-indigo-700'
          : 'text-gray-600 hover:bg-gray-100'
      }`}
    >
      {icon}
      <span>{label}</span>
      {count > 0 && (
        <span className={`px-2 py-0.5 text-xs rounded-full ${
          active ? 'bg-indigo-200 text-indigo-800' : 'bg-gray-200 text-gray-600'
        }`}>
          {count}
        </span>
      )}
    </button>
  );
}

// Search Input Component
function SearchInput({ value, onChange }) {
  return (
    <div className="relative">
      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
        <Icons.Search />
      </div>
      <input
        type="text"
        placeholder="Search records..."
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full pl-10 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
      />
    </div>
  );
}

// Empty State Component
function EmptyState({ module }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-gray-500">
      <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
        <Icons.Search />
      </div>
      <p className="text-lg font-medium">No {module} found</p>
      <p className="text-sm mt-1">Extract data from Zoho CRM to see it here</p>
    </div>
  );
}

// Record Card Component
function RecordCard({ record, module, onDelete }) {
  const getTitle = () => {
    return record.name || record.subject || 'Unnamed';
  };

  const getSubtitle = () => {
    switch (module) {
      case 'leads':
        return record.company || record.email || '';
      case 'contacts':
        return record.accountName || record.email || '';
      case 'accounts':
        return record.industry || record.website || '';
      case 'deals':
        return `${record.pipeline || 'Default'} • ${record.stage || 'Unknown'}`;
      case 'tasks':
        return `Due: ${record.dueDate || 'Not set'}`;
      default:
        return '';
    }
  };

  const getBadge = () => {
    switch (module) {
      case 'leads':
        return record.leadStatus;
      case 'deals':
        return formatCurrency(record.amount);
      case 'tasks':
        return record.priority;
      default:
        return null;
    }
  };

  const badge = getBadge();

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-3 hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start gap-2">
        <div className="flex-1 min-w-0">
          <h4 className="font-medium text-gray-900 truncate">{getTitle()}</h4>
          <p className="text-sm text-gray-500 truncate mt-0.5">{getSubtitle()}</p>
          {record.email && module !== 'accounts' && module !== 'deals' && (
            <p className="text-xs text-gray-400 truncate mt-1">{record.email}</p>
          )}
          {record.owner && (
            <p className="text-xs text-gray-400 mt-1">Owner: {record.owner}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {badge && (
            <span className={`px-2 py-1 text-xs font-medium rounded-full ${
              module === 'deals' 
                ? 'bg-green-100 text-green-700'
                : module === 'tasks' && record.priority === 'High'
                ? 'bg-red-100 text-red-700'
                : 'bg-gray-100 text-gray-700'
            }`}>
              {badge}
            </span>
          )}
          <button
            onClick={() => onDelete(record.id)}
            className="p-1 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors"
            title="Delete record"
          >
            <Icons.Trash />
          </button>
        </div>
      </div>
      {module === 'deals' && record.team && record.team.length > 0 && (
        <div className="mt-2 pt-2 border-t border-gray-100">
          <p className="text-xs text-gray-500">
            Team: {record.team.map(t => t.name).join(', ')}
          </p>
        </div>
      )}
    </div>
  );
}

// Deals Tab Component (grouped by pipeline)
function DealsTab({ deals, searchQuery, onDelete }) {
  const filteredDeals = deals.filter(deal => {
    const query = searchQuery.toLowerCase();
    return (
      deal.name?.toLowerCase().includes(query) ||
      deal.stage?.toLowerCase().includes(query) ||
      deal.pipeline?.toLowerCase().includes(query) ||
      deal.owner?.toLowerCase().includes(query)
    );
  });

  // Group by pipeline
  const groupedByPipeline = filteredDeals.reduce((acc, deal) => {
    const pipeline = deal.pipeline || 'Default Pipeline';
    if (!acc[pipeline]) acc[pipeline] = [];
    acc[pipeline].push(deal);
    return acc;
  }, {});

  if (filteredDeals.length === 0) {
    return <EmptyState module="deals" />;
  }

  return (
    <div className="space-y-4">
      {Object.entries(groupedByPipeline).map(([pipeline, pipelineDeals]) => (
        <div key={pipeline} className="border border-gray-200 rounded-lg overflow-hidden">
          <div className="bg-gradient-to-r from-indigo-500 to-purple-500 px-4 py-2">
            <div className="flex justify-between items-center">
              <h3 className="font-semibold text-white">{pipeline}</h3>
              <span className="text-xs bg-white/20 text-white px-2 py-1 rounded-full">
                {pipelineDeals.length} deals • {formatCurrency(pipelineDeals.reduce((sum, d) => sum + (d.amount || 0), 0))}
              </span>
            </div>
          </div>
          <div className="p-3 space-y-2 max-h-48 overflow-y-auto custom-scrollbar">
            {pipelineDeals.map(deal => (
              <RecordCard
                key={deal.id}
                record={deal}
                module="deals"
                onDelete={onDelete}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// Generic Records List Component
function RecordsList({ records, module, searchQuery, onDelete }) {
  const filteredRecords = records.filter(record => {
    const query = searchQuery.toLowerCase();
    return Object.values(record).some(value => 
      typeof value === 'string' && value.toLowerCase().includes(query)
    );
  });

  if (filteredRecords.length === 0) {
    return <EmptyState module={module} />;
  }

  return (
    <div className="space-y-2">
      {filteredRecords.map(record => (
        <RecordCard
          key={record.id}
          record={record}
          module={module}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}

// Export Modal Component
function ExportModal({ isOpen, onClose, data }) {
  const [format, setFormat] = useState('json');
  const [selectedModule, setSelectedModule] = useState('all');

  if (!isOpen) return null;

  const handleExport = () => {
    let exportData;
    let filename;

    if (selectedModule === 'all') {
      exportData = data.zoho_data;
      filename = `zoho-crm-export-${Date.now()}`;
    } else {
      exportData = { [selectedModule]: data.zoho_data[selectedModule] };
      filename = `zoho-crm-${selectedModule}-${Date.now()}`;
    }

    let content;
    let mimeType;

    if (format === 'json') {
      content = JSON.stringify(exportData, null, 2);
      mimeType = 'application/json';
      filename += '.json';
    } else {
      // CSV format
      const modules = selectedModule === 'all' 
        ? Object.keys(exportData)
        : [selectedModule];
      
      let csv = '';
      modules.forEach(mod => {
        const records = exportData[mod];
        if (!records || records.length === 0) return;
        
        csv += `\n--- ${mod.toUpperCase()} ---\n`;
        const headers = Object.keys(records[0]).filter(k => typeof records[0][k] !== 'object');
        csv += headers.join(',') + '\n';
        
        records.forEach(record => {
          const row = headers.map(h => {
            let val = record[h];
            if (val === null || val === undefined) return '';
            if (typeof val === 'string' && (val.includes(',') || val.includes('"'))) {
              val = `"${val.replace(/"/g, '""')}"`;
            }
            return val;
          });
          csv += row.join(',') + '\n';
        });
      });
      
      content = csv;
      mimeType = 'text/csv';
      filename += '.csv';
    }

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl p-6 w-80">
        <h3 className="text-lg font-semibold mb-4">Export Data</h3>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Module</label>
            <select
              value={selectedModule}
              onChange={(e) => setSelectedModule(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="all">All Modules</option>
              <option value="leads">Leads</option>
              <option value="contacts">Contacts</option>
              <option value="accounts">Accounts</option>
              <option value="deals">Deals</option>
              <option value="tasks">Tasks</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Format</label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  value="json"
                  checked={format === 'json'}
                  onChange={(e) => setFormat(e.target.value)}
                  className="text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-sm">JSON</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  value="csv"
                  checked={format === 'csv'}
                  onChange={(e) => setFormat(e.target.value)}
                  className="text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-sm">CSV</span>
              </label>
            </div>
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleExport}
            className="flex-1 px-4 py-2 text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors"
          >
            Export
          </button>
        </div>
      </div>
    </div>
  );
}

// ==================== MAIN APP COMPONENT ====================
function App() {
  const [activeTab, setActiveTab] = useState('deals');
  const [data, setData] = useState(null);
  const [syncMeta, setSyncMeta] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isExtracting, setIsExtracting] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [error, setError] = useState(null);
  const [notification, setNotification] = useState(null);

  // Load data on mount
  useEffect(() => {
    loadData();
    
    // Listen for storage changes (real-time sync)
    const listener = (changes, area) => {
      if (area === 'local') {
        if (changes.zoho_data) {
          setData(prev => ({ ...prev, zoho_data: changes.zoho_data.newValue }));
        }
        if (changes.sync_meta) {
          setSyncMeta(changes.sync_meta.newValue);
        }
      }
    };
    
    chrome.storage.onChanged.addListener(listener);
    return () => chrome.storage.onChanged.removeListener(listener);
  }, []);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const response = await chrome.runtime.sendMessage({ action: 'GET_ALL_DATA' });
      
      if (response.success) {
        setData(response.data);
        setSyncMeta(response.data.sync_meta);
      } else {
        setError(response.error || 'Failed to load data');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleExtract = async () => {
    try {
      setIsExtracting(true);
      setError(null);
      
      const response = await chrome.runtime.sendMessage({ action: 'EXTRACT_CURRENT_MODULE' });
      
      if (response.success) {
        showNotification(`Extracted ${response.count || 0} records`, 'success');
        await loadData();
      } else {
        setError(response.error || 'Extraction failed');
        showNotification(response.error || 'Extraction failed', 'error');
      }
    } catch (err) {
      setError(err.message);
      showNotification(err.message, 'error');
    } finally {
      setIsExtracting(false);
    }
  };

  const handleDelete = async (module, recordId) => {
    try {
      await chrome.runtime.sendMessage({
        action: 'DELETE_RECORD',
        payload: { module, recordId }
      });
      await loadData();
      showNotification('Record deleted', 'success');
    } catch (err) {
      showNotification('Failed to delete record', 'error');
    }
  };

  const handleClearModule = async (module) => {
    if (!confirm(`Are you sure you want to delete all ${module}?`)) return;
    
    try {
      await chrome.runtime.sendMessage({
        action: 'CLEAR_MODULE_DATA',
        payload: { module }
      });
      await loadData();
      showNotification(`All ${module} deleted`, 'success');
    } catch (err) {
      showNotification('Failed to clear data', 'error');
    }
  };

  const showNotification = (message, type = 'info') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const tabs = [
    { id: 'leads', label: 'Leads', icon: <Icons.Users />, count: data?.zoho_data?.leads?.length || 0 },
    { id: 'contacts', label: 'Contacts', icon: <Icons.Contact />, count: data?.zoho_data?.contacts?.length || 0 },
    { id: 'accounts', label: 'Accounts', icon: <Icons.Building />, count: data?.zoho_data?.accounts?.length || 0 },
    { id: 'deals', label: 'Deals', icon: <Icons.Currency />, count: data?.zoho_data?.deals?.length || 0 },
    { id: 'tasks', label: 'Tasks', icon: <Icons.Task />, count: data?.zoho_data?.tasks?.length || 0 }
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-gray-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-4 py-3 shadow-lg">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center font-bold">
              Z
            </div>
            <div>
              <h1 className="font-bold text-lg leading-tight">Zoho CRM Extractor</h1>
              <p className="text-xs text-indigo-200">
                Last sync: {formatDate(syncMeta?.lastSync)}
              </p>
            </div>
          </div>
          <button
            onClick={handleExtract}
            disabled={isExtracting}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              isExtracting
                ? 'bg-white/20 cursor-not-allowed'
                : 'bg-white text-indigo-600 hover:bg-indigo-50'
            }`}
          >
            <Icons.Refresh />
            {isExtracting ? 'Extracting...' : 'Extract'}
          </button>
        </div>
      </header>

      {/* Error Message */}
      {error && (
        <div className="mx-4 mt-3 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Notification */}
      {notification && (
        <div className={`mx-4 mt-3 p-3 rounded-lg text-sm ${
          notification.type === 'success'
            ? 'bg-green-50 border border-green-200 text-green-700'
            : notification.type === 'error'
            ? 'bg-red-50 border border-red-200 text-red-700'
            : 'bg-blue-50 border border-blue-200 text-blue-700'
        }`}>
          {notification.message}
        </div>
      )}

      {/* Search and Actions */}
      <div className="px-4 py-3 border-b border-gray-200 bg-white">
        <div className="flex gap-3">
          <div className="flex-1">
            <SearchInput value={searchQuery} onChange={setSearchQuery} />
          </div>
          <button
            onClick={() => setShowExportModal(true)}
            className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
          >
            <Icons.Download />
            Export
          </button>
          <button
            onClick={() => handleClearModule(activeTab)}
            className="flex items-center gap-2 px-3 py-2 text-sm text-red-600 bg-red-50 rounded-lg hover:bg-red-100 transition-colors"
          >
            <Icons.Trash />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="px-4 py-2 bg-white border-b border-gray-200 overflow-x-auto">
        <div className="flex gap-1">
          {tabs.map(tab => (
            <TabButton
              key={tab.id}
              active={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              icon={tab.icon}
              label={tab.label}
              count={tab.count}
            />
          ))}
        </div>
      </div>

      {/* Sync Info */}
      {syncMeta?.moduleTimestamps?.[activeTab] && (
        <div className="px-4 py-2 bg-gray-50 text-xs text-gray-500 border-b border-gray-200">
          {activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} last synced: {formatDate(syncMeta.moduleTimestamps[activeTab])}
        </div>
      )}

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
        {activeTab === 'deals' ? (
          <DealsTab
            deals={data?.zoho_data?.deals || []}
            searchQuery={searchQuery}
            onDelete={(id) => handleDelete('deals', id)}
          />
        ) : (
          <RecordsList
            records={data?.zoho_data?.[activeTab] || []}
            module={activeTab}
            searchQuery={searchQuery}
            onDelete={(id) => handleDelete(activeTab, id)}
          />
        )}
      </div>

      {/* Export Modal */}
      <ExportModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        data={data}
      />
    </div>
  );
}

// ==================== RENDER ====================
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
