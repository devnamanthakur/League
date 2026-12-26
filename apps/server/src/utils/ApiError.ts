export class ApiError extends Error {
  statusCode: number;
  data: unknown[];
  sucess: boolean;

  constructor(
    statusCode: number,
    message: string,
    error: unknown[] = [],
    stack = "",
  ) {
    super(message);
    this.statusCode = statusCode;
    this.message = message;
    this.data = error;
    this.sucess = false; // if there is an error then the success should be false

    if (stack) {
      this.stack = stack;
    } else {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}
