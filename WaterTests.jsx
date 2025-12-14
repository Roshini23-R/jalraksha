import React, { useState, useEffect } from 'react';
import { Droplets, CheckCircle, TestTube } from 'lucide-react';
import { waterAPI, dashboardAPI } from '../utils/api';
import { getCurrentUser } from '../utils/auth';

const WaterTests = () => {
  const [formData, setFormData] = useState({
    village_id: '',
    water_source: 'well',
    test_type: 'h2s',
    result: 'negative',
    location_lat: '',
    location_lng: '',
    notes: ''
  });
  const [villages, setVillages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const user = getCurrentUser();

  useEffect(() => {
    loadVillages();
    if (user?.village_id) {
      setFormData(prev => ({ ...prev, village_id: user.village_id.toString() }));
    }
  }, [user]);

  const loadVillages = async () => {
    try {
      const response = await dashboardAPI.getVillages();
      setVillages(response.data.villages || []);
    } catch (error) {
      console.error('Failed to load villages:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await waterAPI.submitTest(formData);
      setSubmitted(true);
      setFormData({
        village_id: user?.village_id?.toString() || '',
        water_source: 'well',
        test_type: 'h2s',
        result: 'negative',
        location_lat: '',
        location_lng: '',
        notes: ''
      });

      setTimeout(() => setSubmitted(false), 3000);
    } catch (error) {
      console.error('Failed to submit water test:', error);
      alert('Failed to submit water test: ' + (error.response?.data?.error || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Droplets className="text-blue-600" size={32} />
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Water Quality Tests</h1>
          <p className="text-gray-600">Submit water test results from village sources</p>
        </div>
      </div>

      {submitted && (
        <div className="alert alert-success mb-6 flex items-center gap-2">
          <CheckCircle size={20} />
          Water test submitted successfully!
        </div>
      )}

      <form onSubmit={handleSubmit} className="card p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="form-group">
            <label className="form-label">Village *</label>
            <select
              name="village_id"
              value={formData.village_id}
              onChange={handleChange}
              className="form-control"
              required
            >
              <option value="">Select Village</option>
              {villages.map(village => (
                <option key={village.id} value={village.id}>
                  {village.name} ({village.block})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Water Source *</label>
            <select
              name="water_source"
              value={formData.water_source}
              onChange={handleChange}
              className="form-control"
              required
            >
              <option value="well">Well</option>
              <option value="handpump">Handpump</option>
              <option value="river">River</option>
              <option value="pond">Pond</option>
              <option value="tap">Tap Water</option>
              <option value="spring">Spring</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Test Type *</label>
            <select
              name="test_type"
              value={formData.test_type}
              onChange={handleChange}
              className="form-control"
              required
            >
              <option value="h2s">H2S Test</option>
              <option value="turbidity">Turbidity</option>
              <option value="ph">pH Level</option>
              <option value="chlorine">Chlorine</option>
              <option value="bacterial">Bacterial Test</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Test Result *</label>
            <select
              name="result"
              value={formData.result}
              onChange={handleChange}
              className="form-control"
              required
            >
              <option value="negative">Negative / Safe</option>
              <option value="positive">Positive / Contaminated</option>
              <option value="high">High</option>
              <option value="low">Low</option>
              <option value="normal">Normal</option>
              <option value="contaminated">Contaminated</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
          <div className="form-group">
            <label className="form-label">Latitude (Optional)</label>
            <input
              type="number"
              step="any"
              name="location_lat"
              value={formData.location_lat}
              onChange={handleChange}
              className="form-control"
              placeholder="e.g., 27.8400"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Longitude (Optional)</label>
            <input
              type="number"
              step="any"
              name="location_lng"
              value={formData.location_lng}
              onChange={handleChange}
              className="form-control"
              placeholder="e.g., 95.3800"
            />
          </div>
        </div>

        <div className="form-group mt-4">
          <label className="form-label">Test Notes</label>
          <textarea
            name="notes"
            value={formData.notes}
            onChange={handleChange}
            className="form-control"
            rows="3"
            placeholder="Additional observations about the water test..."
          />
        </div>

        <button
          type="submit"
          disabled={loading || !formData.village_id}
          className="w-full btn btn-primary mt-6 flex items-center justify-center gap-2"
        >
          <TestTube size={20} />
          {loading ? 'Submitting...' : 'Submit Water Test'}
        </button>
      </form>

      <div className="card mt-6 p-4 bg-blue-50">
        <h3 className="font-semibold text-blue-800 mb-2">Testing Guidelines</h3>
        <ul className="text-sm text-blue-700 space-y-1">
          <li>• Use H2S test strips for bacterial contamination detection</li>
          <li>• Test turbidity after heavy rainfall</li>
          <li>• Mark as "Positive" if water sample turns black in H2S test</li>
          <li>• Report immediately if contamination is detected</li>
        </ul>
      </div>
    </div>
  );
};

export default WaterTests;