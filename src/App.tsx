import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./hooks/useAuth";
import LandingPage from "./pages/Landing";
import AuthPage from "./pages/Auth";
import HomePage from "./pages/Home";
import SessionPage from "./pages/Session";
import LibraryPage from "./pages/Library";
import StatsPage from "./pages/Stats";
import JournalPage from "./pages/Journal";
import MapPage from "./pages/MapPage";
import CommunityPage from "./pages/Community";
import SettingsPage from "./pages/Settings";
import AdminPage from "./pages/Admin";
import VideoRoomPage from "./pages/VideoRoom";

function Protected({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-full items-center justify-center">
        <div className="breath-orb h-16 w-16" aria-label="Loading" />
      </div>
    );
  }
  if (!user) return <Navigate to="/auth" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/home" element={<Protected><HomePage /></Protected>} />
          <Route path="/session" element={<Protected><SessionPage /></Protected>} />
          <Route path="/library" element={<Protected><LibraryPage /></Protected>} />
          <Route path="/stats" element={<Protected><StatsPage /></Protected>} />
          <Route path="/journal" element={<Protected><JournalPage /></Protected>} />
          <Route path="/map" element={<Protected><MapPage /></Protected>} />
          <Route path="/community" element={<Protected><CommunityPage /></Protected>} />
          <Route path="/settings" element={<Protected><SettingsPage /></Protected>} />
          <Route path="/admin" element={<Protected><AdminPage /></Protected>} />
          <Route path="/video/:roomId?" element={<Protected><VideoRoomPage /></Protected>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
