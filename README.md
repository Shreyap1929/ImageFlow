# ImageFlow — Image Processing Platform (Frontend)

A modern, responsive React + Vite frontend for **ImageFlow**, a three-tier image processing platform where users upload images, monitor processing jobs, inspect side-by-side optimization comparisons, and download processed assets.

> **Scope:** Frontend-only React application running in **Demo Mode** with realistic mock data and client-side preview optimization. Ready to connect to a separate Flask REST API via `VITE_API_BASE_URL`.

## Tech Stack

- **React 18** + **Vite 6** (JavaScript / JSX)
- **React Router** (`react-router-dom`)
- **Axios** (centralized HTTP client)
- **Lucide React** (consistent iconography)
- **Custom CSS** (layered architecture with CSS custom properties, logical properties, and responsive Grid/Flexbox)

## Design System (Strict No-Blue Palette)

| Role | Color | Hex |
|---|---|---|
| Primary / Sidebar / Headings | Deep Plum | `#321B38` |
| Primary Actions / Active Nav | Vivid Lime | `#C6F36B` |
| Accents / Upload Progress | Burnt Tangerine | `#FF824A` |
| Application Background | Warm Off-white | `#F8F6F4` |
| Card & Panel Surfaces | White | `#FFFFFF` |
| Body Text | Charcoal | `#29232A` |

## Pages & Features

1. **Dashboard (`/`)**: Pipeline KPI cards (total uploaded, processing, completed, failed), storage optimization summary, quick upload callout, and recent uploads list with thumbnails and status badges.
2. **Upload Images (`/upload`)**: Expressive drag-and-drop zone + file picker accepting JPG, JPEG, and PNG up to 10 MB, instant client-side validation, local image preview with dimensions, remove button, upload progress indicator, and success/error banners.
3. **Image Gallery (`/gallery`)**: Responsive card grid with live filename search, processing status filter pills (`All`, `Completed`, `Processing`, `Failed`), sort options, and empty-state reset.
4. **Image Details (`/images/:id`)**: Side-by-side Original vs. Processed comparison, interactive Split Compare slider, file sizes, dimensions, size-reduction metrics, retry/demo completion controls, and working processed-image download.
5. **System Status (`/status`)**: Frontend health card, backend API connectivity monitor (`Loading`, `Connected`, `Disconnected`), refresh status action, and Flask API endpoint reference.

## Project Structure

```text
src/
├── assets/          # Sample editorial raster images for Demo Mode
├── components/      # Reusable UI components (AppLayout, ImageCard, StatCard, StatusBadge, BrandMark)
├── hooks/           # Context state and custom hooks (useImageFlow, useDocumentTitle)
├── pages/           # Route views (DashboardPage, UploadPage, GalleryPage, ImageDetailsPage, SystemStatusPage)
├── services/        # Centralized Axios client, API service layer, and mock data
├── styles/          # Layered CSS tokens, base rules, layout, components, and page styles
└── utils/           # File validation, client preview optimization, and formatting helpers
```

## Getting Started

### Prerequisites

- Node.js 18+ and npm

### 1. Install Dependencies

```bash
npm install
```

### 2. Start the Frontend Locally

```bash
npm run dev
```

Open the local URL printed by Vite (by default `http://localhost:5173`).

### 3. Production Build

```bash
npm run build
npm run preview
```

## Connecting a Backend API (Optional)

By default, **ImageFlow** runs in **Demo Mode** when `VITE_API_BASE_URL` is unset.

To connect your own Flask REST API later:

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Set `VITE_API_BASE_URL` in `.env`:
   ```env
   VITE_API_BASE_URL=http://localhost:5000/api
   ```
3. Restart the dev server (`npm run dev`). All API calls are routed through [src/services/imageService.js](src/services/imageService.js):
   - `GET /health`
   - `GET /images`
   - `GET /images/:id`
   - `POST /images/upload`
   - `POST /images/:id/retry`

Jenkins GitHub webhook integration test.
