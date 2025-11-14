type LogLevel = 'debug' | 'info' | 'warn' | 'error'

const levelOrder: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40
}

function getEnvLevel(): LogLevel {
  const v = (process.env.LOG_LEVEL || '').toLowerCase()
  if (v === 'debug' || v === 'info' || v === 'warn' || v === 'error') return v as LogLevel
  return process.env.NODE_ENV === 'production' ? 'info' : 'debug'
}

let currentLevel: LogLevel = getEnvLevel()

function shouldLog(level: LogLevel) {
  return levelOrder[level] >= levelOrder[currentLevel]
}

function now() {
  return new Date().toISOString()
}

function emit(level: LogLevel, scope: string | undefined, args: any[]) {
  const prefix = scope ? `[${now()}] [${level.toUpperCase()}] [${scope}]` : `[${now()}] [${level.toUpperCase()}]`
  if (level === 'error') console.error(prefix, ...args)
  else if (level === 'warn') console.warn(prefix, ...args)
  else if (level === 'info') console.info(prefix, ...args)
  else console.debug(prefix, ...args)
}

export interface Logger {
  debug: (...args: any[]) => void
  info: (...args: any[]) => void
  warn: (...args: any[]) => void
  error: (...args: any[]) => void
  withScope: (scope: string) => Logger
  setLevel: (level: LogLevel) => void
}

function createLogger(scope?: string): Logger {
  return {
    debug: (...args: any[]) => {
      if (shouldLog('debug')) emit('debug', scope, args)
    },
    info: (...args: any[]) => {
      if (shouldLog('info')) emit('info', scope, args)
    },
    warn: (...args: any[]) => {
      if (shouldLog('warn')) emit('warn', scope, args)
    },
    error: (...args: any[]) => {
      if (shouldLog('error')) emit('error', scope, args)
    },
    withScope: (childScope: string) => createLogger(scope ? `${scope}:${childScope}` : childScope),
    setLevel: (level: LogLevel) => {
      currentLevel = level
    }
  }
}

export const logger = createLogger('app')

