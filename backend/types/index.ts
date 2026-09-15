import { Request } from 'express';

/** Express request extended with an authenticated user payload */
export interface AuthRequest extends Request {
  user?: {
    id: string;
    name: string;
    email: string;
  };
}
