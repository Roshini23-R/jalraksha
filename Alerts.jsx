import React, { useState, useEffect } from 'react';
import { Bell, Filter, CheckCircle } from 'lucide-react';
import { alertsAPI, dashboardAPI } from '../utils/api';
import AlertCard from '../components/AlertCard';
import { getCurrentUser } from '../utils/auth';

const Alerts = () => {
  const [alerts, setAlerts] = useState([]);
  const [villages, setVillages] = useState([]);
  const [filters, setFilters] = useState({
    village_id: '',
    show_inactive: false
  });
  const [loading, setLoading] = useState(true);

  const user = getCurrentUser();

  useEffect(() => {
    loadAlerts();
    loadVillages();
  }, [filters]);

  const loadAlerts = async () => {
    try {
      const villageId = filters.village_id || (user?.role === 'asha_worker' ? user.village_id : null);
      const response = await alertsAPI.getAlerts(villageId, !filters.show_inactive);
      setAlerts(response.data.alerts || []);
    } catch (error) {
      console.error('Failed to load alerts:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadVillages = async () => {
    try {
      const response = await dashboardAPI.getVillages();
      setVillages(response.data.villages || []);
    } catch (error) {
      console.error('Failed to load villages:', error);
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

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const activeAlerts = alerts.filter(alert => alert.is_active);
  const inactiveAlerts = alerts.filter(alert => !alert.is_active);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Bell className="text-blue-600" size={32} />
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Alerts</h1>
            <p className="text-gray-600">Monitor and manage health alerts</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          {(user?.role === 'health_officer' || user?.role === 'admin') && (
            <select
              value={filters.village_id}
              onChange={(e) => handleFilterChange('village_id', e.target.value)}
              className="form-control w-48"
            >
              <option value="">All Villages</option>
              {villages.map(village => (
                <option key={village.id} value={village.id}>
                  {village.name}
                </option>
              ))}
            </select>
          )}
          
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={filters.show_inactive}
              onChange={(e) => handleFilterChange('show_inactive', e.target.checked)}
              className="rounded border-gray-300"
            />
            <span className="text-sm text-gray-600">Show Inactive</span>
          </label>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card text-center">
          <div className="text-2xl font-bold text-gray-900 mb-1">
            {alerts.length}
          </div>
          <p className="text-gray-600">Total Alerts</p>
        </div>
        
        <div className="card text-center">
          <div className="text-2xl font-bold text-orange-600 mb-1">
            {activeAlerts.length}
          </div>
          <p className="text-gray-600">Active Alerts</p>
        </div>
        
        <div className="card text-center">
          <div className="text-2xl font-bold text-green-600 mb-1">
            {inactiveAlerts.length}
          </div>
          <p className="text-gray-600">Resolved Alerts</p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-32">
          <div className="text-lg">Loading alerts...</div>
        </div>
      ) : (
        <>
          {/* Active Alerts */}
          {activeAlerts.length > 0 && (
            <div className="card">
              <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <Bell className="text-orange-500" size={24} />
                Active Alerts ({activeAlerts.length})
              </h2>
              <div className="space-y-4">
                {activeAlerts.map(alert => (
                  <AlertCard
                    key={alert.id}
                    alert={alert}
                    onAcknowledge={handleAcknowledgeAlert}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Inactive Alerts */}
          {filters.show_inactive && inactiveAlerts.length > 0 && (
            <div className="card">
              <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <CheckCircle className="text-green-500" size={24} />
                Resolved Alerts ({inactiveAlerts.length})
              </h2>
              <div className="space-y-4">
                {inactiveAlerts.map(alert => (
                  <div key={alert.id} className="alert alert-success">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3">
                        <CheckCircle className="text-green-500" size={24} />
                        <div>
                          <h4 className="font-semibold mb-1 text-green-800">
                            {alert.title} (Resolved)
                          </h4>
                          <p className="text-sm mb-2 text-green-700">{alert.message}</p>
                          <div className="flex items-center gap-4 text-xs text-green-600">
                            <span>Resolved by: {alert.acknowledged_by}</span>
                            <span>Resolved at: {new Date(alert.acknowledged_at).toLocaleString()}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {alerts.length === 0 && (
            <div className="card text-center py-12">
              <Bell className="mx-auto text-gray-400 mb-4" size={48} />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                No Alerts Found
              </h3>
              <p className="text-gray-600">
                {filters.show_inactive 
                  ? 'No alerts match your current filters.'
                  : 'No active alerts at the moment.'
                }
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Alerts;