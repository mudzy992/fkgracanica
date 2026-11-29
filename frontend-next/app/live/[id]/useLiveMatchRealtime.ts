'use client';

import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { io, type Socket } from 'socket.io-client';
import { applyLiveRealtimeUpdate, browserRealtimeConfig } from '../../../lib/live-realtime';
import type { LiveMatchData } from '../../../lib/live-match';
import { localizeCmsValue } from '../../../lib/cms-localization';
import type { PublicLanguage } from '../../../lib/public-language';

export function useLiveMatchRealtime(matchId: string, setMatch: Dispatch<SetStateAction<LiveMatchData>>, language: PublicLanguage) {
  const [connected, setConnected] = useState(false);
  useEffect(() => {
    const { url, path } = browserRealtimeConfig();
    const socket: Socket = io(url, { path, transports: ['websocket', 'polling'], reconnection: true });
    const join = () => socket.emit('match:join', { matchId });
    const onConnect = () => { setConnected(true); join(); };
    const onDisconnect = () => setConnected(false);
    const updateMatch = (event: 'match:score' | 'match:status' | 'match:clock' | 'match:event', payload: unknown) => {
      setMatch((current) => localizeCmsValue(applyLiveRealtimeUpdate(current, event, payload), language) as LiveMatchData);
    };
    const onScore = (payload: unknown) => updateMatch('match:score', payload);
    const onStatus = (payload: unknown) => updateMatch('match:status', payload);
    const onClock = (payload: unknown) => updateMatch('match:clock', payload);
    const onEvent = (payload: unknown) => updateMatch('match:event', payload);

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onDisconnect);
    socket.on('match:score', onScore);
    socket.on('match:status', onStatus);
    socket.on('match:clock', onClock);
    socket.on('match:event', onEvent);
    if (socket.connected) onConnect();

    return () => {
      socket.emit('match:leave', { matchId });
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onDisconnect);
      socket.off('match:score', onScore);
      socket.off('match:status', onStatus);
      socket.off('match:clock', onClock);
      socket.off('match:event', onEvent);
      socket.disconnect();
    };
  }, [language, matchId, setMatch]);
  return connected;
}
