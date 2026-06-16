const { URL } = require('node:url');
const { handle, sendJson } = require('../utils/http');

class Router {
  constructor() {
    this.routes = [];
  }

  add(method, pattern, handler) {
    const keys = [];
    const regex = new RegExp(`^${pattern.replace(/:[^/]+/g, (match) => {
      keys.push(match.slice(1));
      return '([^/]+)';
    })}$`);
    this.routes.push({ method, regex, keys, handler });
  }

  handler() {
    return async (req, res) => {
      if (req.method === 'OPTIONS') {
        res.writeHead(204, corsHeaders());
        res.end();
        return;
      }

      const url = new URL(req.url, 'http://localhost');
      const match = this.routes.find((route) => route.method === req.method && route.regex.test(url.pathname));
      if (!match) {
        sendJson(res, 404, { error: { code: 'NOT_FOUND', message: 'Endpoint not found' } }, corsHeaders());
        return;
      }

      const values = url.pathname.match(match.regex).slice(1).map(decodeURIComponent);
      const params = Object.fromEntries(match.keys.map((key, index) => [key, values[index]]));
      await handle(match.handler, req, res, params);
    };
  }
}

function corsHeaders() {
  return {
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'GET,POST,PATCH,OPTIONS',
    'access-control-allow-headers': 'content-type,x-correlation-id'
  };
}

module.exports = { Router };
