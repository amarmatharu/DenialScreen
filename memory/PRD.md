# Advanced Denial Management - PRD

## Original Problem Statement
Design an Advanced Denial Management screen for revenue recovery and denial analytics. Features include:
- Header with Refresh, Analytics, Update Status actions
- View modes: By Remittance and By Patient filters
- Global metrics (Claims, Denials, Performance)
- Summary metrics with denial counts and revenue at risk
- Aging dashboard with 4 color-coded buckets (0-30, 31-60, 61-90, 90+ days)
- Filters and search
- Patient-grouped denial cards (collapsible with year/month grouping)
- Per-case denial cards with status management
- Notes, follow-up toggle, lifecycle timeline
- Bulk actions
- Remittance navigation

## User Personas
1. **Revenue Cycle Manager** - Needs high-level overview of denial metrics and recovery rates
2. **Denial Management Specialist** - Works individual cases, updates statuses, adds notes
3. **Billing Supervisor** - Reviews aging buckets, identifies timely filing risks

## Core Requirements (Static)
- Display global financial metrics (claims, denials, performance rates)
- Show denial aging in 4 time-based buckets with color coding
- Group denials by patient with collapsible year/month structure
- Allow status updates per denial case
- Support follow-up tracking
- Enable notes management per case
- Provide bulk action capabilities
- Show claim lifecycle timeline

## Architecture
- **Frontend**: React with Shadcn UI components
- **Backend**: FastAPI with in-memory mock data
- **Database**: MongoDB (structure ready for persistence)
- **Styling**: Tailwind CSS with custom design tokens

## What's Been Implemented (January 2026)
### Backend APIs
- GET /api/denial-cases/all - List all denial cases
- PUT /api/denial-cases/{id}/status - Update denial status
- POST /api/denial-cases/{id}/notes - Add notes
- GET /api/fast-denials/all - Get patient names
- GET /api/fast-denials/stats - Analytics stats
- PUT /api/fast-denials/{id}/follow-up - Toggle follow-up
- PUT /api/fast-denials/{id}/patient-name - Update patient name
- PUT /api/fast-denials/{id}/status - Alternative status update
- GET /api/financial-metrics/latest - Global metrics
- GET /api/financial-metrics/remittances - Per-remittance metrics
- POST /api/async-status-update/trigger - Async sync trigger
- GET /api/async-status-update/status - Sync progress

### Frontend Components
- DenialManagement.jsx - Main page with all features
- MetricCard.jsx - Reusable metric display
- AgingDashboard.jsx - Color-coded aging buckets
- PatientCard.jsx - Collapsible patient grouping
- DenialCard.jsx - Individual denial case display
- BulkActionBar.jsx - Bulk operations UI
- PatientNameModal.jsx - Identify unknown patients

### Features Working
- Global Financial Metrics display
- Aging Dashboard with filtering
- View mode switching (All/Remittance/Patient)
- Search and filter functionality
- Patient card expansion with year/month groups
- Status dropdown per denial
- Follow-up toggle
- Notes management
- Bulk selection and actions
- Claim lifecycle timeline
- Timely filing risk warning

## Prioritized Backlog

### P0 - Completed
- [x] All core UI components
- [x] Mock data generation
- [x] API endpoints
- [x] Filtering and search

### P1 - Future Enhancements
- [ ] Persist data to MongoDB
- [ ] Real remittance navigation (switch to Payments tab)
- [ ] Export functionality (CSV/Excel)
- [ ] Email notifications for aging alerts

### P2 - Nice to Have
- [ ] Dashboard charts with trends
- [ ] Batch import from external systems
- [ ] Audit trail for status changes
- [ ] User roles and permissions

## Next Tasks
1. Connect to real MongoDB for persistence
2. Implement actual remittance navigation
3. Add export functionality
4. Create dashboard trend charts
