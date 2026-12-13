export class ApiError extends Error {
  statusCode: number;
  data: any;
  sucess: boolean;

  constructor(statusCode: number, message: string, error: unknown[] = [], stack = "") {
    super(message);
    this.statusCode = statusCode;
    this.message = message;
    this.data = error;
    this.sucess = false;

    if (stack) {
      this.stack = stack;
    } else {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}
