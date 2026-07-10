import logo from './logo.svg';
import { useEffect } from 'react';
import './App.css';
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from './Context/AuthContext';
import ButtonComponent from './ButtonComponent/ButtonComponent';
import HomeComponent from './HomeComponent/HomeComponent';

import NavBarComponent from './NavBarComponent/NavBarComponent';
import LoginComponent from './LoginComponent/LoginComponent';
import SearchComponent from './SearchComponent/SearchComponent';






function RequireAuth({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to={`/login`} replace />;
}



function AppContent() {

  const { user } = useAuth();

  return (
    <Router>
      <Routes>
        {/* Public Route: Do NOT show NavBarComponent on "/" */}
        <Route path="/" element={<LoginComponent />} />
        <Route path="/seatsearch" element={<SearchComponent/>} />
      


        <Route
          path="/*"
          element={
            <>
              {user && <NavBarComponent />}
              <Routes>
                {/* Public Route */}
                <Route path="/login" element={<LoginComponent />} />
                <Route path="/home" element={<HomeComponent />} />

                {/* 🔒 Protected Routes */}
                {/* <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
                <Route path="/addguest" element={<RequireAuth><AddGuestForm /></RequireAuth>} /> */}
                {/* <Route path="/qrcode" element={<RequireAuth><QrComponent /></RequireAuth>} /> */}

                

                

              </Routes>
            </>
          }
        />
      </Routes>
      {/* <FooterComponent /> */}
    </Router>
  );
}

function App() {
  return (
    <AuthProvider> {/* ✅ Provides authentication context */}
      <AppContent />
    </AuthProvider>
  );
}

export default App;
