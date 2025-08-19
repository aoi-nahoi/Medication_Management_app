import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { Provider } from 'react-redux';
import { store } from './store';
import { auth } from './firebase/config';
import { onAuthStateChanged } from 'firebase/auth';
import { useAppDispatch, useAppSelector } from './store/hooks';
import { setUser } from './store/slices/authSlice';

// コンポーネント
import Login from './components/auth/Login';
import Register from './components/auth/Register';
import Dashboard from './components/dashboard/Dashboard';
import MedicationForm from './components/medication/MedicationForm';
import MedicationList from './components/medication/MedicationList';
import ScheduleForm from './components/schedule/ScheduleForm';
import ScheduleList from './components/schedule/ScheduleList';
import RecordCalendar from './components/record/RecordCalendar';
import Layout from './components/layout/Layout';
import ProtectedRoute from './components/auth/ProtectedRoute';

// テーマ設定
const theme = createTheme({
  palette: {
    primary: {
      main: '#1976d2',
    },
    secondary: {
      main: '#dc004e',
    },
    background: {
      default: '#f5f5f5',
    },
  },
  typography: {
    fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
    h4: {
      fontWeight: 600,
    },
    h5: {
      fontWeight: 600,
    },
  },
});

// 認証状態を監視するコンポーネント
const AuthListener: React.FC = () => {
  const dispatch = useAppDispatch();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      dispatch(setUser(user));
    });

    return () => unsubscribe();
  }, [dispatch]);

  return null;
};

// メインアプリケーション
const AppContent: React.FC = () => {
  const { user } = useAppSelector((state) => state.auth);

  return (
    <Router>
      <AuthListener />
      <Routes>
        {/* 認証が必要なルート */}
        <Route path="/login" element={user ? <Navigate to="/" /> : <Login />} />
        <Route path="/register" element={<Register />} />
        
        {/* 保護されたルート */}
        <Route path="/" element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }>
          <Route index element={<Dashboard />} />
          <Route path="medications" element={<MedicationList />} />
          <Route path="medications/new" element={<MedicationForm />} />
          <Route path="medications/:id/edit" element={<MedicationForm />} />
          <Route path="schedules" element={<ScheduleList />} />
          <Route path="schedules/new" element={<ScheduleForm />} />
          <Route path="schedules/:id/edit" element={<ScheduleForm />} />
          <Route path="records" element={<RecordCalendar />} />
        </Route>
      </Routes>
    </Router>
  );
};

// アプリケーションのエントリーポイント
const App: React.FC = () => {
  return (
    <Provider store={store}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <AppContent />
      </ThemeProvider>
    </Provider>
  );
};

export default App;
