const morgan = require('morgan');

/**
 * Request logger middleware
 */
function logger() {
  // Custom token for response time in ms
  morgan.token('response-time-ms', (req, res) => {
    if (!req._startAt || !res._startAt) {
      return '0';
    }
    
    const ms = (res._startAt[0] - req._startAt[0]) * 1e3 +
               (res._startAt[1] - req._startAt[1]) * 1e-6;
    
    return ms.toFixed(2);
  });
  
  // Custom format
  const format = process.env.NODE_ENV === 'production'
    ? ':remote-addr - :method :url :status :response-time-ms ms - :res[content-length]'
    : ':method :url :status :response-time-ms ms - :res[content-length]';
  
  return morgan(format);
}

/**
 * Custom logger for application events
 */
class AppLogger {
  constructor() {
    this.level = process.env.LOG_LEVEL || 'info';
  }
  
  log(level, message, meta = {}) {
    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      level,
      message,
      ...meta
    };
    
    // In production, you'd send this to a logging service
    console.log(JSON.stringify(logEntry));
  }
  
  debug(message, meta) {
    if (this.level === 'debug') {
      this.log('debug', message, meta);
    }
  }
  
  info(message, meta) {
    if (['debug', 'info'].includes(this.level)) {
      this.log('info', message, meta);
    }
  }
  
  warn(message, meta) {
    if (['debug', 'info', 'warn'].includes(this.level)) {
      this.log('warn', message, meta);
    }
  }
  
  error(message, meta) {
    this.log('error', message, meta);
  }
}

const appLogger = new AppLogger();

module.exports = {
  logger,
  appLogger
};
