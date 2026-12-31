import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext.jsx';
import AppShell from './components/AppShell.jsx';
import { Toasts } from './components/ui.jsx';
import { motion } from 'framer-motion';
import Landing from './pages/Landing.jsx';
import { Login, Signup } from './pages/Auth.jsx';

function AuthRoutes() {
  const location = useLocation();
  return (
    <motion.div
      key={location.pathname}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25 }}
      style={{ position: 'absolute', inset: 0 }}
    >
      <Routes location={location}>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="*" element={<Landing />} />
      </Routes>
    </motion.div>
  );
}

function Gate() {
  const { user } = useApp();
  return user ? <AppShell /> : <AuthRoutes />;
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Gate />
        <Toasts />
      </BrowserRouter>
    </AppProvider>
  );
}
