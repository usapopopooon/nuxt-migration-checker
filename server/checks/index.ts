import type { CheckModule } from "./nuxtConfig";
import { nuxtConfigCheck } from "./nuxtConfig";
import { pluginsCheck } from "./plugins";
import { storeCheck } from "./store";
import { middlewareCheck } from "./middleware";
import { layoutsCheck } from "./layouts";

export type { CheckContext, CheckModule } from "./nuxtConfig";

export const allChecks: CheckModule[] = [
  nuxtConfigCheck,
  pluginsCheck,
  storeCheck,
  middlewareCheck,
  layoutsCheck,
];
