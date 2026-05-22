// Web mock for react-native-sound — silent no-op for dev/web

class Sound {
  static setCategory(_category: string): void {}
  static MAIN_BUNDLE = '';
  static DOCUMENT = '';
  static LIBRARY = '';
  static CACHES = '';

  constructor(
    _filename: string,
    _basePath: string | null,
    callback?: (error: Error | null) => void,
  ) {
    callback?.(null);
  }

  play(onEnd?: (success: boolean) => void): this {
    onEnd?.(true);
    return this;
  }

  stop(callback?: () => void): this {
    callback?.();
    return this;
  }

  pause(callback?: () => void): this {
    callback?.();
    return this;
  }

  release(): this {
    return this;
  }

  setNumberOfLoops(_loops: number): this {
    return this;
  }

  setVolume(_volume: number): this {
    return this;
  }

  isLoaded(): boolean {
    return true;
  }
}

export default Sound;
