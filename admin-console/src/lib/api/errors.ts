export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Missing, invalid or expired credentials (HTTP 401). */
export class UnauthorizedError extends ApiError {
  constructor(message = "Not signed in") {
    super(message, 401);
    this.name = "UnauthorizedError";
  }
}

/** Authenticated, but the caller lacks the dispatcher role (HTTP 403). */
export class ForbiddenError extends ApiError {
  constructor(message = "Access denied") {
    super(message, 403);
    this.name = "ForbiddenError";
  }
}

export class NotFoundError extends ApiError {
  constructor(message = "Not found") {
    super(message, 404);
    this.name = "NotFoundError";
  }
}

export function errorForStatus(status: number, message: string): ApiError {
  switch (status) {
    case 401:
      return new UnauthorizedError(message);
    case 403:
      return new ForbiddenError(message);
    case 404:
      return new NotFoundError(message);
    default:
      return new ApiError(message, status);
  }
}
