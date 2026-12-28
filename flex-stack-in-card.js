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

  Object.entries(style).forEach(([key, value]) => {
    const strValue = String(value);
    const isImportant = /\s*!important\s*$/i.test(strValue);
    const cleanValue = isImportant
      ? strValue.replace(/\s*!important\s*$/i, '')
      : strValue;
    element.style.setProperty(key, cleanValue, isImportant ? 'important' : '');
  });
}

class FlexStackInCard extends HTMLElement {
  constructor() {
    super();
    this._renderId = 0;
  }

  get updateComplete() {
    return this._cardSizePromise;
  }

  // noinspection JSUnusedGlobalSymbols
  setConfig(config) {
    if (!config || !config.cards || !Array.isArray(config.cards)) {
      throw new Error('Card config incorrect');
    }
    this._renderId += 1;
    const renderId = this._renderId;
    let resolveCardSize;
    this._cardSizePromise = new Promise((resolve) => {
      resolveCardSize = resolve;
    });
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
    this.renderCard(renderId, resolveCardSize);
  }

  async renderCard(renderId, resolveCardSize) {
    const config = this._config;
    const promises = config.cards.map((cardConfig, index) =>
      this._createCardElement(cardConfig, index, renderId)
    );
    const refCards = await Promise.all(promises);

    if (renderId !== this._renderId) {
      resolveCardSize();
      return;
    }

    this._refCards = refCards;

    // Style cards
    this._refCards.forEach((card) => {
      if (card.element.updateComplete) {
        card.element.updateComplete.then(() => {
          if (renderId === this._renderId) {
            this._styleCard(card.element, card.config);
          }
        });
      } else {
        this._styleCard(card.element, card.config);
      }
    });

    // Create the card
    const container = document.createElement('ha-card');
    const containerContent = document.createElement('div');
    if (config.title !== undefined) {
      container.header = config.title;
    }
    applyStyle(container, config.containerStyle);
    applyStyle(containerContent, config.containerContentStyle);

    this._refCards.forEach((card) => containerContent.appendChild(card.element));
    container.appendChild(containerContent);

    const shadowRoot = this.shadowRoot || this.attachShadow({ mode: 'open' });
    if (this._container && this._container.parentNode === shadowRoot) {
      shadowRoot.replaceChild(container, this._container);
    } else {
      shadowRoot.appendChild(container);
    }
    this._container = container;

    // Signal card render complete
    resolveCardSize();
  }

  async _createCardElement(cardConfig, index, renderId) {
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
        if (renderId !== this._renderId) {
          return;
        }
        this._createCardElement(cardConfig, index, renderId).then((rebuiltCard) => {
          if (renderId !== this._renderId) {
            return;
          }
          const oldElement = this._refCards[index]?.element;
          this._refCards[index] = rebuiltCard;
          if (oldElement && oldElement.parentNode) {
            oldElement.parentNode.replaceChild(rebuiltCard.element, oldElement);
          }
          if (rebuiltCard.element.updateComplete) {
            rebuiltCard.element.updateComplete.then(() => {
              if (renderId === this._renderId) {
                this._styleCard(rebuiltCard.element, rebuiltCard.config);
              }
            });
          } else {
            this._styleCard(rebuiltCard.element, rebuiltCard.config);
          }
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

  _styleCard(cardElement, cardConfig, isRoot = true) {
    const config = this._config;

    if (isRoot) {
      applyStyle(cardElement, {
        ...config.cardStyle,
        ...cardConfig.cardStyle
      });
    }

    if (cardElement.shadowRoot) {
      const haCard = cardElement.shadowRoot.querySelector('ha-card');
      if (haCard) {
        applyStyle(haCard, {
          ...config.cardContentStyle,
          ...cardConfig.cardContentStyle
        });
      } else {
        const searchRoot =
          cardElement.shadowRoot.getElementById('root') ||
          cardElement.shadowRoot.getElementById('card');
        if (!searchRoot) {
          return;
        }
        const searchEles = searchRoot.children;
        for (let i = 0; i < searchEles.length; i++) {
          this._styleCard(searchEles[i], cardConfig, false);
        }
      }
    } else {
      if (typeof cardElement.querySelector === 'function') {
        const haCard = cardElement.querySelector('ha-card');
        if (haCard) {
          applyStyle(haCard, {
            ...config.cardContentStyle,
            ...cardConfig.cardContentStyle
          });
        }
      }
      const searchEles = cardElement.children || [];
      for (let i = 0; i < searchEles.length; i++) {
        this._styleCard(searchEles[i], cardConfig, false);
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
    await this._cardSizePromise;
    const sizes = await Promise.all(this._refCards.map((card) => this._computeCardSize(card.element)));
    return sizes.reduce((a, b) => a + b, 0);
  }

  static async getConfigElement() {
    // Ensure the hui-stack-card-editor is loaded.
    let cls = customElements.get('hui-vertical-stack-card');
    if (!cls) {
      const helpers = await window.loadCardHelpers();
      helpers.createCardElement({ type: 'vertical-stack', cards: [] });
      await customElements.whenDefined('hui-vertical-stack-card');
      cls = customElements.get('hui-vertical-stack-card');
    }
    const configElement = await cls.getConfigElement();

    // Preserve flex-stack-in-card style options while delegating to the stack editor.
    const originalSetConfig = configElement.setConfig;
    configElement.setConfig = (config) =>
      originalSetConfig.call(configElement, {
        ...config,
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
