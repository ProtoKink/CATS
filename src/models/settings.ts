import { BaseSettingsModel } from 'bc-deeplib/deeplib';
import { GoogleSourceLanguageCode, GoogleTargetLanguageCode } from '../utilities/languages';

export interface SettingsModel {
  global: GlobalSettingsModel;
  google: TranslatorSettingsModel;
}

export interface GlobalSettingsModel extends BaseSettingsModel {
  modEnabled: boolean;
  incomingAutoTranslate: boolean;
  showTranslateButton: boolean;
  showComposeBar: boolean;
  prettifyOnTranslate: boolean;
  showNameInTranslatedMessage: boolean;
  doShowNewVersionMessage: boolean;
}

export interface TranslatorSettingsModel extends BaseSettingsModel {
  google: {
    incomingSourceLang: GoogleSourceLanguageCode;
    incomingTargetLang: GoogleTargetLanguageCode;
    composeSourceLang: GoogleSourceLanguageCode;
    composeTargetLang: GoogleTargetLanguageCode;
  }
}