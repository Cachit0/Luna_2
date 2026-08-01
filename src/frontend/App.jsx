import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { ROLE_LABELS } from '../shared/schemas.js';
import { useSession } from './api/hooks.js';
import { UserSwitcher } from './components/UserSwitcher.jsx';
import { FiltersProvider } from './context/FiltersContext.jsx';
import { CalendarView } from './views/CalendarView.jsx';
import { DetailView } from './views/DetailView.jsx';
import { ListView } from './views/ListView.jsx';

function TopBar() {
  const { data } = useSession();

  return (
    <header className="topbar">
      <div className="topbar__inner">
        <span className="topbar__brand">Launches</span>

        <nav className="topbar__nav">
          <NavLink to="/launches" className="navlink">List</NavLink>
          <NavLink to="/calendar" className="navlink">Calendar</NavLink>
        </nav>

        <span className="topbar__spacer" />

        {data?.actor && (
          <span className="small muted nowrap">{ROLE_LABELS[data.actor.role]}</span>
        )}
        <UserSwitcher />
      </div>
    </header>
  );
}

export function App() {
  return (
    // FiltersProvider lives inside the Router because its state IS the URL.
    <FiltersProvider>
      <div className="app">
        <TopBar />
        <Routes>
          <Route path="/" element={<Navigate to="/launches" replace />} />
          <Route path="/launches" element={<ListView />} />
          <Route path="/launches/:id" element={<DetailView />} />
          <Route path="/calendar" element={<CalendarView />} />
          <Route path="*" element={<Navigate to="/launches" replace />} />
        </Routes>
      </div>
    </FiltersProvider>
  );
}
