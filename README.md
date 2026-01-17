# Zoho CRM Data Extractor

A Chrome Extension that extracts data from Zoho CRM modules (Leads, Contacts, Accounts, Deals, Tasks), stores them locally, and displays them in a popup dashboard with real-time sync capabilities.

![Chrome Extension](https://img.shields.io/badge/Manifest-V3-green)
![React](https://img.shields.io/badge/React-18-blue)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3-cyan)

## 🚀 Features

- **Multi-Module Extraction**: Extract data from Leads, Contacts, Accounts, Deals, and Tasks modules
- **Multiple Pipeline Support**: Handles multiple deal pipelines with proper stage tracking
- **List & Kanban View Support**: Works with both list view and kanban board layouts
- **Team Selling Detection**: Extracts deal team members and their roles
- **Deal Split Information**: Captures revenue split and overlay split data
- **Shadow DOM Indicators**: Non-intrusive extraction progress indicators
- **Real-time Sync**: Cross-tab synchronization using `chrome.storage.onChanged`
- **Export Functionality**: Export data as JSON or CSV
- **Search & Filter**: Search across all extracted records
- **Persistent Storage**: All data persists across browser sessions

## 📦 Installation

### From Source

1. Clone this repository:
   ```bash
   git clone https://github.com/yourusername/zoho-crm-data-extractor.git
   cd zoho-crm-data-extractor
   ```

2. Open Chrome and navigate to `chrome://extensions/`

3. Enable **Developer mode** (toggle in top-right corner)

4. Click **Load unpacked** and select the project folder

5. The extension icon will appear in your Chrome toolbar

### Permissions Required

- `storage`: Store extracted data locally
- `tabs`: Access active tab information
- `activeTab`: Interact with the current Zoho CRM page
- Host permissions for `*.zoho.com`, `*.zoho.in`, `*.zoho.eu`

## 🎯 Usage

1. **Navigate to Zoho CRM**: Go to any module (Leads, Contacts, Accounts, Deals, or Tasks)

2. **Click the Extension Icon**: Opens the popup dashboard

3. **Extract Data**: Click the "Extract" button to extract records from the current page

4. **View Extracted Data**: Browse data organized by module tabs
   - Deals are grouped by pipeline
   - Search across all records
   - Delete individual records

5. **Export Data**: Export as JSON or CSV format

## 🏗️ Architecture

### Project Structure

```
zoho-crm-data-extractor/
├── manifest.json          # Chrome Extension manifest (V3)
├── background/
│   └── service-worker.js  # Background service worker
├── content/
│   └── content.js         # Content script for DOM extraction
├── popup/
│   ├── popup.html         # React popup entry point
│   └── popup.js           # React dashboard application
├── shared/
│   ├── constants.js       # Shared constants and selectors
│   └── storage-manager.js # Storage management utilities
├── icons/
│   ├── icon16.png         # Extension icons
│   ├── icon48.png
│   └── icon128.png
└── README.md
```

### Component Overview

| Component | Description |
|-----------|-------------|
| **Service Worker** | Handles message passing, storage operations, and coordinates extraction |
| **Content Script** | DOM manipulation, data extraction, Shadow DOM indicators |
| **Popup Dashboard** | React-based UI for viewing and managing extracted data |
| **Storage Manager** | CRUD operations with deduplication and race condition handling |

## 🔍 DOM Selection Strategy

### Module Detection

The extension automatically detects the current Zoho CRM module using:

1. **URL Pattern Matching**: Primary method using regex patterns
   ```javascript
   const MODULE_URL_PATTERNS = {
     leads: [/\/Leads/i, /tab\/Leads/i, /module=Leads/i],
     contacts: [/\/Contacts/i, /tab\/Contacts/i, /module=Contacts/i],
     accounts: [/\/Accounts/i, /tab\/Accounts/i, /module=Accounts/i],
     deals: [/\/Deals/i, /\/Potentials/i, /tab\/Deals/i],
     tasks: [/\/Tasks/i, /\/Activities/i, /tab\/Tasks/i]
   };
   ```

2. **Breadcrumb Analysis**: Fallback method checking page content

### Data Extraction Selectors

The extension uses a multi-selector approach for resilience against DOM changes:

```javascript
// Example: Lead extraction selectors
{
  name: ['[data-field="Full_Name"]', '[data-field="Lead_Name"]', '.leadName', 'a.listViewNameLink'],
  company: ['[data-field="Company"]', 'td[data-col="Company"]', '.company'],
  email: ['[data-field="Email"]', 'a[href^="mailto:"]'],
  phone: ['[data-field="Phone"]', '.phone'],
  owner: ['[data-field="Owner"]', '[data-field="Lead_Owner"]', '.owner']
}
```

**Strategy Highlights**:
- Multiple selectors per field for redundancy
- Attribute-based selectors (`data-field`, `data-col`) preferred
- Class-based selectors as fallback
- Table header matching for generic list views

### View Detection

```javascript
function detectViewType() {
  if (document.querySelector('.pipelineKanban, [class*="kanban"]')) {
    return 'kanban';
  }
  if (document.querySelector('[class*="canvas-view"]')) {
    return 'canvas';
  }
  return 'list';
}
```

### Pipeline & Stage Extraction

For Kanban views, pipeline context is extracted from:
1. Kanban column headers (stage names)
2. Pipeline filter/dropdown elements
3. Card metadata attributes

## 💾 Storage Schema

### Data Structure

```javascript
{
  "zoho_data": {
    "leads": [{
      "id": "unique_id",
      "name": "John Doe",
      "company": "Acme Corp",
      "email": "john@acme.com",
      "phone": "+1234567890",
      "leadSource": "Website",
      "leadStatus": "Contacted",
      "owner": "Sales Rep",
      "extractedAt": 1705488000000,
      "sourceUrl": "https://crm.zoho.com/crm/..."
    }],
    "contacts": [{
      "id": "unique_id",
      "name": "Jane Smith",
      "email": "jane@company.com",
      "phone": "+1234567890",
      "accountName": "Company Inc",
      "owner": "Account Manager",
      "mailingAddress": "123 Main St"
    }],
    "accounts": [{
      "id": "unique_id",
      "name": "Enterprise Corp",
      "website": "https://enterprise.com",
      "phone": "+1234567890",
      "industry": "Technology",
      "owner": "Account Executive",
      "annualRevenue": 1000000
    }],
    "deals": [{
      "id": "unique_id",
      "name": "Enterprise Deal",
      "amount": 50000,
      "stage": "Proposal",
      "pipeline": "Enterprise Sales",
      "probability": 60,
      "closingDate": "2024-03-15",
      "owner": "Sales Rep",
      "associatedAccount": "Enterprise Corp",
      "associatedContact": "Jane Smith",
      "team": [
        { "name": "John Doe", "role": "Sales Rep" },
        { "name": "Jane Smith", "role": "Technical Consultant" }
      ],
      "splits": [
        { "userName": "John Doe", "percentage": 70, "splitType": "revenue" },
        { "userName": "Jane Smith", "percentage": 30, "splitType": "overlay" }
      ]
    }],
    "tasks": [{
      "id": "unique_id",
      "subject": "Follow up call",
      "dueDate": "2024-01-20",
      "status": "Not Started",
      "priority": "High",
      "relatedTo": { "type": "deal", "name": "Enterprise Deal" },
      "assignedTo": "Sales Rep"
    }]
  },
  "sync_meta": {
    "lastSync": 1705488000000,
    "moduleTimestamps": {
      "leads": 1705488000000,
      "contacts": 1705487000000,
      "accounts": null,
      "deals": 1705486000000,
      "tasks": null
    },
    "syncLocks": {}
  },
  "settings": {
    "autoExtract": false,
    "exportFormat": "json"
  }
}
```

### Deduplication Strategy

Records are deduplicated using module-specific logic:

| Module | Deduplication Key |
|--------|-------------------|
| Leads | Email address |
| Contacts | Email address |
| Accounts | Account name |
| Deals | Deal name + Pipeline |
| Tasks | Subject + Due date |

### Race Condition Handling

The storage layer implements lock-based concurrency control:

```javascript
// Lock acquisition with timeout
async acquireLock(module) {
  const LOCK_TIMEOUT = 30000; // 30 seconds
  // Check for existing locks, clean expired ones
  // Acquire new lock with timestamp
}
```

## 🔌 Chrome APIs Used

| API | Purpose |
|-----|---------|
| `chrome.storage.local` | Persistent data storage |
| `chrome.storage.onChanged` | Real-time sync across tabs |
| `chrome.tabs` | Tab management and queries |
| `chrome.runtime` | Message passing between components |
| `chrome.runtime.onMessage` | Event handling for extraction |

## 🎨 UI Features

### Popup Dashboard

- **Tab Navigation**: Switch between modules
- **Search**: Filter records by any field
- **Pipeline Grouping**: Deals grouped by pipeline with totals
- **Record Cards**: Compact view with key information
- **Delete Actions**: Remove individual records
- **Export Modal**: JSON/CSV export options

### Shadow DOM Indicator

Extraction progress shown via isolated Shadow DOM:
- Prevents style conflicts with Zoho CRM
- Shows module detected, progress, and results
- Auto-hides after completion

## 🛠️ Development

### Prerequisites

- Chrome 88+ (for Manifest V3 support)
- Node.js (optional, for development)

### Testing Locally

1. Make changes to source files
2. Go to `chrome://extensions/`
3. Click the refresh icon on the extension card
4. Test on Zoho CRM pages

### Debug Mode

Open Chrome DevTools:
- **Popup**: Right-click extension icon → "Inspect popup"
- **Service Worker**: Click "service worker" link on extension card
- **Content Script**: DevTools on Zoho CRM page → Console

## 📋 Supported Zoho CRM Regions

- `zoho.com` (US)
- `zoho.in` (India)
- `zoho.eu` (Europe)
- `zoho.com.au` (Australia)

## ⚠️ Limitations

- Requires manual navigation to each module for extraction
- Pagination must be scrolled/clicked manually
- Canvas View extraction is limited to visible elements
- API rate limits not applicable (DOM scraping only)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit changes
4. Push to the branch
5. Open a Pull Request

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [Zoho CRM](https://www.zoho.com/crm/) for the platform
- [React](https://reactjs.org/) for the UI framework
- [TailwindCSS](https://tailwindcss.com/) for styling
