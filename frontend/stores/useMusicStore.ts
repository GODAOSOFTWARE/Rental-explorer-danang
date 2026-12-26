import { ref } from 'vue';
import { vietnameseMusicEngine } from '@engine/audio/vietnameseMusicEngine';

const playing = ref(false);
const volume = ref(0.35);

export function useMusicStore() {
  function toggleMusic(): void {
    if (playing.value) {
      vietnameseMusicEngine.stop();
      playing.value = false;
    } else {
      vietnameseMusicEngine.setVolume(volume.value);
      vietnameseMusicEngine.start();
      playing.value = true;
    }
  }

  function setVolume(next: number): void {
    volume.value = next;
    vietnameseMusicEngine.setVolume(next);
  }

  return {
    playing,
    volume,
    toggleMusic,
    setVolume,
  };
}
