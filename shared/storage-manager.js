// Storage Manager - Handles all chrome.storage.local operations
// with deduplication, race condition handling, and CRUD operations

const StorageManager = {
  // Default storage structure
  DEFAULT_DATA: {
    zoho_data: {
      leads: [],
      contacts: [],
      accounts: [],
      deals: [],
      tasks: []
    },
    sync_meta: {
      lastSync: null,
      moduleTimestamps: {
        leads: null,
        contacts: null,
        accounts: null,
        deals: null,
        tasks: null
      },
      syncLocks: {}
    },
    settings: {
      autoExtract: false,
      exportFormat: 'json'
    }
  },

  // Initialize storage with default values
  async initialize() {
    const data = await chrome.storage.local.get(null);
    if (!data.zoho_data) {
      await chrome.storage.local.set(this.DEFAULT_DATA);
    }
    return this.getAllData();
  },

  // Get all stored data
  async getAllData() {
    const data = await chrome.storage.local.get(['zoho_data', 'sync_meta', 'settings']);
    return {
      zoho_data: data.zoho_data || this.DEFAULT_DATA.zoho_data,
      sync_meta: data.sync_meta || this.DEFAULT_DATA.sync_meta,
      settings: data.settings || this.DEFAULT_DATA.settings
    };
  },

  // Get data for a specific module
  async getModuleData(module) {
    const data = await chrome.storage.local.get('zoho_data');
    return data.zoho_data?.[module] || [];
  },

  // Generate unique ID for a record
  generateId(record, module) {
    const key = `${module}-${record.name || record.subject || ''}-${record.email || record.id || Date.now()}`;
    let hash = 0;
    for (let i = 0; i < key.length; i++) {
      const char = key.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString(36) + Date.now().toString(36);
  },

  // Save module data with deduplication
  async saveModuleData(module, newRecords) {
    const lockAcquired = await this.acquireLock(module);
    if (!lockAcquired) {
      throw new Error(`Module ${module} is currently being synced by another tab`);
    }

    try {
      const data = await chrome.storage.local.get(['zoho_data', 'sync_meta']);
      const zohoData = data.zoho_data || this.DEFAULT_DATA.zoho_data;
      const syncMeta = data.sync_meta || this.DEFAULT_DATA.sync_meta;
      
      const existing = zohoData[module] || [];
      const existingMap = new Map(existing.map(r => [r.id, r]));
      
      let added = 0;
      let updated = 0;

      newRecords.forEach(record => {
        if (!record.id) {
          record.id = this.generateId(record, module);
        }
        record.extractedAt = Date.now();
        record.sourceUrl = record.sourceUrl || '';

        // Check for duplicates by ID or by key fields
        const existingRecord = existingMap.get(record.id) || 
          existing.find(r => this.isDuplicate(r, record, module));

        if (existingRecord) {
          existingMap.set(existingRecord.id, { ...existingRecord, ...record, id: existingRecord.id });
          updated++;
        } else {
          existingMap.set(record.id, record);
          added++;
        }
      });

      const merged = Array.from(existingMap.values());
      
      zohoData[module] = merged;
      syncMeta.lastSync = Date.now();
      syncMeta.moduleTimestamps[module] = Date.now();

      await chrome.storage.local.set({ zoho_data: zohoData, sync_meta: syncMeta });
      
      return { added, updated, total: merged.length };
    } finally {
      await this.releaseLock(module);
    }
  },

  // Check if two records are duplicates
  isDuplicate(existing, newRecord, module) {
    switch (module) {
      case 'leads':
      case 'contacts':
        return existing.email && existing.email === newRecord.email;
      case 'accounts':
        return existing.name && existing.name === newRecord.name;
      case 'deals':
        return existing.name === newRecord.name && existing.pipeline === newRecord.pipeline;
      case 'tasks':
        return existing.subject === newRecord.subject && existing.dueDate === newRecord.dueDate;
      default:
        return false;
    }
  },

  // Delete a record
  async deleteRecord(module, recordId) {
    const data = await chrome.storage.local.get('zoho_data');
    const zohoData = data.zoho_data || this.DEFAULT_DATA.zoho_data;
    
    zohoData[module] = zohoData[module].filter(r => r.id !== recordId);
    
    await chrome.storage.local.set({ zoho_data: zohoData });
    return true;
  },

  // Clear all data for a module
  async clearModuleData(module) {
    const data = await chrome.storage.local.get(['zoho_data', 'sync_meta']);
    const zohoData = data.zoho_data || this.DEFAULT_DATA.zoho_data;
    const syncMeta = data.sync_meta || this.DEFAULT_DATA.sync_meta;
    
    zohoData[module] = [];
    syncMeta.moduleTimestamps[module] = null;
    
    await chrome.storage.local.set({ zoho_data: zohoData, sync_meta: syncMeta });
    return true;
  },

  // Clear all data
  async clearAllData() {
    await chrome.storage.local.set(this.DEFAULT_DATA);
    return true;
  },

  // Lock management for race conditions
  async acquireLock(module) {
    const LOCK_TIMEOUT = 30000; // 30 seconds
    const data = await chrome.storage.local.get('sync_meta');
    const syncMeta = data.sync_meta || this.DEFAULT_DATA.sync_meta;
    const locks = syncMeta.syncLocks || {};
    const now = Date.now();

    // Clean expired locks
    Object.keys(locks).forEach(key => {
      if (locks[key].expiresAt < now) {
        delete locks[key];
      }
    });

    // Check if module is already locked
    const existingLock = Object.values(locks).find(
      lock => lock.module === module && lock.expiresAt > now
    );

    if (existingLock) {
      return false;
    }

    // Acquire lock
    const lockId = `lock_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    locks[lockId] = {
      module,
      startedAt: now,
      expiresAt: now + LOCK_TIMEOUT
    };

    syncMeta.syncLocks = locks;
    await chrome.storage.local.set({ sync_meta: syncMeta });
    
    this._currentLockId = lockId;
    return true;
  },

  async releaseLock(module) {
    const data = await chrome.storage.local.get('sync_meta');
    const syncMeta = data.sync_meta || this.DEFAULT_DATA.sync_meta;
    const locks = syncMeta.syncLocks || {};

    if (this._currentLockId && locks[this._currentLockId]) {
      delete locks[this._currentLockId];
      this._currentLockId = null;
    }

    syncMeta.syncLocks = locks;
    await chrome.storage.local.set({ sync_meta: syncMeta });
  },

  // Export data as JSON or CSV
  exportData(data, format = 'json', module = null) {
    const exportData = module ? { [module]: data.zoho_data[module] } : data.zoho_data;
    
    if (format === 'json') {
      return JSON.stringify(exportData, null, 2);
    } else if (format === 'csv') {
      return this.convertToCSV(exportData, module);
    }
  },

  convertToCSV(data, module) {
    const modules = module ? [module] : Object.keys(data);
    let csv = '';

    modules.forEach(mod => {
      const records = data[mod];
      if (!records || records.length === 0) return;

      csv += `\n--- ${mod.toUpperCase()} ---\n`;
      const headers = Object.keys(records[0]);
      csv += headers.join(',') + '\n';

      records.forEach(record => {
        const row = headers.map(h => {
          let val = record[h];
          if (typeof val === 'object') val = JSON.stringify(val);
          if (typeof val === 'string' && val.includes(',')) val = `"${val}"`;
          return val ?? '';
        });
        csv += row.join(',') + '\n';
      });
    });

    return csv;
  }
};

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
  module.exports = StorageManager;
}
