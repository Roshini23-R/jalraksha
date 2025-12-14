import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { isAuthenticated } from './utils/auth';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import SymptomReport from './pages/SymptomReport';
import WaterTests from './pages/WaterTests';
import RiskMap from './pages/RiskMap';
import Alerts from './pages/Alerts';

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');

  const ProtectedRoute = ({ children }) => {
    if (!isAuthenticated()) {
      return <Navigate to="/login" />;
    }
    return children;
  };

  const PublicRoute = ({ children }) => {
    if (isAuthenticated()) {
      return <Navigate to="/" />;
    }
    return children;
  };

  return (
    <Router>
      <div className="App">
        <Routes>
          <Route 
            path="/login" 
            element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            } 
          />
          
          <Route 
            path="/" 
            element={
              <ProtectedRoute>
                <Layout activeTab={activeTab} onTabChange={setActiveTab}>
                  <Dashboard />
                </Layout>
              </ProtectedRoute>
            } 
          />
          
          <Route 
            path="/symptoms" 
            element={
              <ProtectedRoute>
                <Layout activeTab="symptoms" onTabChange={setActiveTab}>
                  <SymptomReport />
                </Layout>
              </ProtectedRoute>
            } 
          />
          
          <Route 
            path="/water" 
            element={
              <ProtectedRoute>
                <Layout activeTab="water" onTabChange={setActiveTab}>
                  <WaterTests />
                </Layout>
              </ProtectedRoute>
            } 
          />
          
          <Route 
            path="/map" 
            element={
              <ProtectedRoute>
                <Layout activeTab="map" onTabChange={setActiveTab}>
                  <RiskMap />
                </Layout>
              </ProtectedRoute>
            } 
          />
          
          <Route 
            path="/alerts" 
            element={
              <ProtectedRoute>
                <Layout activeTab="alerts" onTabChange={setActiveTab}>
                  <Alerts />
                </Layout>
              </ProtectedRoute>
            } 
          />
        </Routes>
      </div>
    </Router>
  );
}

export default App;