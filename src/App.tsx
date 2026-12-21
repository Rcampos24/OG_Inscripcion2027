import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import Login from './pages/Login';
import Layout, { type TabKey } from './components/Layout';
import Attendance from './pages/Attendance';
import Registration from './pages/Registration';
import Reports from './pages/Reports';
import Settings from './pages/Settings';

function Shell() {
  const { user, loading } = useAuth();
  const [tab, setTab] = useState<TabKey>('attendance');

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="h-8 w-8 rounded-full border-2 border-slate-300 border-t-emerald-500 animate-spin" />
      </div>
    );
  }

  if (!user) return <Login />;

  // Professors can't access settings — redirect
  const effectiveTab = tab === 'settings' && user.role !== 'admin' ? 'attendance' : tab;

  return (
    <DataProvider>
      <Layout active={effectiveTab} onNavigate={setTab}>
        {effectiveTab === 'attendance' && <Attendance />}
        {effectiveTab === 'registration' && <Registration />}
        {effectiveTab === 'reports' && <Reports />}
        {effectiveTab === 'settings' && user.role === 'admin' && <Settings />}
      </Layout>
    </DataProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  );
}
