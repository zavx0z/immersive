type PlaybackState = Readonly<{
  playing: boolean
  currentTime: number
  duration: number
  error: string | null
}>

/** Воспроизведение одного полученного аудиофайла в окружении приложения. */
export declare namespace ImmersiveAudio {
  /**
  Файл и принимающее окружение для воспроизведения одного аудио.

  @property blob - Уже загруженный аудиофайл.

  @property options - Нативный Document приложения и наблюдатель состояния.
  Наблюдатель получает признак воспроизведения, текущую позицию и длительность
  в секундах, а также сообщение об ошибке или null.
  */
  type Input = readonly [blob: Blob, options: Readonly<{
    document: Document
    onChange(state: PlaybackState): void
  }>]

  /**
  Управление нативным проигрывателем и его ресурсами.

  @property play - Запускает воспроизведение и отклоняет Promise при ошибке.

  @property pause - Приостанавливает воспроизведение.

  @property seek - Выбирает позицию в секундах в пределах известной длительности.

  @property dispose - Освобождает URL файла и подписки. Повторный вызов безопасен.
  */
  type Output = Readonly<{
    play(): Promise<void>
    pause(): void
    seek(seconds: number): void
    dispose(): void
  }>
}
