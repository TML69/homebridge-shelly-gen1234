import {
  Service,
  PlatformAccessory,
  CharacteristicValue,
} from 'homebridge';
import { ShellyGen1234Platform } from './platform';
import { ShellyUtils } from './utils';


export class AccessoryBluMotion {
  private motionService: Service;
  private luxService: Service;
  private batteryService: Service;
  private readonly name: string;

  constructor(
    private readonly platform: ShellyGen1234Platform,
    private readonly accessory: PlatformAccessory,
    private readonly info: any,
  ) {
    this.name = info.name;

    this.platform.log.info(`Initialisiere BLU Motion (Stub): ${this.name}`);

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
  }

  private async getMotion(): Promise<CharacteristicValue> {
    // TODO: BLE-Integration
    return false;
  }

  private async getLux(): Promise<CharacteristicValue> {
    // TODO: BLE-Integration
    return 0.1;
  }

  private async getBattery(): Promise<CharacteristicValue> {
    // TODO: BLE-Integration
    return 100;
  }
}
