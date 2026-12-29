// Vercel에서 모든 요청(화면, 그림, API)보다 먼저 실행되어 접속 비밀번호를 확인한다
import { next } from '@vercel/functions';
import { denied } from './server/auth.mjs';

export const config = { runtime: 'nodejs' };

export default function middleware(request) {
  return denied(request.headers.get('authorization')) || next();
}
