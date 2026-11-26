/* CableGuard bootstrap – compression for low-bandwidth satellite links (NFR-04),
 * automatic first-run database setup, and DB-level audit immutability (NFR-03). */
'use strict';
const cds = require('@sap/cds');
const fs = require('fs');
const path = require('path');

cds.on('bootstrap', app => {
  app.use(require('compression')());
  // Our SPA handles 401s itself – suppress the browser's native Basic-auth popup for its XHR calls
  app.use((req, res, next) => {
    if (req.headers['x-cg-client']) {
      const set = res.setHeader.bind(res);
      res.setHeader = (k, v) => (String(k).toLowerCase() === 'www-authenticate' ? res : set(k, v));
    }
    next();
  });
  app.get('/health', (_, res) => res.json({ status: 'UP', service: 'CableGuard', time: new Date().toISOString() }));
});

cds.on('connect', async srv => {
  if (srv.name !== 'db') return;
  // Audit trail is insert-only at the persistence layer
  srv.before(['UPDATE', 'DELETE', 'UPSERT'], 'cableguard.AuditLog', req => req.reject(403, 'AuditLog is immutable'));
});

module.exports = async options => {
  const db = cds.env.requires.db;
  if (db?.kind === 'sqlite' && db.credentials?.url && db.credentials.url !== ':memory:') {
    const file = path.resolve(cds.root, db.credentials.url);
    if (!fs.existsSync(file)) {
      console.log('[cableguard] first run – creating database with synthetic demo data …');
      const { execFileSync } = require('child_process');
      execFileSync(process.execPath, [path.join(__dirname, 'scripts', 'setup-db.js')], { stdio: 'inherit' });
    }
  }
  return cds.server(options);
};
