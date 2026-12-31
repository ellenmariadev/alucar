import { AppError, type ErrorCode } from "../../utils/app-error.js";

export type PaymentGatewayErrorKind =
  | "authentication"
  | "validation"
  | "rate_limit"
  | "unavailable"
  | "timeout"
  | "invalid_response"
  | "request_failed";

interface PaymentGatewayErrorOptions {
  gatewayStatus?: number;
  gatewayCode?: string;
  unknownResult?: boolean;
}

function resolveError(kind: PaymentGatewayErrorKind): {
  statusCode: number;
  code: ErrorCode;
} {
  switch (kind) {
    case "timeout":
      return { statusCode: 504, code: "PAYMENT_GATEWAY_TIMEOUT" };
    case "unavailable":
      return { statusCode: 503, code: "PAYMENT_GATEWAY_UNAVAILABLE" };
    case "invalid_response":
      return { statusCode: 502, code: "PAYMENT_GATEWAY_INVALID_RESPONSE" };
    default:
      return { statusCode: 502, code: "PAYMENT_GATEWAY_ERROR" };
  }
}

export class PaymentGatewayError extends AppError {
  readonly kind: PaymentGatewayErrorKind;
  readonly gatewayStatus?: number;
  readonly gatewayCode?: string;
  readonly unknownResult: boolean;

  constructor(
    kind: PaymentGatewayErrorKind,
    message: string,
    options: PaymentGatewayErrorOptions = {},
  ) {
    const resolved = resolveError(kind);
    super(resolved.statusCode, resolved.code, message);
    this.name = "PaymentGatewayError";
    this.kind = kind;
    this.gatewayStatus = options.gatewayStatus;
    this.gatewayCode = options.gatewayCode;
    this.unknownResult = options.unknownResult ?? false;
  }
}
