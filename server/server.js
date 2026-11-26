/**
 * Server Entry Point
 * Loads environment variables, connects to server port, and starts HTTP server.
 */

require('dotenv').config();
const app = require('./src/app');

const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || '0.0.0.0';

app.listen(PORT, HOST, () => {
  console.log(`=========================================`);
  console.log(` University Academic Automation Server   `);
  console.log(` Running on: http://${HOST}:${PORT}       `);
  console.log(` Local Network: http://10.238.47.25:${PORT} `);
  console.log(` Environment: ${process.env.NODE_ENV || 'development'}       `);
  console.log(` Health check: http://localhost:${PORT}/api/health `);
  console.log(`=========================================`);
});
