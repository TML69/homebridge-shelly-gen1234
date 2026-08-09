import {
  Service,
  PlatformAccessory,
  CharacteristicValue,
} from 'homebridge';
import { ShellyGen1234Platform } from './platform';
import { ShellyUtils } from './utils';


export class AccessoryPowerMeter {
  private service: Service;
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

    this.platform.log.info(`Initialisiere PowerMeter: ${this.name}`);

    this.service =
      this.accessory.getService('Power Meter') ||
      this.accessory.addService(Service.Outlet, `${this.name} Power`);

    this.service
      .getCharacteristic(this.platform.api.hap.Characteristic.CurrentConsumption)
      .onGet(this.getPower.bind(this));

    // register the interval with the platform so it can be cleared on shutdown
    const timer = setInterval(() => this.updateState(), this.platform.pollingInterval);
    this.platform.registerAccessoryTimer(this.accessory.UUID, timer);
  }

  private async getPower(): Promise<CharacteristicValue> {
    try {
      const state = await this.fetchState();
      if (!state) return 0;
      return state.power || 0;
    } catch {
      return 0;
    }
  }

  private async updateState() {
    try {
      const state = await this.fetchState();

      // 6️⃣ Graceful Degradation: Gerät offline?
      if (!state) {
        this.utils.log('warn', `${this.name} ist offline`);
        this.utils.handleOffline(this.service);
        return;
      }

      // Gerät ist online
      this.utils.handleOnline(this.service);

      // 9️⃣ Logging-Level
      this.utils.log('debug', `PowerMeter Update für ${this.name}: power=${state.power}`);

      // Power-Wert aktualisieren
      this.service.updateCharacteristic(
        this.platform.api.hap.Characteristic.CurrentConsumption,
        state.power || 0,
      );

    } catch (err: any) {
      // 8️⃣ Retry steckt in fetchState()
      this.utils.log('error', `UpdateState Fehler bei ${this.name}: ${err.message}`);
    }
  }


  private async fetchState(): Promise<any | null> {

    // Gen1 Geräte
    if (this.info.gen === 1) {
      const res = await this.utils.httpGet(`http://${this.ip}/status`);
      if (!res) return null; // Gerät offline → updateState() setzt StatusFault

      return {
        power: res.meters?.[0]?.power ?? 0,
      };
    }

    // Gen2/3/4 RPC
    const res = await this.utils.httpPost(`http://${this.ip}/rpc/Switch.GetStatus`, {
      id: 0,
    });

    if (!res) return null; // Gerät offline

    return {
      power: res.apower ?? 0,
    };
  }

}
