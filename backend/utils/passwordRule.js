// Mirrors the express-validator chains in middlewares/validationMiddleware.js.
// The rule lives only inside those chains, so there is nothing to import — if
// it changes there, change it here too.
export const passwordError = (value) => {
  if (value.length < 6) return 'at least 6 characters';
  if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(value)) {
    return 'an uppercase letter, a lowercase letter and a number';
  }
  return null;
};
