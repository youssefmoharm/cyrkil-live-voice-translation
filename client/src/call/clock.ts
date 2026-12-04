/**
 * Estimates the offset between this phone's clock and the server's, so the
 * two phones' timestamps can be compared for latency (NTP-style: keep the
 * sample with the shortest round trip).
 */
export class ServerClock {
  private offset = 0;
  private bestRtt = Infinity;

  onPong(clientTime: number, serverTime: number, receivedAt = Date.now()): void {
    const rtt = receivedAt - clientTime;
    // Re-accept slightly worse samples over time so drift is followed.
    if (rtt <= this.bestRtt * 1.5) {
      this.bestRtt = Math.min(this.bestRtt, rtt);
      this.offset = serverTime - (clientTime + rtt / 2);
    }
  }

  /** Converts a local Date.now()-style timestamp to server time. */
  toServer(localMs: number): number {
    return Math.round(localMs + this.offset);
  }

  now(): number {
    return this.toServer(Date.now());
  }
}
