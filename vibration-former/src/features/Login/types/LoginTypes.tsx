export interface UserData {
  USER_IDXX: string;
  EMPL_NAME: string;
  EMPL_NMBR: string;
  OFFICECODE: string;
  EMPL_PICT?: number[];
  USER_LEVL?: number;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginSuccessResponse {
  status: 'success';
  data: Array<Partial<UserData> & { [key: string]: unknown }>;
  message?: string;
}

export interface LoginFailResponse {
  status: 'fail' | 'error';
  data?: unknown;
  message?: string;
}

export type RawLoginResponse = LoginSuccessResponse | LoginFailResponse;

export interface NormalizedLoginResult {
  success: boolean;
  user?: UserData;
  message?: string;
}

