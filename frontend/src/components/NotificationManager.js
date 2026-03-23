import { useEffect, useRef, useState } from 'react';
import io from 'socket.io-client';
import axios from 'axios';
import { requestNotificationPermission, sendBrowserNotification, formatEventDate } from '../utils/notificationHelper';

const SOCKET_URL = 'http://localhost:5000';
const POLL_INTERVAL_MS = 1000 * 60 * 5; // every 5 minutes

const NotificationManager = () => {
  const [permission, setPermission] = useState('default');
  const notifiedEvents = useRef(new Set());
  const socketRef = useRef(null);

  useEffect(() => {
    const init = async () => {
      const perm = await requestNotificationPermission();
      setPermission(perm);

      if (perm !== 'granted') return;

      // Socket for chat notifications / other real-time events
      const currentUser = localStorage.getItem('userRole') || 'User';
      socketRef.current = io(SOCKET_URL);
      socketRef.current.on('receive_message', (message) => {
        if (!message || message.sender === currentUser) return;
        const title = `New message from ${message.sender || 'Unknown'}`;
        const body = message.text?.trim() ? message.text : (message.messageType === 'image' ? '📷 Photo' : message.messageType === 'audio' ? '🎤 Voice note' : 'New message');
        sendBrowserNotification(title, {
          body,
          icon: '/favicon.ico',
        });
      });
    };

    init();

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (permission !== 'granted') return;

    const checkUpcomingEvents = async () => {
      try {
        const res = await axios.get('http://localhost:5000/api/clients');
        const now = new Date();
        const in24h = new Date(now.getTime() + 1000 * 60 * 60 * 24);

        (res.data || []).forEach((client) => {
          if (!client.eventDate) return;
          const eventDate = new Date(client.eventDate);
          if (Number.isNaN(eventDate.getTime())) return;

          // Notify for events happening today or tomorrow
          if (eventDate >= now && eventDate <= in24h) {
            const key = client._id || `${client.name}-${client.eventDate}`;
            if (!notifiedEvents.current.has(key)) {
              notifiedEvents.current.add(key);
              sendBrowserNotification(`Upcoming event: ${client.name || 'Client'}`, {
                body: `Event on ${formatEventDate(client.eventDate)}`,
                icon: '/favicon.ico',
              });
            }
          }
        });
      } catch (err) {
        console.error('Error checking upcoming events:', err);
      }
    };

    // run immediately then on interval
    checkUpcomingEvents();
    const intervalId = setInterval(checkUpcomingEvents, POLL_INTERVAL_MS);

    return () => clearInterval(intervalId);
  }, [permission]);

  return null;
};

export default NotificationManager;
