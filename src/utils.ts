import axios from 'axios';
import { ShellyGen1234Platform } from './platform';

export class ShellyUtils {

  constructor(private readonly platform: ShellyGen1234Platform) {}

  // ---------------------------------------------------------
  // Logging-Level-Filter
  // ---------------------------------------------------------
  log(level: string, msg: string) {
    const allowed = ['debug', 'info', 'warn', 'error'];
    const current = allowed.indexOf(this.platform.loggingLevel);
    const incoming = allowed.indexOf(level);

    if (incoming >= current) {
      (this.platform.log as any)[level](msg);
    }
  }

  // ---------------------------------------------------------
  // Retry-Mechanismus
  // ---------------------------------------------------------
  async safeRequest(fn: Function, retries = 2): Promise<any> {
    for (let i = 0; i < retries; i++) {
      try {
        return await fn();
      } catch (err: any) {
        this.log('warn', `Request failed (attempt ${i + 1}): ${err.message || err}`);
      }
    }
    return null;
  }

  // ---------------------------------------------------------
  // HTTP GET mit Timeout + Logging
  // ---------------------------------------------------------
  async httpGet(url: string): Promise<any | null> {
    return this.safeRequest(async () => {
      this.log('debug', `GET ${url}`);
      const res = await axios.get(url, { timeout: 1500 });
      return res.data;
    });
  }

  // ---------------------------------------------------------
  // HTTP POST mit Timeout + Logging
  // ---------------------------------------------------------
  async httpPost(url: string, body: any): Promise<any | null> {
    return this.safeRequest(async () => {
      this.log('debug', `POST ${url}`);
      const res = await axios.post(url, body, { timeout: 1500 });
      return res.data;
    });
  }

  // ---------------------------------------------------------
  // Graceful Degradation (StatusFault setzen)
  // ---------------------------------------------------------
  handleOffline(service: any) {
    service.updateCharacteristic(
      this.platform.api.hap.Characteristic.StatusFault,
      1
    );
  }

  handleOnline(service: any) {
    service.updateCharacteristic(
      this.platform.api.hap.Characteristic.StatusFault,
      0
    );
  }
}
