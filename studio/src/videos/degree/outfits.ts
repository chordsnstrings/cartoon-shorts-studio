// our own cast: the engineer, the professor, the dean (original characters; nobody real is depicted)
import type { Outfit } from "./toon";
export const GUY: Outfit = { jacket: "#e8843c", pants: "#3b4a6e", boots: "#f4f1ea", hat: "hair", hair: "#3a2a26", skin: "#f5c9a0" };
export const GUY_GOWN: Outfit = { ...GUY, jacket: "#2b3f78", dress: "#34508f", hat: "grad", cap: "#2b3f78", buttons: "#f2c43a" };
export const PROF: Outfit = { jacket: "#a8476a", pants: "#3b3f52", boots: "#4a2a2a", hat: "hair", hair: "#5a2f3a", skin: "#ecd0b6", bun: true, glasses: true, buttons: "#f2c43a" };
export const DEAN: Outfit = { jacket: "#a83238", dress: "#b83a3e", pants: "#3b3f52", boots: "#2b2630", hat: "grad", cap: "#7a2430", hair: "#4a3a34", skin: "#c99067", buttons: "#f2c43a", glasses: true };
