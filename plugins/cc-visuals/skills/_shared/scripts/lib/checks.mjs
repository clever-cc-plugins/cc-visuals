import { checkLayout } from "./check-layout.mjs";
import { checkPaint } from "./check-paint.mjs";

// Everything that is measured in the open page.
export async function runChecks(session, kit, piece) {
  return [...(await checkLayout(session, kit, piece)), ...(await checkPaint(session, kit))];
}
