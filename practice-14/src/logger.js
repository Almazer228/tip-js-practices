import { randomUUID } from 'node:crypto';

const levels = { debug: 10, info: 20, warn: 30, error: 40 };
const sensitiveKeys = new Set(['password', 'authorization', 'cookie', 'connectionstring']);
const requestIdPattern = /^[A-Za-z0-9._:-]{1,64}$/;

function redact(value) {
  if (Array.isArray(value)) {
    return value.map(redact);
  }
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        sensitiveKeys.has(key.toLowerCase()) ? '[REDACTED]' : redact(item),
      ]),
    );
  }
  return value;
}
function toTimestamp(value) {
  return (value instanceof Date ? value : new Date(value)).toISOString();
}
export function isSafeRequestId(value) {
  return typeof value === 'string' && requestIdPattern.test(value);
}
export function createLogger({
  level = 'info',
  output = (line) => console.log(line),
  clock = () => new Date(),
} = {}) {
  if (!Object.hasOwn(levels, level)) {
    throw new TypeError('Неизвестный уровень логирования.');
  }
  if (typeof output !== 'function' || typeof clock !== 'function') {
    throw new TypeError('output и clock должны быть функциями.');
  }
  const write = (severity, event, fields = {}) => {
    if (levels[severity] < levels[level]) {
      return;
    }
    output(
      JSON.stringify({
        ...redact(fields),
        timestamp: toTimestamp(clock()),
        level: severity,
        event: String(event),
      }),
    );
  };
  return {
    log: write,
    debug: (event, fields) => write('debug', event, fields),
    info: (event, fields) => write('info', event, fields),
    warn: (event, fields) => write('warn', event, fields),
    error: (event, fields) => write('error', event, fields),
  };
}
export function requestLogger({
  logger,
  createRequestId = randomUUID,
  clock = () => performance.now(),
} = {}) {
  return (req, res, next) => {
    const startedAt = Number(clock());
    const incomingId = req.get?.('x-request-id') ?? req.headers?.['x-request-id'];
    const generatedId = createRequestId();
    const requestId = isSafeRequestId(incomingId)
      ? incomingId
      : isSafeRequestId(generatedId)
        ? generatedId
        : randomUUID();
    res.setHeader('X-Request-Id', requestId);
    res.once('finish', () => {
      const elapsed = Math.max(0, Number(clock()) - startedAt);
      const path = req.path ?? (req.originalUrl ?? '/').split('?')[0];
      logger?.info('http_request', {
        requestId,
        method: req.method,
        path,
        status: res.statusCode,
        durationMs: Math.round(elapsed * 10) / 10,
      });
    });
    next();
  };
}
