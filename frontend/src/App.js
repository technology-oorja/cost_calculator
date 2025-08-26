// App.js
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

function App() {
  const [dropdownOptions, setDropdownOptions] = useState({
    vendors: [],
    pumpCapacities: [],
    pumpTypes: [],
    meterHeads: [],
    distances: []
  });

  const [formData, setFormData] = useState({
    vendor: '',
    pumpCapacity: '',
    pumpType: '',
    meterHead: '',
    quantity: 1,
    transportDistance: ''
  });

  const [calculation, setCalculation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDropdownOptions();
  }, []);

  const fetchDropdownOptions = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/dropdown-options`);
      setDropdownOptions(response.data);
    } catch (error) {
      console.error('Error fetching dropdown options:', error);
      setError('Failed to load dropdown options');
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleCalculate = async () => {
    if (!formData.vendor || !formData.pumpCapacity || !formData.pumpType || 
        !formData.meterHead || !formData.transportDistance) {
      setError('Please fill in all required fields');
      return;
    }

    setLoading(true);
    setError('');
    
    try {
      const response = await axios.post(`${API_BASE_URL}/api/calculate-cost`, formData);
      setCalculation(response.data);
    } catch (error) {
      console.error('Error calculating cost:', error);
      setError(error.response?.data?.error || 'Failed to calculate cost');
    } finally {
      setLoading(false);
    }
  };

  const downloadCSV = () => {
    if (!calculation) return;

    const csvContent = `Company,Oorja Development Solutions
Header,Cost Calculation Details
Detail,Value
Vendor,${calculation.productDetails.vendor}
Pump Capacity,${calculation.productDetails.pumpCapacity}
Pump Type,${calculation.productDetails.pumpType}
Meter Head,${calculation.productDetails.meterHead}
Quantity,${calculation.productDetails.quantity}
Transport Distance,${calculation.productDetails.transportDistance}
Base Cost,₹${calculation.baseCost}
Selling Price,₹${calculation.sellingPrice}
Subtotal,₹${calculation.subtotal}
Transport Charge,₹${calculation.transportCharge}
Pre-Tax Total,₹${calculation.preTaxTotal}
Final Cost,₹${calculation.totalCost}`;

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cost-calculation.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const downloadExcel = () => {
    if (!calculation) return;

    // Create a simple HTML table that Excel can parse
    const excelContent = `
      <table>
        <tr><td><b>Oorja Development Solutions</b></td></tr>
        <tr><td><b>Cost Calculation Details</b></td></tr>
        <tr><td></td></tr>
        <tr><td><b>Detail</b></td><td><b>Value</b></td></tr>
        <tr><td>Vendor</td><td>${calculation.productDetails.vendor}</td></tr>
        <tr><td>Pump Capacity</td><td>${calculation.productDetails.pumpCapacity}</td></tr>
        <tr><td>Pump Type</td><td>${calculation.productDetails.pumpType}</td></tr>
        <tr><td>Meter Head</td><td>${calculation.productDetails.meterHead}</td></tr>
        <tr><td>Quantity</td><td>${calculation.productDetails.quantity}</td></tr>
        <tr><td>Transport Distance</td><td>${calculation.productDetails.transportDistance}</td></tr>
        <tr><td>Base Cost</td><td>₹${calculation.baseCost}</td></tr>
        <tr><td>Selling Price</td><td>₹${calculation.sellingPrice}</td></tr>
        <tr><td>Subtotal</td><td>₹${calculation.subtotal}</td></tr>
        <tr><td>Transport Charge</td><td>₹${calculation.transportCharge}</td></tr>
        <tr><td>Pre-Tax Total</td><td>₹${calculation.preTaxTotal}</td></tr>
        <tr><td><b>Final Cost</b></td><td><b>₹${calculation.totalCost}</b></td></tr>
      </table>
    `;

    const blob = new Blob([excelContent], { 
      type: 'application/vnd.ms-excel;charset=utf-8' 
    });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cost-calculation.xls';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    if (!calculation) return;

    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
        <head>
          <title>Cost Calculation - Oorja Development Solutions</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .header { text-align: center; margin-bottom: 30px; }
            .company-name { font-size: 24px; font-weight: bold; color: #2c3e50; }
            .subtitle { font-size: 18px; color: #7f8c8d; margin-top: 10px; }
            .details-table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            .details-table th, .details-table td { 
              border: 1px solid #ddd; 
              padding: 12px; 
              text-align: left; 
            }
            .details-table th { background-color: #f8f9fa; font-weight: bold; }
            .final-cost { background-color: #e8f5e8; font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="company-name">Oorja Development Solutions</div>
            <div class="subtitle">Cost Calculation Report</div>
          </div>
          <table class="details-table">
            <thead>
              <tr>
                <th>Detail</th>
                <th>Value</th>
              </tr>
            </thead>
            <tbody>
              <tr><td>Vendor</td><td>${calculation.productDetails.vendor}</td></tr>
              <tr><td>Pump Capacity</td><td>${calculation.productDetails.pumpCapacity}</td></tr>
              <tr><td>Pump Type</td><td>${calculation.productDetails.pumpType}</td></tr>
              <tr><td>Meter Head</td><td>${calculation.productDetails.meterHead}</td></tr>
              <tr><td>Quantity</td><td>${calculation.productDetails.quantity}</td></tr>
              <tr><td>Transport Distance</td><td>${calculation.productDetails.transportDistance}</td></tr>
              <tr><td>Base Cost</td><td>₹${calculation.baseCost}</td></tr>
              <tr><td>Selling Price (with margin)</td><td>₹${calculation.sellingPrice}</td></tr>
              <tr><td>Subtotal</td><td>₹${calculation.subtotal}</td></tr>
              <tr><td>Transport Charge</td><td>₹${calculation.transportCharge}</td></tr>
              <tr><td>Pre-Tax Total</td><td>₹${calculation.preTaxTotal}</td></tr>
              <tr class="final-cost"><td><strong>Final Cost (with GST)</strong></td><td><strong>₹${calculation.totalCost}</strong></td></tr>
            </tbody>
          </table>
          <div style="margin-top: 30px; font-size: 12px; color: #7f8c8d;">
            Generated on: ${new Date().toLocaleDateString('en-IN')}
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  return (
    <div className="App">
      <div className="container">
        <header className="app-header">
          <h1>Oorja Development Solutions</h1>
          <h2>Cost Calculator</h2>
        </header>

        {error && <div className="error-message">{error}</div>}

        <div className="form-container">
          <div className="form-group">
            <label htmlFor="vendor">Vendor *</label>
            <select
              id="vendor"
              name="vendor"
              value={formData.vendor}
              onChange={handleInputChange}
              required
            >
              <option value="">Select Vendor</option>
              {dropdownOptions.vendors.map((vendor, index) => (
                <option key={index} value={vendor}>{vendor}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="pumpCapacity">Pump Capacity *</label>
            <select
              id="pumpCapacity"
              name="pumpCapacity"
              value={formData.pumpCapacity}
              onChange={handleInputChange}
              required
            >
              <option value="">Select Pump Capacity</option>
              {dropdownOptions.pumpCapacities.map((capacity, index) => (
                <option key={index} value={capacity}>{capacity}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="pumpType">Pump Type *</label>
            <select
              id="pumpType"
              name="pumpType"
              value={formData.pumpType}
              onChange={handleInputChange}
              required
            >
              <option value="">Select Pump Type</option>
              {dropdownOptions.pumpTypes.map((type, index) => (
                <option key={index} value={type}>{type}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="meterHead">Meter Head *</label>
            <select
              id="meterHead"
              name="meterHead"
              value={formData.meterHead}
              onChange={handleInputChange}
              required
            >
              <option value="">Select Meter Head</option>
              {dropdownOptions.meterHeads.map((head, index) => (
                <option key={index} value={head}>{head}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="quantity">Quantity *</label>
            <input
              type="number"
              id="quantity"
              name="quantity"
              value={formData.quantity}
              onChange={handleInputChange}
              min="1"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="transportDistance">Transportation Distance *</label>
            <select
              id="transportDistance"
              name="transportDistance"
              value={formData.transportDistance}
              onChange={handleInputChange}
              required
            >
              <option value="">Select Distance</option>
              {dropdownOptions.distances.map((dist, index) => (
                <option key={index} value={dist.distance}>
                  {dist.distance} (₹{dist.charge})
                </option>
              ))}
            </select>
          </div>

          <button 
            className="calculate-btn" 
            onClick={handleCalculate}
            disabled={loading}
          >
            {loading ? 'Calculating...' : 'Calculate Cost'}
          </button>
        </div>

        {calculation && (
          <div className="results-container">
            <h3>Cost Calculation Results</h3>
            <div className="results-table">
              <table>
                <thead>
                  <tr>
                    <th>Detail</th>
                    <th>Value</th>
                  </tr>
                </thead>
                <tbody>
                  <tr><td>Vendor</td><td>{calculation.productDetails.vendor}</td></tr>
                  <tr><td>Pump Capacity</td><td>{calculation.productDetails.pumpCapacity}</td></tr>
                  <tr><td>Pump Type</td><td>{calculation.productDetails.pumpType}</td></tr>
                  <tr><td>Meter Head</td><td>{calculation.productDetails.meterHead}</td></tr>
                  <tr><td>Quantity</td><td>{calculation.productDetails.quantity}</td></tr>
                  <tr><td>Transport Distance</td><td>{calculation.productDetails.transportDistance}</td></tr>
                  <tr className="final-cost">
                    <td><strong>Final Cost</strong></td>
                    <td><strong>₹{calculation.totalCost}</strong></td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="action-buttons">
              <button className="download-btn" onClick={downloadCSV}>
                Download CSV
              </button>
              <button className="download-btn" onClick={downloadExcel}>
                Download Excel
              </button>
              <button className="print-btn" onClick={handlePrint}>
                Print
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;