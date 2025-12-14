import React, { useState, useEffect } from 'react';
import { Plus, User, CheckCircle } from 'lucide-react';
import { reportsAPI, dashboardAPI } from '../utils/api';
import { getCurrentUser } from '../utils/auth';

const SymptomReport = () => {
  const [formData, setFormData] = useState({
    village_id: '',
    diarrhea_cases: 0,
    vomiting_cases: 0,
    fever_cases: 0,
    jaundice_cases: 0,
    other_cases: 0,
    location: '',
    notes: ''
  });
  const [villages, setVillages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const user = getCurrentUser();

  useEffect(() => {
    loadVillages();
    // Pre-fill village if user has one assigned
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
      await reportsAPI.submitSymptoms({
        ...formData,
        diarrhea_cases: parseInt(formData.diarrhea_cases),
        vomiting_cases: parseInt(formData.vomiting_cases),
        fever_cases: parseInt(formData.fever_cases),
        jaundice_cases: parseInt(formData.jaundice_cases),
        other_cases: parseInt(formData.other_cases)
      });

      setSubmitted(true);
      setFormData({
        village_id: user?.village_id?.toString() || '',
        diarrhea_cases: 0,
        vomiting_cases: 0,
        fever_cases: 0,
        jaundice_cases: 0,
        other_cases: 0,
        location: '',
        notes: ''
      });

      setTimeout(() => setSubmitted(false), 3000);
    } catch (error) {
      console.error('Failed to submit symptoms:', error);
      alert('Failed to submit symptom report: ' + (error.response?.data?.error || 'Unknown error'));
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

  const totalCases = Object.values(formData)
    .filter((_, idx) => idx > 0 && idx < 6) // Only count case fields
    .reduce((sum, val) => sum + parseInt(val || 0), 0);

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <User className="text-blue-600" size={32} />
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Report Symptoms</h1>
          <p className="text-gray-600">Enter symptom cases observed in your village</p>
        </div>
      </div>

      {submitted && (
        <div className="alert alert-success mb-6 flex items-center gap-2">
          <CheckCircle size={20} />
          Symptom report submitted successfully!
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
            <label className="form-label">Location Area</label>
            <input
              type="text"
              name="location"
              value={formData.location}
              onChange={handleChange}
              className="form-control"
              placeholder="e.g., Main market, School area"
            />
          </div>
        </div>

        <div className="border-t border-gray-200 pt-6 mt-6">
          <h3 className="text-lg font-semibold mb-4">Symptom Cases</h3>
          
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div className="form-group">
              <label className="form-label">Diarrhea</label>
              <input
                type="number"
                name="diarrhea_cases"
                value={formData.diarrhea_cases}
                onChange={handleChange}
                className="form-control"
                min="0"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Vomiting</label>
              <input
                type="number"
                name="vomiting_cases"
                value={formData.vomiting_cases}
                onChange={handleChange}
                className="form-control"
                min="0"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Fever</label>
              <input
                type="number"
                name="fever_cases"
                value={formData.fever_cases}
                onChange={handleChange}
                className="form-control"
                min="0"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Jaundice</label>
              <input
                type="number"
                name="jaundice_cases"
                value={formData.jaundice_cases}
                onChange={handleChange}
                className="form-control"
                min="0"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Other</label>
              <input
                type="number"
                name="other_cases"
                value={formData.other_cases}
                onChange={handleChange}
                className="form-control"
                min="0"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Total Cases</label>
              <input
                type="number"
                value={totalCases}
                className="form-control bg-gray-50"
                readOnly
              />
            </div>
          </div>
        </div>

        <div className="form-group mt-6">
          <label className="form-label">Additional Notes</label>
          <textarea
            name="notes"
            value={formData.notes}
            onChange={handleChange}
            className="form-control"
            rows="3"
            placeholder="Any additional observations or details..."
          />
        </div>

        <button
          type="submit"
          disabled={loading || !formData.village_id}
          className="w-full btn btn-primary mt-6 flex items-center justify-center gap-2"
        >
          <Plus size={20} />
          {loading ? 'Submitting...' : 'Submit Symptom Report'}
        </button>
      </form>
    </div>
  );
};

export default SymptomReport;