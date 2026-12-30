import type { FromSchema, JSONSchema } from "json-schema-to-ts";
import type defs from "../schemas/definitions.js";
import type { ISODateString } from "../schemas/definitions.js";
import type {
  AlarmSchema,
  AnnouncementSchema,
  AutomationSchema,
  BillSchema,
  BillingCategorySchema,
  CameraSchema,
  CategorySchema,
  CostSchema,
  CourtesySchema,
  CredentialSchema,
  DepartmentSchema,
  DimmerSchema,
  DivisionSchema,
  EmailMessageSchema,
  EnergyReportSchema,
  EnergyReportShardSchema,
  GatewaySchema,
  GroupSchema,
  IdentificationSchema,
  IntegrationSchema,
  IssueSchema,
  LockSchema,
  LogSchema,
  MediaFileSchema,
  MediaSourceSchema,
  MotionSensorSchema,
  NotificationSchema,
  OrganizationSchema,
  PaymentSchema,
  PolicySchema,
  ProductSchema,
  PropertySchema,
  ReservationSchema,
  ResourceSchema,
  SOSEventSchema,
  SOSTypeSchema,
  ServerSchema,
  ServiceCategorySchema,
  ServiceContractSchema,
  SessionSchema,
  ShortLinkSchema,
  SmsMessageSchema,
  SpaceSchema,
  SwitchSchema,
  SystemSchema,
  SystemUserSchema,
  ThermostatSchema,
  TicketSchema,
  TimeSheetSchema,
  UserSchema,
  VendorCategorySchema,
  VendorProfileSchema,
  VendorSchema,
  WindowCoveringSchema,
} from "../schemas/index.js";

/**
 * What one HTTP use case accepts and returns, as plain data. The API validates
 * requests with it; the generated Command takes its types from it.
 */
export interface UseCaseDefinition {
  http: {
    method: "GET" | "POST" | "PUT" | "DELETE";
    path: string;
    maxSize?: string;
  };
  description?: string;
  /** `data` as the use case receives it: the body with path params merged in. */
  request?: JSONSchema;
  /** Validated with type coercion, so it states the real types. */
  query?: JSONSchema;
  /** The body the use case returns, as JSON, before the HTTP envelope. */
  reply: JSONSchema;
  /**
   * `"report"` reports a request that fails validation instead of refusing it.
   * Every request then arrives as sent: nothing is dropped or coerced.
   */
  validation?: "report";
  /**
   * `"refuse"` makes an undeclared field in `request` or `query` a failure, at
   * any depth where the schema sets `additionalProperties: false`. Otherwise it
   * is dropped. For a use case where ignoring a typo does harm.
   */
  unknownFields?: "refuse";
}

/** Every entity a definition may `$ref`, by its schema's `$id`. */
export interface EntityMap {
  "alarm.json": AlarmSchema;
  "announcement.json": AnnouncementSchema;
  "automation.json": AutomationSchema;
  "bill.json": BillSchema;
  "billingCategory.json": BillingCategorySchema;
  "camera.json": CameraSchema;
  "category.json": CategorySchema;
  "cost.json": CostSchema;
  "courtesy.json": CourtesySchema;
  "credential.json": CredentialSchema;
  "department.json": DepartmentSchema;
  "dimmer.json": DimmerSchema;
  "division.json": DivisionSchema;
  "emailMessage.json": EmailMessageSchema;
  "energyReport.json": EnergyReportSchema;
  "energyReportShard.json": EnergyReportShardSchema;
  "iotGateway.json": GatewaySchema;
  "group.json": GroupSchema;
  "identification.json": IdentificationSchema;
  "integration.json": IntegrationSchema;
  "issue.json": IssueSchema;
  "lock.json": LockSchema;
  "log.json": LogSchema;
  "mediaFile.json": MediaFileSchema;
  "mediaSource.json": MediaSourceSchema;
  "motionSensor.json": MotionSensorSchema;
  "notification.json": NotificationSchema;
  "organization.json": OrganizationSchema;
  "payment.json": PaymentSchema;
  "policy.json": PolicySchema;
  "product.json": ProductSchema;
  "property.json": PropertySchema;
  "reservation.json": ReservationSchema;
  "resource.json": ResourceSchema;
  "server.json": ServerSchema;
  "serviceCategory.json": ServiceCategorySchema;
  "serviceContract.json": ServiceContractSchema;
  "session.json": SessionSchema;
  "shortLink.json": ShortLinkSchema;
  "smsMessage.json": SmsMessageSchema;
  "sosEvent.json": SOSEventSchema;
  "sosType.json": SOSTypeSchema;
  "space.json": SpaceSchema;
  "switch.json": SwitchSchema;
  "system.json": SystemSchema;
  "systemUser.json": SystemUserSchema;
  "thermostat.json": ThermostatSchema;
  "ticket.json": TicketSchema;
  "timeSheet.json": TimeSheetSchema;
  "user.json": UserSchema;
  "vendor.json": VendorSchema;
  "vendorCategory.json": VendorCategorySchema;
  "vendorProfile.json": VendorProfileSchema;
  "windowCovering.json": WindowCoveringSchema;
}

type Property<T, Key extends string> = T extends unknown
  ? Key extends keyof T
    ? Exclude<T[Key], undefined>
    : never
  : never;

type Item<T> = T extends readonly (infer Element)[] ? Element : never;

/** The type at a JSON Pointer into an entity: `properties/costs/items`. */
type AtPointer<T, Pointer extends string> = Pointer extends ""
  ? T
  : Pointer extends `properties/${infer Key}/${infer Rest}`
    ? AtPointer<Property<T, Key>, Rest>
    : Pointer extends `properties/${infer Key}`
      ? Property<T, Key>
      : Pointer extends `items/${infer Rest}`
        ? AtPointer<Item<T>, Rest>
        : Pointer extends "items"
          ? Item<T>
          : never;

type EntityRef = keyof EntityMap | `${keyof EntityMap}#/${string}`;

// An entity `$ref` goes through FromSchema as a marker string and comes out as
// the entity's exported type. Recomputing the entity from its schema is slow,
// and loses what is adjusted by hand (TicketSchema, CredentialSchema).
type MarkEntities<S> = S extends { readonly $ref: infer Ref extends EntityRef }
  ? { readonly const: `__entity:${Ref}` }
  : S extends object
    ? { readonly [K in keyof S]: MarkEntities<S[K]> }
    : S;

type UnmarkEntities<T> =
  T extends `__entity:${infer Id extends keyof EntityMap}#/${infer Pointer}`
    ? AtPointer<EntityMap[Id], Pointer>
    : T extends `__entity:${infer Id extends keyof EntityMap}`
      ? EntityMap[Id]
      : T extends string | number | boolean | null | undefined | Date
        ? T
        : T extends object
          ? { [K in keyof T]: UnmarkEntities<T[K]> }
          : T;

/** The type a definition's `request`, `query` or `reply` schema describes. */
export type FromUseCaseSchema<S> = UnmarkEntities<
  FromSchema<
    MarkEntities<S> & {},
    {
      references: [typeof defs];
      // Requests are validated, not filled in, so a defaulted field can be absent.
      keepDefaultedPropertiesOptional: true;
      deserialize: [
        {
          pattern: { format: "date-time" };
          output: Date | ISODateString;
        },
      ];
    }
  >
>;

type List = readonly unknown[];
type Falsy = null | undefined | false | "" | 0;
type When<Part, Data> = [Part] extends [never] ? never : Data;
type Wrapped<Body> = When<Body, [Body]>;

/** `[]` if the body can be falsy: `string` and `number` can. */
type EmptyIfFalsy<Body> = Body extends Falsy
  ? []
  : Body extends string
    ? string extends Body
      ? []
      : never
    : Body extends number
      ? number extends Body
        ? []
        : never
      : never;

/**
 * The `data` of an HTTP reply, from the method and the use case's body. Mirrors
 * the API's response middleware, quirks included.
 */
export type WireData<Method extends string, Body> =
  Lowercase<Method> extends "get"
    ? Extract<Body, List> | Wrapped<Exclude<Body, List>>
    : Lowercase<Method> extends "post"
      ? | Extract<Body, List>
        | When<Extract<Exclude<Body, "">, string>, [{ response: string }]>
        | EmptyIfFalsy<Body>
        | Wrapped<Exclude<Body, List | string | Falsy>>
      : [Body];

/** The `data` a Command sends. */
export type CommandData<Command extends { data: unknown }> = NonNullable<
  Command["data"]
>;

/** The `query` a Command sends. */
export type CommandQuery<Command extends { query: unknown }> = NonNullable<
  Command["query"]
>;

/**
 * What a Command resolves to: the `data` of its reply, which is the use case's
 * body in the envelope its HTTP method gives it.
 */
export type CommandReplyData<Command> = Command extends {
  config: { method: infer Method extends string };
}
  ? "__reply" extends keyof Command
    ? WireData<Method, Required<Pick<Command, "__reply">>["__reply"]>
    : unknown
  : unknown;
