// Content Script for Zoho CRM Data Extractor
// Handles DOM extraction and Shadow DOM indicator

(function() {
  'use strict';

  // ==================== CONSTANTS ====================
  const MODULES = {
    LEADS: 'leads',
    CONTACTS: 'contacts',
    ACCOUNTS: 'accounts',
    DEALS: 'deals',
    TASKS: 'tasks'
  };

  const MODULE_URL_PATTERNS = {
    leads: [/\/Leads/i, /tab\/Leads/i, /module=Leads/i],
    contacts: [/\/Contacts/i, /tab\/Contacts/i, /module=Contacts/i],
    accounts: [/\/Accounts/i, /tab\/Accounts/i, /module=Accounts/i],
    deals: [/\/Deals/i, /\/Potentials/i, /tab\/Deals/i, /tab\/Potentials/i],
    tasks: [/\/Tasks/i, /\/Activities/i, /tab\/Tasks/i]
  };

  // ==================== SHADOW DOM INDICATOR ====================
  class ShadowIndicator {
    constructor() {
      this.host = null;
      this.shadow = null;
      this.isVisible = false;
    }

    create() {
      if (this.host) return;

      this.host = document.createElement('div');
      this.host.id = 'zoho-extractor-indicator';
      this.shadow = this.host.attachShadow({ mode: 'closed' });

      const styles = document.createElement('style');
      styles.textContent = `
        :host {
          position: fixed !important;
          top: 20px !important;
          right: 20px !important;
          z-index: 2147483647 !important;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
        }
        
        .indicator {
          background: white;
          border-radius: 12px;
          padding: 16px 20px;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
          min-width: 280px;
          animation: slideIn 0.3s ease;
        }
        
        @keyframes slideIn {
          from { transform: translateX(120%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        
        @keyframes slideOut {
          from { transform: translateX(0); opacity: 1; }
          to { transform: translateX(120%); opacity: 0; }
        }
        
        .indicator.hiding {
          animation: slideOut 0.3s ease forwards;
        }
        
        .header {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 12px;
        }
        
        .icon {
          width: 32px;
          height: 32px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: bold;
          font-size: 14px;
        }
        
        .title {
          font-size: 14px;
          font-weight: 600;
          color: #1a202c;
        }
        
        .module-badge {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          padding: 4px 12px;
          border-radius: 20px;
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        
        .status {
          font-size: 13px;
          color: #4a5568;
          margin-bottom: 12px;
        }
        
        .progress-container {
          background: #e2e8f0;
          border-radius: 4px;
          height: 6px;
          overflow: hidden;
          margin-bottom: 8px;
        }
        
        .progress-bar {
          height: 100%;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          transition: width 0.3s ease;
          border-radius: 4px;
        }
        
        .stats {
          font-size: 12px;
          color: #718096;
        }
        
        .success .icon {
          background: linear-gradient(135deg, #48bb78 0%, #38a169 100%);
        }
        
        .success .module-badge {
          background: linear-gradient(135deg, #48bb78 0%, #38a169 100%);
        }
        
        .success .progress-bar {
          background: linear-gradient(135deg, #48bb78 0%, #38a169 100%);
        }
        
        .error .icon {
          background: linear-gradient(135deg, #f56565 0%, #e53e3e 100%);
        }
        
        .error .module-badge {
          background: linear-gradient(135deg, #f56565 0%, #e53e3e 100%);
        }
        
        .error .progress-bar {
          background: linear-gradient(135deg, #f56565 0%, #e53e3e 100%);
        }
      `;

      this.shadow.appendChild(styles);
      
      this.container = document.createElement('div');
      this.container.className = 'indicator';
      this.shadow.appendChild(this.container);
    }

    show(module, status, message = '', progress = 0, stats = null) {
      this.create();
      
      if (!document.body.contains(this.host)) {
        document.body.appendChild(this.host);
      }

      const stateClass = status === 'complete' ? 'success' : status === 'error' ? 'error' : '';
      
      this.container.className = `indicator ${stateClass}`;
      this.container.innerHTML = `
        <div class="header">
          <div class="icon">Z</div>
          <div>
            <div class="title">Zoho CRM Extractor</div>
            <span class="module-badge">${module.toUpperCase()}</span>
          </div>
        </div>
        <div class="status">${message || this.getStatusMessage(status)}</div>
        <div class="progress-container">
          <div class="progress-bar" style="width: ${progress}%"></div>
        </div>
        ${stats ? `<div class="stats">Found ${stats.total} records (${stats.added} new, ${stats.updated} updated)</div>` : ''}
      `;

      this.isVisible = true;
    }

    getStatusMessage(status) {
      const messages = {
        'scanning': 'Scanning page for data...',
        'extracting': 'Extracting records...',
        'saving': 'Saving to storage...',
        'complete': 'Extraction complete!',
        'error': 'Extraction failed'
      };
      return messages[status] || 'Processing...';
    }

    updateProgress(progress, message) {
      if (!this.shadow) return;
      
      const progressBar = this.shadow.querySelector('.progress-bar');
      const statusEl = this.shadow.querySelector('.status');
      
      if (progressBar) progressBar.style.width = `${progress}%`;
      if (statusEl && message) statusEl.textContent = message;
    }

    hide(delay = 2000) {
      setTimeout(() => {
        if (this.container) {
          this.container.classList.add('hiding');
          setTimeout(() => {
            if (this.host && this.host.parentNode) {
              this.host.parentNode.removeChild(this.host);
            }
            this.isVisible = false;
          }, 300);
        }
      }, delay);
    }
  }

  // ==================== MODULE DETECTOR ====================
  function detectModule() {
    const url = window.location.href;
    
    for (const [module, patterns] of Object.entries(MODULE_URL_PATTERNS)) {
      for (const pattern of patterns) {
        if (pattern.test(url)) {
          return module;
        }
      }
    }

    // Fallback: check page content
    const pageText = document.body.innerText.toLowerCase();
    const breadcrumb = document.querySelector('.breadcrumb, [class*="module-name"], .crm-breadcrumb');
    
    if (breadcrumb) {
      const text = breadcrumb.textContent.toLowerCase();
      if (text.includes('lead')) return 'leads';
      if (text.includes('contact')) return 'contacts';
      if (text.includes('account')) return 'accounts';
      if (text.includes('deal') || text.includes('potential')) return 'deals';
      if (text.includes('task') || text.includes('activit')) return 'tasks';
    }

    return null;
  }

  function detectViewType() {
    if (document.querySelector('.pipelineKanban, [class*="kanban"], .cvKanban, .dealKanban')) {
      return 'kanban';
    }
    if (document.querySelector('[class*="canvas-view"], .canvasView')) {
      return 'canvas';
    }
    return 'list';
  }

  // ==================== DATA EXTRACTORS ====================
  
  function getTextContent(element, selectors) {
    if (!element) return '';
    
    for (const selector of selectors) {
      const el = element.querySelector(selector);
      if (el) {
        return el.textContent?.trim() || el.getAttribute('title') || el.getAttribute('data-value') || '';
      }
    }
    return '';
  }

  function extractFromRow(row, fieldSelectors) {
    const data = {};
    
    // Try to get row ID from various attributes
    data.id = row.getAttribute('data-id') || 
              row.getAttribute('id') || 
              row.getAttribute('data-recordid') ||
              row.getAttribute('data-entity-id') ||
              `row-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    // Extract each field using selectors
    for (const [field, selectors] of Object.entries(fieldSelectors)) {
      data[field] = getTextContent(row, selectors);
    }

    // Fallback: extract from table cells by index and header names
    const cells = row.querySelectorAll('td');
    if (cells.length > 0) {
      const table = row.closest('table');
      const headers = getTableHeaders(table);
      
      cells.forEach((cell, index) => {
        const headerName = (headers[index] || '').toLowerCase().replace(/\s+/g, '');
        const value = cell.textContent?.trim() || '';
        const link = cell.querySelector('a');
        const linkText = link?.textContent?.trim() || '';
        
        // Use link text preferentially for name fields
        const cellValue = linkText || value;
        
        if (!data.name && (headerName.includes('name') || headerName.includes('full') || index === 1)) {
          data.name = data.name || cellValue;
        }
        if (!data.email && (headerName.includes('email') || cell.querySelector('a[href^="mailto:"]'))) {
          data.email = cell.querySelector('a[href^="mailto:"]')?.textContent?.trim() || value;
        }
        if (!data.phone && (headerName.includes('phone') || headerName.includes('mobile'))) {
          data.phone = value;
        }
        if (!data.company && (headerName.includes('company') || headerName.includes('account'))) {
          data.company = cellValue;
        }
        if (!data.owner && headerName.includes('owner')) {
          data.owner = cellValue;
        }
        if (!data.status && headerName.includes('status')) {
          data.status = cellValue;
        }
        if (!data.leadSource && headerName.includes('source')) {
          data.leadSource = cellValue;
        }
      });
    }

    return data;
  }

  // Alternative extraction when standard table rows don't work
  function extractFromListView(module) {
    const records = [];
    
    // Try to find the list view container
    const listContainer = document.querySelector(
      '.lv-listview, [class*="listview"], [class*="list-view"], ' +
      '.entityListView, [class*="record-list"], .cv-listview'
    );
    
    if (!listContainer) return records;

    // Get all row elements
    const rows = listContainer.querySelectorAll(
      'tr[data-id], tr[data-recordid], tr[id^="row_"], ' +
      '[class*="record-row"], [class*="entity-row"], ' +
      '.lv-row, [class*="listRow"]'
    );

    rows.forEach(row => {
      const record = {
        id: row.getAttribute('data-id') || row.getAttribute('data-recordid') || row.id || '',
        sourceUrl: window.location.href
      };

      // Get all text content from cells
      const cells = row.querySelectorAll('td, [class*="cell"]');
      cells.forEach((cell, idx) => {
        const text = cell.textContent?.trim();
        if (!text) return;
        
        // First non-checkbox cell is usually the name
        if (idx === 1 || (idx === 0 && !cell.querySelector('input[type="checkbox"]'))) {
          const link = cell.querySelector('a');
          record.name = link?.textContent?.trim() || text;
        }
        
        // Look for email pattern
        if (text.includes('@') && !record.email) {
          record.email = text;
        }
      });

      if (record.name || record.email) {
        records.push(record);
      }
    });

    return records;
  }

  function getTableHeaders(table) {
    if (!table) return [];
    const headerRow = table.querySelector('thead tr, tr:first-child');
    if (!headerRow) return [];
    return Array.from(headerRow.querySelectorAll('th, td')).map(cell => cell.textContent?.trim() || '');
  }

  // Generic row selector for Zoho CRM
  function getListViewRows() {
    // Try multiple selector patterns for Zoho CRM list views
    const selectorPatterns = [
      'tbody tr[data-id]',
      'tbody tr[data-recordid]',
      'tbody tr[id^="row_"]',
      'tr.listViewEntryRecord',
      'tr.entityListRow',
      'tr[class*="listRow"]',
      'table[class*="list"] tbody tr',
      '.lv-listview tbody tr',
      '[class*="record-list"] tr'
    ];

    for (const selector of selectorPatterns) {
      const rows = document.querySelectorAll(selector);
      // Filter out header rows
      const dataRows = Array.from(rows).filter(row => 
        !row.querySelector('th') && 
        !row.classList.contains('header') &&
        row.querySelectorAll('td').length > 0
      );
      if (dataRows.length > 0) {
        return dataRows;
      }
    }
    return [];
  }

  // Leads Extractor
  function extractLeads() {
    const records = [];
    const selectors = {
      name: ['[data-field="Full_Name"]', '[data-field="Lead_Name"]', '.leadName', 'a.listViewNameLink', 'td:nth-child(2) a', 'td:nth-child(3) a'],
      company: ['[data-field="Company"]', '.company', 'td[data-col="Company"]'],
      email: ['[data-field="Email"]', '.email', 'a[href^="mailto:"]', 'td[data-col="Email"]'],
      phone: ['[data-field="Phone"]', '.phone', 'td[data-col="Phone"]'],
      leadSource: ['[data-field="Lead_Source"]', '.leadSource', 'td[data-col="Lead Source"]'],
      leadStatus: ['[data-field="Lead_Status"]', '.leadStatus', 'td[data-col="Lead Status"]'],
      owner: ['[data-field="Owner"]', '[data-field="Lead_Owner"]', '.owner', 'td[data-col="Lead Owner"]']
    };

    const rows = getListViewRows();
    
    rows.forEach(row => {
      const data = extractFromRow(row, selectors);
      if (data.name || data.email) {
        data.sourceUrl = window.location.href;
        records.push(data);
      }
    });

    // Fallback if no records found
    if (records.length === 0) {
      return extractFromListView('leads');
    }

    return records;
  }

  // Contacts Extractor
  function extractContacts() {
    const records = [];
    const selectors = {
      name: ['[data-field="Full_Name"]', '[data-field="Contact_Name"]', '.contactName', 'a.listViewNameLink', 'td:nth-child(2) a', 'td:nth-child(3) a'],
      email: ['[data-field="Email"]', '.email', 'a[href^="mailto:"]', 'td[data-col="Email"]'],
      phone: ['[data-field="Phone"]', '.phone', 'td[data-col="Phone"]'],
      accountName: ['[data-field="Account_Name"]', '.accountName', 'td[data-col="Account Name"]'],
      owner: ['[data-field="Owner"]', '[data-field="Contact_Owner"]', '.owner', 'td[data-col="Contact Owner"]'],
      mailingAddress: ['[data-field="Mailing_Address"]', '[data-field="Mailing_Street"]', '.address']
    };

    const rows = getListViewRows();
    
    rows.forEach(row => {
      const data = extractFromRow(row, selectors);
      if (data.name || data.email) {
        data.sourceUrl = window.location.href;
        records.push(data);
      }
    });

    // Fallback
    if (records.length === 0) {
      return extractFromListView('contacts');
    }

    return records;
  }

  // Accounts Extractor
  function extractAccounts() {
    const records = [];
    const selectors = {
      name: ['[data-field="Account_Name"]', '.accountName', 'a.listViewNameLink'],
      website: ['[data-field="Website"]', '.website', 'a[href^="http"]'],
      phone: ['[data-field="Phone"]', '.phone'],
      industry: ['[data-field="Industry"]', '.industry'],
      owner: ['[data-field="Owner"]', '[data-field="Account_Owner"]', '.owner'],
      annualRevenue: ['[data-field="Annual_Revenue"]', '.revenue']
    };

    const rows = document.querySelectorAll('tbody tr[id], tbody tr[data-id], tr.listViewEntryRecord, tr.entityListRow, tr[class*="Row"]');
    
    rows.forEach(row => {
      if (row.querySelector('th') || row.classList.contains('header')) return;
      
      const data = extractFromRow(row, selectors);
      if (data.name) {
        // Parse annual revenue as number
        if (data.annualRevenue) {
          data.annualRevenue = parseFloat(data.annualRevenue.replace(/[^0-9.-]/g, '')) || null;
        }
        data.sourceUrl = window.location.href;
        records.push(data);
      }
    });

    return records;
  }

  // Deals Extractor - handles list, kanban, and canvas views
  function extractDeals() {
    const viewType = detectViewType();
    
    if (viewType === 'kanban') {
      return extractDealsFromKanban();
    }
    if (viewType === 'canvas') {
      return extractDealsFromCanvas();
    }
    return extractDealsFromList();
  }

  function extractDealsFromCanvas() {
    const records = [];
    
    // Canvas view uses custom layouts with various card/record structures
    const canvasCards = document.querySelectorAll(
      '.canvasCard, [class*="canvas-card"], .recordCard, [class*="record-tile"], .cv-record'
    );

    // Try to get pipeline context
    const pipelineEl = document.querySelector('.pipelineFilter .selected, [class*="pipeline"] .selected, .cv-pipeline-name');
    const currentPipeline = pipelineEl?.textContent?.trim() || 'Default Pipeline';

    canvasCards.forEach(card => {
      const data = {
        id: card.getAttribute('data-id') || card.getAttribute('data-recordid') || '',
        name: '',
        amount: 0,
        stage: '',
        pipeline: currentPipeline,
        probability: 0,
        closingDate: '',
        owner: '',
        associatedAccount: '',
        associatedContact: '',
        team: [],
        splits: [],
        sourceUrl: window.location.href
      };

      // Try multiple selectors for canvas layout fields
      const nameSelectors = ['.cv-deal-name', '.record-name', '[data-field="Deal_Name"]', '.cardTitle', 'a[href*="Deal"]'];
      const amountSelectors = ['.cv-amount', '[data-field="Amount"]', '.amount', '.deal-amount'];
      const stageSelectors = ['.cv-stage', '[data-field="Stage"]', '.stage', '.deal-stage'];
      const ownerSelectors = ['.cv-owner', '[data-field="Owner"]', '.owner', '.record-owner'];
      const dateSelectors = ['.cv-date', '[data-field="Closing_Date"]', '.closing-date'];

      data.name = getTextFromSelectors(card, nameSelectors);
      
      const amountText = getTextFromSelectors(card, amountSelectors);
      data.amount = parseFloat(amountText.replace(/[^0-9.-]/g, '')) || 0;
      
      data.stage = getTextFromSelectors(card, stageSelectors);
      data.owner = getTextFromSelectors(card, ownerSelectors);
      data.closingDate = getTextFromSelectors(card, dateSelectors);

      if (data.name) {
        records.push(data);
      }
    });

    return records;
  }

  function getTextFromSelectors(parent, selectors) {
    for (const selector of selectors) {
      const el = parent.querySelector(selector);
      if (el) {
        return el.textContent?.trim() || el.getAttribute('title') || '';
      }
    }
    return '';
  }

  function extractDealsFromList() {
    const records = [];
    const selectors = {
      name: ['[data-field="Deal_Name"]', '.dealName', 'a.listViewNameLink'],
      amount: ['[data-field="Amount"]', '.amount'],
      stage: ['[data-field="Stage"]', '.stage'],
      pipeline: ['[data-field="Pipeline"]', '.pipeline'],
      probability: ['[data-field="Probability"]', '.probability'],
      closingDate: ['[data-field="Closing_Date"]', '.closingDate'],
      owner: ['[data-field="Owner"]', '[data-field="Deal_Owner"]', '.owner'],
      associatedAccount: ['[data-field="Account_Name"]', '.accountName'],
      associatedContact: ['[data-field="Contact_Name"]', '.contactName']
    };

    // Try to get current pipeline from filter/dropdown
    const pipelineFilter = document.querySelector('.pipelineFilter .selected, [class*="pipeline-select"] .selected, .pipelineDropdown .selectedValue');
    const currentPipeline = pipelineFilter?.textContent?.trim() || 'Default Pipeline';

    const rows = document.querySelectorAll('tbody tr[id], tbody tr[data-id], tr.listViewEntryRecord, tr.entityListRow, tr[class*="Row"]');
    
    rows.forEach(row => {
      if (row.querySelector('th') || row.classList.contains('header')) return;
      
      const data = extractFromRow(row, selectors);
      if (data.name) {
        // Parse amount as number
        if (data.amount) {
          data.amount = parseFloat(data.amount.replace(/[^0-9.-]/g, '')) || 0;
        }
        // Parse probability as number
        if (data.probability) {
          data.probability = parseFloat(data.probability.replace(/[^0-9.-]/g, '')) || 0;
        }
        // Set pipeline if not found
        if (!data.pipeline) {
          data.pipeline = currentPipeline;
        }
        // Extract team members if visible
        data.team = extractDealTeam(row);
        data.splits = extractDealSplits(row);
        data.sourceUrl = window.location.href;
        records.push(data);
      }
    });

    return records;
  }

  function extractDealsFromKanban() {
    const records = [];
    
    // Get pipeline name from header or dropdown
    const pipelineHeader = document.querySelector(
      '.pipelineHeader, .kanbanHeader, [class*="pipeline-name"], ' +
      '.pipelineDropdown .selectedValue, [class*="pipeline"] .selected, ' +
      '.cvHeaderPipeline, .selectedPipeline'
    );
    const pipelineName = pipelineHeader?.textContent?.trim() || 'Default Pipeline';

    // Zoho CRM Kanban - Try multiple selector patterns
    // Pattern 1: Standard Kanban columns
    let columns = document.querySelectorAll(
      '.kanbanColumn, [class*="kanban-column"], .stageColumn, .cvKanbanColumn, ' +
      '[class*="stageview-column"], [class*="pipeline-column"], ' +
      '[data-stage], .laneContainer, [class*="lane-container"]'
    );

    // Pattern 2: If no columns found, look for card containers directly
    if (columns.length === 0) {
      // Zoho may render cards in a different structure
      const allCards = document.querySelectorAll(
        '[class*="kanban"] [class*="card"], [class*="pipeline"] [class*="card"], ' +
        '[class*="deal-card"], [class*="record-card"], [data-recordid], ' +
        '[class*="entityCard"], .lv-kanban-card, [class*="laneCard"]'
      );
      
      allCards.forEach(card => {
        const record = extractDealFromCard(card, pipelineName);
        if (record && record.name) {
          records.push(record);
        }
      });
      
      return records;
    }
    
    columns.forEach(column => {
      // Get stage name from column header
      const stageHeader = column.querySelector(
        '.stageHeader, .columnHeader, [class*="stage-name"], .cvKanbanStageHeader, ' +
        '[class*="lane-header"], [class*="column-header"], .laneTitle, ' +
        'h3, h4, .headerText, [class*="header"] span'
      );
      const stageName = stageHeader?.textContent?.trim()?.split('\n')[0] || 
                       column.getAttribute('data-stage') || 
                       'Unknown Stage';
      
      // Get cards in this column - try multiple patterns
      const cards = column.querySelectorAll(
        '.kanbanCard, [class*="kanban-card"], .dealCard, .cvKanbanCard, ' +
        '[class*="card"]:not([class*="header"]), [data-recordid], ' +
        '.entityCard, .lv-kanban-card, [class*="laneCard"]'
      );
      
      cards.forEach(card => {
        const data = extractDealFromCard(card, pipelineName, stageName);
        if (data && data.name) {
          records.push(data);
        }
      });
    });

    return records;
  }

  function extractDealFromCard(card, pipelineName, stageName = '') {
    const data = {
      id: card.getAttribute('data-id') || card.getAttribute('data-recordid') || 
          card.getAttribute('id') || `deal-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name: '',
      amount: 0,
      stage: stageName,
      pipeline: pipelineName,
      probability: 0,
      closingDate: '',
      owner: '',
      associatedAccount: '',
      associatedContact: '',
      team: [],
      splits: [],
      sourceUrl: window.location.href
    };

    // Extract deal name - try multiple selectors
    const nameSelectors = [
      '.cardTitle', '.dealName', '[class*="card-title"]', '[class*="deal-name"]',
      'a[href*="Deal"]', 'a[href*="Potential"]', '.entityName', '.recordName',
      '[class*="title"]', 'a', 'h3', 'h4', '.name'
    ];
    for (const selector of nameSelectors) {
      const el = card.querySelector(selector);
      if (el && el.textContent?.trim()) {
        data.name = el.textContent.trim().split('\n')[0];
        break;
      }
    }

    // Extract amount - look for currency values (Rs., $, etc.)
    const amountSelectors = [
      '.amount', '.dealAmount', '[class*="amount"]', '[class*="value"]',
      '[class*="price"]', '[class*="currency"]'
    ];
    for (const selector of amountSelectors) {
      const el = card.querySelector(selector);
      if (el) {
        const text = el.textContent || '';
        const match = text.match(/[\d,]+\.?\d*/);
        if (match) {
          data.amount = parseFloat(match[0].replace(/,/g, '')) || 0;
          break;
        }
      }
    }
    
    // Also check card text for amount patterns like "Rs. 70,000.00"
    if (data.amount === 0) {
      const cardText = card.textContent || '';
      const amountMatch = cardText.match(/(?:Rs\.?|₹|\$|USD|EUR)\s*([\d,]+\.?\d*)/i);
      if (amountMatch) {
        data.amount = parseFloat(amountMatch[1].replace(/,/g, '')) || 0;
      }
    }

    // Extract stage from card if not passed
    if (!data.stage) {
      const stageSelectors = ['.stage', '[class*="stage"]', '[class*="status"]'];
      for (const selector of stageSelectors) {
        const el = card.querySelector(selector);
        if (el) {
          data.stage = el.textContent?.trim() || '';
          break;
        }
      }
    }

    // Extract owner
    const ownerSelectors = [
      '.owner', '.dealOwner', '[class*="owner"]', '.userAvatar',
      '[class*="assignee"]', '[class*="user-name"]'
    ];
    for (const selector of ownerSelectors) {
      const el = card.querySelector(selector);
      if (el) {
        data.owner = el.getAttribute('title') || el.textContent?.trim() || '';
        if (data.owner) break;
      }
    }

    // Extract closing date
    const dateSelectors = [
      '.closingDate', '[class*="date"]', '[class*="closing"]',
      'time', '[datetime]'
    ];
    for (const selector of dateSelectors) {
      const el = card.querySelector(selector);
      if (el) {
        data.closingDate = el.getAttribute('datetime') || el.textContent?.trim() || '';
        if (data.closingDate) break;
      }
    }
    
    // Try to extract date from card text (pattern: DD/MM/YYYY)
    if (!data.closingDate) {
      const dateMatch = card.textContent?.match(/\d{1,2}\/\d{1,2}\/\d{4}/);
      if (dateMatch) {
        data.closingDate = dateMatch[0];
      }
    }

    // Extract account name
    const accountSelectors = ['[class*="account"]', '[class*="company"]'];
    for (const selector of accountSelectors) {
      const el = card.querySelector(selector);
      if (el) {
        data.associatedAccount = el.textContent?.trim() || '';
        if (data.associatedAccount) break;
      }
    }

    // Extract contact name  
    const contactSelectors = ['[class*="contact"]', '[class*="person"]'];
    for (const selector of contactSelectors) {
      const el = card.querySelector(selector);
      if (el) {
        data.associatedContact = el.textContent?.trim() || '';
        if (data.associatedContact) break;
      }
    }

    return data;
  }

  function extractDealTeam(element) {
    const team = [];
    const teamSection = element.querySelector('[class*="deal-team"], [data-field="Team"], .teamMembers');
    
    if (teamSection) {
      const members = teamSection.querySelectorAll('.teamMember, [class*="user"], .memberChip');
      members.forEach(member => {
        team.push({
          name: member.querySelector('.memberName, .userName')?.textContent?.trim() || member.textContent?.trim() || '',
          role: member.querySelector('.memberRole, .userRole')?.textContent?.trim() || 'Team Member'
        });
      });
    }
    
    return team;
  }

  function extractDealSplits(element) {
    const splits = [];
    const splitSection = element.querySelector('[class*="deal-split"], [data-field="Split"], .splitInfo');
    
    if (splitSection) {
      const splitRows = splitSection.querySelectorAll('.splitRow, [class*="split-item"]');
      splitRows.forEach(row => {
        const userName = row.querySelector('.splitUser, .userName')?.textContent?.trim() || '';
        const percentage = parseFloat(row.querySelector('.splitPercent, .percentage')?.textContent?.replace(/[^0-9.-]/g, '')) || 0;
        const splitType = row.classList.contains('overlay') ? 'overlay' : 'revenue';
        
        if (userName) {
          splits.push({ userName, percentage, splitType });
        }
      });
    }
    
    return splits;
  }

  // Tasks Extractor
  function extractTasks() {
    const records = [];
    const selectors = {
      subject: ['[data-field="Subject"]', '.taskSubject', 'a.listViewNameLink'],
      dueDate: ['[data-field="Due_Date"]', '.dueDate'],
      status: ['[data-field="Status"]', '.status'],
      priority: ['[data-field="Priority"]', '.priority'],
      relatedTo: ['[data-field="What_Id"]', '[data-field="Related_To"]', '.relatedTo'],
      assignedTo: ['[data-field="Owner"]', '[data-field="Assigned_To"]', '.assignee']
    };

    const rows = document.querySelectorAll('tbody tr[id], tbody tr[data-id], tr.listViewEntryRecord, tr.entityListRow, tr[class*="Row"]');
    
    rows.forEach(row => {
      if (row.querySelector('th') || row.classList.contains('header')) return;
      
      const data = extractFromRow(row, selectors);
      if (data.subject) {
        // Parse related to field
        if (data.relatedTo) {
          const relatedEl = row.querySelector('[data-field="What_Id"], .relatedTo');
          const moduleIcon = relatedEl?.querySelector('[class*="module-icon"], img');
          const moduleType = moduleIcon?.getAttribute('alt')?.toLowerCase() || 
                           moduleIcon?.className?.match(/icon-(\w+)/)?.[1] || 'record';
          
          data.relatedTo = {
            type: moduleType,
            name: data.relatedTo
          };
        }
        data.sourceUrl = window.location.href;
        records.push(data);
      }
    });

    return records;
  }

  // ==================== PAGINATION HANDLER ====================
  
  async function handlePagination() {
    // Look for pagination controls
    const paginationSelectors = [
      '.pagination-next:not(.disabled)',
      '[class*="next-page"]:not(.disabled)',
      '.lv-next:not(.disabled)',
      'a.next:not(.disabled)',
      '.showMore:not(.disabled)',
      '[class*="loadMore"]:not(.disabled)',
      'button[data-action="next"]'
    ];

    for (const selector of paginationSelectors) {
      const nextButton = document.querySelector(selector);
      if (nextButton && !nextButton.disabled) {
        return nextButton;
      }
    }
    return null;
  }

  async function scrollToLoadMore() {
    // Scroll to trigger lazy loading
    const scrollContainer = document.querySelector('.listViewContainer, .lv-container, [class*="list-view"]') || window;
    
    if (scrollContainer === window) {
      window.scrollTo(0, document.body.scrollHeight);
    } else {
      scrollContainer.scrollTop = scrollContainer.scrollHeight;
    }
    
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  // ==================== MAIN EXTRACTION FUNCTION ====================
  
  const indicator = new ShadowIndicator();

  async function performExtraction(options = { autoPaginate: false, maxPages: 5 }) {
    const module = detectModule();
    
    if (!module) {
      indicator.show('unknown', 'error', 'Could not detect module. Please navigate to a Zoho CRM module page.', 0);
      indicator.hide(3000);
      return { success: false, error: 'Module not detected' };
    }

    indicator.show(module, 'scanning', 'Scanning page for data...', 10);

    await new Promise(resolve => setTimeout(resolve, 500));

    indicator.updateProgress(30, 'Extracting records...');

    let allRecords = [];
    let pageCount = 0;
    
    try {
      // Extract from current page
      const extractRecords = () => {
        switch (module) {
          case 'leads':
            return extractLeads();
          case 'contacts':
            return extractContacts();
          case 'accounts':
            return extractAccounts();
          case 'deals':
            return extractDeals();
          case 'tasks':
            return extractTasks();
          default:
            throw new Error(`Unknown module: ${module}`);
        }
      };

      // Initial extraction
      let records = extractRecords();
      allRecords = [...records];
      pageCount = 1;

      // Handle pagination if enabled
      if (options.autoPaginate) {
        let nextButton = await handlePagination();
        
        while (nextButton && pageCount < options.maxPages) {
          indicator.updateProgress(30 + (pageCount * 10), `Page ${pageCount + 1}: Loading more...`);
          
          nextButton.click();
          await new Promise(resolve => setTimeout(resolve, 2000));
          
          const newRecords = extractRecords();
          const uniqueRecords = newRecords.filter(
            r => !allRecords.some(existing => 
              (existing.id && existing.id === r.id) ||
              (existing.email && existing.email === r.email) ||
              (existing.name === r.name && existing.subject === r.subject)
            )
          );
          
          if (uniqueRecords.length === 0) break;
          
          allRecords = [...allRecords, ...uniqueRecords];
          pageCount++;
          nextButton = await handlePagination();
        }
      }

      indicator.updateProgress(60, `Found ${allRecords.length} records. Saving...`);

      if (allRecords.length === 0) {
        indicator.show(module, 'error', 'No records found on this page. Try scrolling to load more data.', 100);
        indicator.hide(3000);
        return { success: false, error: 'No records found' };
      }

      // Send to background for storage
      const response = await chrome.runtime.sendMessage({
        action: 'EXTRACTION_COMPLETE',
        payload: { module, records: allRecords }
      });

      indicator.show(module, 'complete', `Extraction complete! (${pageCount} page${pageCount > 1 ? 's' : ''})`, 100, {
        total: allRecords.length,
        added: response.added || allRecords.length,
        updated: response.updated || 0
      });
      
      indicator.hide(3000);

      return { 
        success: true, 
        module, 
        count: allRecords.length,
        pages: pageCount,
        added: response.added,
        updated: response.updated
      };

    } catch (error) {
      console.error('Extraction error:', error);
      indicator.show(module, 'error', `Error: ${error.message}`, 0);
      indicator.hide(3000);
      return { success: false, error: error.message };
    }
  }

  // ==================== MESSAGE LISTENER ====================
  
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log('Content script received message:', message.action);

    if (message.action === 'START_EXTRACTION') {
      const options = message.payload || {};
      performExtraction(options)
        .then(result => sendResponse(result))
        .catch(error => sendResponse({ success: false, error: error.message }));
      return true;
    }

    if (message.action === 'START_EXTRACTION_WITH_PAGINATION') {
      performExtraction({ autoPaginate: true, maxPages: message.payload?.maxPages || 5 })
        .then(result => sendResponse(result))
        .catch(error => sendResponse({ success: false, error: error.message }));
      return true;
    }

    if (message.action === 'DETECT_MODULE') {
      const module = detectModule();
      const viewType = detectViewType();
      sendResponse({ module, viewType });
      return false;
    }

    if (message.action === 'PING') {
      sendResponse({ success: true, message: 'Content script ready' });
      return false;
    }
  });

  // Log that content script is loaded
  console.log('Zoho CRM Data Extractor content script loaded');
  
})();
