export const schemas = {
  User: {
    type: "object",
    description: "Public user data. Password and password hash are never returned.",
    required: ["id", "name", "email"],
    properties: {
      id: { type: "string", format: "uuid", example: "406d382f-bb9c-4324-a4b8-bdf5adbcb7c7" },
      name: { type: "string", example: "Ellen Souza" },
      email: { type: "string", format: "email", example: "ellen@example.com" },
    },
  },
  UserProfile: {
    allOf: [
      { $ref: "#/components/schemas/User" },
      {
        type: "object",
        required: ["createdAt"],
        properties: {
          createdAt: { type: "string", format: "date-time", example: "2026-12-31T12:00:00.000Z" },
        },
      },
    ],
  },
  RegisterRequest: {
    type: "object",
    required: ["name", "email", "password"],
    properties: {
      name: { type: "string", minLength: 2, maxLength: 120, example: "Ellen Souza" },
      email: { type: "string", format: "email", maxLength: 255, example: "ellen@example.com" },
      password: {
        type: "string",
        format: "password",
        minLength: 8,
        maxLength: 128,
        example: "SecurePassword123!",
      },
    },
  },
  LoginRequest: {
    type: "object",
    required: ["email", "password"],
    properties: {
      email: { type: "string", format: "email", maxLength: 255, example: "ellen@example.com" },
      password: { type: "string", format: "password", minLength: 1, maxLength: 128 },
    },
  },
  AuthResponse: {
    type: "object",
    required: ["success", "data"],
    properties: {
      success: { type: "boolean", enum: [true], example: true },
      data: {
        type: "object",
        required: ["accessToken", "tokenType", "expiresIn", "user"],
        properties: {
          accessToken: { type: "string", example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." },
          tokenType: { type: "string", enum: ["Bearer"], example: "Bearer" },
          expiresIn: { type: "integer", description: "Token lifetime in seconds", example: 3600 },
          user: { $ref: "#/components/schemas/User" },
        },
      },
    },
  },
  RegisterResponse: {
    type: "object",
    required: ["success", "data"],
    properties: {
      success: { type: "boolean", enum: [true], example: true },
      data: { $ref: "#/components/schemas/User" },
    },
  },
  MeResponse: {
    type: "object",
    required: ["success", "data"],
    properties: {
      success: { type: "boolean", enum: [true], example: true },
      data: { $ref: "#/components/schemas/UserProfile" },
    },
  },
  Pagination: {
    type: "object",
    required: ["page", "limit", "total", "totalPages"],
    properties: {
      page: { type: "integer", minimum: 1, example: 1 },
      limit: { type: "integer", minimum: 1, maximum: 100, example: 20 },
      total: { type: "integer", minimum: 0, example: 10 },
      totalPages: { type: "integer", minimum: 0, example: 1 },
    },
  },
  Vehicle: {
    type: "object",
    required: ["id", "brand", "model", "year", "dailyRate", "description", "imageUrl", "location"],
    properties: {
      id: { type: "string", format: "uuid", example: "10000000-0000-4000-8000-000000000001" },
      brand: { type: "string", example: "Toyota" },
      model: { type: "string", example: "Corolla" },
      year: { type: "integer", minimum: 1900, example: 2023 },
      dailyRate: { type: "string", example: "189.90" },
      description: { type: "string", example: "Sedan automático, ar-condicionado e câmbio CVT." },
      imageUrl: {
        type: "string",
        format: "uri",
        example: "https://placehold.co/800x600?text=Toyota+Corolla",
      },
      location: { type: "string", example: "São Paulo" },
    },
  },
  VehicleResponse: {
    type: "object",
    required: ["success", "data"],
    properties: {
      success: { type: "boolean", enum: [true], example: true },
      data: { $ref: "#/components/schemas/Vehicle" },
    },
  },
  VehicleListResponse: {
    type: "object",
    required: ["success", "data", "meta"],
    properties: {
      success: { type: "boolean", enum: [true], example: true },
      data: { type: "array", items: { $ref: "#/components/schemas/Vehicle" } },
      meta: { $ref: "#/components/schemas/Pagination" },
    },
  },
  Availability: {
    type: "object",
    required: ["vehicleId", "available", "startDate", "endDate"],
    properties: {
      vehicleId: {
        type: "string",
        format: "uuid",
        example: "10000000-0000-4000-8000-000000000001",
      },
      available: { type: "boolean", example: false },
      startDate: { type: "string", format: "date", example: "2027-01-10" },
      endDate: { type: "string", format: "date", example: "2027-01-15" },
      message: {
        type: "string",
        description: "Present only when available is false",
        example: "Vehicle is not available for the selected dates.",
      },
    },
  },
  AvailabilityResponse: {
    type: "object",
    required: ["success", "data"],
    properties: {
      success: { type: "boolean", enum: [true], example: true },
      data: { $ref: "#/components/schemas/Availability" },
    },
  },
  BookingStatus: {
    type: "string",
    enum: ["PROCESSING", "AWAITING_PAYMENT", "CONFIRMED", "EXPIRED", "CANCELLED", "REJECTED"],
  },
  PaymentStatus: {
    type: "string",
    enum: ["PENDING", "APPROVED", "DECLINED", "FAILED", "CANCELLED", "EXPIRED", "REFUNDED"],
  },
  PaymentMethod: { type: "string", enum: ["PIX"] },
  BookingVehicleSummary: {
    type: "object",
    required: ["id", "brand", "model", "year", "imageUrl", "location"],
    properties: {
      id: { type: "string", format: "uuid" },
      brand: { type: "string", example: "Toyota" },
      model: { type: "string", example: "Corolla" },
      year: { type: "integer", example: 2023 },
      imageUrl: { type: "string", format: "uri" },
      location: { type: "string", example: "São Paulo" },
    },
  },
  BookingVehicleDetails: {
    allOf: [
      { $ref: "#/components/schemas/BookingVehicleSummary" },
      {
        type: "object",
        required: ["dailyRate"],
        properties: { dailyRate: { type: "string", example: "189.90" } },
      },
    ],
  },
  BookingPaymentSummary: {
    type: "object",
    required: ["id", "amount", "method", "status", "createdAt"],
    properties: {
      id: { type: "string", format: "uuid" },
      amount: { type: "string", example: "379.80" },
      method: { $ref: "#/components/schemas/PaymentMethod" },
      status: { $ref: "#/components/schemas/PaymentStatus" },
      createdAt: { type: "string", format: "date-time" },
    },
  },
  BookingSummary: {
    type: "object",
    required: [
      "id",
      "vehicleId",
      "startDate",
      "endDate",
      "pickupLocation",
      "pickupTime",
      "returnTime",
      "totalDays",
      "totalAmount",
      "status",
      "statusReason",
      "expiresAt",
      "processingExpectedAt",
      "createdAt",
      "vehicle",
    ],
    properties: {
      id: { type: "string", format: "uuid", example: "fcdba8b5-d874-4d73-b2d9-9ebaccf3f6e8" },
      vehicleId: { type: "string", format: "uuid" },
      startDate: { type: "string", format: "date-time", example: "2027-01-10T00:00:00.000Z" },
      endDate: { type: "string", format: "date-time", example: "2027-01-15T00:00:00.000Z" },
      pickupLocation: {
        type: "string",
        nullable: true,
        description: "Informative pickup location. Legacy bookings may be null.",
        example: "São Paulo",
      },
      pickupTime: {
        type: "string",
        nullable: true,
        description: "Informative pickup time in HH:mm format. Legacy bookings may be null.",
        example: "09:30",
      },
      returnTime: {
        type: "string",
        nullable: true,
        description: "Informative return time in HH:mm format. Legacy bookings may be null.",
        example: "18:00",
      },
      totalDays: { type: "integer", minimum: 1, example: 5 },
      totalAmount: { type: "string", example: "949.50" },
      status: { $ref: "#/components/schemas/BookingStatus" },
      statusReason: {
        type: "string",
        nullable: true,
        description: "Public explanation for terminal or rejected states when available.",
        example: null,
      },
      expiresAt: { type: "string", format: "date-time", nullable: true },
      processingExpectedAt: {
        type: "string",
        format: "date-time",
        nullable: true,
        description:
          "Expected completion time for automatic processing while status is PROCESSING; null otherwise.",
      },
      createdAt: { type: "string", format: "date-time" },
      vehicle: { $ref: "#/components/schemas/BookingVehicleSummary" },
    },
  },
  Booking: {
    allOf: [
      { $ref: "#/components/schemas/BookingSummary" },
      {
        type: "object",
        required: ["updatedAt", "dailyRate", "vehicle", "payments"],
        properties: {
          updatedAt: { type: "string", format: "date-time" },
          dailyRate: {
            type: "string",
            description:
              "Persisted daily rate snapshot at booking creation, falling back to vehicle rate for legacy bookings.",
            example: "189.90",
          },
          vehicle: { $ref: "#/components/schemas/BookingVehicleDetails" },
          payments: {
            type: "array",
            items: { $ref: "#/components/schemas/BookingPaymentSummary" },
          },
        },
      },
    ],
  },
  CreateBookingRequest: {
    type: "object",
    required: ["vehicleId", "startDate", "endDate", "pickupLocation", "pickupTime", "returnTime"],
    properties: {
      vehicleId: { type: "string", format: "uuid" },
      startDate: {
        type: "string",
        format: "date",
        description: "Rental start date in YYYY-MM-DD format. Must not be in the past.",
        example: "2027-01-10",
      },
      endDate: {
        type: "string",
        format: "date",
        description:
          "Rental end date in YYYY-MM-DD format. Must be after startDate. Minimum 1 day, maximum 90 days.",
        example: "2027-01-15",
      },
      pickupLocation: {
        type: "string",
        minLength: 1,
        maxLength: 120,
        description:
          "Required pickup location. Trimmed and matched case-insensitively against the selected vehicle location. Informative only; does not affect price or availability.",
        example: "São Paulo",
      },
      pickupTime: {
        type: "string",
        pattern: "^([01]\\d|2[0-3]):[0-5]\\d$",
        description: "Informative pickup time in HH:mm format.",
        example: "09:30",
      },
      returnTime: {
        type: "string",
        pattern: "^([01]\\d|2[0-3]):[0-5]\\d$",
        description: "Informative return time in HH:mm format.",
        example: "18:00",
      },
    },
  },
  BookingResponse: {
    type: "object",
    required: ["success", "data"],
    properties: {
      success: { type: "boolean", enum: [true], example: true },
      data: { $ref: "#/components/schemas/Booking" },
    },
  },
  BookingListResponse: {
    type: "object",
    required: ["success", "data", "meta"],
    properties: {
      success: { type: "boolean", enum: [true], example: true },
      data: { type: "array", items: { $ref: "#/components/schemas/BookingSummary" } },
      meta: { $ref: "#/components/schemas/Pagination" },
    },
  },
  PaymentCheckout: {
    type: "object",
    required: ["method", "pixCode", "simulated", "environment", "payable", "warning"],
    properties: {
      method: { $ref: "#/components/schemas/PaymentMethod" },
      pixCode: {
        type: "string",
        nullable: true,
        example: "SIMULATED_PIX_NOT_PAYABLE_payments_123",
      },
      simulated: { type: "boolean", example: true },
      environment: { type: "string", nullable: true, example: "staging" },
      payable: { type: "boolean", example: false },
      warning: {
        type: "string",
        nullable: true,
        example: "Sandbox Pix code is for demonstration only and cannot be paid.",
      },
    },
  },
  Payment: {
    type: "object",
    required: [
      "id",
      "bookingId",
      "gatewayPaymentId",
      "amount",
      "currency",
      "method",
      "status",
      "pixCode",
      "confirmedAt",
      "resultUnknown",
      "message",
      "createdAt",
      "updatedAt",
    ],
    properties: {
      id: { type: "string", format: "uuid" },
      bookingId: { type: "string", format: "uuid" },
      gatewayPaymentId: { type: "string", nullable: true, example: "payments_0123456789abcdef" },
      amount: { type: "string", example: "379.80" },
      currency: { type: "string", default: "BRL", example: "BRL" },
      method: { $ref: "#/components/schemas/PaymentMethod" },
      status: { $ref: "#/components/schemas/PaymentStatus" },
      pixCode: { type: "string", nullable: true },
      confirmedAt: { type: "string", format: "date-time", nullable: true },
      resultUnknown: {
        type: "boolean",
        description: "True when the gateway result is unknown (for example, timeout).",
        example: false,
      },
      message: { type: "string", example: "Payment is pending." },
      checkout: { $ref: "#/components/schemas/PaymentCheckout" },
      createdAt: { type: "string", format: "date-time" },
      updatedAt: { type: "string", format: "date-time" },
    },
  },
  CreatePaymentRequest: {
    type: "object",
    required: ["bookingId", "method"],
    properties: {
      bookingId: { type: "string", format: "uuid" },
      method: { $ref: "#/components/schemas/PaymentMethod" },
    },
    description:
      "Only bookingId and method are accepted. Amount and status are controlled by the backend.",
  },
  SimulatePaymentRequest: {
    type: "object",
    required: ["action"],
    properties: {
      action: {
        type: "string",
        enum: ["confirm", "decline", "expire"],
        description: "Desired simulated gateway action. Client status fields are not accepted.",
      },
    },
  },
  PaymentResponse: {
    type: "object",
    required: ["success", "data"],
    properties: {
      success: { type: "boolean", enum: [true], example: true },
      data: { $ref: "#/components/schemas/Payment" },
    },
  },
  Transaction: {
    type: "object",
    required: ["id", "bookingId", "vehicle", "amount", "method", "status", "createdAt"],
    properties: {
      id: { type: "string", format: "uuid" },
      bookingId: { type: "string", format: "uuid" },
      vehicle: {
        type: "object",
        required: ["brand", "model"],
        properties: {
          brand: { type: "string", example: "Toyota" },
          model: { type: "string", example: "Corolla" },
        },
      },
      amount: { type: "string", example: "750.00" },
      method: { $ref: "#/components/schemas/PaymentMethod" },
      status: { $ref: "#/components/schemas/PaymentStatus" },
      createdAt: { type: "string", format: "date-time" },
    },
  },
  ErrorDetail: {
    type: "object",
    required: ["message"],
    properties: {
      field: { type: "string", example: "body.email" },
      message: { type: "string", example: "Invalid email address" },
    },
  },
  ErrorResponse: {
    type: "object",
    required: ["success", "error"],
    properties: {
      success: { type: "boolean", enum: [false], example: false },
      error: {
        type: "object",
        required: ["code", "message"],
        properties: {
          code: {
            type: "string",
            example: "VALIDATION_ERROR",
            description:
              "Machine-readable error code, such as VALIDATION_ERROR, AUTHENTICATION_REQUIRED, RESOURCE_NOT_FOUND, RESOURCE_CONFLICT, PAYMENT_SIMULATION_DISABLED, PAYMENT_GATEWAY_UNAVAILABLE, PAYMENT_GATEWAY_TIMEOUT.",
          },
          message: { type: "string", example: "Validation failed" },
          details: {
            type: "array",
            description: "Present for validation errors",
            items: { $ref: "#/components/schemas/ErrorDetail" },
          },
        },
      },
    },
  },
  HealthResponse: {
    type: "object",
    required: ["status"],
    properties: { status: { type: "string", enum: ["ok"], example: "ok" } },
  },
} as const;

const errorResponse = (description: string, code: string, message: string) => ({
  description,
  content: {
    "application/json": {
      schema: { $ref: "#/components/schemas/ErrorResponse" },
      example: { success: false, error: { code, message } },
    },
  },
});

export const responses = {
  BadRequest: {
    description: "Invalid request data or query parameters",
    content: {
      "application/json": {
        schema: { $ref: "#/components/schemas/ErrorResponse" },
        examples: {
          validation: {
            summary: "Validation failed",
            value: {
              success: false,
              error: {
                code: "VALIDATION_ERROR",
                message: "Validation failed",
                details: [{ field: "body.email", message: "Invalid email address" }],
              },
            },
          },
        },
      },
    },
  },
  Unauthorized: errorResponse(
    "Missing, invalid, or expired JWT",
    "AUTHENTICATION_REQUIRED",
    "Authentication required",
  ),
  Forbidden: errorResponse(
    "Authenticated user is not allowed to perform the operation",
    "FORBIDDEN",
    "Access denied",
  ),
  NotFound: errorResponse(
    "Resource not found or not accessible to the authenticated user",
    "RESOURCE_NOT_FOUND",
    "Resource not found",
  ),
  Conflict: errorResponse(
    "Resource conflict or invalid state transition",
    "RESOURCE_CONFLICT",
    "Resource already exists",
  ),
  PayloadTooLarge: errorResponse(
    "Request payload exceeds the configured limit",
    "PAYLOAD_TOO_LARGE",
    "Request payload too large",
  ),
  TooManyRequests: errorResponse(
    "Rate limit exceeded",
    "RATE_LIMIT_EXCEEDED",
    "Too many requests, please try again later",
  ),
  InternalServerError: errorResponse(
    "Unexpected server error",
    "INTERNAL_SERVER_ERROR",
    "Internal server error",
  ),
  BadGateway: errorResponse(
    "Payment gateway rejected the request or returned an invalid response",
    "PAYMENT_GATEWAY_ERROR",
    "Payment gateway request failed",
  ),
  ServiceUnavailable: errorResponse(
    "Service temporarily unavailable",
    "PAYMENT_GATEWAY_UNAVAILABLE",
    "Payment gateway is unavailable",
  ),
  GatewayTimeout: errorResponse(
    "Payment gateway request timed out; payment result may be unknown",
    "PAYMENT_GATEWAY_TIMEOUT",
    "Payment gateway request timed out",
  ),
  NoContent: {
    description: "Operation completed without response body (not currently returned by endpoints)",
  },
} as const;
