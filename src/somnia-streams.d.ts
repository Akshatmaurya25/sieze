// Type declarations for @somnia-chain/streams
// This overrides the SDK types to fix strict return type issues

type Hex = `0x${string}`;

declare module '@somnia-chain/streams' {
  export class SDK {
    constructor(config: any);
    streams: {
      computeSchemaId: (schema: string) => Promise<Hex>;
      isDataSchemaRegistered: (schemaId: Hex) => Promise<boolean>;
      registerDataSchemas: (schemas: any[], publish: boolean) => Promise<Hex | null>;
      registerEventSchemas: (schemas: any[]) => Promise<Hex | null>;
      getEventSchemasById: (ids: string[]) => Promise<any>;
      set: (data: any[]) => Promise<Hex | null>;
      setAndEmitEvents: (data: any[], events: any[]) => Promise<Hex | null>;
      getAllPublisherDataForSchema: (schemaId: Hex, publisher: string) => Promise<any[]>;
      subscribe: (config: any) => Promise<any>;
    };
  }
  export class SchemaEncoder {
    constructor(schema: string);
    encodeData: (data: any[]) => Hex;
  }
  export const zeroBytes32: Hex;
}
