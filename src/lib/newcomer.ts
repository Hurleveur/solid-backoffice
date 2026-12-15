/**
 * The profile steps a new account gets done for it (journey J1), and the inbox
 * sequence shared with asking to join and the "Create my inbox" button.
 *
 * Plain Solid: works on any provider. Kept apart from collective.ts so each
 * step it calls stays a separate, replaceable function — the screen tests pin
 * their order by replacing them.
 */
import { ensureContainer } from "./pod";
import { setAuthenticatedAccess } from "./acl";
import { profileEdits, readOwnProfile, updateOwnProfile } from "./collective";

/**
 * Creates the inbox, opens it, then advertises it — in that order, so the
 * profile never points at an inbox that does not exist or that nobody may
 * post to. Anyone signed in may Append; only the owner reads.
 */
export async function createInbox(webId: string, inbox: string): Promise<void> {
  await ensureContainer(inbox);
  await setAuthenticatedAccess(inbox, webId, ["append"]);
  await updateOwnProfile(webId, profileEdits.setInbox(inbox));
}

/**
 * Your inbox, set up if your profile names none: what asking to join does
 * first, so the answer has somewhere to land. Reads the profile again rather
 * than trusting the screen: an inbox named meanwhile is kept. Returns whether
 * anything was written.
 */
export async function ensureInbox(webId: string, podUrl: string): Promise<boolean> {
  if ((await readOwnProfile(webId)).inbox) return false;
  await createInbox(webId, new URL("inbox/", podUrl).href);
  return true;
}

/**
 * Names an inbox that already exists and has its rules, unless the profile
 * names one. Touches no rule: a collective's set-up wrote them already, and
 * never removes a grant. Returns whether anything was written.
 */
export async function advertiseInbox(webId: string, inbox: string): Promise<boolean> {
  if ((await readOwnProfile(webId)).inbox) return false;
  await updateOwnProfile(webId, profileEdits.setInbox(inbox));
  return true;
}

/**
 * Name and inbox for someone who just created their account. Skips whatever
 * the profile already has, so running it twice, or after the person did a
 * step by hand, changes nothing.
 */
export async function setUpNewcomer(webId: string, podUrl: string, name: string): Promise<void> {
  const profile = await readOwnProfile(webId);
  if (!profile.inbox) await createInbox(webId, new URL("inbox/", podUrl).href);
  if (!profile.name && name.trim()) await updateOwnProfile(webId, profileEdits.setName(name.trim()));
}
