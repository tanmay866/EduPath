import validator from 'validator';

/**
 * Finding an account from the address somebody typed.
 *
 * Signup stores the normalised form — Gmail ignores dots and anything after a
 * plus, so a.b@gmail.com and ab@gmail.com are one inbox and should be one
 * account. Login searched for the address as typed, so those people could sign
 * up and then never sign in. Every lookup goes through here so the routes
 * cannot disagree about it again.
 */

/** The spellings an account could be stored under, most exact first. */
export const emailCandidates = (value) => {
  if (typeof value !== 'string') return [];

  const typed = value.trim().toLowerCase();
  if (!typed) return [];

  // The typed form stays in because admins are created by a script that does
  // not normalise. normalizeEmail gives false for what is not an address.
  return [...new Set([typed, validator.normalizeEmail(typed) || typed])];
};

/** @returns the matching user, or null. `projection` is a mongoose select. */
export const findUserByEmail = async (Model, value, projection) => {
  const candidates = emailCandidates(value);
  if (!candidates.length) return null;

  const matches = await Model.find({ email: { $in: candidates } }, projection);
  return candidates
    .map((email) => matches.find((user) => user.email === email))
    .find(Boolean) ?? null;
};
