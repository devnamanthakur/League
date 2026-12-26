import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import SignUpPage from "@/pages/SignUpPage";
import LogInPage from "@/pages/LoginPage";
import Dashboard from "@/pages/DashboardPage";
import CreateSavePage from "./pages/CreateSavePage";
import SavesPage from "./pages/SavesPage";
import SavesDetailPage from "./pages/SavesDetail";
import { FixturePage } from "./pages/FixturesPage";

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/signup" element={<SignUpPage />} />
        <Route path="/login" element={<LogInPage />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/create-save" element={<CreateSavePage />} />
        <Route path="/saves" element={<SavesPage />} />
        <Route path="/saves/:saveId" element={<SavesDetailPage />} />
        <Route path="/saves/:saveId/fixtures" element ={<FixturePage/>} />
      </Routes>
    </BrowserRouter>
  );
}
