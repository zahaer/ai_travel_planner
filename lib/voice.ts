// 语音识别工具（优先使用 Web Speech API，备用科大讯飞）

export interface VoiceRecognitionOptions {
  language?: string
  continuous?: boolean
  interimResults?: boolean
}

export class VoiceRecognition {
  private recognition: any = null
  private isSupported: boolean = false
  private shouldContinue: boolean = true // 用于跟踪是否应该继续识别

  constructor() {
    // 检查浏览器是否支持 Web Speech API
    if (typeof window !== 'undefined') {
      const SpeechRecognition = (window as any).SpeechRecognition || 
                               (window as any).webkitSpeechRecognition
      
      if (SpeechRecognition) {
        this.recognition = new SpeechRecognition()
        this.isSupported = true
        this.setupRecognition()
      }
    }
  }

  private setupRecognition() {
    if (!this.recognition) return

    // 默认设置，但可以通过 options 参数覆盖
    this.recognition.lang = 'zh-CN'
    this.recognition.continuous = false // 默认值，会在 start() 时根据 options 设置
    this.recognition.interimResults = true
  }

  isAvailable(): boolean {
    return this.isSupported
  }

  start(
    onResult: (text: string, isFinal: boolean) => void,
    onError?: (error: Error) => void,
    options?: VoiceRecognitionOptions
  ): void {
    if (!this.recognition) {
      onError?.(new Error('浏览器不支持语音识别'))
      return
    }

    // 清除之前的事件监听器，避免重复绑定
    this.recognition.onresult = null
    this.recognition.onerror = null
    this.recognition.onend = null

    if (options?.language) {
      this.recognition.lang = options.language
    }
    if (options?.continuous !== undefined) {
      this.recognition.continuous = options.continuous
    }
    if (options?.interimResults !== undefined) {
      this.recognition.interimResults = options.interimResults
    }

    // 重置继续标志（在设置事件处理器之前）
    this.shouldContinue = true

    // 用于累积所有已确认的最终结果
    let finalText = ''

    this.recognition.onresult = (event: any) => {
      console.log('语音识别结果事件:', {
        resultIndex: event.resultIndex,
        resultsLength: event.results.length,
      })

      // 处理从 resultIndex 开始的新结果
      let newFinalText = ''
      let latestInterimText = ''

      // 从 resultIndex 开始处理新结果
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript
        const isFinal = event.results[i].isFinal

        console.log(`结果 ${i} (新结果):`, {
          transcript,
          isFinal,
        })

        if (isFinal) {
          // 累积新的最终结果
          newFinalText += transcript
        } else {
          // 保留最新的临时结果
          latestInterimText = transcript
        }
      }

      // 更新累积的最终文本
      if (newFinalText) {
        finalText += newFinalText
        console.log('更新最终文本:', finalText)
      }

      // 组合显示：最终文本 + 最新临时文本
      const displayText = finalText + latestInterimText

      if (displayText) {
        if (latestInterimText) {
          // 有临时结果，显示临时结果（实时更新）
          console.log('显示临时结果:', displayText)
          onResult(displayText, false)
        } else if (newFinalText) {
          // 只有最终结果，没有临时结果
          console.log('显示最终结果:', displayText)
          onResult(displayText, true)
        }
      } else if (finalText && !latestInterimText && !newFinalText) {
        // 如果只有之前的最终文本，但没有新结果，也显示一下（确保UI更新）
        console.log('显示已有最终文本:', finalText)
        onResult(finalText, true)
      }
    }

    this.recognition.onerror = (event: any) => {
      console.error('语音识别错误:', event.error, event)
      
      // 处理不同的错误类型
      let errorMessage = '语音识别错误'
      let shouldNotify = true
      let shouldStop = false // 是否应该停止识别
      
      switch (event.error) {
        case 'network':
          // 网络错误通常是因为无法连接到 Google 的语音识别服务器
          // 在中国大陆可能需要 VPN 或代理
          // 网络错误不应该停止连续识别，应该继续尝试
          errorMessage = '网络连接失败。Web Speech API 需要连接到 Google 服务器，如果您在中国大陆，可能需要使用 VPN 或代理。正在尝试重新连接...'
          shouldStop = false // 不停止，让 onend 事件处理自动重启
          break
        case 'no-speech':
          // 未检测到语音，可能是用户没有说话或环境太安静
          // 这个错误通常不需要显示，因为用户可能还在说话
          // 在连续模式下，不应该停止识别
          errorMessage = '未检测到语音，请确保麦克风正常工作并清晰说话'
          shouldNotify = false // 不显示错误，让用户继续尝试
          shouldStop = false // 不停止，继续监听
          break
        case 'audio-capture':
          errorMessage = '无法访问麦克风，请检查权限设置'
          shouldStop = true // 需要停止，因为无法访问麦克风
          break
        case 'not-allowed':
          errorMessage = '麦克风权限被拒绝，请在浏览器设置中允许麦克风访问'
          shouldStop = true // 需要停止，因为权限被拒绝
          break
        case 'aborted':
          // 用户主动停止，不显示错误
          shouldNotify = false
          shouldStop = true
          return
        case 'service-not-allowed':
          errorMessage = '语音识别服务不可用，请稍后重试'
          shouldStop = false // 服务错误可能是一时的，继续尝试
          break
        default:
          errorMessage = `语音识别错误: ${event.error}`
          shouldStop = false // 其他错误也不停止，继续尝试
      }
      
      if (shouldNotify) {
        onError?.(new Error(errorMessage))
      }
      
      // 只有在严重错误时才停止识别
      if (shouldStop) {
        this.shouldContinue = false
        console.log('严重错误，设置 shouldContinue = false')
      }
    }

    this.recognition.onend = () => {
      console.log('语音识别结束', {
        continuous: this.recognition.continuous,
        shouldContinue: this.shouldContinue,
      })
      
      // 如果设置了连续识别且应该继续，自动重新开始
      if (this.recognition.continuous && this.shouldContinue) {
        try {
          console.log('连续识别模式：自动重新开始（延迟 200ms）')
          // 延迟一小段时间再重新开始，避免立即重启导致的问题
          // 增加延迟时间，确保识别完全停止后再重新开始
          setTimeout(() => {
            // 再次检查 shouldContinue，因为可能在延迟期间被设置为 false
            if (this.shouldContinue) {
              try {
                console.log('正在重新启动识别...')
                this.recognition.start()
              } catch (error: any) {
                console.warn('自动重新开始失败:', error)
                // 如果启动失败，可能是识别还在运行，再试一次
                if (error.message && error.message.includes('already started')) {
                  console.log('识别似乎仍在运行，等待后重试...')
                  setTimeout(() => {
                    if (this.shouldContinue) {
                      try {
                        this.recognition.start()
                      } catch (retryError) {
                        console.warn('重试启动也失败:', retryError)
                      }
                    }
                  }, 500)
                }
              }
            } else {
              console.log('shouldContinue 已设置为 false，不重新开始')
            }
          }, 200) // 增加延迟到 200ms
        } catch (error) {
          // 如果已经在运行，忽略错误
          console.warn('语音识别已在运行:', error)
        }
      } else {
        console.log('识别已停止，不自动重新开始', {
          continuous: this.recognition.continuous,
          shouldContinue: this.shouldContinue,
        })
      }
    }

    // 重写 stop 方法，设置标志位
    const originalStop = this.recognition.stop.bind(this.recognition)
    this.recognition.stop = () => {
      console.log('手动停止识别')
      this.shouldContinue = false
      originalStop()
    }

    // 重写 abort 方法，设置标志位
    const originalAbort = this.recognition.abort.bind(this.recognition)
    this.recognition.abort = () => {
      console.log('中止识别')
      this.shouldContinue = false
      originalAbort()
    }

    this.recognition.onstart = () => {
      console.log('语音识别已开始')
    }

    try {
      this.recognition.start()
    } catch (error: any) {
      if (error.message && error.message.includes('already started')) {
        // 如果已经在运行，先停止再开始
        this.recognition.stop()
        setTimeout(() => {
          this.recognition.start()
        }, 100)
      } else {
        onError?.(new Error(`启动语音识别失败: ${error.message || error}`))
      }
    }
  }

  stop(): void {
    if (this.recognition) {
      console.log('VoiceRecognition.stop() 被调用')
      this.recognition.stop()
    }
  }

  abort(): void {
    if (this.recognition) {
      console.log('VoiceRecognition.abort() 被调用')
      this.recognition.abort()
    }
  }
}

// 科大讯飞语音识别（备用方案）
export async function xunfeiVoiceRecognition(
  audioBlob: Blob
): Promise<string> {
  const appId = process.env.NEXT_PUBLIC_XUNFEI_APP_ID
  const apiKey = process.env.NEXT_PUBLIC_XUNFEI_API_KEY
  const apiSecret = process.env.NEXT_PUBLIC_XUNFEI_API_SECRET

  if (!appId || !apiKey || !apiSecret) {
    throw new Error('科大讯飞 API 配置不完整')
  }

  // 这里需要实现科大讯飞的 WebSocket 或 HTTP API 调用
  // 由于科大讯飞的实现较复杂，这里提供一个基础框架
  // 实际使用时需要根据科大讯飞的文档实现完整逻辑

  throw new Error('科大讯飞语音识别功能待实现')
}

