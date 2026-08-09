import {
  Service,
  PlatformAccessory,
  CharacteristicValue,
} from 'homebridge';
import { ShellyGen1234Platform } from './platform';
import { ShellyUtils } from './utils';


export class AccessoryFlood {
  private leakService: Service;
  private tempService: Service;
  private batteryService: Service;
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

    this.platform.log.info(`Initialisiere Flood Sensor: ${this.name}`);

    this.leakService =
      this.accessory.getService(Service.LeakSensor) ||
      this.accessory.addService(Service.LeakSensor, this.name);

    this.tempService =
      this.accessory.getService(Service.TemperatureSensor) ||
      this.accessory.addService(Service.TemperatureSensor, `${this.name} Temperatur`);

    this.batteryService =
      this.accessory.getService(Service.BatteryService) ||
      this.accessory.addService(Service.BatteryService, `${this.name} Batterie`);

    this.leakService
      .getCharacteristic(this.platform.api.hap.Characteristic.LeakDetected)
      .onGet(this.getLeak.bind(this));

    this.tempService
      .getCharacteristic(this.platform.api.hap.Characteristic.CurrentTemperature)
      .onGet(this.getTemp.bind(this));

    this.batteryService
      .getCharacteristic(this.platform.api.hap.Characteristic.BatteryLevel)
      .onGet(this.getBattery.bind(this));

    setInterval(() => this.updateState(), this.platform.pollingInterval);

  }

  private async getLeak(): Promise<CharacteristicValue> {
    try {
      const s = await this.fetchState();
      if (!s) return 0;
      return s.leak ? 1 : 0;
    } catch {
      return 0;
    }
  }

  private async getTemp(): Promise<CharacteristicValue> {
    try {
      const s = await this.fetchState();
      return s ? (s.temp ?? 0) : 0;
    } catch {
      return 0;
    }
  }

  private async getBattery(): Promise<CharacteristicValue> {
    try {
      const s = await this.fetchState();
      return s ? (s.battery ?? 100) : 100;
    } catch {
      return 100;
    }
  }

private async updateState() {
  try {
    const s = await this.fetchState();

    // 6️⃣ Graceful Degradation: Gerät offline?
    if (!s) {
      this.utils.log('warn', `${this.name} ist offline`);

      this.utils.handleOffline(this.leakService);
      this.utils.handleOffline(this.tempService);
      this.utils.handleOffline(this.batteryService);

      return;
    }

    // Gerät ist online
    this.utils.handleOnline(this.leakService);
    this.utils.handleOnline(this.tempService);
    this.utils.handleOnline(this.batteryService);

    // 9️⃣ Logging-Level
    this.utils.log(
      'debug',
      `Flood Update für ${this.name}: leak=${s.leak}, temp=${s.temp}, battery=${s.battery}`
    );

    // Leak
    this.leakService.updateCharacteristic(
      this.platform.api.hap.Characteristic.LeakDetected,
      s.leak ? 1 : 0,
    );

    // Temperatur
    this.tempService.updateCharacteristic(
      this.platform.api.hap.Characteristic.CurrentTemperature,
      s.temp ?? 0,
    );

    // Batterie
    this.batteryService.updateCharacteristic(
      this.platform.api.hap.Characteristic.BatteryLevel,
      s.battery ?? 100,
    );

  } catch (err: any) {
    // 8️⃣ Retry steckt in fetchState()
    this.utils.log('error', `UpdateState Fehler bei ${this.name}: ${err.message}`);
  }
}


private async fetchState(): Promise<any | null> {

  // 7️⃣ + 8️⃣ + 9️⃣: httpGet nutzen (Timeout + Retry + Logging)
  const res = await this.utils.httpGet(`http://${this.ip}/status`);

  // 6️⃣ Graceful Degradation: Gerät offline?
  if (!res) return null;

  return {
    leak: res.flood ?? false,
    temp: res.temperature ?? 0,
    battery: res.battery ?? 100,
  };
}

}
