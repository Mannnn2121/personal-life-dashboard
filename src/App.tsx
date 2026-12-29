import React, { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { Bell, CalendarDays, Dumbbell, Home, Search, User } from 'lucide-react';
import type { NavTab } from './types';
import { AppProvider, useApp } from './context/AppContext';
import { HomePage } from './pages/HomePage';
import { AgendaPage } from './pages/AgendaPage';
import { GymPage } from './pages/GymPage';
import { ProfilePage } from './pages/ProfilePage';
import { StudyPage } from './pages/StudyPage';
import { FinancePage } from './pages/FinancePage';
import { HealthPage } from './pages/HealthPage';
import { FilesPage } from './pages/FilesPage';
import { ProductivityPage } from './pages/ProductivityPage';
import { ToolsPage } from './pages/ToolsPage';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { NotificationDrawer } from './components/NotificationDrawer';
import { OnboardingView } from './components/OnboardingView';
import { CourseAlarmBanner } from './components/CourseAlarmBanner';
import { ToastContainer } from './components/ui/Toast';

const PRIMARY_NAV: { id: NavTab; label: string; icon: React.ReactNode }[] = [
  { id: 'beranda', label: 'Beranda', icon: <Home className="w-5 h-5" /> },
  { id: 'agenda', label: 'Agenda', icon: <CalendarDays className="w-5 h-5" /> },
  { id: 'gym', label: 'Gym', icon: <Dumbbell className="w-5 h-5" /> },
  { id: 'profil', label: 'Profil', icon: <User className="w-5 h-5" /> },
];

function DashboardShell() {
  const { state, loaded, view, setView, unreadCount, notify } = useApp();
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const lastBackPressRef = useRef(0);

  // Android hardware back button handling
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const listenerPromise = CapacitorApp.addListener('backButton', () => {
      if (searchOpen) {
        setSearchOpen(false);
        return;
      }
      if (notifOpen) {
        setNotifOpen(false);
        return;
      }
      if (view !== 'beranda') {
        setView('beranda');
        return;
      }
      const now = Date.now();
      if (now - lastBackPressRef.current < 2000) {
        CapacitorApp.exitApp();
      } else {
        lastBackPressRef.current = now;
        notify('Tekan kembali sekali lagi untuk keluar', 'calm');
      }
    });
    return () => {
      listenerPromise.then((handle) => handle.remove()).catch(() => {});
    };
  }, [searchOpen, notifOpen, view, setView, notify]);

  // Global keyboard shortcut Ctrl+K for search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Scroll to top smoothly on view change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [view]);

  const activeNavTab: NavTab =
    view === 'agenda' || view === 'gym' || view === 'profil' ? view : 'beranda';

  const renderPage = () => {
    switch (view) {
      case 'beranda':
        return <HomePage />;
      case 'agenda':
        return <AgendaPage />;
      case 'gym':
        return <GymPage />;
      case 'profil':
        return <ProfilePage />;
      case 'study':
        return <StudyPage />;
      case 'finance':
        return <FinancePage />;
      case 'health':
        return <HealthPage />;
      case 'files':
        return <FilesPage />;
      case 'productivity':
        return <ProductivityPage />;
      case 'tools':
        return <ToolsPage />;
    }
  };

  if (!loaded) {
    return (
      <div className="min-h-screen bg-[#F7F6F1] flex flex-col items-center justify-center gap-3 text-[#285B59]">
        <div className="w-12 h-12 rounded-2xl bg-[#EAF2EE] border border-[#CFE0D5] flex items-center justify-center animate-pulse">
          <Home className="w-6 h-6" />
        </div>
        <p className="text-sm font-medium text-[#55666C]">Menyiapkan ruang tenangmu...</p>
      </div>
    );
  }

  if (!state.profile.onboardingCompleted) {
    return (
      <>
        <OnboardingView />
        <ToastContainer />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F6F1] text-[#24343A] flex">
      {/* Desktop Left Navigation Rail (exact 4 primary destinations per PDF Page 2) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-[#FAF9F5] border-r border-[#E4E1D6] p-5 z-30 no-print">
        <button
          type="button"
          onClick={() => setView('beranda')}
          className="flex items-center gap-3 text-left px-2 py-1 cursor-pointer mb-8"
        >
          <img src="/icon.svg" alt="" className="w-9 h-9 rounded-xl" />
          <div>
            <div className="text-sm font-bold text-[#285B59] leading-tight">Personal Life</div>
            <div className="text-xs text-[#55666C]">Dashboard Tenang</div>
          </div>
        </button>

        <nav className="space-y-1.5 flex-1" aria-label="Navigasi utama">
          {PRIMARY_NAV.map((item) => {
            const isActive = activeNavTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`w-full flex items-center gap-3 min-h-[48px] px-4 rounded-2xl text-sm font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#285B59] text-white shadow-sm'
                    : 'text-[#55666C] hover:bg-[#ECE9DF] hover:text-[#24343A]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-[#E4E1D6] text-xs text-[#55666C] leading-relaxed px-2">
          Offline-first • Tersimpan lokal di perangkatmu.
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Utility Header */}
        <header className="sticky top-0 z-20 bg-[#F7F6F1]/90 backdrop-blur-md border-b border-[#E4E1D6]/80 no-print">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setView('beranda')}
              className="flex items-center gap-2.5 lg:hidden cursor-pointer"
            >
              <img src="/icon.svg" alt="" className="w-8 h-8 rounded-lg" />
              <span className="text-sm font-bold text-[#285B59]">Life Dashboard</span>
            </button>

            <div className="hidden lg:block text-xs font-medium text-[#55666C]">
              Satu ruang untuk aktivitas sehari-hari
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="min-h-[40px] px-3.5 rounded-xl bg-white border border-[#E4E1D6] hover:border-[#CFCAC0] text-[#55666C] hover:text-[#24343A] text-sm font-medium inline-flex items-center gap-2 cursor-pointer transition-colors"
                aria-label="Buka pencarian global"
              >
                <Search className="w-4 h-4 text-[#285B59]" />
                <span className="hidden sm:inline">Cari</span>
                <kbd className="hidden md:inline text-[10px] px-1.5 py-0.5 rounded bg-[#F2F0E8] text-[#55666C] border border-[#E4E1D6]">
                  Ctrl+K
                </kbd>
              </button>

              <button
                type="button"
                onClick={() => setNotifOpen(true)}
                className="relative min-h-[40px] px-3.5 rounded-xl bg-white border border-[#E4E1D6] hover:border-[#CFCAC0] text-[#55666C] hover:text-[#24343A] text-sm font-medium inline-flex items-center gap-2 cursor-pointer transition-colors"
                aria-label="Buka pusat pengingat"
              >
                <Bell className="w-4 h-4 text-[#285B59]" />
                <span className="hidden sm:inline">Pengingat</span>
                {unreadCount > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[#285B59] text-white text-[11px] font-bold">
                    {unreadCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Page Container */}
        <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-28 lg:pb-12">
          {renderPage()}
        </main>
      </div>

      {/* Mobile / Tablet Bottom Navigation (exact 4 primary destinations per PDF Page 2) */}
      <nav
        aria-label="Navigasi bawah"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FAF9F5]/95 backdrop-blur-md border-t border-[#E4E1D6] safe-bottom no-print"
      >
        <div className="grid grid-cols-4 max-w-lg mx-auto px-2 pt-1.5">
          {PRIMARY_NAV.map((item) => {
            const isActive = activeNavTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`flex flex-col items-center justify-center gap-1 min-h-[54px] rounded-2xl transition-colors cursor-pointer ${
                  isActive ? 'text-[#285B59]' : 'text-[#55666C]'
                }`}
              >
                <div
                  className={`px-3.5 py-1 rounded-full transition-colors ${
                    isActive ? 'bg-[#EAF2EE]' : 'bg-transparent'
                  }`}
                >
                  {item.icon}
                </div>
                <span className={`text-[11px] ${isActive ? 'font-bold' : 'font-medium'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
      <NotificationDrawer open={notifOpen} onClose={() => setNotifOpen(false)} />
      <CourseAlarmBanner />
      <ToastContainer />
    </div>
  );
}

export function App() {
  return (
    <AppProvider>
      <DashboardShell />
    </AppProvider>
  );
}

export default App;
