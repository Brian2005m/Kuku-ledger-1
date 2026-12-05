# Requirements Document

## 1. Application Overview

**Application Name**: Farm Poultry Dashboard

**Description**: A web-based dashboard application designed for poultry farmers to manage daily farm operations, track flock health and production, monitor financial performance, and schedule essential farm activities.

## 2. Users and Usage Scenarios

**Target Users**: Poultry farmers managing commercial or small-scale poultry operations

**Core Usage Scenarios**:
- Daily monitoring of flock status, egg production, and sales
- Planning and scheduling farm activities and treatments
- Recording financial transactions and analyzing farm profitability
- Managing feed inventory and consumption
- Tracking flock age and health milestones

## 3. Page Structure and Functional Description

### Page Hierarchy

```
Farm Poultry Dashboard
├── Dashboard Home
├── Farm Profile
├── Activity Scheduler
├── Flock Management
├── Egg Production Tracking
├── Sales Management
├── Feed Management
├── Treatment Scheduling
└── Financial Tracking
```

### 3.1 Dashboard Home

**Purpose**: Provide an overview of key farm metrics and daily activities

**Functionality**:
- Display current flock count
- Show today's egg production quota and actual production
- Display today's crates sold
- Show current feed inventory status
- Display today's revenue and expenses summary
- Show upcoming scheduled activities for the next 7 days
- Show upcoming treatment schedules

### 3.2 Farm Profile

**Purpose**: Allow farmer to input and manage farm details

**Functionality**:
- Input farm name
- Input farm location
- Input farm size
- Input contact information
- Input farm establishment date
- Save and update farm profile information

### 3.3 Activity Scheduler

**Purpose**: Enable farmer to schedule farm activities

**Functionality**:
- Create new activity with title, description, date, and time
- View list of scheduled activities in calendar or list view
- Edit existing scheduled activities
- Delete scheduled activities
- Mark activities as completed
- Filter activities by date range

### 3.4 Flock Management

**Purpose**: Track poultry flock numbers and age

**Functionality**:
- Record initial flock count and arrival date
- Update flock count when birds are added or removed
- Display current flock count
- Calculate and display current age of flock in days and weeks
- Record mortality numbers with date and reason
- View flock history and changes over time

### 3.5 Egg Production Tracking

**Purpose**: Track daily egg production quota and actual production

**Functionality**:
- Set daily egg production quota
- Record actual egg production for each day
- Display comparison between quota and actual production
- View egg production trends over time (daily, weekly, monthly)
- Calculate production rate percentage

### 3.6 Sales Management

**Purpose**: Track number of crates sold

**Functionality**:
- Record crates sold with date, quantity, and price per crate
- Display total crates sold for current day
- View sales history by date range
- Calculate total revenue from crate sales

### 3.7 Feed Management

**Purpose**: Manage feeds given to the flock

**Functionality**:
- Record feed type and quantity purchased with date
- Record daily feed consumption by flock
- Display current feed inventory
- Calculate feed consumption rate per bird
- Alert when feed inventory is low
- View feed usage history

### 3.8 Treatment Scheduling

**Purpose**: Schedule vaccinations and treatments based on flock age

**Functionality**:
- Create treatment plans with treatment name, type (vaccination/medication), and recommended age in days or weeks
- Automatically calculate treatment due dates based on flock arrival date and treatment age requirements
- Display upcoming treatments with due dates
- Mark treatments as completed with actual date administered
- View treatment history for the flock
- Receive alerts for upcoming treatments within 3 days

### 3.9 Financial Tracking

**Purpose**: Track daily revenue and expenses

**Functionality**:
- Record revenue entries with date, source, amount, and description
- Record expense entries with date, category, amount, and description
- Display total revenue for current day
- Display total expenses for current day
- Calculate net profit/loss for current day
- View financial summary by date range (daily, weekly, monthly)
- Categorize expenses (feed, medication, labor, utilities, other)

## 4. Business Rules and Logic

### Flock Age Calculation
- Flock age is calculated from the arrival date recorded in Flock Management
- Age is displayed in both days and weeks
- Age updates automatically each day

### Treatment Scheduling Logic
- Treatment due dates are calculated as: Flock Arrival Date + Treatment Age Requirement
- When flock age reaches treatment age requirement, treatment appears in upcoming schedule
- Alerts are triggered 3 days before treatment due date

### Feed Inventory Calculation
- Current inventory = Total feed purchased - Total feed consumed
- Low inventory alert triggers when inventory falls below 7 days of average consumption

### Financial Calculations
- Daily revenue includes: crate sales revenue + other recorded revenue
- Daily expenses include: feed purchases + treatment costs + other recorded expenses
- Net profit/loss = Total revenue - Total expenses

### Production Rate Calculation
- Production rate = (Actual egg production / Daily quota) × 100%

## 5. Exceptions and Boundary Cases

| Scenario | Handling |
|----------|----------|
| User attempts to record negative flock count | Display error message, prevent submission |
| User attempts to record future-dated activities or records | Allow future dates for scheduling, prevent future dates for actual records |
| User attempts to delete flock with existing production/treatment records | Display warning, require confirmation before deletion |
| Feed inventory becomes negative | Display alert, allow record but highlight discrepancy |
| No flock arrival date recorded | Disable treatment scheduling, prompt user to set arrival date |
| User attempts to mark treatment as completed before due date | Allow with confirmation |
| Egg production exceeds quota significantly | Display notification but allow record |

## 6. Acceptance Criteria

1. Farmer accesses the dashboard and views the Dashboard Home showing current flock count, today's egg production, crates sold, and financial summary
2. Farmer navigates to Farm Profile and inputs farm name, location, and contact information, then saves successfully
3. Farmer goes to Flock Management, records initial flock count of 500 birds with arrival date 2026-09-01, and system displays flock age as 7 days
4. Farmer navigates to Activity Scheduler, creates a new activity \"Clean coops\" scheduled for 2026-09-10, and activity appears in the schedule list
5. Farmer goes to Egg Production Tracking, sets daily quota to 400 eggs, records actual production of 380 eggs for today, and system displays production rate of 95%
6. Farmer navigates to Treatment Scheduling, creates a vaccination plan \"Newcastle Disease Vaccine\" for age 14 days, and system calculates due date as 2026-09-15
7. Farmer goes to Financial Tracking, records feed expense of 5000 KES and crate sales revenue of 8000 KES for today, and system displays net profit of 3000 KES

## 7. Out of Scope for Current Release

- Multi-user access and role-based permissions
- Mobile application version
- Automated data export to external accounting systems
- Integration with third-party inventory management systems
- Predictive analytics for production forecasting
- Automated SMS/email alerts for scheduled activities
- Multi-farm management for farmers with multiple locations
- Detailed reporting and data visualization beyond basic charts
- Offline mode functionality
- Integration with IoT sensors for automated data collection
- Supplier and customer relationship management
- Batch/flock comparison analytics
- Weather data integration
- Market price tracking and recommendations