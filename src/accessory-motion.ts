import {
  Service,
  PlatformAccessory,
  CharacteristicValue,
} from 'homebridge';
import { ShellyGen1234Platform } from './platform';
import { ShellyUtils } from './utils';


export class AccessoryMotion {
  private motionService: Service;
  private luxService: Service;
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

    this.platform.log.info(`Initialisiere Motion Sensor: ${this.name}`);

    this.motionService =
      this.accessory.getService(Service.MotionSensor) ||
      this.accessory.addService(Service.MotionSensor, this.name);

    this.luxService =
      this.accessory.getService(Service.LightSensor) ||
      this.accessory.addService(Service.LightSensor, `${this.name} Helligkeit`);

    this.batteryService =
      this.accessory.getService(Service.BatteryService) ||
      this.accessory.addService(Service.BatteryService, `${this.name} Batterie`);

    this.motionService
      .getCharacteristic(this.platform.api.hap.Characteristic.MotionDetected)
      .onGet(this.getMotion.bind(this));

    this.luxService
      .getCharacteristic(this.platform.api.hap.Characteristic.CurrentAmbientLightLevel)
      .onGet(this.getLux.bind(this));

    this.batteryService
      .getCharacteristic(this.platform.api.hap.Characteristic.BatteryLevel)
      .onGet(this.getBattery.bind(this));

    setInterval(() => this.updateState(), this.platform.pollingInterval);

  }

  private async getMotion(): Promise<CharacteristicValue> {
    try {
      const s = await this.fetchState();
      if (!s) return false;
      return !!s.motion;
    } catch {
      return false;
    }
  }

  private async getLux(): Promise<CharacteristicValue> {
    try {
      const s = await this.fetchState();
      return s ? (s.lux ?? 0.1) : 0.1;
    } catch {
      return 0.1;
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

      this.utils.handleOffline(this.motionService);
      this.utils.handleOffline(this.luxService);
      this.utils.handleOffline(this.batteryService);

      return;
    }

    // Gerät ist online
    this.utils.handleOnline(this.motionService);
    this.utils.handleOnline(this.luxService);
    this.utils.handleOnline(this.batteryService);

    // 9️⃣ Logging-Level
    this.utils.log(
      'debug',
      `Motion Update für ${this.name}: motion=${s.motion}, lux=${s.lux}, battery=${s.battery}`
    );

    // Motion
    this.motionService.updateCharacteristic(
      this.platform.api.hap.Characteristic.MotionDetected,
      s.motion ? true : false,
    );

    // Lux
    this.luxService.updateCharacteristic(
      this.platform.api.hap.Characteristic.CurrentAmbientLightLevel,
      s.lux ?? 0.1,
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
    motion: res.motion ?? false,
    lux: res.lux ?? 0.1,
    battery: res.battery ?? 100,
  };
}

}
