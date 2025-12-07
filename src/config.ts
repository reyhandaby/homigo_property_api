import { config } from 'dotenv';
import { resolve } from 'path';

export const NODE_ENV = process.env.NODE_ENV || 'development';

const envFile = NODE_ENV === 'development' ? '.env.development' : '.env';

// Ensure project env overrides any existing system env vars
config({ path: resolve(__dirname, `../${envFile}`), override: true });
config({ path: resolve(__dirname, `../${envFile}.local`), override: true });

// Load all environment variables from `.env` file
export const PORT = process.env.PORT || 8000;
export const DATABASE_URL = process.env.DATABASE_URL || '';
