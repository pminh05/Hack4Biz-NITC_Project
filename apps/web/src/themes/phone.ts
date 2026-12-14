import { defineTheme } from '@astryxdesign/core/theme';
import { themes } from '../astryx-themes.ts';
import { PHONE_TYPE } from './vona/phoneType.ts';

/** Vona inside the demo phone frame: the viewport is wide, the screen is a phone. */
export const vonaPhoneTheme = defineTheme({ name: 'vona-phone', extends: themes.vona, tokens: PHONE_TYPE });
