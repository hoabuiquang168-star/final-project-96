# Frontend Architecture Documentation

This document provides an overview of the frontend architecture for the **Akademi School Admission** project. It is intended to help developers and AI assistants understand the structure, technologies, and routing of the web application.

## 1. Technologies & Libraries

The frontend is built with modern web technologies using Vite as the bundler.
- **Core Framework**: React 19 (managed via Vite)
- **Routing**: React Router DOM v7
- **UI Component Library**: Ant Design (`antd`) & `@ant-design/icons`
- **Charts/Data Visualization**: Recharts
- **HTTP Client**: Axios
- **Excel/Data Export**: `xlsx`
- **Linting**: ESLint

## 2. Directory Structure

The source code is primarily located inside the `src/` directory. The structure follows a standard React project layout:

```text
src/
├── assets/         # Static assets like images, fonts, etc.
├── components/     # Reusable components (e.g., ToastContext.jsx, ProtectedRoute.jsx)
├── layouts/        # Layout wrappers for different user roles
│   ├── admin/      # Layout for Admin (AdminLayout.jsx, AdminSidebar.jsx)
│   ├── student/    # Layout for Student users
│   └── teacher/    # Layout for Teacher users
├── pages/          # Page components representing distinct views
│   ├── admin/      # Admin module pages
│   ├── auth/       # Authentication pages (Login, Register)
│   ├── landing/    # Public landing pages
│   ├── student/    # Student module pages
│   └── teacher/    # Teacher module pages
├── routes/         # Routing configuration
│   └── AppRoutes.jsx # Main router definitions
├── App.jsx         # Root component
├── index.css       # Global styles
└── main.jsx        # Entry point for React DOM
```

## 3. Key Architectural Concepts

### 3.1. Role-based Layouts
The application is separated into different workspaces based on the user's role (Admin, Teacher, Student).
Each role has its own dedicated layout component inside `src/layouts/` which provides the shared structure (e.g., Sidebars, Navigation Headers) for all pages under that role.
For instance, the Admin role utilizes `AdminLayout.jsx` and `AdminSidebar.jsx`.

### 3.2. Modules & Pages
The `src/pages/` directory is partitioned by feature/role:
- **Admin Pages**:
  - `Dashboard.jsx`: Main overview and statistics.
  - `ManageStudents.jsx` / `ManageTeachers.jsx`: CRUD operations for users.
  - `ManageSchedule.jsx`: Scheduling and timetable management.
  - `GradeMonitoring.jsx`: Monitoring grades for students.
  - `UploadTeachers.jsx`: Bulk upload utility.
- **Authentication**: Components in `src/pages/auth/` handle user login and potentially registration.
- **Landing**: Public-facing pages before user authentication (`src/pages/landing/`).

### 3.3. Routing & Protection
- **`src/routes/AppRoutes.jsx`**: Centralized routing file where all paths are mapped to their respective layouts and pages.
- **`src/components/ProtectedRoute.jsx`**: A Higher Order Component (HOC) used to wrap routes that require authentication or specific role permissions. It ensures unauthorized users cannot access restricted modules.

### 3.4. State Management & Utilities
- **Toast Notifications**: Managed globally via `ToastContext.jsx` in the components folder. This provides a unified way to show success/error messages across the app (like `showToast()`).
- **Data Fetching**: Primarily handled using `fetch` or `axios` directly within component `useEffect` hooks, connecting to REST APIs (e.g., `https://mindx-mockup-server.vercel.app/api/...`).

## 4. Scripts (package.json)
- `npm run dev`: Starts the local development server using Vite.
- `npm run build`: Compiles the application for production.
- `npm run preview`: Previews the production build locally.
- `npm run lint`: Runs ESLint to check for code quality issues.
