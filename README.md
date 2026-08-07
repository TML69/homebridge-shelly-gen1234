# homebridge-shelly-gen1234
Unified Shelly plugin for Homebridge 2.0 (Gen1–Gen4, BLU, Flood, Motion, 3EM)

**homebridge-shelly-gen1234** is a modern, unified Homebridge plugin that supports all Shelly device generations, including:

- Gen1 (HTTP API)
- Gen2 / Gen3 / Gen4 (RPC API)
- Shelly BLU Motion (BLE)
- Shelly Flood
- Shelly Motion / Motion 2
- Shelly 3EM / EM
- Shelly Plus / Pro / Mini / Plug / 1PM / 2.5 / i4 / i4DC
- and many more.

The plugin is built for Homebridge 2.0, supports Child Bridges, and includes robust stability features such as timeouts, retry logic, offline detection, and HomeKit StatusFault reporting.

---

## ✨ Features

- Automatic device discovery  
- Full support for Shelly HTTP and RPC APIs  
- Support for Shelly BLU Motion (BLE)  
- Support for Shelly Flood (Leak + Temperature + Battery)  
- Support for Shelly Motion / Motion 2 (Motion + Lux + Battery)  
- Support for Shelly 3EM (3-phase power monitoring)  
- Support for Switch and PowerMeter devices  
- Graceful offline handling (HomeKit StatusFault)  
- Retry mechanism for unstable devices  
- Timeout protection (no hanging requests)  
- Logging level control (`error`, `warn`, `info`, `debug`)  
- Child Bridge optimized  
- No MQTT required  

---

## 📦 Installation

### Homebridge UI

1. Open Homebridge  
2. Go to **Plugins**  
3. Select **Install from GitHub**  
4. Enter: https://github.com/TML69/homebridge-shelly-gen1234


### Manual installation

```bash
sudo npm install -g homebridge-shelly-gen1234
```

---

## Configuration

The plugin uses automatic discovery and requires only minimal configuration.
Example configuration

{
  "platform": "ShellyGen1234",
  "loggingLevel": "info",
  "pollingInterval": 5,
  "deviceTypes": {
    "switch": true,
    "powermeter": true,
    "motion": true,
    "flood": true,
    "bluMotion": true,
    "3em": true
  }
}

### Parameters

| Parameter | Description |
| --- | --- |
| ``loggingLevel`` | Logging verbosity: ``error``, ``warn``, ``info``, ``debug`` |
| ``pollingInterval`` | Polling interval in seconds |
| ``deviceTypes`` | Enable/disable specific device categories |

---

### Supported Devices

## Switches
- Shelly 1 / 1PM
- Shelly 2.5
- Shelly Plus 1 / Plus 1PM
- Shelly Pro 1 / Pro 1PM
- Shelly Mini / Mini Gen3
- Shelly Plug / Plug S / Plug US

## PowerMeter
- Shelly 1PM
- Shelly Plug S
- Shelly Plus 1PM
- Shelly Pro 1PM

## Motion Sensors
- Shelly Motion
- Shelly Motion 2

## Flood Sensors
- Shelly Flood

## 3EM / EM
- Shelly 3EM
- Shelly EM (Phase A/B)

## BLU
- Shelly BLU Motion

---

### Architecture Overview
The plugin is structured into modular components:

- platform.ts — discovery, configuration, logging
- utils.ts — retry logic, timeouts, logging-level filtering, offline handling
- accessory-switch.ts
- accessory-powermeter.ts
- accessory-motion.ts
- accessory-flood.ts
- accessory-3em.ts
- accessory-blu-motion.ts

All accessories use:
- safeRequest()
- httpGet() / httpPost()
- handleOffline() / handleOnline()
- log() with logging-level filtering

---

### Stability & Reliability
No blocking requests
Automatic retries
Graceful offline detection
HomeKit‑compliant StatusFault reporting
Optimized for large installations (20+ Shelly devices)
Designed for Homebridge 2.0 Child Bridges

---

### License
MIT License
© 2026 Thomas (TML69)
