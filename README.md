# homebridge-shelly-gen1234

Unified Shelly plugin für Homebridge 2.0 – unterstützt Gen1–Gen4, BLU, Flood, Motion, 3EM.

## Installation

1. Repository auf GitHub anlegen: `homebridge-shelly-gen1234`
2. Code hochladen (package.json, tsconfig.json, config.schema.json, src/)
3. Auf deiner Synology/Homebridge:
   - SSH: `cd /var/lib/homebridge`
   - `npm install git+https://github.com/TML69/homebridge-shelly-gen1234.git`

## Konfiguration (config.json)

```json
{
  "platforms": [
    {
      "platform": "ShellyGen1234",
      "name": "ShellyGen1234"
    }
  ]
}

