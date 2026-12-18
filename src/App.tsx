import { Navigate, Route, Routes } from "react-router-dom";
import { Layout, RequireAuth } from "./components/Layout";
import { LoginPage, RegisterPage } from "./pages/AuthPages";
import { Dashboard } from "./pages/Dashboard";
import { ThresholdsPage } from "./pages/Thresholds";
import { SubmitValuePage } from "./pages/SubmitValue";
import { MyReadingsPage } from "./pages/MyReadings";
import { AlertsPage } from "./pages/Alerts";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="thresholds" element={<ThresholdsPage />} />
        <Route path="alerts" element={<AlertsPage />} />
        <Route
          path="submit"
          element={
            <RequireAuth roles={["OPERATOR"]}>
              <SubmitValuePage />
            </RequireAuth>
          }
        />
        <Route
          path="readings"
          element={
            <RequireAuth roles={["OPERATOR"]}>
              <MyReadingsPage />
            </RequireAuth>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
