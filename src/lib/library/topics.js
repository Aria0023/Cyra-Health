/* Every Library topic, in the index's order. Loaded with the Library page only (components/LibraryDoor.jsx); the rules, the
   groups and the data shape are in ../library.js. */
import { freeze, showsFor } from "../library.js";
import periods from "./periods.js";
import ttc from "./ttc.js";
import preg from "./preg.js";
import peri from "./peri.js";
import pcos from "./pcos.js";

export const LIBRARY = freeze([...periods, ...ttc, ...preg, ...peri, ...pcos]);
export const topicOf = (id) => LIBRARY.find((t) => t.id === id) || null;
/** The topics for one stage (libraryStage), in the order above. who: { pcos, meno } (showsFor). */
export const topicsFor = (key, who) => LIBRARY.filter((t) => showsFor(t, key, who));
