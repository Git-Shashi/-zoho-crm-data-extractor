// Background Service Worker for Zoho CRM Data Extractor
// Handles message passing between popup and content scripts

// Import storage manager functions inline (service workers can't use ES modules easily)
const StorageManager = {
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

  async initialize() {
    const data = await chrome.storage.local.get(null);
    if (!data.zoho_data) {
      await chrome.storage.local.set(this.DEFAULT_DATA);
    }
    return this.getAllData();
  },

  async getAllData() {
    const data = await chrome.storage.local.get(['zoho_data', 'sync_meta', 'settings']);
    return {
      zoho_data: data.zoho_data || this.DEFAULT_DATA.zoho_data,
      sync_meta: data.sync_meta || this.DEFAULT_DATA.sync_meta,
      settings: data.settings || this.DEFAULT_DATA.settings
    };
  },

  async getModuleData(module) {
    const data = await chrome.storage.local.get('zoho_data');
    return data.zoho_data?.[module] || [];
  },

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

  async saveModuleData(module, newRecords) {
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
  },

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

  async deleteRecord(module, recordId) {
    const data = await chrome.storage.local.get('zoho_data');
    const zohoData = data.zoho_data || this.DEFAULT_DATA.zoho_data;
    zohoData[module] = zohoData[module].filter(r => r.id !== recordId);
    await chrome.storage.local.set({ zoho_data: zohoData });
    return true;
  },

  async clearModuleData(module) {
    const data = await chrome.storage.local.get(['zoho_data', 'sync_meta']);
    const zohoData = data.zoho_data || this.DEFAULT_DATA.zoho_data;
    const syncMeta = data.sync_meta || this.DEFAULT_DATA.sync_meta;
    zohoData[module] = [];
    syncMeta.moduleTimestamps[module] = null;
    await chrome.storage.local.set({ zoho_data: zohoData, sync_meta: syncMeta });
    return true;
  },

  async clearAllData() {
    await chrome.storage.local.set(this.DEFAULT_DATA);
    return true;
  }
};

// Initialize storage on install
chrome.runtime.onInstalled.addListener(async () => {
  console.log('Zoho CRM Data Extractor installed');
  await StorageManager.initialize();
});

// Message handler
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('Service worker received message:', message.action);
  
  handleMessage(message, sender)
    .then(response => sendResponse(response))
    .catch(error => sendResponse({ success: false, error: error.message }));
  
  return true; // Keep message channel open for async response
});

async function handleMessage(message, sender) {
  const { action, payload } = message;

  switch (action) {
    case 'PING':
      return { success: true, message: 'pong' };

    case 'GET_ALL_DATA':
      const allData = await StorageManager.getAllData();
      return { success: true, data: allData };

    case 'EXTRACT_CURRENT_MODULE':
      return await triggerExtraction(payload?.tabId);

    case 'EXTRACTION_COMPLETE':
      const result = await StorageManager.saveModuleData(payload.module, payload.records);
      // Notify all tabs about the update
      chrome.runtime.sendMessage({
        action: 'DATA_UPDATED',
        payload: { module: payload.module, ...result }
      }).catch(() => {});
      return { success: true, ...result };

    case 'DELETE_RECORD':
      await StorageManager.deleteRecord(payload.module, payload.recordId);
      return { success: true };

    case 'CLEAR_MODULE_DATA':
      await StorageManager.clearModuleData(payload.module);
      return { success: true };

    case 'CLEAR_ALL_DATA':
      await StorageManager.clearAllData();
      return { success: true };

    default:
      return { success: false, error: 'Unknown action' };
  }
}

async function triggerExtraction(tabId) {
  try {
    let targetTabId = tabId;
    
    if (!targetTabId) {
      const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!activeTab) {
        return { success: false, error: 'No active tab found' };
      }
      targetTabId = activeTab.id;
    }

    // Check if tab is a Zoho CRM page
    const tab = await chrome.tabs.get(targetTabId);
    if (!tab.url || !tab.url.includes('zoho')) {
      return { success: false, error: 'Not a Zoho CRM page. Please navigate to Zoho CRM.' };
    }

    // Try to send message to content script
    try {
      const response = await chrome.tabs.sendMessage(targetTabId, {
        action: 'START_EXTRACTION'
      });
      return response || { success: true, message: 'Extraction started' };
    } catch (error) {
      // Content script not loaded - inject it programmatically
      console.log('Content script not found, injecting...');
      
      try {
        await chrome.scripting.executeScript({
          target: { tabId: targetTabId },
          files: ['content/content.js']
        });
        
        // Wait a bit for script to initialize
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Try again
        const response = await chrome.tabs.sendMessage(targetTabId, {
          action: 'START_EXTRACTION'
        });
        return response || { success: true, message: 'Extraction started' };
      } catch (injectError) {
        console.error('Failed to inject content script:', injectError);
        return { 
          success: false, 
          error: 'Failed to load extractor. Please refresh the Zoho CRM page and try again.' 
        };
      }
    }
  } catch (error) {
    console.error('Extraction trigger error:', error);
    return { success: false, error: error.message || 'Failed to start extraction' };
  }
}

// Listen for tab updates to potentially auto-detect modules
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url && tab.url.includes('zoho')) {
    // Tab loaded a Zoho page
    console.log('Zoho page detected:', tab.url);
  }
});
