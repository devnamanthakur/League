import argon2 from "argon2";
import { ApiError } from "./ApiError";

export async function PasswordHash(plainText: string): Promise<string> {
  const hashedPassword: string = await argon2.hash(plainText);
  return hashedPassword;
}

export async function HashedPasswordCheck(
  hashedPassword: string,
  inputPassword: string,
): Promise<boolean> {
  const isVerified: boolean = await argon2.verify(hashedPassword, inputPassword);
  if (!isVerified) {
    throw new ApiError(401, "Incorrect Password");
  }
  return isVerified;
}
