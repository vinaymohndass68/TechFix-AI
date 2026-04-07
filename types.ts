
export type MessageRole = 'user' | 'model';

export interface Attachment {
  type: 'image' | 'file';
  data: string; // base64
  mimeType: string;
  name?: string;
}

export interface Message {
  id: string;
  role: MessageRole;
  text: string;
  attachments?: Attachment[];
  timestamp: Date;
}

export enum AppState {
  IDLE = 'IDLE',
  DIAGNOSING = 'DIAGNOSING',
  SOLVING = 'SOLVING',
  VERIFYING = 'VERIFYING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED'
}
