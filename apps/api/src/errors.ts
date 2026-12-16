/** Errors a request can end in. `server.ts` turns them into the JSON error body. */

/** Error body for every non-2xx response. */
export type ApiError = { error: { code: string; message: string; details?: unknown } };

/**
 * A refused request. `code` is for programs (stable, English); `message` can be
 * shown to the user, so business-rule messages are in Indonesian like the app.
 */
export class Refusal extends Error {
  constructor(
    readonly status: 400 | 401 | 403 | 404 | 409 | 429 | 503,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

export const notFound = (what: string, id: string) => new Refusal(404, 'not_found', `${what} ${id} tidak ditemukan`);
/** The request is well-formed but a business rule says no. */
export const refuse = (code: string, message: string, details?: unknown) => new Refusal(409, code, message, details);
