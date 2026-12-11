export function playNotificationSound(): void {
  const AudioContextConstructor = window.AudioContext;
  if (!AudioContextConstructor) {
    console.warn('[SGP] Le navigateur ne prend pas en charge les sons de notification.');
    return;
  }

  let context: AudioContext;
  try {
    context = new AudioContextConstructor();
  } catch (error) {
    console.warn('[SGP] Impossible de préparer le son de notification.', error);
    return;
  }

  const jouer = () => {
    if (context.state !== 'running') {
      void context.close();
      return;
    }

    try {
      const notes = [
        { frequency: 880, start: context.currentTime, duration: 0.13 },
        { frequency: 1174.66, start: context.currentTime + 0.12, duration: 0.22 },
      ];

      notes.forEach(({ frequency, start, duration }, index) => {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(frequency, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.07, start + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(start);
        oscillator.stop(start + duration);
        if (index === notes.length - 1) oscillator.onended = () => void context.close();
      });
    } catch (error) {
      console.warn('[SGP] Impossible de jouer le son de notification.', error);
      void context.close();
    }
  };

  if (context.state === 'suspended') {
    void context.resume().then(jouer).catch((error: unknown) => {
      console.warn('[SGP] Le navigateur a bloqué le son de notification.', error);
      void context.close();
    });
  } else {
    jouer();
  }
}
