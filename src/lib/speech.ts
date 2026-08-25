export function getVoices(): SpeechSynthesisVoice[] {
  if (typeof speechSynthesis === "undefined") return [];
  return speechSynthesis.getVoices().filter((v) => v.lang.startsWith("en"));
}

export function speakScript(
  script: string,
  opts: { voiceURI?: string; rate?: number; onDone?: () => void; onError?: () => void } = {}
): () => void {
  if (typeof speechSynthesis === "undefined") {
    opts.onError?.();
    return () => {};
  }
  const voices = speechSynthesis.getVoices();
  const voice = voices.find((v) => v.voiceURI === opts.voiceURI) ?? null;
  const tokens = script.split(/(\[pause \d+\]|\[breathe [^\]]+\]|\[fade\])/g).map((t) => t.trim()).filter(Boolean);
  let cancelled = false;
  const wait = (ms: number) =>
    new Promise<void>((resolve) => {
      const id = setTimeout(resolve, ms);
      const check = setInterval(() => {
        if (cancelled) {
          clearTimeout(id);
          clearInterval(check);
          resolve();
        }
        if (!cancelled && ms === 0) clearInterval(check);
      }, 200);
      if (ms <= 0) { clearTimeout(id); clearInterval(check); resolve(); }
    });

  void (async () => {
    for (const token of tokens) {
      if (cancelled) return;
      const breathe = token.match(/\[breathe ([\d.-]+)(?: x(\d+))?\]/);
      const pause = token.match(/\[pause (\d+)\]/);
      if (breathe) {
        const pattern = breathe[1].split("-").map(Number);
        const rounds = Number(breathe[2] ?? 1);
        const cycle = pattern.reduce((a, b) => a + b, 0);
        for (let i = 0; i < rounds; i++) await wait(cycle * 1000);
        continue;
      }
      if (pause) {
        await wait(Number(pause[1]) * 1000);
        continue;
      }
      if (token === "[fade]") break;
      if (token.startsWith("[")) continue;
      await new Promise<void>((resolve) => {
        const u = new SpeechSynthesisUtterance(token);
        if (voice) u.voice = voice;
        u.rate = opts.rate ?? 0.82;
        u.pitch = 0.95;
        u.onend = () => resolve();
        u.onerror = () => resolve();
        speechSynthesis.speak(u);
      });
    }
    if (!cancelled) opts.onDone?.();
  })();

  return () => {
    cancelled = true;
    speechSynthesis.cancel();
  };
}
