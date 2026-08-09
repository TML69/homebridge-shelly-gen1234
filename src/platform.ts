import {
  API,
  DynamicPlatformPlugin,
  Logger,
  PlatformAccessory,
  PlatformConfig,
} from 'homebridge';

import axios from 'axios';

import { AccessorySwitch } from './accessory-switch';
import { AccessoryPowerMeter } from './accessory-powermeter';
import { AccessoryFlood } from './accessory-flood';
import { AccessoryMotion } from './accessory-motion';
import { AccessoryBluMotion } from './accessory-blu-motion';
import { Accessory3EM } from './accessory-3em';

const PLUGIN_NAME = 'homebridge-shelly-gen1234';
const PLATFORM_NAME = 'ShellyGen1234';

export = (api: API) => {
  api.registerPlatform(PLATFORM_NAME, ShellyGen1234Platform);
};

export class ShellyGen1234Platform implements DynamicPlatformPlugin {
  private readonly accessories: PlatformAccessory[] = [];

  // Konfiguration
  public pollingInterval: number;
  public loggingLevel: string;
  public deviceTypes: any;

  constructor(
    private readonly log: Logger,
    private readonly config: PlatformConfig,
    private readonly api: API,
  ) {
    this.log.info('ShellyGen1234 Plattform initialisiert');

    // Konfigurationswerte laden
    this.pollingInterval = this.config.pollingInterval || 5000;
    this.loggingLevel = this.config.logging || 'info';
    this.deviceTypes = this.config.deviceTypes || {
      switch: true,
      powermeter: true,
      flood: true,
      motion: true,
      bluMotion: true,
      threeEM: true,
    };

    this.api.on('didFinishLaunching', () => {
      this.logLevel('info', 'Homebridge gestartet – beginne Shelly Discovery');
      this.discoverDevices();
    });
  }

  // Logging-Level-Filter
  public logLevel(level: string, msg: string) {
    const levels = ['debug', 'info', 'warn', 'error'];
    const current = levels.indexOf(this.loggingLevel);
    const incoming = levels.indexOf(level);

    if (incoming >= current) {
      // avoid indexing error on Logger type
      (this.log as any)[level]?.(msg);
    }
  }

  configureAccessory(accessory: PlatformAccessory) {
    this.logLevel('debug', `Accessory geladen: ${accessory.displayName}`);
    this.accessories.push(accessory);
  }

  // ---------------------------------------------------------
  // DEVICE DISCOVERY
  // ---------------------------------------------------------
  private async discoverDevices() {
    const manualDevices = this.config.devices || [];
    const ipsToCheck: string[] = [];

    // Manuelle IPs zuerst
    for (const d of manualDevices) {
      ipsToCheck.push(d.ip);
    }

    // Automatische Discovery im Fritzbox-Netz
    for (let i = 1; i <= 254; i++) {
      ipsToCheck.push(`192.168.178.${i}`);
    }

    this.logLevel('info', `Prüfe ${ipsToCheck.length} IPs…`);

    for (const ip of ipsToCheck) {
      try {
        const info = await this.tryShellyDiscovery(ip);
        if (!info) continue;

        const uuid = this.api.hap.uuid.generate('shelly-' + info.mac);
        let accessory = this.accessories.find(a => a.UUID === uuid);

        if (!accessory) {
          accessory = new this.api.platformAccessory(info.name, uuid);
          this.api.registerPlatformAccessories(PLUGIN_NAME, PLATFORM_NAME, [accessory]);
          this.logLevel('info', `Neues Shelly Accessory registriert: ${info.name} (${info.type})`);
        } else {
          this.logLevel('debug', `Shelly Accessory aktualisiert: ${info.name}`);
        }

        this.setupAccessory(accessory, info);

      } catch (err: any) {
        this.logLevel('debug', `IP ${ip} antwortet nicht`);
      }
    }

    this.logLevel('info', 'Shelly Discovery abgeschlossen');
  }

  // ---------------------------------------------------------
  // Shelly-Erkennung (RPC + HTTP)
  // ---------------------------------------------------------
  private async tryShellyDiscovery(ip: string): Promise<any | null> {
    // RPC (Gen2/3/4)
    try {
      const rpc = await axios.get(`http://${ip}/rpc/Shelly.GetDeviceInfo`, { timeout: 1500 });
      if (rpc.data && rpc.data.mac) {
        return {
          ip,
          mac: rpc.data.mac,
          name: rpc.data.name || rpc.data.model,
          type: rpc.data.model,
          gen: rpc.data.generation || 2,
        };
      }
    } catch (_) {}

    // HTTP Gen1
    try {
      const http = await axios.get(`http://${ip}/status`, { timeout: 1500 });
      if (http.data && http.data.mac) {
        return {
          ip,
          mac: http.data.mac,
          name: http.data.name || 'Shelly Gen1',
          type: http.data.type || 'gen1',
          gen: 1,
        };
      }
    } catch (_) {}

    return null;
  }

  // ---------------------------------------------------------
  // Accessory-Mapping
  // ---------------------------------------------------------
  private setupAccessory(accessory: PlatformAccessory, info: any) {
    const type = info.type.toLowerCase();

    // SWITCH
    if (
      ['shelly1', 'shellyplus1pm', 'shelly1pmgen3', 'shelly2pmg3', 'shellyplus2pm'].includes(type)
    ) {
      if (!this.deviceTypes.switch) return;
      new AccessorySwitch(this, accessory, info);
      return;
    }

    // POWERMETER
    if (
      ['shellypmminigen3', 'shellyplus1pm', 'shellyplus2pm'].includes(type)
    ) {
      if (!this.deviceTypes.powermeter) return;
      new AccessoryPowerMeter(this, accessory, info);
      return;
    }

    // FLOOD
    if (type.includes('flood')) {
      if (!this.deviceTypes.flood) return;
      new AccessoryFlood(this, accessory, info);
      return;
    }

    // MOTION
    if (type.includes('motion2')) {
      if (!this.deviceTypes.motion) return;
      new AccessoryMotion(this, accessory, info);
      return;
    }

    // BLU MOTION
    if (type.includes('blumotion')) {
      if (!this.deviceTypes.bluMotion) return;
      new AccessoryBluMotion(this, accessory, info);
      return;
    }

    // 3EM
    if (type.includes('3em')) {
      if (!this.deviceTypes.threeEM) return;
      new Accessory3EM(this, accessory, info);
      return;
    }

    this.logLevel('warn', `Unbekannter Shelly-Typ: ${info.type}`);
  }
}
