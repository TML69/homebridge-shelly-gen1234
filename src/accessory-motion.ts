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

    // register the interval with the platform so it can be cleared on shutdown
    const timer = setInterval(() => this.updateState(), this.platform.pollingInterval);
    this.platform.registerAccessoryTimer(this.accessory.UUID, timer);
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

    // Gen1: stick with /status
    if (this.info.gen === 1) {
      const res = await this.utils.httpGet(`http://${this.ip}/status`);
      if (!res) return null;

      return {
        motion: res.motion ?? false,
        lux: res.lux ?? 0.1,
        battery: res.battery ?? 100,
      };
    }

    // Gen2/3/4: try HTTP /status first (some devices still expose it), then RPC fallback
    const httpRes = await this.utils.httpGet(`http://${this.ip}/status`);
    if (httpRes) {
      return {
        motion: httpRes.motion ?? httpRes.motion_detected ?? false,
        lux: httpRes.lux ?? httpRes.light ?? 0.1,
        battery: httpRes.battery ?? httpRes.batt ?? 100,
      };
    }

    // RPC fallback: attempt a sensor RPC and normalize common shapes.
    // (Some Gen2/3/4 devices expose sensor state via RPC; normalize whatever we get.)
    const rpcRes = await this.utils.httpPost(`http://${this.ip}/rpc/Sensor.Get`, { id: 0 });
    if (!rpcRes) return null;

    return {
      motion: rpcRes.motion ?? rpcRes.motion_detected ?? rpcRes.value?.motion ?? false,
      lux: rpcRes.lux ?? rpcRes.light ?? rpcRes.value?.lux ?? 0.1,
      battery: rpcRes.battery ?? rpcRes.batt ?? rpcRes.value?.battery ?? 100,
    };
  }

}
