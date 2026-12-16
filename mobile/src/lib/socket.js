import { io } from 'socket.io-client';
import { SOCKET_URL } from './config';

// ── Public "site:update" socket ───────────────────────────────────────────
// Anonymous: the server only sends the name of a changed resource (gym, classes,
// trainers, banners, availability) and listeners re-read the public API.
let siteSocket = null;
const siteListeners = new Set();

export const onSiteUpdate = (resources, fn) => {
  const entry = { resources, fn };
  siteListeners.add(entry);
  if (!siteSocket) {
    siteSocket = io(SOCKET_URL, { transports: ['websocket'], reconnectionDelay: 2000 });
    siteSocket.on('site:update', ({ resource }) => siteListeners.forEach((l) => l.resources.includes(resource) && l.fn(resource)));
    // After a dropped connection, refresh everything in case an update was missed
    siteSocket.io.on('reconnect', () => siteListeners.forEach((l) => l.fn(null)));
  }
  return () => {
    siteListeners.delete(entry);
    if (!siteListeners.size && siteSocket) { siteSocket.close(); siteSocket = null; }
  };
};

// ── Admin socket ──────────────────────────────────────────────────────────
// Private events (new enquiry/contact/paid booking) and live presence counts.
let adminSocket = null;

export const connectAdminSocket = (token, { onEvent, onPresence, onStatus }) => {
  disconnectAdminSocket();
  adminSocket = io(SOCKET_URL, { auth: { token }, transports: ['websocket'], reconnection: true, reconnectionDelay: 2000 });
  adminSocket.on('connect', () => onStatus(true));
  adminSocket.on('disconnect', () => onStatus(false));
  adminSocket.on('connect_error', () => onStatus(false));
  adminSocket.on('presence', onPresence);
  adminSocket.on('new_enquiry', (d) => onEvent({ type: 'enquiry', message: `New enquiry from ${d.name}`, data: d }));
  adminSocket.on('new_contact', (d) => onEvent({ type: 'contact', message: `New contact from ${d.name}`, data: d }));
  adminSocket.on('new_booking', (d) => onEvent({ type: 'booking', message: `New paid booking ${d.booking_no} from ${d.name}`, data: d }));
  adminSocket.on('fee_due', (d) => onEvent({ type: 'fee', message: `Fee due for ${d.memberName}`, data: d }));
};

export const disconnectAdminSocket = () => {
  if (adminSocket) { adminSocket.removeAllListeners(); adminSocket.disconnect(); adminSocket = null; }
};
