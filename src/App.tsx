import React, { useState } from 'react';
import { useAuth } from './context/AuthContext';
import { Sidebar, TabType } from './components/Sidebar';
import { Navbar } from './components/Navbar';
import { MobileNav } from './components/MobileNav';
import { LandingPage } from './components/LandingPage';
import { Dashboard } from './components/Dashboard';
import { InfluencerStudio } from './components/InfluencerStudio';
import { ExploreView } from './components/ExploreView';
import { HistoryView } from './components/HistoryView';
import { ProjectsView } from './components/ProjectsView';
import { FavoritesView } from './components/FavoritesView';
import { SettingsView } from './components/SettingsView';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthModal } from './components/AuthModal';
import { ToastContainer, ToastMessage } from './components/Toast';

export default function App() {
  const { user, loading } = useAuth();
  const [currentTab, setCurrentTab] = useState<TabType>('dashboard');
  const [isLandingMode, setIsLandingMode] = useState(false);

  // Modals
  const [authOpen, setAuthOpen] = useState(false);

  // Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = (type: 'success' | 'error' | 'info', message: string, title?: string) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const newToast: ToastMessage = { id, type, message, title };
    setToasts(prev => [...prev.slice(-4), newToast]);

    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4500);
  };

  const handleDismissToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#08090C] flex flex-col items-center justify-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-600 to-cyan-400 p-[1.5px] animate-pulse">
          <div className="w-full h-full bg-[#08090C] rounded-[14px] flex items-center justify-center font-display font-extrabold text-transparent bg-clip-text bg-gradient-to-tr from-purple-400 to-cyan-300 text-2xl">
            K
          </div>
        </div>
        <div className="text-xs font-semibold tracking-wider text-gray-400 uppercase">
          Initializing KANTHI AI Studio...
        </div>
      </div>
    );
  }

  // If user requests landing page or is guest wanting marketing view
  if (isLandingMode && !user) {
    return (
      <>
        <LandingPage
          onStartCreating={() => {
            setIsLandingMode(false);
            setCurrentTab('influencer');
          }}
          onExplore={() => {
            setIsLandingMode(false);
            setCurrentTab('explore');
          }}
        />
        <AuthModal
          isOpen={authOpen}
          onClose={() => setAuthOpen(false)}
          notify={notify}
        />
        <ToastContainer toasts={toasts} onDismiss={handleDismissToast} />
      </>
    );
  }

  return (
    <div className="flex h-screen bg-[#08090C] text-gray-100 overflow-hidden font-sans">
      {/* Desktop Sidebar Navigation */}
      <Sidebar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
      />

      {/* Main App Container */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden min-w-0">
        <Navbar
          currentTab={currentTab}
          onSelectTab={setCurrentTab}
          onOpenAuth={() => setAuthOpen(true)}
        />

        {/* Scrollable Main Content Canvas */}
        <main className="flex-1 overflow-y-auto pb-20 md:pb-8">
          {currentTab === 'dashboard' && (
            <Dashboard
              onSelectTab={setCurrentTab}
            />
          )}

          {currentTab === 'influencer' && (
            <InfluencerStudio
              notify={notify}
              onViewEpisodes={() => setCurrentTab('history')}
            />
          )}

          {currentTab === 'explore' && (
            <ExploreView
              notify={notify}
            />
          )}

          {currentTab === 'history' && (
            <HistoryView
              notify={notify}
            />
          )}

          {currentTab === 'projects' && (
            <ProjectsView notify={notify} />
          )}

          {currentTab === 'favorites' && (
            <FavoritesView notify={notify} />
          )}

          {currentTab === 'settings' && (
            <SettingsView
              notify={notify}
            />
          )}

          {currentTab === 'admin' && (
            <AdminDashboard notify={notify} />
          )}
        </main>

        {/* Mobile Fixed Bottom Navigation */}
        <MobileNav currentTab={currentTab} onSelectTab={setCurrentTab} />
      </div>

      {/* Auth Modal */}
      <AuthModal
        isOpen={authOpen}
        onClose={() => setAuthOpen(false)}
        notify={notify}
      />

      {/* Global Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={handleDismissToast} />
    </div>
  );
}
