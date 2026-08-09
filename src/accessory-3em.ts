import {
  Service,
  PlatformAccessory,
} from 'homebridge';
import axios from 'axios';
import { ShellyGen1234Platform } from './platform';
import { ShellyUtils } from './utils';


export class Accessory3EM {
  private phaseA: Service;
  private phaseB: Service;
  private phaseC: Service;
  private readonly ip: string;
  private readonly name: string;
  private readonly utils: ShellyUtils;

  constructor(
    private readonly platform: ShellyGen1234Platform,
    private readonly accessory: PlatformAccessory,
    private readonly info: any,
  ) {
    this.ip = info.ip;
    this.name = info.name;
    this.utils = new ShellyUtils(this.platform);

    this.platform.log.info(`Initialisiere 3EM: ${this.name}`);

    this.phaseA =
      this.accessory.getService('Phase A') ||
      this.accessory.addService(this.platform.api.hap.Service.Outlet, `${this.name} Phase A`);

    this.phaseB =
      this.accessory.getService('Phase B') ||
      this.accessory.addService(this.platform.api.hap.Service.Outlet, `${this.name} Phase B`);

    this.phaseC =
      this.accessory.getService('Phase C') ||
      this.accessory.addService(this.platform.api.hap.Service.Outlet, `${this.name} Phase C`);

    setInterval(() => this.updateState(), this.platform.pollingInterval);

  }

  private async fetchState(): Promise<any | null> {
    const res = await this.utils.httpGet(`http://${this.ip}/status`);

    if (!res) return null;

    return {
      pA: res.emeters?.[0]?.power ?? res.a?.power ?? 0,
      pB: res.emeters?.[1]?.power ?? res.b?.power ?? 0,
      pC: res.emeters?.[2]?.power ?? res.c?.power ?? 0,
    };
  }

private async updateState() {
  try {
    // fetchState() nutzt safeRequest() + Timeout + Logging
    const s = await this.fetchState();

    // 6️⃣ Graceful Degradation: Gerät offline?
    if (!s) {
      this.utils.log('warn', `${this.name} ist offline`);

      this.utils.handleOffline(this.phaseA);
      this.utils.handleOffline(this.phaseB);
      this.utils.handleOffline(this.phaseC);

      return;
    }

    // Gerät ist online
    this.utils.handleOnline(this.phaseA);
    this.utils.handleOnline(this.phaseB);
    this.utils.handleOnline(this.phaseC);

    // 9️⃣ Logging-Level
    this.utils.log(
      'debug',
      `3EM Update für ${this.name}: A=${s.pA}W, B=${s.pB}W, C=${s.pC}W`
    );

    // Phase A
    this.phaseA.updateCharacteristic(
      this.platform.api.hap.Characteristic.CurrentConsumption,
      s.pA,
    );

    // Phase B
    this.phaseB.updateCharacteristic(
      this.platform.api.hap.Characteristic.CurrentConsumption,
      s.pB,
    );

    // Phase C
    this.phaseC.updateCharacteristic(
      this.platform.api.hap.Characteristic.CurrentConsumption,
      s.pC,
    );

  } catch (err: any) {
    // 8️⃣ Retry steckt in fetchState()
    this.utils.log('error', `UpdateState Fehler bei ${this.name}: ${err.message}`);
  }
}

}
