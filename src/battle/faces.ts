export type FaceSize = 'sm' | 'md' | 'lg' | 'xl';

export function faceBox(id: string, name: string, options: {
  size?: FaceSize; side?: 'player' | 'rival'; label?: boolean; expression?: string;
} = {}): HTMLElement {
  const box = document.createElement('div');
  box.dataset.face = id;
  box.className = `face-box face-${options.size ?? 'md'} face-${options.side ?? 'rival'}`;
  const plate = document.createElement('div');
  plate.className = 'face-portrait face-initials';
  plate.textContent = name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
  box.append(plate);
  if (options.label !== false) {
    const label = document.createElement('div');
    label.className = 'face-name';
    label.textContent = name;
    box.append(label);
  }
  return box;
}
