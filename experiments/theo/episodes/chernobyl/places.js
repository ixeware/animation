// The places of chapters 0 and I: K.place('pripyat') makes one when it is first asked for.
import { makePripyat } from '../../engine/mk/pripyat.js';

export const PLACES = {
  pripyat: () => makePripyat(),
};
