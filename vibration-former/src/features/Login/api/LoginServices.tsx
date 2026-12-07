import type { LoginRequest, NormalizedLoginResult, RawLoginResponse, UserData } from '../types/LoginTypes';
import { BASE_API_URL } from '@/config/api';

export async function login(request: LoginRequest): Promise<NormalizedLoginResult> {
  const url = `${BASE_API_URL}/WService.asmx/auth_login?USERNAME=${encodeURIComponent(
    request.username,
  )}&PASSWORD=${encodeURIComponent(request.password)}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    return {
      success: false,
      message: `HTTP error! status: ${response.status}`,
    };
  }

  const result = (await response.json()) as RawLoginResponse;

  if (result.status === 'success' && result.data && Array.isArray(result.data) && result.data.length > 0) {
    const raw = result.data[0] as Partial<UserData> & { [key: string]: unknown };

    const userData: UserData = {
      USER_IDXX: raw.USER_IDXX ?? request.username,
      EMPL_NAME: raw.EMPL_NAME ?? request.username,
      EMPL_NMBR: raw.EMPL_NMBR ?? '',
      OFFICECODE: raw.OFFICECODE ?? '',
      USER_LEVL: raw.USER_LEVL,
      EMPL_PICT: raw.EMPL_PICT, // tetap boleh ada di memory
    };
    console.log(userData)
    localStorage.setItem('current_user', JSON.stringify(userData));
    return {
      success: true,
      user: userData,
      message: result.message,
    };
  }

  return {
    success: false,
    message: result.message || 'Invalid username or password',
  };
}

