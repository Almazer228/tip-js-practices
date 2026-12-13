const allowedLevels = new Set(['debug', 'info', 'warn', 'error']);
const allowedEnvironments = new Set(['development', 'test', 'production']);
const releaseVersionPattern = /^[A-Za-z0-9._-]{1,64}$/;

function parsePort(raw) {
  if (typeof raw !== 'string' || !/^[1-9]\d*$/.test(raw)) {
    throw new Error(
      'API_PORT должен быть целым числом от 1024 до 65535 без ведущих нулей и пробелов.',
    );
  }
  const port = Number(raw);
  if (!Number.isSafeInteger(port) || port < 1024 || port > 65535) {
    throw new Error('API_PORT должен быть целым числом от 1024 до 65535.');
  }
  return port;
}
function parseBoolean(raw, name) {
  if (raw === undefined) {
    return false;
  }
  if (raw === 'true') {
    return true;
  }
  if (raw === 'false') {
    return false;
  }
  throw new Error(`${name} должен быть true или false.`);
}
function parseHost(raw) {
  if (typeof raw !== 'string' || raw.length === 0 || raw.length > 255 || !/^\S+$/.test(raw)) {
    throw new Error(
      'API_HOST должен быть непустой строкой без пробелов длиной не более 255 символов.',
    );
  }
  return raw;
}
function parseChoice(raw, fallback, allowed, name) {
  const value = raw ?? fallback;
  if (!allowed.has(value)) {
    throw new Error(`${name} имеет недопустимое значение.`);
  }
  return value;
}
function parseReleaseVersion(raw) {
  const value = raw ?? '0.0.0-local';
  if (!releaseVersionPattern.test(value)) {
    throw new Error('RELEASE_VERSION имеет недопустимый формат.');
  }
  return value;
}

export function readConfig(env = process.env) {
  const connectionString = env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error('Не задан DATABASE_URL. Создайте .env по образцу .env.example.');
  }
  const enableDebugReset = parseBoolean(env.ENABLE_DEBUG_RESET, 'ENABLE_DEBUG_RESET');
  const environment = parseChoice(env.NODE_ENV, 'development', allowedEnvironments, 'NODE_ENV');
  if (environment === 'production' && enableDebugReset) {
    throw new Error('ENABLE_DEBUG_RESET должен быть false в production.');
  }
  return {
    host: parseHost(env.API_HOST ?? '127.0.0.1'),
    port: parsePort(env.API_PORT ?? '5505'),
    connectionString,
    enableDebugReset,
    environment,
    logLevel: parseChoice(env.LOG_LEVEL, 'info', allowedLevels, 'LOG_LEVEL'),
    releaseVersion: parseReleaseVersion(env.RELEASE_VERSION),
  };
}
