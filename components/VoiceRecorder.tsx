import { useState, useEffect, useRef } from 'react'
import { VoiceRecognition } from '@/lib/voice'

interface VoiceRecorderProps {
  onTranscript: (text: string, isFinal: boolean) => void
  onError?: (error: Error) => void
  language?: string
  continuous?: boolean
}

export default function VoiceRecorder({
  onTranscript,
  onError,
  language = 'zh-CN',
  continuous = false,
}: VoiceRecorderProps) {
  const [isRecording, setIsRecording] = useState(false)
  const [isSupported, setIsSupported] = useState(false)
  const recognitionRef = useRef<VoiceRecognition | null>(null)

  useEffect(() => {
    const recognition = new VoiceRecognition()
    recognitionRef.current = recognition
    setIsSupported(recognition.isAvailable())

    return () => {
      recognition.stop()
    }
  }, [])

  const startRecording = () => {
    if (!recognitionRef.current) {
      onError?.(new Error('语音识别未初始化'))
      return
    }

    // 请求麦克风权限（如果还没有）
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      navigator.mediaDevices.getUserMedia({ audio: true })
        .then(() => {
          // 权限已授予，开始录音
          try {
            recognitionRef.current?.start(
              (text, isFinal) => {
                onTranscript(text, isFinal)
              },
              (error) => {
                console.error('语音识别错误:', error)
                onError?.(error)
                // 注意：不要在这里设置 setIsRecording(false)
                // 因为某些错误（如网络错误）不应该停止录音
                // 只有在严重错误时才停止录音状态
                if (error.message.includes('权限') || error.message.includes('麦克风')) {
                  setIsRecording(false)
                }
              },
              {
                language,
                continuous: continuous,
                interimResults: true,
              }
            )
            setIsRecording(true)
          } catch (error: any) {
            console.error('启动语音识别异常:', error)
            onError?.(error)
            setIsRecording(false)
          }
        })
        .catch((err) => {
          console.error('获取麦克风权限失败:', err)
          onError?.(new Error('无法访问麦克风，请检查浏览器权限设置'))
          setIsRecording(false)
        })
    } else {
      // 浏览器不支持 getUserMedia，直接尝试启动
      try {
        recognitionRef.current.start(
          (text, isFinal) => {
            onTranscript(text, isFinal)
          },
          (error) => {
            console.error('语音识别错误:', error)
            onError?.(error)
            // 注意：不要在这里设置 setIsRecording(false)
            // 因为某些错误（如网络错误）不应该停止录音
            // 只有在严重错误时才停止录音状态
            if (error.message.includes('权限') || error.message.includes('麦克风')) {
              setIsRecording(false)
            }
          },
          {
            language,
            continuous: continuous,
            interimResults: true,
          }
        )
        setIsRecording(true)
      } catch (error: any) {
        console.error('启动语音识别异常:', error)
        onError?.(error)
        setIsRecording(false)
      }
    }
  }

  const stopRecording = () => {
    if (recognitionRef.current) {
      console.log('用户点击停止录音按钮')
      recognitionRef.current.stop()
      setIsRecording(false)
    }
  }

  if (!isSupported) {
    return (
      <div className="text-sm text-gray-500">
        您的浏览器不支持语音识别功能
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={isRecording ? stopRecording : startRecording}
        className={`px-4 py-2 rounded-lg font-medium transition-colors ${
          isRecording
            ? 'bg-red-500 text-white hover:bg-red-600'
            : 'bg-blue-500 text-white hover:bg-blue-600'
        }`}
      >
        {isRecording ? (
          <>
            <span className="inline-block w-2 h-2 bg-white rounded-full mr-2 animate-pulse"></span>
            停止录音
          </>
        ) : (
          '开始录音'
        )}
      </button>
      {isRecording && (
        <span className="text-sm text-gray-600">正在录音...</span>
      )}
    </div>
  )
}

