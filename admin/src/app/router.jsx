import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "../features/auth/AuthContext.jsx";
import { LoadingState } from "../shared/components/UI.jsx";
import { AppLayout } from "../shared/layout/AppLayout.jsx";
import { LoginPage } from "../features/auth/LoginPage.jsx";
import { DashboardPage } from "../features/dashboard/DashboardPage.jsx";
import { InventoryPage } from "../features/inventory/InventoryPage.jsx";
import { ItemDetailPage } from "../features/inventory/ItemDetailPage.jsx";
import { OpeningCountPage } from "../features/opening/OpeningCountPage.jsx";
import { PurchasesListPage } from "../features/purchases/PurchasesListPage.jsx";
import { ScanBillPage } from "../features/purchases/ScanBillPage.jsx";
import { PurchaseReviewPage } from "../features/purchases/PurchaseReviewPage.jsx";
import { SalesPage } from "../features/sales/SalesPage.jsx";
import { AdjustmentsPage } from "../features/adjustments/AdjustmentsPage.jsx";
import { AlertsPage } from "../features/alerts/AlertsPage.jsx";
import { ReportsPage } from "../features/reports/ReportsPage.jsx";
import { SettingsPage } from "../features/settings/SettingsPage.jsx";
import { MorePage } from "../features/more/MorePage.jsx";

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-dvh grid place-items-center bg-[#fcf8f5]">
        <LoadingState />
      </div>
    );
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="inventory" element={<InventoryPage />} />
          <Route path="inventory/:id" element={<ItemDetailPage />} />
          <Route path="opening" element={<OpeningCountPage />} />
          <Route path="purchases" element={<PurchasesListPage />} />
          <Route path="purchases/scan" element={<ScanBillPage />} />
          <Route path="purchases/:id" element={<PurchaseReviewPage />} />
          <Route path="sales" element={<SalesPage />} />
          <Route path="adjustments" element={<AdjustmentsPage />} />
          <Route path="alerts" element={<AlertsPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="more" element={<MorePage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
