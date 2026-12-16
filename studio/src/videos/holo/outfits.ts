// our own cast: the caller (robe / suit / a parade of outfits) and his boss (original characters; nobody real is depicted)
import type { Outfit } from "./toon";
const BASE = { pants: "#3b4a6e", boots: "#f4f1ea", hair: "#4a2e22", skin: "#f5c9a0" };
export const ROBE: Outfit = { ...BASE, jacket: "#2fa7a0", pants: "#f5c9a0", boots: "#ff8fb0", hat: "messy", top: "robe", smart: true };
export const ROBE_BARE: Outfit = { ...ROBE, smart: false };
/** what he wore on scan day: the hologram is frozen in it */
export const SUIT: Outfit = { ...BASE, jacket: "#34508f", pants: "#2b3f78", boots: "#2b2630", hat: "hair", top: "suit" };
export const SUIT_CYAN: Outfit = { jacket: "#4fc8e0", pants: "#3aa9c4", boots: "#3aa9c4", hat: "hair", hair: "#2f9fbe", skin: "#c9f6ff", top: "suit" };
export const PYJAMA: Outfit = { ...ROBE, jacket: "#8a6ad0", pants: "#8a6ad0", top: "pyjama", boots: "#ffd84a" };
export const SWIM: Outfit = { ...ROBE, jacket: "#f0664f", pants: "#f5c9a0", top: "hawaii", ring: true, boots: "#4fa8e0" };
export const SKI: Outfit = { ...ROBE, jacket: "#e2453c", pants: "#2b3f78", top: "puffer", hat: "beanie", cap: "#3f7fbf", boots: "#3b3f52" };
export const BOSS: Outfit = { jacket: "#b8476a", pants: "#3b3f52", boots: "#4a2a2a", hat: "hair", hair: "#5a2f3a", skin: "#c99067", bun: true, glasses: true, buttons: "#f2c43a" };
