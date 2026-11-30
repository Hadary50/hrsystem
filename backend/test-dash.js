const axios = require('axios');

async function testDashboard() {
  try {
    console.log('Logging in...');
    const res = await axios.post('http://localhost:5000/api/auth/login', {
      email: 'admin@erp.com',
      password: 'admin123'
    });
    
    const token = res.data.token;
    console.log('Login successful! Token length:', token.length);
    
    console.log('Fetching summary...');
    const summary = await axios.get('http://localhost:5000/api/dashboard/summary', {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log('Summary success!');
    
    console.log('Fetching KPIs...');
    const kpis = await axios.get('http://localhost:5000/api/dashboard/kpis', {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log('KPIs success!');
    
  } catch (err) {
    if (err.response) {
      console.error('API Error:', err.response.status, err.response.data);
    } else {
      console.error('Request failed:', err.message);
    }
  }
}

testDashboard();
