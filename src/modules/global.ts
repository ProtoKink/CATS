import { advElement, BaseModule, getModule, sdk } from 'bc-deeplib/deeplib';
import { GlobalSettingsModel } from '../models/settings';
import { TranslatedMessage, TranslatorModule } from './translator';
import { GlobalSubscreen } from '../screens/global';
import { googleSourceLanguages } from '../utilities/languages';
import { catsify } from '../utilities/pretty';

export class GlobalModule extends BaseModule {

  get settingsScreen() {
    return GlobalSubscreen;
  }

  get settings(): GlobalSettingsModel {
    return super.settings as GlobalSettingsModel;
  }

  set settings(val) {
    super.settings = val;
  }

  get defaultSettings(): GlobalSettingsModel {
    return {
      modEnabled: false,
      doShowNewVersionMessage: false,
      incomingAutoTranslate: false,
      showTranslateButton: true,
      showComposeBar: false,
      prettifyOnTranslate: true,
      showNameInTranslatedMessage: false,
      translationEngine: 'google',
    };
  }

  load() {
    syncEmojiBackgroundVisibility(this.settings.prettifyOnTranslate);
    syncTranslateButtonVisibility(this.settings.showTranslateButton);
    syncNameInTranslatedMessageVisibility(this.settings.showNameInTranslatedMessage);

    sdk.hookFunction('ChatRoomMessageDisplay', 0, (args, next) => {
      const div = next(args);

      if (!this.settings.modEnabled) return div;

      const popupMenu = div?.querySelector('.chat-room-message-popup');
      const sourceMessage = div.querySelector('.chat-room-message-content')?.textContent;
      const messageId = div.querySelector('.chat-room-message-content')?.getAttribute('msgid') ?? CommonGenerateUniqueID();
      if (!sourceMessage) return div;

      if (popupMenu) {
        const translationButton = createPopupButton(sourceMessage, messageId, div);
        popupMenu.append(translationButton);
      }

      if (this.settings.incomingAutoTranslate) {
        TranslatorModule.translate(sourceMessage).then((translatedMessage) => {
          if (!translatedMessage) return;
          if (translatedMessage.text === sourceMessage) return;
          const element = createTranslatedMessage(div, translatedMessage, messageId);
          if (!element) return;
          appendTranslatedMessage(div, element);
        }).catch((error) => {
          console.warn('[CATS] incoming translate failed', error);
        });
      };

      return div;
    });
  }
}

export function syncEmojiBackgroundVisibility(visible: boolean) {
  document.body.classList.toggle('cats-prettify', visible);
}

export function syncTranslateButtonVisibility(visible: boolean) {
  document.body.classList.toggle('cats-show-translate-button', visible);
}

export function syncNameInTranslatedMessageVisibility(visible: boolean) {
  document.body.classList.toggle('cats-show-name-in-translated-message', visible);
}

function createPopupButton(sourceMessage: string, messageId: string, messageElement: HTMLDivElement) {
  return advElement.createButton({
    id: `cats-translation-button-${messageId}`,
    options: {
      image: `${PUBLIC_URL}/images/mod.svg`,
      imageColor: 'gray',
      noStyling: true,
      tooltip: 'Translate Message',
    },
    htmlOptions: {
      button: {
        classList: ['cats-translation-button'],
      }
    },
    onClick: () => {
      TranslatorModule.translate(sourceMessage).then((data) => {
        if (!data) return;
        if (data.text === sourceMessage) return;
        const element = createTranslatedMessage(messageElement, data, messageId);

        if (!element) return;
        appendTranslatedMessage(messageElement, element);
      }).catch((error) => {
        console.warn('[CATS] incoming translate failed', error);
      });
    }
  });
}

function appendTranslatedMessage(messageElement: HTMLElement, element: HTMLElement) {
  messageElement.appendChild(element);

  const chatLog = element.closest('#TextAreaChatLog');
  if (!(chatLog instanceof HTMLElement)) return;

  const logRect = chatLog.getBoundingClientRect();
  const rect = element.getBoundingClientRect();
  const hiddenBelow = rect.bottom > logRect.bottom + 1 && rect.top <= logRect.bottom + 1;
  if (!hiddenBelow) return;

  chatLog.scrollBy(0, rect.height);
}

function createTranslatedMessage(messageElement: HTMLElement, translatedMessage: TranslatedMessage, messageId: string) {
  if (ElementWrap(`cats-translated-message-${messageId}`)) return;
  const nameElement = messageElement.querySelector('.ChatMessageName')?.cloneNode(true) as HTMLElement;
  nameElement?.setAttribute('id', `cats-translated-message-name-${messageId}`);
	
  const element = ElementCreate({
    tag: 'div',
    classList: ['ChatMessage', 'deeplib-message', 'translated-message'],
    attributes: {
      id: `cats-translated-message-${messageId}`,
      'data-time': ChatRoomCurrentTime(),
      'data-sender': Player.MemberNumber?.toString(),
    },
    children: [
      nameElement,
      {
        tag: 'span',
        classList: ['cats-translated-message-name-separator'],
        children: [
          ': '
        ]
      },
      {
        tag: 'img',
        attributes: {
          src: `${PUBLIC_URL}/images/mod.svg`,
        }
      },
      {
        tag: 'span',
        children: CommonStringPartitionReplace(translatedMessage.text, {
          '\n': ElementCreate({
            tag: 'br',
          }),
        }),
      },
      {
        tag: 'div',
        classList: ['cats-message-meta'],
        children: [
          `(Translated from ${googleSourceLanguages[translatedMessage.sourceLanguage]} — `,
          {
            tag: 'a',
            attributes: {
              href: '#',
            },
            children: ['Dismiss'],
            eventListeners: {
              click: () => {
                element.remove();
              },
            },
          },
          ')'
        ],
      },
    ]
  });
  if (getModule('GlobalModule').settings.prettifyOnTranslate) {
    catsify(element);
  }

  return element;
}