/**
 * Logger Service for Talimi Backend
 * Centralized logging with support for different levels
 */

export type LogLevel = 'info' | 'warn' | 'error' | 'debug';

interface LogEntry {
    level: LogLevel;
    message: string;
    timestamp: string;
    data?: any;
}

class Logger {
    private isDevelopment = process.env.NODE_ENV !== 'production';

    /**
     * Log info level message
     */
    info(message: string, data?: any): void {
        this.log('info', message, data);
    }

    /**
     * Log warning level message
     */
    warn(message: string, data?: any): void {
        this.log('warn', message, data);
    }

    /**
     * Log error level message
     */
    error(message: string, data?: any): void {
        this.log('error', message, data);
    }

    /**
     * Log debug level message
     */
    debug(message: string, data?: any): void {
        if (this.isDevelopment) {
            this.log('debug', message, data);
        }
    }

    /**
     * Internal logging method
     */
    private log(level: LogLevel, message: string, data?: any): void {
        const entry: LogEntry = {
            level,
            message,
            timestamp: new Date().toISOString(),
            ...(data && { data })
        };

        // Format output
        const output = this.formatOutput(entry);

        // Output to console based on level
        switch (level) {
            case 'error':
                console.error(output);
                break;
            case 'warn':
                console.warn(output);
                break;
            case 'debug':
                console.debug(output);
                break;
            default:
                console.log(output);
        }

        // Also send to external service (Firebase, etc) in production
        if (!this.isDevelopment) {
            this.sendToExternalService(entry);
        }
    }

    /**
     * Format log entry for output
     */
    private formatOutput(entry: LogEntry): string {
        const { level, message, timestamp, data } = entry;
        const levelUpper = level.toUpperCase().padEnd(5);

        if (data) {
            return `[${timestamp}] ${levelUpper} ${message}\n${JSON.stringify(data, null, 2)}`;
        }

        return `[${timestamp}] ${levelUpper} ${message}`;
    }

    /**
     * Send to external logging service (Firebase Cloud Logging, etc)
     */
    private sendToExternalService(entry: LogEntry): void {
        // TODO: Implement integration with Firebase Cloud Logging or similar
        // For now, logs are only stored in console
        try {
            // Example: Send to Cloud Logging
            // const logging = new google.cloud.logging.Logging();
            // logging.log('talimi-backend').write(logging.entry(entry));
        } catch (error) {
            // Silently fail to avoid breaking the app
            console.error('Failed to send log to external service:', error);
        }
    }
}

export const logger = new Logger();
