import { createServer } from 'http';
import { app } from './app';
import { env } from './config/env';
import { createSocketServer } from './socket';

const server = createServer(app);

createSocketServer(server);

server.listen(env.port, () => {
  console.log(`Event Portal is running at http://localhost:${env.port}`);
});

process.on('SIGINT', async () => {
  console.log('Shutting down Event Portal...');
  server.close(() => process.exit(0));
});
