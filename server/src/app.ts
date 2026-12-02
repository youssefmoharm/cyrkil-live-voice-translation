import websocket from '@fastify/websocket';
import { fastify, type FastifyServerOptions } from 'fastify';

// Builds the app without listening, so tests can call it with app.inject().
export async function buildApp(options: FastifyServerOptions = {}) {
  const app = fastify(options);
  await app.register(websocket);

  app.get('/health', async () => ({ status: 'ok' }));

  // Placeholder for WebRTC signaling: echoes each message back to the sender.
  app.get('/ws', { websocket: true }, (socket) => {
    socket.on('message', (data, isBinary) => {
      socket.send(data, { binary: isBinary });
    });
  });

  return app;
}
