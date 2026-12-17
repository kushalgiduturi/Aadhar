# Government Services & Schemes Portal - Detailed UI/UX & Functional Specification

Comprehensive product requirement document, interaction model, and implementation guide for the Government of India simulated civic platform.

## 1. Executive Summary & Reference Portals

### 1.1 Document Purpose

This specification defines the structural, visual, and functional requirements for a simulated government access portal. The interface aggregates civic initiatives, state and central entitlements, and departmental utilities into a cohesive digital experience modeled on leading Indian public sector architectures.

### 1.2 Official Reference Portals

The platform synthesizes key structural components from three core reference authorities:

- National Portal of India (https://india.gov.in/): Establishes the authoritative visual language, header hierarchy, accessibility conventions, multilingual indicators, and civic trust anchors.

- myScheme (https://www.myscheme.gov.in/search): Informs the scheme taxonomy, hierarchical category breakdown (Central vs. State/UT split), filter panels, and entitlement discovery metadata.

- UMANG Services (https://web.umang.gov.in/landing/services): Direct source for the horizontal category pill navigation, service card grids, and the primary Utility & Bill Payments interactive workflow.

## 2. Landing Page Specification

The landing page functions as an uncluttered entry portal, establishing immediate clarity between entitlement discovery (Schemes) and operational citizen transactions (Services).

### 2.1 Navigation & Global Header

- Top Bar: Tricolor accent bar (Saffron #FF9933, White #FFFFFF, Green #128807) with standard National Emblem emblem placement and portal title.

- Utility Elements: Language switcher (English / हिंदी /telugu), 

- Search Bar: Centered global search bar with placeholder text: "Search for government schemes and services"

### 2.2 Primary Selection Architecture

Directly below the hero search banner, the dashboard presents two primary entry cards designed with elevated visual distinction:

- Card A - Government Schemes:

- Headline: Government Schemes

- Description: Explore and verify eligibility across 5,000+ central and state-sponsored benefit programs.

- CTA Button: Explore Schemes -> (Routes directly to Section 3: Schemes Dashboard).

- Card B - Government Services:

- Headline: Government Services

- Description: Access integrated citizen workflows, utility bill payments, identity management, and statutory forms.

- CTA Button: Access Services -> (Routes directly to Section 4: Services Directory).

## 3. Government Schemes Module (Ref: myScheme)

### 3.1 Top Summary Metric Banner

Upon entering the Schemes module, users are presented with a primary metric summary reflecting verified myScheme data:

- Primary Metric Header: Total Schemes: 5,273

- Classification Toggle / Segmented Buttons:

- Central Schemes Button: Shows count badge of 772 schemes (triggers static summary modal or filtered central listing).

- State / UT Schemes Button: Shows count badge of 4,501 schemes (Active view; triggers the jurisdictional state breakdown).

### 3.2 South Indian State Entitlement Breakdown

To maintain optimal interface performance and prevent overwhelming pagination, the State Schemes view emphasizes the five southern states with exact cataloged counts:

- Tamil Nadu: 234 Schemes

- Kerala: 81 Schemes

- Karnataka: 56 Schemes

- Andhra Pradesh: 54 Schemes

- Telangana: 22 Schemes

### 3.3 State Scheme Listing Rule & Top 10 Display

Clicking any state card expands a clean, dedicated sub-view presenting the Top 10 Representative Schemes for that jurisdiction. Each item renders as a structured card containing:

- Scheme Title: Standard official designation.

- Administering Ministry/Department: State department responsible for execution.

- Summary: 2-line plain-language description of benefits.

- Eligibility Tags: Targeted demographic chips (e.g., Students, Women, BPL, Farmers).

- External Anchor: "Check Details & Apply" button.

Tamil Nadu - Top 10 Schemes Matrix

- Moovalur Ramamirtham Ammaiyar Higher Education Assurance Scheme (Pudhumai Penn): Department of Social Welfare. Monthly assistance of ₹1,000 for female students pursuing undergraduate degrees. Tags: Women, Higher Education.

- Kalaignar Magalir Urimai Thittam: Department of Revenue & Disaster Management. Monthly universal basic income of ₹1,000 to eligible women heads of households. Tags: Women, Financial Support.

- Chief Minister's Comprehensive Health Insurance Scheme (CMCHIS): Health and Family Welfare Department. Cashless hospitalization coverage up to ₹5 Lakhs per family per year. Tags: Healthcare, Universal.

- Illam Thedi Kalvi: School Education Department. Doorstep volunteer-driven remedial education targeting foundational learning gaps. Tags: Education, Students.

- Makkalai Thedi Maruthuvam: Health and Family Welfare Department. Community-based doorstep delivery of essential medical care and NCD medicines. Tags: Healthcare, Senior Citizens.

- Naan Mudhalvan Scheme: Tamil Nadu Skill Development Corporation (TNSDC). Industry-aligned technical and digital skill training for state youth. Tags: Youth, Skill Development.

- Innisai Karangal (Road Safety Scheme): Transport Department. Free emergency medical treatment within the critical 48-hour window for road accident victims. Tags: Emergency, Road Safety.

- Uzhavar Santhai & Crop Insurance Assistance: Agriculture and Farmers Welfare Department. Direct-to-market trade facilities and subsidized premium coverage. Tags: Farmers, Agriculture.

- Dr. Dharmambal Ammaiyar Ninaivu Widow Remarriage Scheme: Social Welfare Department. Financial assistance and sovereign gold tokens for widow remarriage. Tags: Social Welfare, Women.

- Free Laptop Distribution Scheme: Special Programme Implementation Department. Distribution of computing hardware to secondary and college students. Tags: Students, Technology.

## 4. Government Services Module (Ref: UMANG)

### 4.1 Horizontal Category Pill Bar

The Services Directory features a persistent, horizontally scrollable category selector matching the UMANG navigation pattern. It contains exactly 15 Category Pills:

- Utility & Bill Payments (Active Category / Primary Target Flow)

- Mera Ration

- Transport

- Health & Wellness

- Police and Legal

- Education, Skills & Employment

- Travel

- e-District

- Social Security & Pensioners

- BFSI (Banking, Financial Services & Insurance)

- Direct Benefit Transfer (DBT)

- Women, Child & Senior Citizens

- Agriculture & Rural Development

- Environment & Sustainability

- General Services

### 4.2 Non-Target Categories: Static Representative Cards

For categories 2 through 15, the interface presents up to three static preview cards with a "Coming Soon" badge:

- Mera Ration: One Nation One Ration Card (ONORC), Ration Card Allocation Details, Fair Price Shop Locator.

- Transport: Sarathi Driving Licence Services, Vahan Vehicle Registration, mParivahan Virtual RC.

- Health & Wellness: Ayushman Bharat (ABHA) Generation, CoWIN Certificate Validation, e-Sanjeevani Teleconsultation.

- Police and Legal: e-Courts Case Status Tracker, Online FIR Filing Portal, National Cyber Crime Reporting.

- Education, Skills & Employment: National Career Service (NCS), AICTE Student Portal, SWAYAM Online Certifications.

- Travel: IRCTC Rail Ticket Integration, Tourism Department e-Passes, Indian Visa Online Ingestion.

- e-District: Income Certificate Issuance, Domicile/Residence Verification, Caste Certificate Attestation.

- Social Security & Pensioners: Jeevan Pramaan Digital Life Certificate, EPFO Member Portal, National Pension System (NPS).

- BFSI: Jan Dhan Yojana Account Access, Atal Pension Yojana (APY), Pradhan Mantri Mudra Loan Services.

- Direct Benefit Transfer (DBT): Public Financial Management System (PFMS) Tracker, LPG Subsidy Payout, PM-KISAN Ledger.

- Women, Child & Senior Citizens: POSHAN Abhiyaan Tracker, Sukanya Samriddhi Yojana, Senior Citizen Card Processing.

- Agriculture & Rural Development: Soil Health Card Directory, e-NAM Agri Market Exchange, Kisan Credit Card Portal.

- Environment & Sustainability: PARIVESH Clearance Tracking, National Clean Air Programme Dashboard, Rooftop Solar Subsidy.

- General Services: PAN Card Issuance/Correction, e-Post Services (India Post), Election Commission Voter Services.

## 5. Target Flow: Utility & Bill Payments (17 Services Grid)

Selecting the Utility & Bill Payments category pill renders a responsive card grid composed of 17 discrete departmental services. Consistent with design parameters, only Aadhaar is interactive, while the remaining 16 cards display informational summaries with disabled states.

#

Service Name

Status

Interactive Action / Visual State

1

Aadhaar

 Active / Target Flow

 Clickable card; elevated primary border; routes directly to UIDAI menu

2

DIGIPIN

 Static / Placeholder

 Greyed-out "Coming Soon" badge; non-interactive

3

eSampark Chandigarh

 Static / Placeholder

 Informational badge; non-interactive

4

HP Gas

 Static / Placeholder

 Informational badge; non-interactive

5

Indian Oil

 Static / Placeholder

 Informational badge; non-interactive

6

Jammu & Kashmir Hospitality & Protocol

 Static / Placeholder

 Informational badge; non-interactive

7

Ministry of Petroleum and Natural Gas

 Static / Placeholder

 Informational badge; non-interactive

8

MP e-Nagar Palika

 Static / Placeholder

 Informational badge; non-interactive

9

MP RCMS

 Static / Placeholder

 Informational badge; non-interactive

10

Municipal Administration and Urban Development (MAUD)

 Static / Placeholder

 Informational badge; non-interactive

11

Passport Seva

 Static / Placeholder

 Informational badge; non-interactive

12

PHED (Haryana)

 Static / Placeholder

 Informational badge; non-interactive

13

Prasar Bharati (Doordarshan)

 Static / Placeholder

 Informational badge; non-interactive

14

Shram Sewa

 Static / Placeholder

 Informational badge; non-interactive

15

Telangana MeeSeva

 Static / Placeholder

 Informational badge; non-interactive

16

Telecom Regulatory Authority of India (TRAI)

 Static / Placeholder

 Informational badge; non-interactive

17

Uttarakhand Power Corporation Limited

 Static / Placeholder

 Informational badge; non-interactive

## 6. Aadhaar Services Menu (Ref: UIDAI Navigation)

Clicking the active Aadhaar card navigates to a dual-column departmental dashboard structured directly around official UIDAI service groups:

### 6.1 Column 1: Plan Enrolment (Static)

This column provides informational access to in-person physical enrollment centers:

- Book an Appointment: Reserve slots for demographic or biometric updates at Aadhaar Seva Kendras (ASK).

- Locate Enrolment Centre: Geographic search engine for permanent bank, post office, and standalone ASK facilities.

### 6.2 Column 2: Update Services (8 Standard Options)

This column mirrors the primary self-service demographic modification console:

- Update Address (Enabled - Routes directly to Section 7 Address Workflow)

- Update Biometrics (Static / Locked - Requires in-person iris/fingerprint capture)

- Update Date of Birth (Static / Disabled)

- Update Documents (Static / Disabled)

- Update Email (Static / Disabled)

- Update Mobile Number (Static / Disabled)

- Update Name (Static / Disabled)

- Report Death for Deactivation of Aadhaar (Static / Disabled)

## 7. Update Address Workflow & Document Ingestion (Ref: UIDAI)

### 7.1 Page Header & Core Metadata Badges

- Page Title: Update Address

- Subtitle Text: "Update your new address on Aadhaar using your documents or your family member's Aadhaar."

- SLA & Fee Badges:

- Badge 1: ₹ 75 Fee (Official statutory processing charge)

- Badge 2: Up to 30 days (Standard verification SLA)

### 7.2 Address Update Modality Selection

The interface presents the user with the prompt: "How do you want to update your address on Aadhaar?"

- Option 1: Using your document (Active Path):

- Body: "Provide a recent proof of address with your name and new address."

- CTA Button: Start -> (Triggers the upload and validation pipeline).

- Option 2: Using your family member's Aadhaar (Static / Disabled):

- Body: "Use a family member's Aadhaar with the new address to update your address."

- Status: Disabled / Dimmed styling (opacity: 0.6).

- Support Link Bar (Below Cards):

- Label: List of supporting documents

- Context: "View the list of valid documents required for your update request." (Triggers inline expansion of the accepted PoA checklist).

### 7.3 Supporting Document Checklist

The following documents are recognized as valid Proof of Address (PoA) records:

- Passport of the Applicant

- Bank Statement / Passbook (with photograph and bank seal, not older than 3 months)

- Voter Identity Card (EPIC)

- Ration Card (with applicant name and family address)

- Utility Bills: Electricity, Piped Gas, or Water Bill (not older than 3 months)

- Property Tax Assessment Receipt (current financial year)

- Registered Rent / Lease Agreement (duly registered under the Indian Registration Act)

### 7.4 Document Ingestion Component

Upon selecting "Start ->" under Option 1, the portal presents an interactive ingestion interface:

- File Drop Target: Drag-and-drop zone with browse capability.

- Accepted File Formats: .pdf, .jpg, .jpeg, .png

- File Size Limitation: Strictly capped at 5.0 MB.

- Visual Controls: File preview pane, file size indicator, and an interactive "Delete/Re-select" trigger.

### 7.5 Automated Verification Engine Logic

Once a file is submitted, the front-end simulates a real-time validation pipeline with distinct terminal branches:

                  [User Uploads PoA File]

                             │

                             ▼

              [Run Automated Validation Engine]

                             │

            ┌────────────────┴────────────────┐

            ▼                                 ▼

   [Validation Fails]                [Validation Passes]

            │                                 │

  - Missing signature               - Complete document

  - Illegible scan                  - Clear address match

  - Incomplete fields               - Valid signature

            │                                 │

            ▼                                 ▼

[Display Error Warning]             [Display Success Card]

"Re-upload Document" button        Direct UIDAI Portal Link:

(Resets input state)               https://myaadhaar.uidai.gov.in

- Branch A: Validation Failure State:

- Alert Banner: High-visibility amber/red banner (#B91C1C).

- Failure Reasons: Explicitly outputs identified issue: "Missing applicant signature on page 1", "Image resolution below 300 DPI (illegible)", or "Document name does not match citizen record."

- Action: User is presented with a Re-upload Document button that resets the file selector.

- Branch B: Validation Approval State:

- Alert Banner: Success badge with green confirmation (#15803D).

- Approval Notice: "Your Proof of Address document has been verified. Structure, signature, and legibility criteria satisfied."

- Next Steps Notice: Instructs citizen to complete official Aadhaar validation and biometric payment.

- Action Link: Embeds direct button redirecting to the official UIDAI portal: https://myaadhaar.uidai.gov.in.

## 8. Summary of Interactive vs. Static Scope

This architectural matrix summarizes the state of all components across the platform for engineering handoff:

Screen / Component Level

Total Items

Enabled / Interactive Scope

Static / Mock Scope

Landing Dashboard

2 Primary Cards

2: Schemes Directory & Services Directory

None (Both routing paths active)

Schemes Module

2 Filter Buttons

1: State Schemes Filter (4,501)

1: Central Schemes (772) summary

State Level View

5 Southern States

5: Tamil Nadu, Kerala, Karnataka, AP, Telangana

Other 31 States / UTs omitted

Scheme Listing Card

10 per State

10: Complete card details and external links

Remaining catalog unrendered

Services Category Bar

15 Categories

1: Utility & Bill Payments

14: Rendered with 3 static preview cards

Utility Services Grid

17 Utility Cards

1: Aadhaar Service Entry Card

16: Marked "Coming Soon" / Disabled

Aadhaar Menu

10 Service Items

1: "Update Address"

9: Enrolment (2) & Other Updates (7)

Address Update Modal

2 Methods

1: "Using your document"

1: "Using family member's Aadhaar"

Ingestion Pipeline

2 Result Paths

2: Error (Re-upload) & Approved (UIDAI link)

Fully modeled interactive branch