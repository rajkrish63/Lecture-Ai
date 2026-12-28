type LogLevel = 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';

class Logger {
  private static instance: Logger;
  // Messages can contain document text and file names, so keep them out of release logs
  private isDevelopment = __DEV__;

  private constructor() {}

  static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger();
    }
    return Logger.instance;
  }

  private formatMessage(tag: string, message: string, level: LogLevel): string {
    const timestamp = new Date().toISOString().split('T')[1].split('Z')[0]; // HH:mm:ss.sss
    return `[${timestamp}] [${level}] [${tag}] ${message}`;
  }

  debug(tag: string, message: string, ...args: any[]) {
    if (this.isDevelopment) {
      console.debug(this.formatMessage(tag, message, 'DEBUG'), ...args);
    }
  }

  info(tag: string, message: string, ...args: any[]) {
    if (this.isDevelopment) {
      console.log(this.formatMessage(tag, message, 'INFO'), ...args);
    }
  }

  warn(tag: string, message: string, ...args: any[]) {
    console.warn(this.formatMessage(tag, message, 'WARN'), ...args);
  }

  error(tag: string, message: string, error?: any, ...args: any[]) {
    const formatted = this.formatMessage(tag, message, 'ERROR');
    if (error) {
      console.error(formatted, error, ...args);
    } else {
      console.error(formatted, ...args);
    }
  }

  /**
   * Performance timing utility flawless anchors.
   */
  startTimer(tag: string, label: string): () => void {
    const startTime = Date.now();
    this.debug(tag, `START: ${label}`);
    
    return () => {
      const duration = Date.now() - startTime;
      this.info(tag, `COMPLETED: ${label} | Duration: ${duration}ms`);
    };
  }
}

export const logger = Logger.getInstance();
