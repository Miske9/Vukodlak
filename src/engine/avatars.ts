// Likovi koji se automatski dodjeljuju igračima. Namjerno bez vuka,
// da lik ne otkriva ulogu.
export const AVATARS: { emoji: string; color: string }[] = [
  { emoji: '🦊', color: '#e07a3f' },
  { emoji: '🐻', color: '#8a5a3c' },
  { emoji: '🐰', color: '#d8a7c9' },
  { emoji: '🦉', color: '#9c7b4f' },
  { emoji: '🐸', color: '#5aa35a' },
  { emoji: '🐱', color: '#e0b040' },
  { emoji: '🐼', color: '#6f7f99' },
  { emoji: '🦁', color: '#d9962b' },
  { emoji: '🐯', color: '#e68a2e' },
  { emoji: '🐨', color: '#8c97a8' },
  { emoji: '🐵', color: '#a0703e' },
  { emoji: '🦄', color: '#b58ad9' },
  { emoji: '🐷', color: '#e89aa8' },
  { emoji: '🐮', color: '#7d8b6a' },
  { emoji: '🐔', color: '#d65a4a' },
  { emoji: '🐧', color: '#4a6fa5' },
  { emoji: '🦔', color: '#9b7d62' },
  { emoji: '🦝', color: '#707a86' },
  { emoji: '🐹', color: '#d9a86c' },
  { emoji: '🐭', color: '#a9a9b8' },
  { emoji: '🦌', color: '#b07a4a' },
  { emoji: '🐲', color: '#3f9a7a' },
  { emoji: '🦋', color: '#4a8fd9' },
  { emoji: '🐢', color: '#5f9a4f' },
  { emoji: '🐙', color: '#c45a8a' },
  { emoji: '🦜', color: '#3fae6a' },
  { emoji: '🐿️', color: '#b5713a' },
  { emoji: '🦩', color: '#e27aa0' },
  { emoji: '🐳', color: '#3d7fbf' },
  { emoji: '🦘', color: '#b98a55' },
];

export function avatarOf(p: { id: number; avatar?: number }) {
  return AVATARS[(p.avatar ?? p.id) % AVATARS.length];
}
