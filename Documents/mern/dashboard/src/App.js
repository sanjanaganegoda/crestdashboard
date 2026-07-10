// App.js
import "./App.css";
import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from "react-router-dom";

import { AuthProvider, useAuth } from "./Context/AuthContext";

import Dashboard from "./Dashboard/Dashboard";
import NavBarComponent from "./NavBarComponent/NavBarComponent";
import LoginComponent from "./LoginComponent/LoginComponent";
import FooterComponent from "./FooterComponent/FooterComponent";
import HomeComponent from "./HomeComponent/HomeComponent";

// ✅ your reusable add component
import AddInquiry from "./AddInquiry/AddInquiry";

// ✅ pages
import ImportAllInquiries from "./Inquiries/ImportAllInquiries";
import ExportAllInquiries from "./Inquiries/ExportAllInquiries";
import InquiryDetails from "./InquiryDetails/InquiryDetails";
import DashboardNew from "./DashboardNew/DashboardNew";

// -------- Protected Route wrapper --------
function RequireAuth({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}

// -------- Layout that shows Nav only for logged-in users --------
function AppLayout() {
  const { user } = useAuth();

  return (
    <>
      {user && <NavBarComponent />}
      <Outlet />
      <FooterComponent />
    </>
  );
}

// -------- Small wrappers to preselect type --------
function AddImportInquiryPage() {
  return (
    <RequireAuth>
      <AddInquiry defaultType="import" />
    </RequireAuth>
  );
}

function AddExportInquiryPage() {
  return (
    <RequireAuth>
      <AddInquiry defaultType="export" />
    </RequireAuth>
  );
}

function HomePage() {
  return (
    <RequireAuth>
      <HomeComponent />
    </RequireAuth>
  );
}

// ✅ Dashboard is now PUBLIC (no RequireAuth)
function DashboardPage() {
  return <Dashboard />;
}

function ImportAllPage() {
  return (
    <RequireAuth>
      <ImportAllInquiries />
    </RequireAuth>
  );
}

function ExportAllPage() {
  return (
    <RequireAuth>
      <ExportAllInquiries />
    </RequireAuth>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* ✅ Layout Route */}
          <Route element={<AppLayout />}>
            {/* Public */}
            <Route path="/login" element={<LoginComponent />} />

            {/* ✅ Public Dashboard */}
            <Route path="/" element={<DashboardPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/newdashboard" element={<DashboardNew />} />
            
            

            {/* Protected */}
            <Route path="/home" element={<HomePage />} />

            {/* Import */}
            <Route path="/import/add" element={<AddImportInquiryPage />} />
            <Route path="/import/all" element={<ImportAllPage />} />

            {/* Export */}
            <Route path="/export/add" element={<AddExportInquiryPage />} />
            <Route path="/export/all" element={<ExportAllPage />} />

            {/* Details (protected) */}
            <Route
              path="/inquiry/import/:docId"
              element={
                <RequireAuth>
                  <InquiryDetails type="import" />
                </RequireAuth>
              }
            />
            <Route
              path="/inquiry/export/:docId"
              element={
                <RequireAuth>
                  <InquiryDetails type="export" />
                </RequireAuth>
              }
            />

            {/* Default fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
  );
}
