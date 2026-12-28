# Flex Stack In Card

![Version](https://img.shields.io/github/v/release/4lolo/flex-stack-in-card)
![Stars](https://img.shields.io/github/stars/4lolo/flex-stack-in-card)
![License](https://img.shields.io/github/license/4lolo/flex-stack-in-card)

**Flex Stack In Card** is a custom Lovelace card for Home Assistant that groups multiple cards into a single sleek card using CSS Flexbox, inspired by [vertical-stack-in-card](https://github.com/ofekashery/vertical-stack-in-card).

## Configuration Options

| Name                    | Type   | Default                                                                                       | Description                                                                 |
| ----------------------- | ------ | --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `type`                  | string | N/A                                                                                           | Must be `custom:flex-stack-in-card`.                                        |
| `cards`                 | list   | N/A                                                                                           | List of child cards to include.                                             |
| `title`                 | string | None                                                                                          | Optional. Title displayed at the top of the card.                           |
| `containerStyle`        | object | `{ overflow: 'hidden' }`                                                                      | Optional. CSS properties merged onto the outer `ha-card`.                   |
| `containerContentStyle` | object | `{ display: 'flex', flex-wrap: 'wrap' }`                                                      | Optional. CSS properties merged onto the flex wrapper inside the `ha-card`. |
| `cardStyle`             | object | `{ flex-basis: '80%', flex-grow: '1', flex-shrink: '0' }`                                     | Optional. CSS properties merged onto each child card element.               |
| `cardContentStyle`      | object | `{ box-shadow: 'none', border-radius: '0', border: 'none', margin: '0' }`                     | Optional. CSS properties merged onto each child card's inner `ha-card`.     |

`cardStyle` and `cardContentStyle` can also be set on individual entries inside `cards` to override the top-level defaults for that specific card. Style values support `!important`.

## Installation

### Via HACS (Custom Repository)

1. Open **HACS** in Home Assistant.
2. Open the menu (top right) and select **Custom repositories**.
3. Add `https://github.com/4lolo/flex-stack-in-card` with category **Dashboard** (or **Lovelace** on older HACS versions).
4. Search for **Flex Stack In Card**, install it, and reload your browser.

### Manual Installation

Download [`flex-stack-in-card.js`](https://raw.githubusercontent.com/4lolo/flex-stack-in-card/main/flex-stack-in-card.js) into your `<config directory>/www` directory:

```bash
wget https://raw.githubusercontent.com/4lolo/flex-stack-in-card/main/flex-stack-in-card.js -O /config/www/flex-stack-in-card.js
```

#### Add resource reference

If you configure Lovelace resources via YAML, add a reference to `flex-stack-in-card.js`:

```yaml
resources:
  - url: /local/flex-stack-in-card.js?v=1.1.0
    type: module
```

Alternatively, via the UI:

1. Navigate to **Settings** -> **Dashboards** -> menu (top right) -> **Resources**.
2. Click **Add resource**, and fill out the form:
   - **URL:** `/local/flex-stack-in-card.js?v=1.1.0`
   - **Resource type:** `JavaScript Module`
3. Click **Create** and refresh your browser.

## Usage

### Basic Example

```yaml
type: custom:flex-stack-in-card
title: My Card
cards:
  - type: glance
    entities:
      - sensor.temperature_sensor
      - sensor.humidity_sensor
      - sensor.motion_sensor
  - type: entities
    entities:
      - switch.livingroom_tv
      - switch.livingroom_ac
      - light.ambient_lights
```

### Custom Flex Layout Example

```yaml
type: custom:flex-stack-in-card
title: Living Room
containerContentStyle:
  display: flex
  flex-wrap: wrap
  gap: 4px
cardStyle:
  flex-basis: 45%
  flex-grow: 1
cards:
  - type: entity
    entity: sensor.temperature_sensor
  - type: entity
    entity: sensor.humidity_sensor
  - type: entities
    cardStyle:
      flex-basis: 100%
    entities:
      - light.ambient_lights
```

## Acknowledgements

Based on [`vertical-stack-in-card`](https://github.com/ofekashery/vertical-stack-in-card) by [@ofekashery](https://github.com/ofekashery). Thanks to [@ciotlosm](https://github.com/ciotlosm) and [@thomasloven](https://github.com/thomasloven) for their original inspiration and contributions.
