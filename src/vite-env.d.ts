/// <reference types="vite/client" />

declare module 'mammoth' {
  interface ExtractResult {
    value: string;
    messages: { type: string; message: string }[];
  }

  const mammoth: {
    extractRawText(input: { arrayBuffer: ArrayBuffer }): Promise<ExtractResult>;
  };

  export default mammoth;
}
