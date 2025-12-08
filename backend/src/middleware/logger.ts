import morgan from 'morgan';
import { Request, Response } from 'express';

// Custom token for response time
morgan.token('response-time-ms', (req: Request, res: Response) => {
    const responseTime = res.getHeader('X-Response-Time');
    return responseTime ? `${responseTime}ms` : '-';
});

// Development format - detailed logs
export const developmentLogger = morgan('dev');

// Production format - structured logs
export const productionLogger = morgan(
    ':method :url :status :response-time ms - :res[content-length]',
    {
        skip: (req: Request) => req.url === '/health', // Skip health checks
    }
);

export const logger = process.env.NODE_ENV === 'production' 
    ? productionLogger 
    : developmentLogger;
