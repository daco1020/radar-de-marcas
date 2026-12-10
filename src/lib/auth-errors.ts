// Turns Supabase Auth errors into plain English, with a hint about what to do next.
type AuthErrorLike =
  | {
      code?: string | null | undefined;
      message?: string | null | undefined;
      status?: number | null | undefined;
      name?: string | null | undefined;
    }
  | null
  | undefined;

const NO_DISPONIBLE =
  "We can't reach our servers right now. Wait a minute and try again; if it keeps happening, write to us.";

const POR_CODIGO: Record<string, string> = {
  weak_password:
    "That password shows up in public leaks or is too easy to guess. Pick a different one: for example, three or four unrelated words with a number.",
  user_already_exists: "An account with that email already exists. Log in instead.",
  email_exists: "An account with that email already exists. Log in instead.",
  email_address_invalid: "That email isn't valid. Check it and try again.",
  invalid_credentials: "Wrong email or password.",
  email_not_confirmed: "Confirm your email first, using the link we sent you.",
  over_email_send_rate_limit: "Too many emails were sent. Wait a few minutes and try again.",
  over_request_rate_limit: "Too many attempts in a row. Wait a few minutes and try again.",
  signup_disabled: "Sign-ups are closed for now.",
};

const POR_TEXTO: [RegExp, string][] = [
  [/weak|easy to guess|pwned|leaked/i, POR_CODIGO["weak_password"]!],
  [/at least (\d+) characters/i, "Your password must be at least $1 characters long."],
  [/already registered|already exists/i, POR_CODIGO["user_already_exists"]!],
  [/invalid login credentials/i, POR_CODIGO["invalid_credentials"]!],
  [/email not confirmed/i, POR_CODIGO["email_not_confirmed"]!],
  [/rate limit|too many/i, POR_CODIGO["over_request_rate_limit"]!],
  [/invalid.*email|email.*invalid/i, POR_CODIGO["email_address_invalid"]!],
];

export function mensajeAuth(
  error: AuthErrorLike,
  porDefecto = "That didn't work. Please try again.",
): string {
  if (!error) return porDefecto;
  if (error.code && POR_CODIGO[error.code]) return POR_CODIGO[error.code]!;
  if (
    (error.status ?? 0) >= 500 ||
    error.name === "AuthRetryableFetchError" ||
    /failed to fetch|network|unexpected_failure|database error/i.test(error.message ?? "")
  )
    return NO_DISPONIBLE;
  const texto = error.message ?? "";
  for (const [re, msg] of POR_TEXTO) {
    const m = texto.match(re);
    if (m) return msg.replace("$1", m[1] ?? "");
  }
  return porDefecto;
}
