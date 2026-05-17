# GigFlow - Lead Management Dashboard

A full-stack Lead Management Dashboard built with the MERN stack (Next.js, Express, MongoDB, Node.js). This project implements clean architecture, JWT authentication, advanced filtering, and a premium user interface.

## Features

- **Authentication System**: Secure JWT-based authentication with role-based access control (Admin & Sales User).
- **Leads Management**: Full CRUD operations for sales leads.
- **Advanced Filtering**: Combine status, source, and debounced search filters.
- **Pagination**: Backend-driven pagination for scalability.
- **CSV Export**: Export lead data to CSV format.
- **Responsive Design**: Clean and professional UI built with TailwindCSS and Lucide icons.
- **Dark Mode Support**: Built with future-proofing for dark mode.
- **Dockerized**: Local development environment with Docker Compose for MongoDB.

## Tech Stack

- **Frontend**: Next.js 16 (App Router), TypeScript, TailwindCSS, Zustand, Axios, React Hook Form, Zod.
- **Backend**: Node.js, Express.js, TypeScript, MongoDB, Mongoose, JWT, bcrypt.
- **Infrastructure**: Docker Compose.

### Prerequisites

- Node.js (v20+)
- npm (v9+)
- Docker

### Installation & Setup

1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd leader
   ```

2. **Setup environment variables**:
   Create a `.env` file in the `backend` directory based on `.env.example`.
   ```bash
   cp backend/.env.example backend/.env
   ```

3. **Install dependencies**:
   ```bash
   pnpm install
   ```

4. **Start the database**:
   ```bash
   docker-compose up -d
   ```

5. **Start the development servers**:
   ```bash
   pnpm dev
   ```

The application will be available at:
- Frontend: `http://localhost:3000`
- Backend: `http://localhost:5000`

## API Documentation

### Auth Routes
- `POST /api/auth/register`: Register a new user
- `POST /api/auth/login`: Login user

### Lead Routes (Protected)
- `GET /api/leads`: Get all leads (supports filtering, search, pagination)
- `GET /api/leads/:id`: Get single lead
- `POST /api/leads`: Create new lead
- `PUT /api/leads/:id`: Update lead
- `DELETE /api/leads/:id`: Delete lead (Admin only)
- `GET /api/leads/export`: Export leads to CSV
