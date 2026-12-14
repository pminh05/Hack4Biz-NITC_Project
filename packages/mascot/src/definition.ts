import { validateAvatar, type AvatarDefinition } from 'open-bot-avatar';
import raw from './bizziz.json' with { type: 'json' };

const result = validateAvatar(raw);
if (!result.ok) throw new Error(`bizziz.json is not a valid avatar: ${result.errors.join('; ')}`);

/** Bizziz the wallet, validated once when the package loads. */
export const bizziz: AvatarDefinition = result.value;
