import { Backpack, BookOpen, Castle, Landmark, Swords } from 'lucide-react';
import type { ScreenId } from '../engine/types';

interface BottomNavProps {
  activeScreen: ScreenId;
  skillsOpen: boolean;
  inventoryOpen: boolean;
  onSelectScreen: (screen: ScreenId) => void;
  onOpenSkills: () => void;
  onOpenInventory: () => void;
}

export function BottomNav({
  activeScreen,
  skillsOpen,
  inventoryOpen,
  onSelectScreen,
  onOpenSkills,
  onOpenInventory,
}: BottomNavProps) {
  const noOverlay = !skillsOpen && !inventoryOpen;

  return (
    <nav className="ornate-bottombar" aria-label="Main navigation">
      <button
        type="button"
        className={`ornate-nav-btn ${activeScreen === 'sanctuary' && noOverlay ? 'active' : ''}`}
        onClick={() => onSelectScreen('sanctuary')}
      >
        <Landmark size={19} />
        <span>Sanctuary</span>
      </button>
      <button
        type="button"
        className={`ornate-nav-btn ${activeScreen === 'stronghold' && noOverlay ? 'active' : ''}`}
        onClick={() => onSelectScreen('stronghold')}
      >
        <Castle size={19} />
        <span>Stronghold</span>
      </button>
      <button
        type="button"
        className={`ornate-nav-btn ${activeScreen === 'city' && noOverlay ? 'active' : ''}`}
        onClick={() => onSelectScreen('city')}
      >
        <Swords size={19} />
        <span>Jianghu</span>
      </button>
      <button
        type="button"
        className={`ornate-nav-btn ${skillsOpen ? 'active' : ''}`}
        onClick={onOpenSkills}
      >
        <BookOpen size={19} />
        <span>Skills</span>
      </button>
      <button
        type="button"
        className={`ornate-nav-btn ${inventoryOpen ? 'active' : ''}`}
        onClick={onOpenInventory}
      >
        <Backpack size={19} />
        <span>Inventory</span>
      </button>
    </nav>
  );
}
