export type SuccessEnvelope<T> = {
  success: true;
  data: T;
};

export type MessageEnvelope = {
  success: true;
  message: string;
};

export type ErrorEnvelope = {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
};

export function ok<T>(data: T): SuccessEnvelope<T> {
  return { success: true, data };
}

export function message(text: string): MessageEnvelope {
  return { success: true, message: text };
}

export function fail(
  message: string,
  code = "BAD_REQUEST",
  details?: unknown
): ErrorEnvelope {
  return { error: { code, message, details } };
}
