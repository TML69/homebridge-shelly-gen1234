import {
  Service,
  PlatformAccessory,
  CharacteristicValue,
} from 'homebridge';
import { ShellyGen1234Platform } from './platform';
import { ShellyUtils } from './utils';


export class AccessorySwitch {
  private service: Service;
  private powerService?: Service;
  private readonly ip: string;
  private readonly type: string;
  private readonly name: string;
  private readonly utils: ShellyUtils;
  private _timer?: NodeJS.Timeout;

  constructor(
    private readonly platform: ShellyGen1234Platform,
    private readonly accessory: PlatformAccessory,
    private readonly info: any,
  ) {
    this.ip = info.ip;
    this.type = info.type;
    this.name = info.name;
    this.utils = new ShellyUtils(this.platform);

    this.platform.log.info(`Initialisiere Switch Accessory: ${this.name} (${this.type})`);

    // HomeKit Switch Service
    this.service =
      this.accessory.getService(this.platform.api.hap.Service.Switch) ||
      this.accessory.addService(this.platform.api.hap.Service.Switch, this.name);

    this.service
      .getCharacteristic(this.platform.api.hap.Characteristic.On)
      .onSet(this.setOn.bind(this))
      .onGet(this.getOn.bind(this));

    // Optional: PowerMeter (PM-Geräte)
    if (this.hasPowerMeter()) {
      this.powerService =
        this.accessory.getService(this.platform.api.hap.Service.Outlet) ||
        this.accessory.addService(this.platform.api.hap.Service.Outlet, `${this.name} Power`);

      this.powerService
        .getCharacteristic(this.platform.api.hap.Characteristic.CurrentConsumption)
        .onGet(this.getPower.bind(this));
    }

    // Polling
    this._timer = setInterval(() => this.updateState(), this.platform.pollingInterval);
    this.platform.registerAccessoryTimer(this.accessory.UUID, this._timer);

  }

  private hasPowerMeter(): boolean {
    return [
      'shellyplus1pm',
      'shellyplus2pm',
      'shelly1pmgen3',
      'shelly2pmg3',
      'shellypmminigen3',
    ].includes(this.type.toLowerCase());
  }

  // -----------------------------
  // HomeKit: GET On
  // -----------------------------
  private async getOn(): Promise<CharacteristicValue> {
    try {
      const state = await this.fetchState();
      return state?.ison ?? false;
    } catch (err) {
      this.platform.log.error(`Fehler beim Lesen des Switch-Zustands (${this.name})`);
      return false;
    }
  }

  // -----------------------------
  // HomeKit: SET On
  // -----------------------------
  private async setOn(value: CharacteristicValue) {
    try {
      if (this.info.gen === 1) {
        // Gen1 HTTP
        await this.utils.httpGet(`http://${this.ip}/relay/0?turn=${value ? 'on' : 'off'}`);
      } else {
        // Gen2/3/4 RPC
        await this.utils.httpPost(`http://${this.ip}/rpc/Switch.Set`, {
          id: 0,
          on: value ? true : false,
        });
      }
    } catch (err) {
      this.platform.log.error(`Fehler beim Setzen des Switch-Zustands (${this.name})`);
    }
  }

  // -----------------------------
  // PowerMeter
  // -----------------------------
  private async getPower(): Promise<number> {
    try {
      const state = await this.fetchState();
      return state?.power ?? 0;
    } catch (err) {
      return 0;
    }
  }

  // -----------------------------
  // Polling
  // -----------------------------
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
     this.utils.log('debug', `UpdateState für ${this.name}: ison=${state.ison}, power=${state.power}`);

     // Switch-Zustand aktualisieren
     this.service.updateCharacteristic(
       this.platform.api.hap.Characteristic.On,
       state.ison,
     );

     // PowerMeter (falls vorhanden)
     if (this.powerService && state.power !== undefined) {
       this.powerService.updateCharacteristic(
         this.platform.api.hap.Characteristic.CurrentConsumption,
         state.power,
       );
     }

   } catch (err: any) {
     // 8️⃣ Retry-Mechanismus greift bereits in fetchState()
     // Hier nur Logging
     this.utils.log('error', `UpdateState Fehler bei ${this.name}: ${err.message}`);
   }
 }


  // -----------------------------
  // Shelly State Fetch (HTTP + RPC)
  // -----------------------------
 private async fetchState(): Promise<any | null> {

   // 7️⃣ + 8️⃣ + 9️⃣: httpGet/httpPost nutzen (Timeout + Retry + Logging)
   if (this.info.gen === 1) {
     const res = await this.utils.httpGet(`http://${this.ip}/status`);
     if (!res) return null; // 6️⃣ Graceful Degradation: offline melden

     return {
       ison: res.relays?.[0]?.ison ?? false,
       power: res.meters?.[0]?.power ?? 0,
     };
   }

   // Gen2/3/4 RPC
   const res = await this.utils.httpPost(`http://${this.ip}/rpc/Switch.GetStatus`, {
     id: 0,
   });

   if (!res) return null; // 6️⃣ offline

   return {
     ison: res.output ?? false,
     power: res.apower ?? 0,
   };
 }

}
