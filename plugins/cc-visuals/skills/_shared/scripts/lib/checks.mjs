import { checkLayout } from "./check-layout.mjs";

// Everything that is measured in the open page.
export async function runChecks(session, kit, piece) {
  return checkLayout(session, kit, piece);
}
