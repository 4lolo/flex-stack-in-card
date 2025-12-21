// import * as pckg from './package.json';
//
// console.log(
//   `%c${pckg.name}\n%cVersion: ${pckg.version}`,
//   'color: #1976d2; font-weight: bold;',
//   ''
// );

const DEFAULT_CONTAINER_STYLE = {
  'overflow': 'hidden'
};
const DEFAULT_CONTAINER_CONTENT_STYLE = {
  'display': 'flex',
  'flex-wrap': 'wrap'
};
const DEFAULT_CARD_STYLE = {
  'flex-basis': '80%',
  'flex-grow': '1',
  'flex-shrink': '0'
};
const DEFAULT_CARD_CONTENT_STYLE = {
  'box-shadow': 'none',
  'border-radius': '0',
  'border': 'none',
  'margin': '0'
}

function applyStyle(element, style) {
  if (!element?.style || !style) {
    return;
  }

  Object.entries(style).forEach(([key, value]) =>
      element.style.setProperty(key, value)
  );
}

class FlexStackInCard extends HTMLElement {
  constructor() {
    super();
  }

  get updateComplete() {
    return this._cardSize?.promise;
  }

  // noinspection JSUnusedGlobalSymbols
  setConfig(config) {
    if (!config || !config.cards || !Array.isArray(config.cards)) {
      throw new Error('Card config incorrect');
    }
    this._cardSize = Promise.withResolvers();
    this._config = {
      ...config,
      containerStyle: {
        ...DEFAULT_CONTAINER_STYLE,
        ...config.containerStyle
      },
      containerContentStyle: {
        ...DEFAULT_CONTAINER_CONTENT_STYLE,
        ...config.containerContentStyle
      },
      cardStyle: {
        ...DEFAULT_CARD_STYLE,
        ...config.cardStyle
      },
      cardContentStyle: {
        ...DEFAULT_CARD_CONTENT_STYLE,
        ...config.cardContentStyle
      }
    };
    this._refCards = [];
    this.renderCard().then(() => {});
  }

  async renderCard() {
    const config = this._config;
    const promises = config.cards.map((config) =>
      this._createCardElement(config)
    );
    this._refCards = await Promise.all(promises);

    // Style cards
    this._refCards.forEach((card) => {
      if (card.element.updateComplete) {
        card.element.updateComplete.then(() => this._styleCard(card.element, card.config));
      } else {
        this._styleCard(card.element, card.config);
      }
    });

    // Create the card
    const container = document.createElement('ha-card');
    const containerContent = document.createElement('div');
    container.header = config.title;
    applyStyle(container, config.containerStyle);
    applyStyle(containerContent, config.containerContentStyle);

    this._refCards.forEach((card) => containerContent.appendChild(card.element));
    container.appendChild(containerContent);

    const shadowRoot = this.shadowRoot || this.attachShadow({ mode: 'open' });
    while (shadowRoot.hasChildNodes()) {
      shadowRoot.removeChild(shadowRoot.lastChild);
    }
    shadowRoot.appendChild(container);

    // Calculate card size
    this._cardSize.resolve();
  }

  async _createCardElement(cardConfig) {
    const helpers = await window.loadCardHelpers();
    const cardElement =
      cardConfig.type === 'divider'
        ? helpers.createRowElement(cardConfig)
        : helpers.createCardElement(cardConfig);

    cardElement.hass = this._hass;
    cardElement.addEventListener(
      'll-rebuild',
      (ev) => {
        ev.stopPropagation();
        this._createCardElement(cardConfig).then(() => {
          this.renderCard();
        });
      },
      { once: true }
    );
    return { element: cardElement, config: cardConfig };
  }

  // noinspection JSUnusedGlobalSymbols
  set hass(hass) {
    this._hass = hass;
    if (this._refCards) {
      this._refCards.forEach((card) => {
        card.element.hass = hass;
      });
    }
  }

  _styleCard(cardElement, cardConfig) {
    const config = this._config;

    applyStyle(cardElement, {
      ...config.cardStyle,
      ...cardConfig.cardStyle
    })

    if (cardElement.shadowRoot) {
      if (cardElement.shadowRoot.querySelector('ha-card')) {
        let ele = cardElement.shadowRoot.querySelector('ha-card');
        applyStyle(ele, {
          ...config.cardContentStyle,
          ...cardConfig.cardContentStyle
        })
      } else {
        let searchEles = cardElement.shadowRoot.getElementById('root');
        if (!searchEles) {
          searchEles = cardElement.shadowRoot.getElementById('card');
        }
        if (!searchEles) {
          return;
        }
        searchEles = searchEles.childNodes;
        for (let i = 0; i < searchEles.length; i++) {
          this._styleCard(searchEles[i], cardConfig);
        }
      }
    } else {
      if (
        typeof cardElement.querySelector === 'function' &&
        cardElement.querySelector('ha-card')
      ) {
        let ele = cardElement.querySelector('ha-card');
        applyStyle(ele, {
          ...config.cardContentStyle,
          ...cardConfig.cardContentStyle
        });
      }
      let searchEles = cardElement.childNodes;
      for (let i = 0; i < searchEles.length; i++) {
        this._styleCard(searchEles[i], cardConfig);
      }
    }
  }

  _computeCardSize(card) {
    if (typeof card.getCardSize === 'function') {
      return card.getCardSize();
    }
    return customElements
      .whenDefined(card.localName)
      .then(() => this._computeCardSize(card))
      .catch(() => 1);
  }

  async getCardSize() {
    await this._cardSize.promise;
    const sizes = await Promise.all(this._refCards.map(card => this._computeCardSize(card.element)));
    return sizes.reduce((a, b) => a + b, 0);
  }

  static async getConfigElement() {
    // Ensure the hui-stack-card-editor is loaded.
    let cls = customElements.get('hui-flex-stack-card');
    if (!cls) {
      const helpers = await window.loadCardHelpers();
      helpers.createCardElement({ type: 'vertical-stack', cards: [] });
      await customElements.whenDefined('hui-flex-stack-card');
      cls = customElements.get('hui-flex-stack-card');
    }
    const configElement = await cls.getConfigElement();

    // Patch setConfig to remove non-VSIC config options.
    const originalSetConfig = configElement.setConfig;
    configElement.setConfig = (config) =>
      originalSetConfig.call(configElement, {
        type: config.type,
        title: config.title,
        cards: config.cards || [],
      });

    return configElement;
  }

  static getStubConfig() {
    return {
      cards: [],
    };
  }
}

customElements.define('flex-stack-in-card', FlexStackInCard);
window.customCards = window.customCards || [];
window.customCards.push({
  type: 'flex-stack-in-card',
  name: 'Flex Stack In Card',
  description: 'Group multiple cards into a single sleek card.',
  preview: false,
  documentationURL: 'https://github.com/4lolo/flex-stack-in-card',
});
