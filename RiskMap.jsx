import React, { useState, useEffect } from 'react';
import { MapPin, AlertTriangle, RefreshCw } from 'lucide-react';
import { dashboardAPI } from '../utils/api';

const RiskMap = () => {
  const [riskData, setRiskData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    loadRiskMap();
  }, []);

  const loadRiskMap = async () => {
    try {
      const response = await dashboardAPI.getRiskMap();
      setRiskData(response.data.risk_map || []);
    } catch (error) {
      console.error('Failed to load risk map:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateRisks = async () => {
    setUpdating(true);
    try {
      await dashboardAPI.updateRisks();
      await loadRiskMap(); // Reload data
    } catch (error) {
      console.error('Failed to update risks:', error);
    } finally {
      setUpdating(false);
    }
  };

  const getRiskBadge = (riskLevel) => {
    const classes = {
      low: 'badge-low',
      medium: 'badge-medium',
      high: 'badge-high',
      critical: 'badge-critical'
    };
    
    const labels = {
      low: 'Low Risk',
      medium: 'Medium Risk',
      high: 'High Risk',
      critical: 'Critical'
    };

    return <span className={`badge ${classes[riskLevel]}`}>{labels[riskLevel]}</span>;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading risk map...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <MapPin className="text-blue-600" size={32} />
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Risk Map</h1>
            <p className="text-gray-600">Monitor village health risks across the region</p>
          </div>
        </div>
        
        <button
          onClick={handleUpdateRisks}
          disabled={updating}
          className="btn btn-primary flex items-center gap-2"
        >
          <RefreshCw size={20} className={updating ? 'animate-spin' : ''} />
          {updating ? 'Updating...' : 'Update Risks'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {riskData.map((village) => (
          <div key={village.id} className="card">
            <div className="flex items-start justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                {village.name}
              </h3>
              {getRiskBadge(village.risk_level)}
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Block:</span>
                <span className="font-medium">{village.block}</span>
              </div>
              
              <div className="flex justify-between">
                <span className="text-gray-600">District:</span>
                <span>{village.district}</span>
              </div>
              
              <div className="flex justify-between">
                <span className="text-gray-600">Population:</span>
                <span>{village.population}</span>
              </div>
              
              <div className="flex justify-between">
                <span className="text-gray-600">Risk Score:</span>
                <span className={`font-semibold ${
                  village.risk_level === 'critical' ? 'risk-critical' :
                  village.risk_level === 'high' ? 'risk-high' :
                  village.risk_level === 'medium' ? 'risk-medium' : 'risk-low'
                }`}>
                  {village.risk_score}
                </span>
              </div>

              {village.latitude && village.longitude && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Coordinates:</span>
                  <span className="text-xs">
                    {village.latitude.toFixed(4)}, {village.longitude.toFixed(4)}
                  </span>
                </div>
              )}
            </div>

            {village.risk_level === 'critical' && (
              <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                <div className="flex items-center gap-2 text-red-800">
                  <AlertTriangle size={16} />
                  <span className="text-sm font-semibold">Immediate Action Required</span>
                </div>
              </div>
            )}

            {village.risk_level === 'high' && (
              <div className="mt-4 p-3 bg-orange-50 border border-orange-200 rounded-lg">
                <div className="flex items-center gap-2 text-orange-800">
                  <AlertTriangle size={16} />
                  <span className="text-sm font-semibold">High Priority</span>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {riskData.length === 0 && (
        <div className="card text-center py-12">
          <MapPin className="mx-auto text-gray-400 mb-4" size={48} />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            No Village Data
          </h3>
          <p className="text-gray-600">
            No village risk data available. Click "Update Risks" to generate risk assessments.
          </p>
        </div>
      )}
    </div>
  );
};

export default RiskMap;