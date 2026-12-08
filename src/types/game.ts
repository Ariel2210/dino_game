export interface Avatar {
  id: string;
  name: string;
  role: string;
  description: string;
  color: string;
  accentColor: string;
  glowColor: string;
  iconName: string;
}

export const AVATARS: Avatar[] = [
  {
    id: 'cyber_runner',
    name: 'Cyber Runner',
    role: 'Néo-Ninja Urbain',
    description: 'Équipé d’un exosquelette quantique et de lames lumineuses.',
    color: '#06b6d4', // Cyan
    accentColor: '#3b82f6',
    glowColor: 'rgba(6, 182, 212, 0.6)',
    iconName: 'Zap'
  },
  {
    id: 'astro_fox',
    name: 'Astro Fox',
    role: 'Explorateur Galactique',
    description: 'Vient d’une lointaine nébuleuse, agile en apesanteur.',
    color: '#ec4899', // Pink / Magenta
    accentColor: '#f43f5e',
    glowColor: 'rgba(236, 72, 153, 0.6)',
    iconName: 'Sparkles'
  },
  {
    id: 'mecha_dino',
    name: 'Mecha Rex',
    role: 'Titan de Titane',
    description: 'Un ancien prédateur forgé dans les aciéries stellaires.',
    color: '#10b981', // Emerald
    accentColor: '#059669',
    glowColor: 'rgba(16, 185, 129, 0.6)',
    iconName: 'Shield'
  },
  {
    id: 'solar_phoenix',
    name: 'Solar Phoenix',
    role: 'Esprit Solaire',
    description: 'Brûle d’une énergie pure à travers les dimensions.',
    color: '#f59e0b', // Amber
    accentColor: '#d97706',
    glowColor: 'rgba(245, 158, 11, 0.6)',
    iconName: 'Flame'
  },
  {
    id: 'quantum_ghost',
    name: 'Quantum Spectre',
    role: 'Voyageur Astral',
    description: 'Invisible entre les failles du continuum espace-temps.',
    color: '#8b5cf6', // Violet
    accentColor: '#7c3aed',
    glowColor: 'rgba(139, 92, 246, 0.6)',
    iconName: 'Ghost'
  },
  {
    id: 'neon_valkyrie',
    name: 'Neon Valkyrie',
    role: 'Guerrière Éthérée',
    description: 'Fend l’horizon avec la grâce d’une comète stroboscopique.',
    color: '#3b82f6', // Blue
    accentColor: '#1d4ed8',
    glowColor: 'rgba(59, 130, 246, 0.6)',
    iconName: 'Star'
  }
];
