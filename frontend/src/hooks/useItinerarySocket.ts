"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { readToken, websocketUrl } from "@/services/api/client";

export interface Collaborator {
  connection_id: string;
  user_id?: string;
  name: string;
  color?: string;
  cursor?: { item_id?: string; day_number?: number } | null;
}

export type CollaborationEvent =
  | { type: "presence.join"; payload: Collaborator }
  | { type: "presence.leave"; payload: { connection_id: string } }
  | { type: "item.moved"; payload: { item_id: string; day_number: number; sequence_order: number } }
  | { type: "item.swapped"; payload: { item_id: string; replacement_poi_id?: string } }
  | { type: "itinerary.updated"; payload: { itinerary_id: string; revision?: number } }
  | { type: "cursor.moved"; payload: { item_id: string; day_number: number } };

/**
 * Live collaboration channel for one itinerary.
 *
 * TODO: Connect to FastAPI WebSocket endpoint `${WS_BASE_URL}/ws/itineraries/{id}`.
 * The backend is expected to send `presence.state` on connect and broadcast the
 * events above. Until it exists the hook stays disconnected and the UI degrades
 * to the REST share link, with no fake collaborators.
 */
export function useItineraryCollaboration(itineraryId?: string) {
  const [isConnected, setIsConnected] = useState(false);
  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
  const [lastEvent, setLastEvent] = useState<CollaborationEvent | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const retryRef = useRef(0);
  const timersRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!itineraryId || typeof window === "undefined") return;

    let disposed = false;

    const connect = () => {
      if (disposed) return;
      const token = readToken();
      const url = websocketUrl(`/ws/itineraries/${itineraryId}`);
      let socket: WebSocket;
      try {
        socket = new WebSocket(token ? `${url}?token=${encodeURIComponent(token)}` : url);
      } catch {
        return;
      }
      socketRef.current = socket;

      socket.onopen = () => {
        if (disposed) return;
        retryRef.current = 0;
        setIsConnected(true);
        // TODO: backend handshake — send the current revision so the server can
        // reconcile edits made while this client was offline.
        socket.send(JSON.stringify({ type: "client.hello", payload: { itinerary_id: itineraryId } }));
      };

      socket.onmessage = (message) => {
        try {
          const event = JSON.parse(message.data as string) as
            | CollaborationEvent
            | { type: "presence.state"; payload: Collaborator[] };

          if (event.type === "presence.state") {
            setCollaborators(event.payload);
            return;
          }
          if (event.type === "presence.leave") {
            setCollaborators((prev) =>
              prev.filter((c) => c.connection_id !== event.payload.connection_id),
            );
            return;
          }
          if (event.type === "presence.join") {
            setCollaborators((prev) => [
              ...prev.filter((c) => c.connection_id !== event.payload.connection_id),
              event.payload,
            ]);
            return;
          }
          setLastEvent(event as CollaborationEvent);
        } catch {
          // Ignore non-JSON frames.
        }
      };

      socket.onerror = () => socket.close();

      socket.onclose = () => {
        setIsConnected(false);
        setCollaborators([]);
        if (disposed) return;
        // Back off, then stop after four attempts: an offline backend should not
        // flood the console. A reload (or navigation) retries from scratch.
        if (retryRef.current >= 4) return;
        retryRef.current += 1;
        const delay = Math.min(1000 * 2 ** retryRef.current, 15000);
        timersRef.current = setTimeout(connect, delay);
      };
    };

    connect();

    return () => {
      disposed = true;
      if (timersRef.current) clearTimeout(timersRef.current);
      socketRef.current?.close();
      socketRef.current = null;
      setIsConnected(false);
      setCollaborators([]);
    };
  }, [itineraryId]);

  const sendUpdate = useCallback((event: CollaborationEvent) => {
    const socket = socketRef.current;
    if (!socket || socket.readyState !== WebSocket.OPEN) return false;
    socket.send(JSON.stringify(event));
    return true;
  }, []);

  return { isConnected, collaborators, sendUpdate, lastEvent };
}

/** Alias kept for call sites that prefer the socket name. */
export const useItinerarySocket = useItineraryCollaboration;
