import type { Team } from '../engine/roles';

export const C = {
  bg: '#070B1C',
  bg2: '#121835',
  glass: 'rgba(18, 22, 48, 0.78)',
  glassHi: 'rgba(40, 46, 92, 0.85)',
  glassLine: 'rgba(255, 255, 255, 0.09)',
  line: '#2E3A66',
  text: '#F2F0FA',
  dim: '#A3A9C9',
  faint: '#6E7598',
  moon: '#F6D98E',
  moonDeep: '#E0AC4C',
  gold: '#E8C170',
  day: '#FFF1D6',
  danger: '#F06A62',
  blood: '#FF9C8F',
  ok: '#5CD69A',
  village: '#5CD69A',
  wolves: '#F06A62',
  solo: '#BE96FF',
  sect: '#F2A65A',
  love: '#FF8FBF',
};

export const F = {
  display: 'Cinzel_700Bold',
  displayBlack: 'Cinzel_900Black',
  body: 'Nunito_400Regular',
  semi: 'Nunito_600SemiBold',
  bold: 'Nunito_700Bold',
  black: 'Nunito_800ExtraBold',
};

export const teamColor = (t: Team) => C[t];

export const AVATAR_EMOJI = ['🦊', '🦉', '🐻', '🦌', '🐗', '🐇', '🦔', '🐿️', '🦡', '🐸', '🐓', '🐐', '🐑', '🐄', '🦆', '🐈', '🐕', '🐴', '🦇', '🐢', '🦝', '🐭', '🐝', '🦢'];
export const AVATAR_COLORS: [string, string][] = [
  ['#4B5FA8', '#26305E'], ['#7A4BA0', '#3A2152'], ['#3D8A8F', '#1C4245'], ['#9A6A4B', '#4A2F1F'],
  ['#4F8A4F', '#213F21'], ['#A04B65', '#4C1F2E'], ['#5E64B0', '#2A2D5A'], ['#8F8A3F', '#45421A'],
];
