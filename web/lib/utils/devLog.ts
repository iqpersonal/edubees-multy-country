// Production-safe console replacement utility
// Use this in catch blocks instead of console.error

export const devLog = {
  error: (message: string, error?: any) => {
    if (process.env.NODE_ENV === 'development') {
      console.error(message, error);
    }
    // In production, errors should be caught by ErrorBoundary
    // or sent to monitoring service
  },
  
  warn: (message: string) => {
    if (process.env.NODE_ENV === 'development') {
      console.warn(message);
    }
  },
  
  info: (message: string) => {
    if (process.env.NODE_ENV === 'development') {
      console.info(message);
    }
  }
};
