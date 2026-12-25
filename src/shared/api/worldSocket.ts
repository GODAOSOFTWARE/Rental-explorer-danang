/**
 * Real-time WebSocket client for `/api/ws/world` (Axum + Tokio).
 * Connects directly from pure TypeScript Three.js engine classes — zero React/Vue
 * Proxy reactivity overhead on 60 FPS position updates.
 */

import type { WorldSceneId, WorldWsIncoming, WorldWsOutgoing } from './contracts';

export interface WorldSocketHandlers {
  onMessage: (msg: WorldWsIncoming) => void;
  onStatusChange?: (connected: boolean) => void;
}

export class WorldRealtimeClient {
  private ws: WebSocket | null = null;
  private closedByCaller = false;
  private reconnectTimer: number | null = null;
  private lastSentAt = 0;

  constructor(private readonly handlers: WorldSocketHandlers) {}

  connect(): void {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    this.closedByCaller = false;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${protocol}//${window.location.host}/api/ws/world`;

    try {
      const socket = new WebSocket(url);
      this.ws = socket;

      socket.onopen = () => {
        this.handlers.onStatusChange?.(true);
      };

      socket.onmessage = (evt) => {
        try {
          const parsed = JSON.parse(String(evt.data)) as WorldWsIncoming;
          this.handlers.onMessage(parsed);
        } catch {
          // Ignore malformed frames safely
        }
      };

      socket.onclose = () => {
        this.handlers.onStatusChange?.(false);
        this.ws = null;
        if (!this.closedByCaller) {
          this.reconnectTimer = window.setTimeout(() => this.connect(), 3000);
        }
      };

      socket.onerror = () => {
        socket.close();
      };
    } catch {
      this.handlers.onStatusChange?.(false);
    }
  }

  private send(payload: WorldWsOutgoing): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify(payload));
  }

  join(uid: string, displayName: string, scene: WorldSceneId): void {
    this.send({ type: 'join', uid, display_name: displayName, scene });
  }

  /** Throttled intent update (~15 Hz max) so server & network stay crisp */
  sendMove(uid: string, scene: WorldSceneId, x: number, y: number, z: number, yaw: number): void {
    const now = performance.now();
    if (now - this.lastSentAt < 65) return;
    this.lastSentAt = now;
    this.send({ type: 'move', uid, scene, x, y, z, yaw });
  }

  disconnect(): void {
    this.closedByCaller = true;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.ws?.close();
    this.ws = null;
  }
}
