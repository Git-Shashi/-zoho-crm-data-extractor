// Constants for Zoho CRM Data Extractor

const CONSTANTS = {
  // Module types
  MODULES: {
    LEADS: 'leads',
    CONTACTS: 'contacts',
    ACCOUNTS: 'accounts',
    DEALS: 'deals',
    TASKS: 'tasks'
  },

  // URL patterns for module detection
  MODULE_URL_PATTERNS: {
    leads: [/\/Leads/i, /\/tab\/Leads/i, /module=Leads/i],
    contacts: [/\/Contacts/i, /\/tab\/Contacts/i, /module=Contacts/i],
    accounts: [/\/Accounts/i, /\/tab\/Accounts/i, /module=Accounts/i],
    deals: [/\/Deals/i, /\/Potentials/i, /\/tab\/Deals/i, /\/tab\/Potentials/i, /module=Deals/i, /module=Potentials/i],
    tasks: [/\/Tasks/i, /\/Activities/i, /\/tab\/Tasks/i, /module=Tasks/i]
  },

  // DOM Selectors for extraction
  SELECTORS: {
    // Common list view selectors
    common: {
      listViewTable: [
        'table.crm-listview-table',
        '.newwhitebodywrp table',
        '[class*="listView"] table',
        '.lv-table',
        'table[class*="crm"]',
        '.crmListView table',
        'table.lvTable'
      ],
      listViewRow: [
        'tbody tr[id]',
        'tbody tr[data-id]',
        '.lv-row',
        'tr.listViewEntryRecord',
        'tr[class*="entityListRow"]',
        'tr.lvRow'
      ],
      kanbanBoard: [
        '.pipelineKanban',
        '[class*="kanban"]',
        '.dealKanban',
        '[class*="pipeline-board"]',
        '.cvKanban'
      ],
      kanbanCard: [
        '.kanbanCard',
        '[class*="kanban-card"]',
        '.dealCard',
        '.pipelineCard',
        '.cvKanbanCard'
      ],
      kanbanColumn: [
        '.kanbanColumn',
        '[class*="kanban-column"]',
        '.stageColumn',
        '.cvKanbanColumn'
      ],
      pagination: [
        '.pagination-next',
        '[class*="next-page"]',
        '.lv-next',
        'a.next'
      ],
      loadMore: [
        '[class*="load-more"]',
        '.showMore',
        '[class*="loadMore"]'
      ]
    },

    // Module-specific field selectors
    leads: {
      name: ['[data-field="Full_Name"]', '[data-field="Lead_Name"]', '.leadName', 'td[data-col="Full Name"]', 'a.listViewNameLink'],
      company: ['[data-field="Company"]', 'td[data-col="Company"]', '.company'],
      email: ['[data-field="Email"]', 'td[data-col="Email"]', '.email', 'a[href^="mailto:"]'],
      phone: ['[data-field="Phone"]', 'td[data-col="Phone"]', '.phone'],
      leadSource: ['[data-field="Lead_Source"]', 'td[data-col="Lead Source"]', '.leadSource'],
      leadStatus: ['[data-field="Lead_Status"]', 'td[data-col="Lead Status"]', '.leadStatus'],
      owner: ['[data-field="Owner"]', '[data-field="Lead_Owner"]', 'td[data-col="Lead Owner"]', '.owner']
    },

    contacts: {
      name: ['[data-field="Full_Name"]', '[data-field="Contact_Name"]', '.contactName', 'td[data-col="Full Name"]', 'a.listViewNameLink'],
      email: ['[data-field="Email"]', 'td[data-col="Email"]', '.email', 'a[href^="mailto:"]'],
      phone: ['[data-field="Phone"]', 'td[data-col="Phone"]', '.phone'],
      accountName: ['[data-field="Account_Name"]', 'td[data-col="Account Name"]', '.accountName'],
      owner: ['[data-field="Owner"]', '[data-field="Contact_Owner"]', 'td[data-col="Contact Owner"]', '.owner'],
      mailingAddress: ['[data-field="Mailing_Address"]', '[data-field="Mailing_Street"]', 'td[data-col="Mailing Address"]']
    },

    accounts: {
      name: ['[data-field="Account_Name"]', '.accountName', 'td[data-col="Account Name"]', 'a.listViewNameLink'],
      website: ['[data-field="Website"]', 'td[data-col="Website"]', '.website', 'a[href^="http"]'],
      phone: ['[data-field="Phone"]', 'td[data-col="Phone"]', '.phone'],
      industry: ['[data-field="Industry"]', 'td[data-col="Industry"]', '.industry'],
      owner: ['[data-field="Owner"]', '[data-field="Account_Owner"]', 'td[data-col="Account Owner"]', '.owner'],
      annualRevenue: ['[data-field="Annual_Revenue"]', 'td[data-col="Annual Revenue"]', '.revenue']
    },

    deals: {
      name: ['[data-field="Deal_Name"]', '.dealName', 'td[data-col="Deal Name"]', 'a.listViewNameLink', '.cardTitle'],
      amount: ['[data-field="Amount"]', 'td[data-col="Amount"]', '.amount', '.dealAmount'],
      stage: ['[data-field="Stage"]', 'td[data-col="Stage"]', '.stage', '.dealStage'],
      pipeline: ['[data-field="Pipeline"]', 'td[data-col="Pipeline"]', '.pipeline', '.pipelineName'],
      probability: ['[data-field="Probability"]', 'td[data-col="Probability"]', '.probability'],
      closingDate: ['[data-field="Closing_Date"]', 'td[data-col="Closing Date"]', '.closingDate'],
      owner: ['[data-field="Owner"]', '[data-field="Deal_Owner"]', 'td[data-col="Deal Owner"]', '.owner'],
      account: ['[data-field="Account_Name"]', 'td[data-col="Account Name"]', '.accountName'],
      contact: ['[data-field="Contact_Name"]', 'td[data-col="Contact Name"]', '.contactName'],
      team: ['[class*="deal-team"]', '[data-field="Team"]', '.teamMembers'],
      splits: ['[class*="deal-split"]', '[data-field="Split"]', '.splitInfo']
    },

    tasks: {
      subject: ['[data-field="Subject"]', '.taskSubject', 'td[data-col="Subject"]', 'a.listViewNameLink'],
      dueDate: ['[data-field="Due_Date"]', 'td[data-col="Due Date"]', '.dueDate'],
      status: ['[data-field="Status"]', 'td[data-col="Status"]', '.status'],
      priority: ['[data-field="Priority"]', 'td[data-col="Priority"]', '.priority'],
      relatedTo: ['[data-field="What_Id"]', '[data-field="Related_To"]', 'td[data-col="Related To"]', '.relatedTo'],
      assignedTo: ['[data-field="Owner"]', '[data-field="Assigned_To"]', 'td[data-col="Task Owner"]', '.assignee']
    }
  },

  // Message actions for chrome.runtime messaging
  ACTIONS: {
    EXTRACT_CURRENT: 'EXTRACT_CURRENT_MODULE',
    EXTRACTION_STARTED: 'EXTRACTION_STARTED',
    EXTRACTION_PROGRESS: 'EXTRACTION_PROGRESS',
    EXTRACTION_COMPLETE: 'EXTRACTION_COMPLETE',
    EXTRACTION_ERROR: 'EXTRACTION_ERROR',
    GET_ALL_DATA: 'GET_ALL_DATA',
    DELETE_RECORD: 'DELETE_RECORD',
    CLEAR_MODULE: 'CLEAR_MODULE_DATA',
    CLEAR_ALL: 'CLEAR_ALL_DATA',
    EXPORT_DATA: 'EXPORT_DATA',
    DETECT_MODULE: 'DETECT_MODULE',
    PING: 'PING'
  },

  // Pipeline stages (common ones)
  DEAL_STAGES: [
    'Qualification',
    'Needs Analysis',
    'Value Proposition',
    'Identify Decision Makers',
    'Proposal/Price Quote',
    'Negotiation/Review',
    'Closed Won',
    'Closed Lost'
  ],

  // Task status options
  TASK_STATUSES: [
    'Not Started',
    'Deferred',
    'In Progress',
    'Completed',
    'Waiting for Input'
  ],

  // Task priorities
  TASK_PRIORITIES: [
    'Highest',
    'High',
    'Normal',
    'Low',
    'Lowest'
  ]
};

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
  module.exports = CONSTANTS;
}
