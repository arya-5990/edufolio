const express = require('express');
const cors = require('cors');
const { createProxyMiddleware } = require('http-proxy-middleware');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// Enable CORS for all routes
app.use(cors({
  origin: process.env.REACT_APP_CORS_ORIGIN || '*',
  methods: process.env.REACT_APP_CORS_METHODS ? process.env.REACT_APP_CORS_METHODS.split(',') : ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: process.env.REACT_APP_CORS_ALLOWED_HEADERS ? process.env.REACT_APP_CORS_ALLOWED_HEADERS.split(',') : ['Content-Type', 'Authorization'],
  credentials: true
}));

// Handle preflight requests
app.options('*', cors());

// Proxy requests to Firebase Authentication
app.use('/identitytoolkit', createProxyMiddleware({
  target: 'https://identitytoolkit.googleapis.com',
  changeOrigin: true,
  pathRewrite: {
    '^/identitytoolkit': ''
  },
  onProxyReq: (proxyReq, req, res) => {
    // Add API key to the request
    proxyReq.path = `${proxyReq.path}${proxyReq.path.includes('?') ? '&' : '?'}key=${process.env.REACT_APP_FIREBASE_API_KEY}`;
  },
  onProxyRes: (proxyRes) => {
    // Add CORS headers to the response
    proxyRes.headers['Access-Control-Allow-Origin'] = process.env.REACT_APP_CORS_ORIGIN || '*';
    proxyRes.headers['Access-Control-Allow-Methods'] = process.env.REACT_APP_CORS_METHODS || 'GET, POST, PUT, DELETE, OPTIONS';
    proxyRes.headers['Access-Control-Allow-Headers'] = process.env.REACT_APP_CORS_ALLOWED_HEADERS || 'Content-Type, Authorization';
  }
}));

// Proxy requests to Firestore
app.use('/firestore', createProxyMiddleware({
  target: 'https://firestore.googleapis.com',
  changeOrigin: true,
  pathRewrite: {
    '^/firestore': ''
  },
  onProxyReq: (proxyReq) => {
    // Add API key to the request
    proxyReq.path = `${proxyReq.path}${proxyReq.path.includes('?') ? '&' : '?'}key=${process.env.REACT_APP_FIREBASE_API_KEY}`;
  },
  onProxyRes: (proxyRes) => {
    // Add CORS headers to the response
    proxyRes.headers['Access-Control-Allow-Origin'] = process.env.REACT_APP_CORS_ORIGIN || '*';
    proxyRes.headers['Access-Control-Allow-Methods'] = process.env.REACT_APP_CORS_METHODS || 'GET, POST, PUT, DELETE, OPTIONS';
    proxyRes.headers['Access-Control-Allow-Headers'] = process.env.REACT_APP_CORS_ALLOWED_HEADERS || 'Content-Type, Authorization';
  }
}));

// Serve static files from the React app
app.use(express.static(path.join(__dirname, 'build')));

// Handle React routing, return all requests to React app
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'build', 'index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ error: 'Internal Server Error', message: err.message });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server is running on http://localhost:${PORT}`);
  console.log(`CORS enabled for origin: ${process.env.REACT_APP_CORS_ORIGIN || '*'}`);
});
