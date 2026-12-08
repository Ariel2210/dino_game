export interface Avatar {
  id: string;
  name: string;
  role: string;
  description: string;
  color: string;
  accentColor: string;
  glowColor: string;
}

export const AVATARS: Avatar[] = [
  {
    id: 'cyber_runner',
    name: 'Cyber Lynx',
    role: 'Félin Augmenté',
    description: 'Un lynx cybernétique à la visière néon, traqueur des routes orbitales.',
    color: '#06b6d4',
    accentColor: '#3b82f6',
    glowColor: 'rgba(6, 182, 212, 0.6)',
  },
  {
    id: 'astro_fox',
    name: 'Astro Fox',
    role: 'Renard Stellaire',
    description: 'Un renard cosmique à la queue de comète, curieux et insaisissable.',
    color: '#ec4899',
    accentColor: '#f43f5e',
    glowColor: 'rgba(236, 72, 153, 0.6)',
  },
  {
    id: 'mecha_dino',
    name: 'Mecha Rex',
    role: 'Dragon de Titane',
    description: 'Un petit dragon-rex blindé, né dans les aciéries stellaires.',
    color: '#10b981',
    accentColor: '#059669',
    glowColor: 'rgba(16, 185, 129, 0.6)',
  },
  {
    id: 'solar_phoenix',
    name: 'Solar Phoenix',
    role: 'Oiseau Solaire',
    description: 'Un phénix incandescent qui renaît à chaque accélération.',
    color: '#f59e0b',
    accentColor: '#d97706',
    glowColor: 'rgba(245, 158, 11, 0.6)',
  },
  {
    id: 'quantum_ghost',
    name: 'Quantum Spectre',
    role: 'Esprit Quantique',
    description: 'Un fantôme facétieux qui se dématérialise entre les obstacles.',
    color: '#8b5cf6',
    accentColor: '#7c3aed',
    glowColor: 'rgba(139, 92, 246, 0.6)',
  },
  {
    id: 'neon_valkyrie',
    name: 'Neon Valkyrie',
    role: 'Guerrière Éthérée',
    description: 'Une valkyrie ailée armée d’une lance de lumière stroboscopique.',
    color: '#3b82f6',
    accentColor: '#1d4ed8',
    glowColor: 'rgba(59, 130, 246, 0.6)',
  },
];
