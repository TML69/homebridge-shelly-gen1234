import axios from 'axios';
import type { ShellyGen1234Platform } from './platform';

export const axiosInstance = axios.create({ timeout: 1500 });

export class ShellyUtils {

  constructor(private readonly platform: ShellyGen1234Platform) {}

  // ---------------------------------------------------------
  // Logging-Level-Filter
  // ---------------------------------------------------------
  log(level: string, msg: string) {
    const allowed = ['debug', 'info', 'warn', 'error'];
    const currentLevel = allowed.includes(this.platform.loggingLevel)
      ? this.platform.loggingLevel
      : 'info';

    const current = allowed.indexOf(currentLevel);
    const incoming = allowed.indexOf(level);

    if (incoming >= current) {
      try {
        (this.platform.log as any)[level]?.(msg);
      } catch {
        // fallback
        (this.platform.log as any).info(msg);
      }
    }
  }

  // ---------------------------------------------------------
  // Retry-Mechanismus mit einfachem Backoff
  // ---------------------------------------------------------
  async safeRequest<T>(fn: () => Promise<T>, retries = 2, baseDelay = 100): Promise<T | null> {
    let lastErr: any = null;
    for (let i = 0; i < retries; i++) {
      try {
        return await fn();
      } catch (err: any) {
        lastErr = err;
        this.log('warn', `Request failed (attempt ${i + 1}): ${err?.message ?? err}`);
        // exponential backoff
        const delay = baseDelay * Math.pow(2, i);
        await new Promise(res => setTimeout(res, delay));
      }
    }
    this.log('debug', `All retries failed: ${lastErr?.message ?? lastErr}`);
    return null;
  }

  // ---------------------------------------------------------
  // HTTP GET mit Timeout + Logging
  // ---------------------------------------------------------
  async httpGet(url: string): Promise<any | null> {
    return this.safeRequest(async () => {
      this.log('debug', `GET ${url}`);
      const res = await axiosInstance.get(url);
      return res.data;
    });
  }

  // ---------------------------------------------------------
  // HTTP POST mit Timeout + Logging
  // ---------------------------------------------------------
  async httpPost(url: string, body: any): Promise<any | null> {
    return this.safeRequest(async () => {
      this.log('debug', `POST ${url}`);
      const res = await axiosInstance.post(url, body);
      return res.data;
    });
  }

  // ---------------------------------------------------------
  // Graceful Degradation (StatusFault setzen)
  // ---------------------------------------------------------
  handleOffline(service: any) {
    try {
      service.updateCharacteristic(
        this.platform.api.hap.Characteristic.StatusFault,
        1
      );
    } catch (e) {
      this.log('warn', `handleOffline failed: ${e}`);
    }
  }

  handleOnline(service: any) {
    try {
      service.updateCharacteristic(
        this.platform.api.hap.Characteristic.StatusFault,
        0
      );
    } catch (e) {
      this.log('warn', `handleOnline failed: ${e}`);
    }
  }
}
