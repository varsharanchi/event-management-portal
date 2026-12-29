import 'dotenv/config';

export const env = {
  port: Number(process.env.PORT || 4000),
  jwtSecret: process.env.JWT_SECRET || 'development-secret-change-this',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  uploadDirectory: process.env.UPLOAD_DIR || 'uploads',
  isProduction: process.env.NODE_ENV === 'production',
};

if (env.jwtSecret.length < 24 && env.isProduction) {
  throw new Error('JWT_SECRET must be at least 24 characters in production.');
}
