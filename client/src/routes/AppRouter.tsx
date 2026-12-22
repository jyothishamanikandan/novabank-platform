import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { CustomerDashboardPage } from '../pages/customer/CustomerDashboardPage';
import { DesignSystemPage } from '../pages/customer/DesignSystemPage';
import { ModulePlaceholderPage } from '../pages/customer/ModulePlaceholderPage';
import { LandingPage } from '../pages/public/LandingPage';
import { LoginPage } from '../pages/public/LoginPage';
import { RegisterPage } from '../pages/public/RegisterPage';
import { ProtectedRoute } from './ProtectedRoute';

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/components" element={<DesignSystemPage />} />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <CustomerDashboardPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/accounts"
          element={
            <ModulePlaceholderPage
              title="Accounts"
              phase="Phase 2"
              description="Full checking, savings, and business account CRUD backed by PostgreSQL will be connected in Phase 2."
            />
          }
        />
        <Route
          path="/beneficiaries"
          element={
            <ModulePlaceholderPage
              title="Beneficiaries"
              phase="Phase 2"
              description="Saved payee management with search and pagination will be implemented in Phase 2."
            />
          }
        />
        <Route
          path="/transfers"
          element={
            <ModulePlaceholderPage
              title="Fund Transfers"
              phase="Phase 3"
              description="Atomic internal and simulated external transfers with idempotency keys will be implemented in Phase 3."
            />
          }
        />
        <Route
          path="/transactions"
          element={
            <ModulePlaceholderPage
              title="Transaction History"
              phase="Phase 3"
              description="Full server-paginated ledger history with date, category, and direction filters will be implemented in Phase 3."
            />
          }
        />
        <Route
          path="/statements"
          element={
            <ModulePlaceholderPage
              title="Account Statements"
              phase="Phase 4"
              description="Date-range statement summaries with downloadable CSV and PDF exports will be implemented in Phase 4."
            />
          }
        />
        <Route
          path="/cards"
          element={
            <ModulePlaceholderPage
              title="Card Management"
              phase="Phase 4"
              description="Virtual card issuance, freeze/unfreeze controls, and spend toggles will be implemented in Phase 4."
            />
          }
        />
        <Route
          path="/profile"
          element={
            <ModulePlaceholderPage
              title="Customer Profile"
              phase="Phase 4"
              description="Profile editing, password updates, and session security controls will be implemented in Phase 4."
            />
          }
        />
        <Route
          path="/faq"
          element={
            <ModulePlaceholderPage
              title="FAQ Assistant"
              phase="Phase 6"
              description="Rule-based banking FAQ assistant backed by the PostgreSQL FaqItem knowledge base will be implemented in Phase 6."
            />
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
