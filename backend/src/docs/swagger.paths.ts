const bearerSecurity = [{ bearerAuth: [] }];

const jsonResponse = (
  schemaRef: string,
  example: unknown,
  description = "Successful response",
) => ({
  description,
  content: {
    "application/json": {
      schema: { $ref: schemaRef },
      example,
    },
  },
});

const error = (responseName: string) => ({
  $ref: `#/components/responses/${responseName}`,
});

export const paths = {
  "/health": {
    get: {
      tags: ["Health"],
      summary: "Health check",
      description: "Returns whether the API process is responding.",
      security: [],
      responses: {
        "200": jsonResponse(
          "#/components/schemas/HealthResponse",
          { status: "ok" },
          "API is healthy",
        ),
      },
    },
  },

  "/api/v1/auth/register": {
    post: {
      tags: ["Auth"],
      summary: "Register a new user",
      description:
        "Creates a customer account. Email uniqueness is case-insensitive because it is normalized to lowercase. Password is hashed with Argon2id and never returned.",
      security: [],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/RegisterRequest" },
            example: {
              name: "Ellen Souza",
              email: "ellen@example.com",
              password: "SecurePassword123!",
            },
          },
        },
      },
      responses: {
        "201": jsonResponse(
          "#/components/schemas/RegisterResponse",
          {
            success: true,
            data: {
              id: "406d382f-bb9c-4324-a4b8-bdf5adbcb7c7",
              name: "Ellen Souza",
              email: "ellen@example.com",
            },
          },
          "User created",
        ),
        "400": error("BadRequest"),
        "409": error("Conflict"),
        "413": error("PayloadTooLarge"),
        "429": error("TooManyRequests"),
        "500": error("InternalServerError"),
      },
    },
  },

  "/api/v1/auth/login": {
    post: {
      tags: ["Auth"],
      summary: "Authenticate user",
      description:
        "Validates credentials and returns a JWT access token. The token payload contains only sub, iat and exp.",
      security: [],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/LoginRequest" },
            example: { email: "ellen@example.com", password: "SecurePassword123!" },
          },
        },
      },
      responses: {
        "200": jsonResponse(
          "#/components/schemas/AuthResponse",
          {
            success: true,
            data: {
              accessToken: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
              tokenType: "Bearer",
              expiresIn: 3600,
              user: {
                id: "406d382f-bb9c-4324-a4b8-bdf5adbcb7c7",
                name: "Ellen Souza",
                email: "ellen@example.com",
              },
            },
          },
          "Authenticated",
        ),
        "400": error("BadRequest"),
        "401": error("Unauthorized"),
        "429": error("TooManyRequests"),
        "500": error("InternalServerError"),
      },
    },
  },

  "/api/v1/auth/me": {
    get: {
      tags: ["Auth"],
      summary: "Get authenticated user",
      description:
        "Returns public data of the user identified by the Bearer JWT. Never returns password hash or internal fields.",
      security: bearerSecurity,
      responses: {
        "200": jsonResponse(
          "#/components/schemas/MeResponse",
          {
            success: true,
            data: {
              id: "406d382f-bb9c-4324-a4b8-bdf5adbcb7c7",
              name: "Ellen Souza",
              email: "ellen@example.com",
              createdAt: "2026-12-31T12:00:00.000Z",
            },
          },
          "Authenticated user data",
        ),
        "401": error("Unauthorized"),
        "429": error("TooManyRequests"),
        "500": error("InternalServerError"),
      },
    },
  },

  "/api/v1/vehicles": {
    get: {
      tags: ["Vehicles"],
      summary: "List vehicles with search, filters, sorting and pagination",
      description:
        "Lists public vehicle data. Search matches brand or model (case-insensitive contains). Brand/model/location filters are case-insensitive exact matches. All filters are combined with AND. Default sort is newest created first.",
      security: [],
      parameters: [
        { name: "page", in: "query", schema: { type: "integer", minimum: 1, default: 1 } },
        {
          name: "limit",
          in: "query",
          schema: { type: "integer", minimum: 1, maximum: 100, default: 20 },
        },
        {
          name: "search",
          in: "query",
          description: "Text search in brand and model",
          schema: { type: "string", minLength: 1, maxLength: 120 },
          example: "Toyota",
        },
        {
          name: "brand",
          in: "query",
          schema: { type: "string", minLength: 1, maxLength: 60 },
          example: "Toyota",
        },
        {
          name: "model",
          in: "query",
          schema: { type: "string", minLength: 1, maxLength: 80 },
          example: "Corolla",
        },
        {
          name: "location",
          in: "query",
          schema: { type: "string", minLength: 1, maxLength: 120 },
          example: "São Paulo",
        },
        {
          name: "year",
          in: "query",
          schema: { type: "integer", minimum: 1900, maximum: 2100 },
          example: 2024,
        },
        { name: "minPrice", in: "query", schema: { type: "number", minimum: 0 }, example: 100 },
        {
          name: "maxPrice",
          in: "query",
          schema: { type: "number", exclusiveMinimum: 0 },
          example: 300,
        },
        {
          name: "sortBy",
          in: "query",
          description: "Price sorts by dailyRate; year sorts by model year",
          schema: { type: "string", enum: ["price", "year"] },
          example: "price",
        },
        {
          name: "order",
          in: "query",
          schema: { type: "string", enum: ["asc", "desc"], default: "asc" },
          example: "asc",
        },
      ],
      responses: {
        "200": {
          description: "Paginated vehicle list (may be empty)",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/VehicleListResponse" },
              examples: {
                withResults: {
                  summary: "Vehicles found",
                  value: {
                    success: true,
                    data: [
                      {
                        id: "10000000-0000-4000-8000-000000000001",
                        brand: "Toyota",
                        model: "Corolla",
                        year: 2023,
                        dailyRate: "189.9",
                        description: "Sedan automático, ar-condicionado e câmbio CVT.",
                        imageUrl: "https://placehold.co/800x600?text=Toyota+Corolla",
                        location: "São Paulo",
                      },
                    ],
                    meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
                  },
                },
                noResults: {
                  summary: "No vehicles match filters",
                  value: {
                    success: true,
                    data: [],
                    meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
                  },
                },
              },
            },
          },
        },
        "400": error("BadRequest"),
        "429": error("TooManyRequests"),
        "500": error("InternalServerError"),
      },
    },
  },

  "/api/v1/vehicles/{vehicleId}": {
    get: {
      tags: ["Vehicles"],
      summary: "Get vehicle details",
      description: "Returns public data for a single vehicle.",
      security: [],
      parameters: [
        {
          name: "vehicleId",
          in: "path",
          required: true,
          schema: { type: "string", format: "uuid" },
          example: "10000000-0000-4000-8000-000000000001",
        },
      ],
      responses: {
        "200": jsonResponse(
          "#/components/schemas/VehicleResponse",
          {
            success: true,
            data: {
              id: "10000000-0000-4000-8000-000000000001",
              brand: "Toyota",
              model: "Corolla",
              year: 2023,
              dailyRate: "189.9",
              description: "Sedan automático, ar-condicionado e câmbio CVT.",
              imageUrl: "https://placehold.co/800x600?text=Toyota+Corolla",
              location: "São Paulo",
            },
          },
          "Vehicle details",
        ),
        "400": error("BadRequest"),
        "404": error("NotFound"),
        "429": error("TooManyRequests"),
        "500": error("InternalServerError"),
      },
    },
  },

  "/api/v1/vehicles/{vehicleId}/availability": {
    get: {
      tags: ["Vehicles"],
      summary: "Check vehicle availability for a period",
      description:
        "Checks conflicts using the half-open interval [startDate, endDate). Dates must be valid calendar dates in YYYY-MM-DD format, with endDate after startDate. Blocking statuses: PROCESSING, AWAITING_PAYMENT and CONFIRMED. CANCELLED, EXPIRED and pending reservations whose expiresAt is in the past are ignored. This check is advisory; availability is revalidated transactionally when a booking is created.",
      security: [],
      parameters: [
        {
          name: "vehicleId",
          in: "path",
          required: true,
          schema: { type: "string", format: "uuid" },
          example: "10000000-0000-4000-8000-000000000001",
        },
        {
          name: "startDate",
          in: "query",
          required: true,
          description: "Period start in YYYY-MM-DD format",
          schema: { type: "string", format: "date" },
          example: "2027-01-10",
        },
        {
          name: "endDate",
          in: "query",
          required: true,
          description: "Period end in YYYY-MM-DD format; must be after startDate",
          schema: { type: "string", format: "date" },
          example: "2027-01-15",
        },
      ],
      responses: {
        "200": {
          description: "Availability result",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/AvailabilityResponse" },
              examples: {
                available: {
                  summary: "Vehicle available",
                  value: {
                    success: true,
                    data: {
                      vehicleId: "10000000-0000-4000-8000-000000000001",
                      available: true,
                      startDate: "2027-01-16",
                      endDate: "2027-01-18",
                    },
                  },
                },
                unavailable: {
                  summary: "Vehicle unavailable",
                  value: {
                    success: true,
                    data: {
                      vehicleId: "10000000-0000-4000-8000-000000000001",
                      available: false,
                      startDate: "2027-01-10",
                      endDate: "2027-01-15",
                      message: "Vehicle is not available for the selected dates.",
                    },
                  },
                },
              },
            },
          },
        },
        "400": error("BadRequest"),
        "404": error("NotFound"),
        "429": error("TooManyRequests"),
        "500": error("InternalServerError"),
      },
    },
  },

  "/api/v1/bookings": {
    post: {
      tags: ["Bookings"],
      summary: "Create a booking request",
      description:
        "Creates a booking for the authenticated user (userId comes from JWT and is not accepted in the body). Pickup location, pickup time and return time are required informative data; pickupLocation is trimmed, must be 1-120 chars and must match the selected vehicle location case-insensitively. Pricing and availability remain date-only: the price is calculated exclusively by the backend using the vehicle's official dailyRate (persisted as dailyRateSnapshot) and totalDays. Initial status is PROCESSING; an asynchronous flow verifies availability and changes it to AWAITING_PAYMENT with a payment deadline (default 15 minutes), or to REJECTED with a public statusReason if a conflict is detected. Overlapping active bookings are prevented by transaction/advisory lock and a PostgreSQL exclusion constraint.",
      security: bearerSecurity,
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/CreateBookingRequest" },
            example: {
              vehicleId: "10000000-0000-4000-8000-000000000001",
              startDate: "2027-01-10",
              endDate: "2027-01-15",
              pickupLocation: "São Paulo",
              pickupTime: "09:30",
              returnTime: "18:00",
            },
          },
        },
      },
      responses: {
        "201": jsonResponse(
          "#/components/schemas/BookingResponse",
          {
            success: true,
            data: {
              id: "fcdba8b5-d874-4d73-b2d9-9ebaccf3f6e8",
              vehicleId: "10000000-0000-4000-8000-000000000001",
              startDate: "2027-01-10T00:00:00.000Z",
              endDate: "2027-01-15T00:00:00.000Z",
              pickupLocation: "São Paulo",
              pickupTime: "09:30",
              returnTime: "18:00",
              totalDays: 5,
              totalAmount: "949.50",
              status: "PROCESSING",
              statusReason: null,
              expiresAt: null,
              createdAt: "2026-12-31T12:00:00.000Z",
              updatedAt: "2026-12-31T12:00:00.000Z",
              dailyRate: "189.90",
              vehicle: {
                id: "10000000-0000-4000-8000-000000000001",
                brand: "Toyota",
                model: "Corolla",
                year: 2023,
                imageUrl: "https://placehold.co/800x600?text=Toyota+Corolla",
                location: "São Paulo",
                dailyRate: "189.90",
              },
              payments: [],
            },
          },
          "Booking created",
        ),
        "400": error("BadRequest"),
        "401": error("Unauthorized"),
        "404": error("NotFound"),
        "409": error("Conflict"),
        "413": error("PayloadTooLarge"),
        "429": error("TooManyRequests"),
        "500": error("InternalServerError"),
      },
    },
    get: {
      tags: ["Bookings"],
      summary: "List authenticated user's bookings",
      description:
        "Returns only bookings owned by the authenticated user, ordered by newest createdAt first, with pagination and optional status/date filters. Date filters are inclusive YYYY-MM-DD values.",
      security: bearerSecurity,
      parameters: [
        { name: "page", in: "query", schema: { type: "integer", minimum: 1, default: 1 } },
        {
          name: "limit",
          in: "query",
          schema: { type: "integer", minimum: 1, maximum: 100, default: 20 },
        },
        {
          name: "status",
          in: "query",
          schema: { $ref: "#/components/schemas/BookingStatus" },
        },
        {
          name: "from",
          in: "query",
          schema: { type: "string", format: "date" },
          example: "2027-01-01",
        },
        {
          name: "to",
          in: "query",
          schema: { type: "string", format: "date" },
          example: "2027-01-31",
        },
      ],
      responses: {
        "200": jsonResponse(
          "#/components/schemas/BookingListResponse",
          {
            success: true,
            data: [
              {
                id: "fcdba8b5-d874-4d73-b2d9-9ebaccf3f6e8",
                vehicleId: "10000000-0000-4000-8000-000000000001",
                startDate: "2027-01-10T00:00:00.000Z",
                endDate: "2027-01-15T00:00:00.000Z",
                pickupLocation: "São Paulo",
                pickupTime: "09:30",
                returnTime: "18:00",
                totalDays: 5,
                totalAmount: "949.50",
                status: "AWAITING_PAYMENT",
                statusReason: null,
                expiresAt: "2026-12-31T12:15:00.000Z",
                createdAt: "2026-12-31T12:00:00.000Z",
                vehicle: {
                  id: "10000000-0000-4000-8000-000000000001",
                  brand: "Toyota",
                  model: "Corolla",
                  year: 2023,
                  imageUrl: "https://placehold.co/800x600?text=Toyota+Corolla",
                  location: "São Paulo",
                },
              },
            ],
            meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
          },
          "User booking history",
        ),
        "400": error("BadRequest"),
        "401": error("Unauthorized"),
        "429": error("TooManyRequests"),
        "500": error("InternalServerError"),
      },
    },
  },

  "/api/v1/bookings/{bookingId}": {
    get: {
      tags: ["Bookings"],
      summary: "Get booking details",
      description:
        "Returns a booking owned by the authenticated user, including price composition and summary of associated payment attempts. Bookings from other users or nonexistent bookings return 404.",
      security: bearerSecurity,
      parameters: [
        {
          name: "bookingId",
          in: "path",
          required: true,
          schema: { type: "string", format: "uuid" },
        },
      ],
      responses: {
        "200": jsonResponse(
          "#/components/schemas/BookingResponse",
          {
            success: true,
            data: {
              id: "fcdba8b5-d874-4d73-b2d9-9ebaccf3f6e8",
              vehicleId: "10000000-0000-4000-8000-000000000001",
              startDate: "2027-01-10T00:00:00.000Z",
              endDate: "2027-01-15T00:00:00.000Z",
              pickupLocation: "São Paulo",
              pickupTime: "09:30",
              returnTime: "18:00",
              totalDays: 5,
              totalAmount: "949.50",
              status: "AWAITING_PAYMENT",
              statusReason: null,
              expiresAt: "2026-12-31T12:15:00.000Z",
              createdAt: "2026-12-31T12:00:00.000Z",
              updatedAt: "2026-12-31T12:00:05.000Z",
              dailyRate: "189.90",
              vehicle: {
                id: "10000000-0000-4000-8000-000000000001",
                brand: "Toyota",
                model: "Corolla",
                year: 2023,
                imageUrl: "https://placehold.co/800x600?text=Toyota+Corolla",
                location: "São Paulo",
                dailyRate: "189.90",
              },
              payments: [
                {
                  id: "c70a90fe-735c-413f-97c0-593b99d27278",
                  amount: "949.50",
                  method: "PIX",
                  status: "PENDING",
                  createdAt: "2026-12-31T12:00:10.000Z",
                },
              ],
            },
          },
          "Booking details",
        ),
        "400": error("BadRequest"),
        "401": error("Unauthorized"),
        "404": error("NotFound"),
        "429": error("TooManyRequests"),
        "500": error("InternalServerError"),
      },
    },
  },

  "/api/v1/bookings/{bookingId}/cancel": {
    patch: {
      tags: ["Bookings"],
      summary: "Cancel a booking",
      description:
        "Cancels a booking owned by the authenticated user. PROCESSING, AWAITING_PAYMENT and CONFIRMED bookings can be cancelled; EXPIRED and REJECTED bookings cannot be cancelled; repeated cancellation returns 409. Pending payments are cancelled and approved payments go through the gateway refund flow. Cancelling releases the period for new bookings. Transition rules: PROCESSING → AWAITING_PAYMENT | EXPIRED | CANCELLED | REJECTED; AWAITING_PAYMENT → CONFIRMED | EXPIRED | CANCELLED; CONFIRMED → CANCELLED; EXPIRED, CANCELLED and REJECTED are terminal.",
      security: bearerSecurity,
      parameters: [
        {
          name: "bookingId",
          in: "path",
          required: true,
          schema: { type: "string", format: "uuid" },
        },
      ],
      responses: {
        "200": jsonResponse(
          "#/components/schemas/BookingResponse",
          {
            success: true,
            data: {
              id: "fcdba8b5-d874-4d73-b2d9-9ebaccf3f6e8",
              vehicleId: "10000000-0000-4000-8000-000000000001",
              startDate: "2027-01-10T00:00:00.000Z",
              endDate: "2027-01-15T00:00:00.000Z",
              pickupLocation: "São Paulo",
              pickupTime: "09:30",
              returnTime: "18:00",
              totalDays: 5,
              totalAmount: "949.50",
              status: "CANCELLED",
              statusReason: null,
              expiresAt: "2026-12-31T12:15:00.000Z",
              createdAt: "2026-12-31T12:00:00.000Z",
              updatedAt: "2026-12-31T12:05:00.000Z",
              dailyRate: "189.90",
              vehicle: {
                id: "10000000-0000-4000-8000-000000000001",
                brand: "Toyota",
                model: "Corolla",
                year: 2023,
                imageUrl: "https://placehold.co/800x600?text=Toyota+Corolla",
                location: "São Paulo",
                dailyRate: "189.90",
              },
              payments: [],
            },
          },
          "Booking cancelled",
        ),
        "400": error("BadRequest"),
        "401": error("Unauthorized"),
        "404": error("NotFound"),
        "409": error("Conflict"),
        "429": error("TooManyRequests"),
        "502": error("BadGateway"),
        "503": error("ServiceUnavailable"),
        "504": error("GatewayTimeout"),
        "500": error("InternalServerError"),
      },
    },
  },

  "/api/v1/payments": {
    post: {
      tags: ["Payments"],
      summary: "Create a payment for a booking",
      description:
        "Creates a PIX payment attempt for an AWAITING_PAYMENT booking owned by the authenticated user. The amount is always read from the booking and the payment is created through the Juntos se Faz gateway; the backend persists the returned identifier, status, PIX code and sanitized response in PostgreSQL. An optional Idempotency-Key header (max 255 chars) identifies a checkout attempt; without it, a fresh random key is generated per request, so terminal failed/declined payments do not block future attempts. Reusing the same key replays the existing payment, and concurrent requests reuse the single PENDING payment per booking without calling the gateway twice. After a terminal declined/failed payment, a new explicit key while the booking is AWAITING_PAYMENT and unexpired creates a new attempt. Sandbox PIX codes are demonstrative and not payable. An APPROVED result confirms the booking atomically and records confirmedAt; DECLINED/FAILED leave the booking awaiting payment for a new attempt; EXPIRED expires the payment and booking; timeout/unavailability keeps the payment PENDING with resultUnknown and never approves locally.",
      security: bearerSecurity,
      parameters: [
        {
          name: "Idempotency-Key",
          in: "header",
          required: false,
          description:
            "Optional client-provided idempotency key for the checkout attempt. If omitted, a fresh random key is generated per request.",
          schema: { type: "string", minLength: 1, maxLength: 255 },
        },
      ],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/CreatePaymentRequest" },
            example: {
              bookingId: "fcdba8b5-d874-4d73-b2d9-9ebaccf3f6e8",
              method: "PIX",
            },
          },
        },
      },
      responses: {
        "201": jsonResponse(
          "#/components/schemas/PaymentResponse",
          {
            success: true,
            data: {
              id: "c70a90fe-735c-413f-97c0-593b99d27278",
              bookingId: "fcdba8b5-d874-4d73-b2d9-9ebaccf3f6e8",
              gatewayPaymentId: "payments_0123456789abcdef",
              amount: "949.50",
              method: "PIX",
              status: "PENDING",
              resultUnknown: false,
              sandboxActionsEnabled: true,
              message: "Payment is pending.",
              checkout: {
                method: "PIX",
                pixCode: "SIMULATED_PIX_NOT_PAYABLE_payments_0123456789abcdef",
                simulated: true,
                environment: "staging",
                payable: false,
                warning: "Sandbox Pix code is for demonstration only and cannot be paid.",
              },
              createdAt: "2026-12-31T12:00:10.000Z",
              updatedAt: "2026-12-31T12:00:11.000Z",
            },
          },
          "Payment created",
        ),
        "200": jsonResponse(
          "#/components/schemas/PaymentResponse",
          {
            success: true,
            data: {
              id: "c70a90fe-735c-413f-97c0-593b99d27278",
              bookingId: "fcdba8b5-d874-4d73-b2d9-9ebaccf3f6e8",
              gatewayPaymentId: "payments_0123456789abcdef",
              amount: "949.50",
              method: "PIX",
              status: "PENDING",
              resultUnknown: false,
              sandboxActionsEnabled: true,
              message: "Payment is pending.",
              createdAt: "2026-12-31T12:00:10.000Z",
              updatedAt: "2026-12-31T12:00:11.000Z",
            },
          },
          "Existing payment reused (idempotent request)",
        ),
        "400": error("BadRequest"),
        "401": error("Unauthorized"),
        "404": error("NotFound"),
        "409": error("Conflict"),
        "429": error("TooManyRequests"),
        "502": error("BadGateway"),
        "503": error("ServiceUnavailable"),
        "504": error("GatewayTimeout"),
        "500": error("InternalServerError"),
      },
    },
  },

  "/api/v1/payments/{paymentId}": {
    get: {
      tags: ["Payments"],
      summary: "Get payment details",
      description:
        "Returns a payment belonging to a booking owned by the authenticated user. Raw gateway payloads and credentials are not exposed.",
      security: bearerSecurity,
      parameters: [
        {
          name: "paymentId",
          in: "path",
          required: true,
          schema: { type: "string", format: "uuid" },
        },
      ],
      responses: {
        "200": jsonResponse(
          "#/components/schemas/PaymentResponse",
          {
            success: true,
            data: {
              id: "c70a90fe-735c-413f-97c0-593b99d27278",
              bookingId: "fcdba8b5-d874-4d73-b2d9-9ebaccf3f6e8",
              gatewayPaymentId: "payments_0123456789abcdef",
              amount: "949.50",
              method: "PIX",
              status: "APPROVED",
              resultUnknown: false,
              sandboxActionsEnabled: false,
              message: "Payment approved.",
              createdAt: "2026-12-31T12:00:10.000Z",
              updatedAt: "2026-12-31T12:00:11.000Z",
            },
          },
          "Payment details",
        ),
        "400": error("BadRequest"),
        "401": error("Unauthorized"),
        "404": error("NotFound"),
        "429": error("TooManyRequests"),
        "500": error("InternalServerError"),
      },
    },
  },

  "/api/v1/payments/{paymentId}/cancel": {
    post: {
      tags: ["Payments"],
      summary: "Cancel a pending payment",
      description:
        "Cancels a PENDING payment owned by the authenticated user through the gateway POST /payments/:id/cancel operation. Repeated cancellation is idempotent. APPROVED payments cannot be cancelled here; use refund. The payment status changes only after the gateway confirms cancellation, and the response is persisted in PostgreSQL.",
      security: bearerSecurity,
      parameters: [
        {
          name: "paymentId",
          in: "path",
          required: true,
          schema: { type: "string", format: "uuid" },
        },
      ],
      responses: {
        "200": jsonResponse(
          "#/components/schemas/PaymentResponse",
          {
            success: true,
            data: {
              id: "c70a90fe-735c-413f-97c0-593b99d27278",
              bookingId: "fcdba8b5-d874-4d73-b2d9-9ebaccf3f6e8",
              gatewayPaymentId: "payments_0123456789abcdef",
              amount: "949.50",
              method: "PIX",
              status: "CANCELLED",
              resultUnknown: false,
              sandboxActionsEnabled: false,
              message: "Payment cancelled.",
              createdAt: "2026-12-31T12:00:10.000Z",
              updatedAt: "2026-12-31T12:06:00.000Z",
            },
          },
          "Payment cancelled",
        ),
        "400": error("BadRequest"),
        "401": error("Unauthorized"),
        "404": error("NotFound"),
        "409": error("Conflict"),
        "429": error("TooManyRequests"),
        "502": error("BadGateway"),
        "503": error("ServiceUnavailable"),
        "504": error("GatewayTimeout"),
        "500": error("InternalServerError"),
      },
    },
  },

  "/api/v1/payments/{paymentId}/approve": {
    post: {
      tags: ["Payments"],
      summary: "Request sandbox approval from the gateway",
      description:
        "Owner-only sandbox action. The payment must be PENDING, have a gatewayPaymentId and have a persisted gateway response from the staging sandbox environment. The backend calls the Juntos se Faz gateway POST /payments/:id/approve, validates the returned approved status, then updates the payment to APPROVED and the booking to CONFIRMED atomically in PostgreSQL. The frontend never submits a desired payment status. Gateway failures never approve the payment locally; concurrent or repeated actions cannot approve the same payment twice.",
      security: bearerSecurity,
      parameters: [
        {
          name: "paymentId",
          in: "path",
          required: true,
          schema: { type: "string", format: "uuid" },
        },
      ],
      responses: {
        "200": jsonResponse(
          "#/components/schemas/PaymentResponse",
          {
            success: true,
            data: {
              id: "c70a90fe-735c-413f-97c0-593b99d27278",
              bookingId: "fcdba8b5-d874-4d73-b2d9-9ebaccf3f6e8",
              gatewayPaymentId: "payments_0123456789abcdef",
              amount: "949.50",
              currency: "BRL",
              method: "PIX",
              status: "APPROVED",
              pixCode: "SIMULATED_PIX_NOT_PAYABLE_payments_0123456789abcdef",
              confirmedAt: "2026-12-31T12:10:00.000Z",
              resultUnknown: false,
              sandboxActionsEnabled: false,
              message: "Payment approved.",
              createdAt: "2026-12-31T12:00:10.000Z",
              updatedAt: "2026-12-31T12:10:00.000Z",
            },
          },
          "Gateway approval persisted",
        ),
        "400": error("BadRequest"),
        "401": error("Unauthorized"),
        "403": error("Forbidden"),
        "404": error("NotFound"),
        "409": error("Conflict"),
        "429": error("TooManyRequests"),
        "502": error("BadGateway"),
        "503": error("ServiceUnavailable"),
        "504": error("GatewayTimeout"),
        "500": error("InternalServerError"),
      },
    },
  },

  "/api/v1/payments/{paymentId}/decline": {
    post: {
      tags: ["Payments"],
      summary: "Request sandbox decline from the gateway",
      description:
        "Owner-only sandbox action. The payment must be PENDING, have a gatewayPaymentId and have a persisted gateway response from the staging sandbox environment. The backend calls the Juntos se Faz gateway POST /payments/:id/decline, validates the returned declined status and persists DECLINED in PostgreSQL while leaving the booking AWAITING_PAYMENT so the customer can create a new payment attempt. Gateway failures never decline or approve the payment locally, and repeated actions are rejected after the payment reaches a terminal status.",
      security: bearerSecurity,
      parameters: [
        {
          name: "paymentId",
          in: "path",
          required: true,
          schema: { type: "string", format: "uuid" },
        },
      ],
      responses: {
        "200": jsonResponse(
          "#/components/schemas/PaymentResponse",
          {
            success: true,
            data: {
              id: "c70a90fe-735c-413f-97c0-593b99d27278",
              bookingId: "fcdba8b5-d874-4d73-b2d9-9ebaccf3f6e8",
              gatewayPaymentId: "payments_0123456789abcdef",
              amount: "949.50",
              currency: "BRL",
              method: "PIX",
              status: "DECLINED",
              pixCode: "SIMULATED_PIX_NOT_PAYABLE_payments_0123456789abcdef",
              confirmedAt: null,
              resultUnknown: false,
              sandboxActionsEnabled: false,
              message: "Payment declined. You can try again while the booking is awaiting payment.",
              createdAt: "2026-12-31T12:00:10.000Z",
              updatedAt: "2026-12-31T12:10:00.000Z",
            },
          },
          "Gateway decline persisted",
        ),
        "400": error("BadRequest"),
        "401": error("Unauthorized"),
        "403": error("Forbidden"),
        "404": error("NotFound"),
        "409": error("Conflict"),
        "429": error("TooManyRequests"),
        "502": error("BadGateway"),
        "503": error("ServiceUnavailable"),
        "504": error("GatewayTimeout"),
        "500": error("InternalServerError"),
      },
    },
  },

  "/api/v1/payments/{paymentId}/refund": {
    post: {
      tags: ["Payments"],
      summary: "Refund an approved payment through the gateway sandbox",
      description:
        "Requests refund of an APPROVED payment through the Juntos se Faz gateway sandbox POST /payments/:id/refund. Repeated refunds are idempotent. Only approved payments are eligible. In the sandbox this operation has no real financial movement; the gateway response is sanitized, persisted and the local status becomes REFUNDED only after the gateway confirms it.",
      security: bearerSecurity,
      parameters: [
        {
          name: "paymentId",
          in: "path",
          required: true,
          schema: { type: "string", format: "uuid" },
        },
      ],
      responses: {
        "200": jsonResponse(
          "#/components/schemas/PaymentResponse",
          {
            success: true,
            data: {
              id: "c70a90fe-735c-413f-97c0-593b99d27278",
              bookingId: "fcdba8b5-d874-4d73-b2d9-9ebaccf3f6e8",
              gatewayPaymentId: "payments_0123456789abcdef",
              amount: "949.50",
              method: "PIX",
              status: "REFUNDED",
              resultUnknown: false,
              sandboxActionsEnabled: false,
              message: "Payment refunded.",
              createdAt: "2026-12-31T12:00:10.000Z",
              updatedAt: "2026-12-31T12:10:00.000Z",
            },
          },
          "Payment refunded",
        ),
        "400": error("BadRequest"),
        "401": error("Unauthorized"),
        "404": error("NotFound"),
        "409": error("Conflict"),
        "429": error("TooManyRequests"),
        "502": error("BadGateway"),
        "503": error("ServiceUnavailable"),
        "504": error("GatewayTimeout"),
        "500": error("InternalServerError"),
      },
    },
  },
} as const;
