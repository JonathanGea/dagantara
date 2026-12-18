const target = process.env.STOREFRONT_BACKEND_URL ?? 'http://localhost:8080';

const proxy = {
  target,
  changeOrigin: false,
  configure(server) {
    server.on('proxyReq', (upstream, request) => {
      upstream.removeHeader('forwarded');
      upstream.removeHeader('x-forwarded-host');
      const isHttps = request.socket.encrypted;
      const port = request.headers.host?.match(/:(\d+)$/)?.[1];
      upstream.setHeader('x-forwarded-proto', isHttps ? 'https' : 'http');
      upstream.setHeader('x-forwarded-port', port || (isHttps ? '443' : '80'));
    });
  },
};

module.exports = {
  '^/(?:[^/]+/)?api/v1(?:/|$)': proxy,
  '^/actuator/health$': proxy,
};
