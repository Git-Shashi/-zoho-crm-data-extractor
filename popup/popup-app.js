// Zoho CRM Data Extractor - Popup Application (Plain JavaScript)

(function() {
  'use strict';

  // State
  let state = {
    data: null,
    syncMeta: null,
    activeTab: 'leads',
    searchQuery: '',
    isLoading: true,
    isExtracting: false
  };

  // Tab configuration
  const TABS = [
    { id: 'leads', label: 'Leads', icon: 'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z' },
    { id: 'contacts', label: 'Contacts', icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z' },
    { id: 'accounts', label: 'Accounts', icon: 'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4' },
    { id: 'deals', label: 'Deals', icon: 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z' },
    { id: 'tasks', label: 'Tasks', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4' }
  ];

  // DOM Elements
  const elements = {};

  // Initialize
  document.addEventListener('DOMContentLoaded', init);

  function init() {
    cacheElements();
    renderTabs();
    bindEvents();
    loadData();
    listenForStorageChanges();
  }

  function cacheElements() {
    elements.lastSync = document.getElementById('lastSync');
    elements.extractBtn = document.getElementById('extractBtn');
    elements.searchInput = document.getElementById('searchInput');
    elements.exportBtn = document.getElementById('exportBtn');
    elements.clearBtn = document.getElementById('clearBtn');
    elements.tabs = document.getElementById('tabs');
    elements.syncInfo = document.getElementById('syncInfo');
    elements.content = document.getElementById('content');
    elements.notification = document.getElementById('notification');
    elements.exportModal = document.getElementById('exportModal');
    elements.exportModule = document.getElementById('exportModule');
    elements.cancelExport = document.getElementById('cancelExport');
    elements.confirmExport = document.getElementById('confirmExport');
  }

  function bindEvents() {
    elements.extractBtn.addEventListener('click', handleExtract);
    elements.searchInput.addEventListener('input', handleSearch);
    elements.exportBtn.addEventListener('click', () => elements.exportModal.classList.remove('hidden'));
    elements.clearBtn.addEventListener('click', handleClear);
    elements.cancelExport.addEventListener('click', () => elements.exportModal.classList.add('hidden'));
    elements.confirmExport.addEventListener('click', handleExport);
  }

  function renderTabs() {
    elements.tabs.innerHTML = TABS.map(tab => `
      <button class="tab ${state.activeTab === tab.id ? 'active' : ''}" data-tab="${tab.id}">
        <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="${tab.icon}"/>
        </svg>
        ${tab.label}
        <span class="tab-count" id="${tab.id}-count">0</span>
      </button>
    `).join('');

    elements.tabs.querySelectorAll('.tab').forEach(tab => {
      tab.addEventListener('click', () => {
        state.activeTab = tab.dataset.tab;
        updateTabsUI();
        renderContent();
      });
    });
  }

  function updateTabsUI() {
    elements.tabs.querySelectorAll('.tab').forEach(tab => {
      tab.classList.toggle('active', tab.dataset.tab === state.activeTab);
    });
  }

  function updateCounts() {
    if (!state.data) return;
    TABS.forEach(tab => {
      const countEl = document.getElementById(`${tab.id}-count`);
      if (countEl) {
        countEl.textContent = state.data[tab.id]?.length || 0;
      }
    });
  }

  async function loadData() {
    try {
      state.isLoading = true;
      renderContent();
      
      const response = await chrome.runtime.sendMessage({ action: 'GET_ALL_DATA' });
      
      if (response.success) {
        state.data = response.data.zoho_data;
        state.syncMeta = response.data.sync_meta;
        updateLastSync();
        updateCounts();
      }
    } catch (err) {
      showNotification('Failed to load data: ' + err.message, 'error');
    } finally {
      state.isLoading = false;
      renderContent();
    }
  }

  function listenForStorageChanges() {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local') {
        if (changes.zoho_data) {
          state.data = changes.zoho_data.newValue;
          updateCounts();
          renderContent();
        }
        if (changes.sync_meta) {
          state.syncMeta = changes.sync_meta.newValue;
          updateLastSync();
        }
      }
    });
  }

  function updateLastSync() {
    if (state.syncMeta?.lastSync) {
      elements.lastSync.textContent = 'Last sync: ' + formatDate(state.syncMeta.lastSync);
    }
    
    const moduleTime = state.syncMeta?.moduleTimestamps?.[state.activeTab];
    if (moduleTime) {
      elements.syncInfo.textContent = `${capitalize(state.activeTab)} last synced: ${formatDate(moduleTime)}`;
      elements.syncInfo.classList.remove('hidden');
    } else {
      elements.syncInfo.textContent = '';
    }
  }

  async function handleExtract() {
    try {
      state.isExtracting = true;
      elements.extractBtn.disabled = true;
      elements.extractBtn.innerHTML = `
        <div class="spinner" style="width:16px;height:16px;border-width:2px;"></div>
        Extracting...
      `;
      
      const response = await chrome.runtime.sendMessage({ action: 'EXTRACT_CURRENT_MODULE' });
      
      if (response.success) {
        showNotification(`Extracted ${response.count || 0} ${response.module || ''} records`, 'success');
        await loadData();
        if (response.module) {
          state.activeTab = response.module;
          updateTabsUI();
          renderContent();
        }
      } else {
        showNotification(response.error || 'Extraction failed', 'error');
      }
    } catch (err) {
      showNotification(err.message, 'error');
    } finally {
      state.isExtracting = false;
      elements.extractBtn.disabled = false;
      elements.extractBtn.innerHTML = `
        <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
        </svg>
        Extract
      `;
    }
  }

  function handleSearch(e) {
    state.searchQuery = e.target.value.toLowerCase();
    renderContent();
  }

  async function handleClear() {
    if (!confirm(`Delete all ${state.activeTab}?`)) return;
    
    try {
      await chrome.runtime.sendMessage({
        action: 'CLEAR_MODULE_DATA',
        payload: { module: state.activeTab }
      });
      await loadData();
      showNotification(`All ${state.activeTab} deleted`, 'success');
    } catch (err) {
      showNotification('Failed to clear data', 'error');
    }
  }

  async function handleDelete(module, recordId) {
    try {
      await chrome.runtime.sendMessage({
        action: 'DELETE_RECORD',
        payload: { module, recordId }
      });
      await loadData();
      showNotification('Record deleted', 'success');
    } catch (err) {
      showNotification('Failed to delete', 'error');
    }
  }

  function handleExport() {
    const module = elements.exportModule.value;
    const format = document.querySelector('input[name="format"]:checked').value;
    
    let exportData;
    let filename;
    
    if (module === 'all') {
      exportData = state.data;
      filename = `zoho-crm-export-${Date.now()}`;
    } else {
      exportData = { [module]: state.data[module] };
      filename = `zoho-crm-${module}-${Date.now()}`;
    }
    
    let content, mimeType;
    
    if (format === 'json') {
      content = JSON.stringify(exportData, null, 2);
      mimeType = 'application/json';
      filename += '.json';
    } else {
      content = convertToCSV(exportData);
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
    
    elements.exportModal.classList.add('hidden');
    showNotification('Export complete', 'success');
  }

  function convertToCSV(data) {
    let csv = '';
    Object.entries(data).forEach(([module, records]) => {
      if (!records || records.length === 0) return;
      csv += `\n--- ${module.toUpperCase()} ---\n`;
      const headers = Object.keys(records[0]).filter(k => typeof records[0][k] !== 'object');
      csv += headers.join(',') + '\n';
      records.forEach(record => {
        const row = headers.map(h => {
          let val = record[h];
          if (val == null) return '';
          if (typeof val === 'string' && (val.includes(',') || val.includes('"'))) {
            val = `"${val.replace(/"/g, '""')}"`;
          }
          return val;
        });
        csv += row.join(',') + '\n';
      });
    });
    return csv;
  }

  function renderContent() {
    updateLastSync();
    
    if (state.isLoading) {
      elements.content.innerHTML = '<div class="loading"><div class="spinner"></div></div>';
      return;
    }

    const records = state.data?.[state.activeTab] || [];
    const filtered = filterRecords(records);

    if (filtered.length === 0) {
      elements.content.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">📋</div>
          <div class="empty-title">No ${state.activeTab} found</div>
          <div class="empty-text">Extract data from Zoho CRM to see it here</div>
        </div>
      `;
      return;
    }

    if (state.activeTab === 'deals') {
      renderDeals(filtered);
    } else {
      renderRecords(filtered);
    }
  }

  function filterRecords(records) {
    if (!state.searchQuery) return records;
    return records.filter(r => 
      Object.values(r).some(v => 
        typeof v === 'string' && v.toLowerCase().includes(state.searchQuery)
      )
    );
  }

  function renderRecords(records) {
    elements.content.innerHTML = records.map(record => `
      <div class="record-card">
        <div class="record-info">
          <div class="record-name">${escapeHtml(record.name || record.subject || 'Unnamed')}</div>
          <div class="record-subtitle">${escapeHtml(getSubtitle(record))}</div>
          ${record.email ? `<div class="record-email">${escapeHtml(record.email)}</div>` : ''}
          ${record.owner ? `<div class="record-owner">Owner: ${escapeHtml(record.owner)}</div>` : ''}
        </div>
        <div class="record-actions">
          ${getBadge(record)}
          <button class="delete-btn" data-id="${record.id}" title="Delete">
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
            </svg>
          </button>
        </div>
      </div>
    `).join('');

    elements.content.querySelectorAll('.delete-btn').forEach(btn => {
      btn.addEventListener('click', () => handleDelete(state.activeTab, btn.dataset.id));
    });
  }

  function renderDeals(deals) {
    // Group by pipeline
    const grouped = deals.reduce((acc, deal) => {
      const pipeline = deal.pipeline || 'Default Pipeline';
      if (!acc[pipeline]) acc[pipeline] = [];
      acc[pipeline].push(deal);
      return acc;
    }, {});

    elements.content.innerHTML = Object.entries(grouped).map(([pipeline, pipelineDeals]) => `
      <div class="pipeline-group">
        <div class="pipeline-header">
          <div class="pipeline-name">${escapeHtml(pipeline)}</div>
          <div class="pipeline-stats">
            ${pipelineDeals.length} deals • ${formatCurrency(pipelineDeals.reduce((sum, d) => sum + (d.amount || 0), 0))}
          </div>
        </div>
        <div class="pipeline-content">
          ${pipelineDeals.map(deal => `
            <div class="record-card">
              <div class="record-info">
                <div class="record-name">${escapeHtml(deal.name || 'Unnamed')}</div>
                <div class="record-subtitle">${escapeHtml(deal.stage || 'Unknown Stage')}</div>
                ${deal.owner ? `<div class="record-owner">Owner: ${escapeHtml(deal.owner)}</div>` : ''}
              </div>
              <div class="record-actions">
                <span class="badge badge-green">${formatCurrency(deal.amount || 0)}</span>
                <button class="delete-btn" data-id="${deal.id}" title="Delete">
                  <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                  </svg>
                </button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `).join('');

    elements.content.querySelectorAll('.delete-btn').forEach(btn => {
      btn.addEventListener('click', () => handleDelete('deals', btn.dataset.id));
    });
  }

  function getSubtitle(record) {
    switch (state.activeTab) {
      case 'leads': return record.company || record.email || '';
      case 'contacts': return record.accountName || record.email || '';
      case 'accounts': return record.industry || record.website || '';
      case 'tasks': return `Due: ${record.dueDate || 'Not set'}`;
      default: return '';
    }
  }

  function getBadge(record) {
    let text = '';
    let className = 'badge-gray';
    
    switch (state.activeTab) {
      case 'leads':
        text = record.leadStatus || '';
        break;
      case 'tasks':
        text = record.priority || '';
        if (record.priority === 'High' || record.priority === 'Highest') {
          className = 'badge-red';
        }
        break;
    }
    
    return text ? `<span class="badge ${className}">${escapeHtml(text)}</span>` : '';
  }

  function showNotification(message, type = 'success') {
    elements.notification.textContent = message;
    elements.notification.className = `notification ${type}`;
    elements.notification.classList.remove('hidden');
    setTimeout(() => elements.notification.classList.add('hidden'), 3000);
  }

  // Utilities
  function formatDate(timestamp) {
    if (!timestamp) return 'Never';
    return new Date(timestamp).toLocaleString('en-US', {
      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  }

  function formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency', currency: 'USD',
      minimumFractionDigits: 0, maximumFractionDigits: 0
    }).format(amount || 0);
  }

  function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  function escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

})();
