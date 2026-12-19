import { lang } from '@biz/contracts';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { ui } from '../copy/index.ts';
import { PHONE_QUERY, useDemo } from '../demo/state.ts';

/**
 * How the customer app speaks to the person: the owner by the sample case's persona
 * ("anh Minh"), the accountant about "doanh nghiệp". `h` is lower case, `H` starts a sentence.
 * English says "you" to both; the title only goes with the name ("Mr Minh").
 */
export function usePersona() {
  const { role, caseId } = useDemo();
  const c = ui.demo.cases[caseId];
  const h = lang() === 'en' ? 'you' : role === 'owner' ? c.title : ui.app.accountantH;
  return { h, H: h.charAt(0).toUpperCase() + h.slice(1), who: role === 'owner' ? `${c.title} ${c.name}` : ui.app.accountantWho, isOwner: role === 'owner' };
}

/** True when the customer app is drawn as a phone: a real phone, or the demo's phone frame. */
export function usePhoneApp(): boolean {
  const { frame, bar } = useDemo();
  const isPhone = useMediaQuery(PHONE_QUERY);
  return isPhone || (frame === 'phone' && bar);
}
