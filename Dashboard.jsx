import React, { useState, useEffect } from 'react';
import { Users, AlertTriangle, Activity, MapPin } from 'lucide-react';
import { dashboardAPI, alertsAPI } from '../utils/api';
import { getCurrentUser } from '../utils/auth';
import AlertCard from '../components/AlertCard';

const Dashboard = () => {
  const [overview, setOverview] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  const user = getCurrentUser();

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [overviewRes, alertsRes] = await Promise.all([
        dashboardAPI.getOverview(),
        alertsAPI.getAlerts(null, true)
      ]);

      setOverview(overviewRes.data);
      setAlerts(alertsRes.data.alerts || []);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAcknowledgeAlert = async (alertId) => {
    try {
      await alertsAPI.acknowledgeAlert(alertId);
      setAlerts(alerts.filter(alert => alert.id !== alertId));
    } catch (error) {
      console.error('Failed to acknowledge alert:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading dashboard...</div>
      </div>
    );
  }

  const isOfficer = user?.role === 'health_officer' || user?.role === 'admin';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <div className="text-sm text-gray-600">
          Welcome back, {user?.full_name}
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {isOfficer ? (
          <>
            <div className="card text-center">
              <Users className="mx-auto text-blue-600 mb-3" size={32} />
              <h3 className="text-2xl font-bold text-gray-900 mb-1">
                {overview?.total_villages || 0}
              </h3>
              <p className="text-gray-600">Total Villages</p>
            </div>

            <div className="card text-center">
              <Activity className="mx-auto text-green-600 mb-3" size={32} />
              <h3 className="text-2xl font-bold text-gray-900 mb-1">
                {overview?.reports_today || 0}
              </h3>
              <p className="text-gray-600">Reports Today</p>
            </div>

            <div className="card text-center">
              <AlertTriangle className="mx-auto text-orange-600 mb-3" size={32} />
              <h3 className="text-2xl font-bold text-gray-900 mb-1">
                {overview?.active_alerts || 0}
              </h3>
              <p className="text-gray-600">Active Alerts</p>
            </div>

            <div className="card text-center">
              <MapPin className="mx-auto text-red-600 mb-3" size={32} />
              <h3 className="text-2xl font-bold text-gray-900 mb-1">
                {overview?.high_risk_villages || 0}
              </h3>
              <p className="text-gray-600">High Risk Villages</p>
            </div>
          </>
        ) : (
          <div className="card col-span-2">
            <h3 className="text-xl font-semibold mb-4">Village Overview</h3>
            {overview?.village && (
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Village:</span>
                  <span className="font-semibold">{overview.village.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Block:</span>
                  <span>{overview.village.block}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Risk Score:</span>
                  <span className={`font-semibold ${
                    overview.village.risk_score > 70 ? 'risk-high' : 
                    overview.village.risk_score > 50 ? 'risk-medium' : 'risk-low'
                  }`}>
                    {overview.village.risk_score || 0}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Reports Today:</span>
                  <span>{overview.reports_today || 0}</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Active Alerts */}
      <div className="card">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <AlertTriangle className="text-orange-500" size={24} />
          Active Alerts
        </h2>
        
        {alerts.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            No active alerts at the moment
          </div>
        ) : (
          <div className="space-y-4">
            {alerts.map(alert => (
              <AlertCard
                key={alert.id}
                alert={alert}
                onAcknowledge={handleAcknowledgeAlert}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;