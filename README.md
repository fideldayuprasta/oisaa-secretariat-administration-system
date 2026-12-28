# OISAA Secretariat Administration & Document Tracking System

An administrative document submission and status-tracking web module built for **OISAA (Overseas Indonesian Students' Association Alliance / PPI Dunia)**, 2026/2027 term.

## About This Project
This web feature was **independently built** in collaboration with **OISAA (PPI Dunia)** to be merged into **[ppi.id](https://ppi.id)** as a core secretariat feature under the **Bureau of Correspondence Review and Administration (Biro KSA)**, accommodating **9 Directorates and 3 Bureaus** (12 organizational units in total).

## Key Capabilities
- **Submission Tracking Dashboard (Beranda):** Dedicated view per organizational unit featuring status & timestamp history timelines, search, document-type & status filters, spreadsheet-style column sorting, and direct signed PDF downloads.
- **Administrative Document Upload (Unggah Produk Administrasi):** Streamlined draft link submission across 26 standardized administrative product types (20 correspondence/minutes types with a 1-workday SLA and 6 general administrative products with a 3–5 workday SLA), including collapsible multi-document batch submission.
- **Secretariat Review Workspace (KSA — Kajian Surat):** Review panel for 6 PICs with manual letter numbering, final signed PDF publishing (locking Terbit status until a final PDF is attached), and SLA pause/+1 workday bonus tracking on major revisions.
- **Executive Monitoring Dashboards (Kabiro / Wakabiro KSA & Sekjen / Sekretaris Eksekutif):** Cross-unit oversight tables covering all 9 directorates and 3 bureaus, complete with status-hiding filters and direct draft/final document access.
- **Adaptive Dark & Light Theme:** Clean crimson, white, and zinc interface with dark/light mode toggle.

## Tech Stack
- **Framework:** Next.js 15 (App Router), React 19, TypeScript
- **Styling & Icons:** Tailwind CSS v4, Lucide React

## Local Development
`ash
npm install
npm run dev
`
Open http://localhost:3000 in your browser to preview the application locally with structured mock data.