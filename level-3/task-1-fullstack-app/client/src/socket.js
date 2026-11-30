import { io } from 'socket.io-client';

let socket = null;

// One socket per logged-in session. The JWT cookie is sent automatically.
export function connectSocket() {
  if (!socket) {
    socket = io(import.meta.env.VITE_API_URL || undefined, { withCredentials: true });
  }
  return socket;
}

export function getSocket() {
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}