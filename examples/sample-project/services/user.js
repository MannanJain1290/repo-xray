import { log } from "../utils/logger.js";

export function getUser() {
  log("Fetching user");

  return {
    id: 1,
    name: "Mannan"
  };
}