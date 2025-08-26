// server.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { GoogleSpreadsheet } = require('google-spreadsheet');
const { JWT } = require('google-auth-library');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

const SPREADSHEET_ID = '1ZKIZ5sXDVWom42TOgQB3yzInzz92P2EIjLkTZ8szisQ';

async function initGoogleSheets() {
  try {
    const serviceAccountAuth = new JWT({
      email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'],
    });

    const doc = new GoogleSpreadsheet(SPREADSHEET_ID, serviceAccountAuth);
    await doc.loadInfo();
    console.log('Connected to Google Sheet:', doc.title);
    return doc;
  } catch (error) {
    console.error('Error initializing Google Sheets:', error);
    throw error;
  }
}

app.get('/', (req, res) => {
  res.json({ message: 'Cost Calculator API is running!' });
});

// Get dropdown options from spreadsheet
app.get('/api/dropdown-options', async (req, res) => {
  try {
    const doc = await initGoogleSheets();
    const detailSheet = doc.sheetsByTitle['Detail'];
    const rows = await detailSheet.getRows();

    const vendors = [...new Set(rows.map(row => row.get('Vendor')).filter(Boolean))];
    const pumpCapacities = [...new Set(rows.map(row => row.get('Pump Capacity')).filter(Boolean))];
    const pumpTypes = [...new Set(rows.map(row => row.get('Pump Type')).filter(Boolean))];
    const meterHeads = [...new Set(rows.map(row => row.get('Meter Head')).filter(Boolean))];

    // Get transport distances
    const transportSheet = doc.sheetsByTitle['Transport'];
    const transportRows = await transportSheet.getRows();
    const distances = transportRows.map(row => ({
      distance: row.get('Distance'),
      charge: parseFloat(row.get('Transport Charge')) || 0
    }));

    res.json({
      vendors,
      pumpCapacities,
      pumpTypes,
      meterHeads,
      distances
    });
  } catch (error) {
    console.error('Error fetching dropdown options:', error);
    res.status(500).json({ error: 'Failed to fetch dropdown options' });
  }
});

// Calculate cost based on selections
app.post('/api/calculate-cost', async (req, res) => {
  try {
    const { vendor, pumpCapacity, pumpType, meterHead, quantity, transportDistance } = req.body;

    const doc = await initGoogleSheets();
    
    // Find matching product in Detail sheet
    const detailSheet = doc.sheetsByTitle['Detail'];
    const detailRows = await detailSheet.getRows();
    
    const matchingProduct = detailRows.find(row => 
      row.get('Vendor') === vendor &&
      row.get('Pump Capacity') === pumpCapacity &&
      row.get('Pump Type') === pumpType &&
      row.get('Meter Head') === meterHead
    );

    if (!matchingProduct) {
      return res.status(404).json({ error: 'No matching product configuration found' });
    }

    // Get product details
    const baseCost = parseFloat(matchingProduct.get('Base Cost')) || 0;
    const marginPercent = parseFloat(matchingProduct.get('Margin (%)')) || 0;
    const gstPercent = parseFloat(matchingProduct.get('GST (%)')) || 0;

    // Get transport charge
    const transportSheet = doc.sheetsByTitle['Transport'];
    const transportRows = await transportSheet.getRows();
    const transportRow = transportRows.find(row => row.get('Distance') === transportDistance);
    const transportCharge = transportRow ? parseFloat(transportRow.get('Transport Charge')) || 0 : 0;

    // Perform calculations
    const sellingPrice = baseCost + (baseCost * marginPercent / 100);
    const subtotal = sellingPrice * quantity;
    const preTaxTotal = subtotal + transportCharge;
    const totalCost = preTaxTotal * (1 + gstPercent / 100);

    const calculationDetails = {
      baseCost,
      marginPercent,
      sellingPrice: Math.round(sellingPrice * 100) / 100,
      quantity,
      subtotal: Math.round(subtotal * 100) / 100,
      transportCharge,
      preTaxTotal: Math.round(preTaxTotal * 100) / 100,
      gstPercent,
      totalCost: Math.round(totalCost * 100) / 100,
      productDetails: {
        vendor,
        pumpCapacity,
        pumpType,
        meterHead,
        quantity,
        transportDistance
      }
    };

    res.json(calculationDetails);
  } catch (error) {
    console.error('Error calculating cost:', error);
    res.status(500).json({ error: 'Failed to calculate cost' });
  }
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});