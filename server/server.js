/**
 * Server Entry Point
 * Loads environment variables, connects to server port, and starts HTTP server.
 */

require('dotenv').config();
const app = require('./src/app');

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`=========================================`);
  console.log(` University Academic Automation Server   `);
  console.log(` Running on port: ${PORT}               `);
  console.log(` Environment: ${process.env.NODE_ENV || 'development'}       `);
  console.log(` Health check: http://localhost:${PORT}/api/health `);
  console.log(`=========================================`);
});
