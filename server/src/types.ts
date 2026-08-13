// Express session augmentation
declare module 'express-session' {
  interface SessionData {
    userId?: number;
    username?: string;
    userRole?: string;
    authenticated?: boolean;
    pendingMfa?: boolean;
  }
}

export {};
