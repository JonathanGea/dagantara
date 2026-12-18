import { createReadStream } from 'node:fs';
import { access, stat } from 'node:fs/promises';
import { createServer, request } from 'node:http';
import { extname, resolve, sep } from 'node:path';

const app = process.argv[2];
if (!['platform-admin', 'tenant-admin', 'storefront'].includes(app)) {
  throw new Error('Select platform-admin, tenant-admin, or storefront.');
}

const root = resolve('dist', app, 'browser');
const index = resolve(root, 'index.html');
await access(index);
const backend = process.env.BACKEND_URL ? new URL(process.env.BACKEND_URL) : null;
if (backend && backend.protocol !== 'http:') {
  throw new Error('BACKEND_URL must be an HTTP address on the private network.');
}
const backendPath = /^(?:\/[^/]+)?\/(?:api(?:\/|$)|admin\/store-settings$)|^\/actuator\/health$/;
const storefrontBackendPath = /^(?:\/[^/]+)?\/api\/v1(?:\/|$)|^\/actuator\/health$/;
const storefrontDetailPath = /^(?:\/[a-z0-9][a-z0-9-]{0,62})?\/products\/[^/]+\/?$/;
const contentTypes = {
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

function forwardableHeaders(headers) {
  const result = { ...headers };
  const connectionHeaders = (headers.connection ?? '').split(',').map((name) => name.trim().toLowerCase());
  for (const name of ['connection', 'keep-alive', 'proxy-connection', 'proxy-authenticate',
    'proxy-authorization', 'te', 'trailer', 'transfer-encoding', 'upgrade', ...connectionHeaders]) {
    delete result[name];
  }
  return result;
}

function proxyToBackend(req, res) {
  if (!backend) return res.writeHead(503).end('Backend not configured');

  const headers = forwardableHeaders(req.headers);
  delete headers.forwarded;
  delete headers['x-forwarded-host'];
  headers.host = req.headers.host;
  if (app === 'storefront') {
    // Railway terminates HTTPS before the app. Outside Railway the socket is the source of truth.
    const isHttps = req.socket.encrypted
      || Boolean(process.env.RAILWAY_ENVIRONMENT_ID && req.headers['x-forwarded-proto'] === 'https');
    const port = req.headers.host.match(/:(\d+)$/)?.[1];
    headers['x-forwarded-proto'] = isHttps ? 'https' : 'http';
    headers['x-forwarded-port'] = port || (isHttps ? '443' : '80');
  } else {
    headers['x-forwarded-proto'] = 'https';
    headers['x-forwarded-port'] = '443';
  }

  const upstream = request(backend, { path: req.url, method: req.method, headers }, (reply) => {
    res.writeHead(reply.statusCode, forwardableHeaders(reply.headers));
    reply.on('error', (error) => res.destroy(error));
    reply.pipe(res);
  });
  upstream.on('error', () => {
    if (res.headersSent) return res.destroy();
    res.writeHead(502).end('Backend unavailable');
  });
  res.on('close', () => {
    if (!res.writableFinished) upstream.destroy();
  });
  req.pipe(upstream);
}

createServer(async (req, res) => {
  if (!req.url?.startsWith('/') || req.url.startsWith('//') || !req.headers.host) {
    return res.writeHead(400).end();
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    return res.writeHead(400).end();
  }

  if ((app === 'storefront' ? storefrontBackendPath : backendPath).test(pathname)) {
    return proxyToBackend(req, res);
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405).end();
  if (pathname === '/healthz') return res.writeHead(200).end('OK');

  let file = resolve(root, `.${pathname}`);
  if (file !== root && !file.startsWith(root + sep)) return res.writeHead(404).end();
  const entry = await stat(file).catch(() => null);
  if (!entry?.isFile()) {
    if (extname(pathname) && !(app === 'storefront' && storefrontDetailPath.test(pathname))) {
      return res.writeHead(404).end();
    }
    file = index;
  }

  const type = contentTypes[extname(file)] ?? 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': type });
  if (req.method === 'HEAD') return res.end();
  const stream = createReadStream(file);
  stream.on('error', (error) => res.destroy(error));
  stream.pipe(res);
}).listen(Number(process.env.PORT ?? 8080), '::');
