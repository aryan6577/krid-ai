import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import {
  Camera,
  CirclePlay,
  Film,
  Pause,
  Play,
  RotateCcw,
  ScanLine,
  ShieldCheck,
  Upload,
  Video,
  X,
} from 'lucide-react'
import type { PoseLandmarker } from '@mediapipe/tasks-vision'
import type { Assessment } from './assessments.ts'
import { references } from './assessments.ts'
import { CrossingEngine, ExerciseEngine } from './engine.ts'
import type { ExerciseSnapshot } from './engine.ts'
import { confidence, torsoX } from './pose.ts'
import type { Landmark } from './pose.ts'

type Source = 'camera' | 'sample' | 'upload'
type Status = 'idle' | 'loading' | 'ready' | 'running' | 'paused' | 'finished'
export type PoseReport = {
  snapshot: ExerciseSnapshot
  seconds: number
  practice: boolean
  source: Source
  inferenceMs: number
  observations: string
}
type Props =
  | { test: Assessment; onResult: (report: PoseReport) => void; onClear: () => void }
  | { test?: undefined; onResult?: undefined; onClear?: undefined }
const asset = (path: string) => `${import.meta.env.BASE_URL}${path}`
const display = (number: number | null, digits = 1) => (number === null ? '—' : number.toFixed(digits))

export default function PoseStudio({ test, onResult, onClear }: Props) {
  const sprint = !test
  const limit = (test?.duration ?? Infinity) * 1000
  const video = useRef<HTMLVideoElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const upload = useRef<HTMLInputElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const blobUrl = useRef<string | null>(null)
  const model = useRef<PoseLandmarker | null>(null)
  const loadingModel = useRef<Promise<PoseLandmarker> | null>(null)
  const connections = useRef<{ start: number; end: number }[]>([])
  const exercise = useRef(test?.exercise ? new ExerciseEngine(test.exercise) : null)
  const crossing = useRef<CrossingEngine | null>(null)
  const active = useRef(false)
  const alive = useRef(true)
  const request = useRef(0)
  const currentSource = useRef<Source | null>(null)
  const cancelLoop = useRef<() => void>(() => {})
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)
  const started = useRef<number | null>(null)
  const elapsedMs = useRef(0)
  const interrupted = useRef(false)
  const stats = useRef({
    analysed: 0,
    tracked: 0,
    inferenceMs: 0,
    presented: 0,
    callbacks: 0,
    lastPresented: 0,
    intervalSum: 0,
    intervalFrames: 0,
  })

  const [source, setSource] = useState<Source | null>(null)
  const [status, setStatus] = useState<Status>('idle')
  const [allowed, setAllowed] = useState(false)
  const [facing, setFacing] = useState<'user' | 'environment'>('environment')
  const [error, setError] = useState('')
  const [elapsed, setElapsed] = useState(0)
  const [snapshot, setSnapshot] = useState(exercise.current?.snapshot())
  const [startLine, setStartLine] = useState(25)
  const [finishLine, setFinishLine] = useState(75)
  const [useStart, setUseStart] = useState(true)
  const [direction, setDirection] = useState<1 | -1>(1)
  const [marker, setMarker] = useState<'start' | 'finish'>('finish')
  const [ratio, setRatio] = useState('16 / 9')
  const [published, setPublished] = useState(false)
  const result = crossing.current

  function stopLoop() {
    active.current = false
    cancelLoop.current()
    if (timer.current !== null) clearInterval(timer.current)
    timer.current = null
    started.current = null
  }

  function releaseStream() {
    stream.current?.getTracks().forEach((track) => track.stop())
    stream.current = null
  }

  function detach() {
    stopLoop()
    releaseStream()
    const media = video.current
    if (media) {
      media.pause()
      media.srcObject = null
      media.removeAttribute('src')
      media.load()
    }
    if (blobUrl.current !== null) URL.revokeObjectURL(blobUrl.current)
    blobUrl.current = null
  }

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      request.current++
      detach()
      model.current?.close()
      model.current = null
      loadingModel.current = null
    }
  }, [])

  function clearCanvas() {
    const overlay = canvas.current
    overlay?.getContext('2d')?.clearRect(0, 0, overlay.width, overlay.height)
  }

  function clearMeasurement() {
    onClear?.()
    interrupted.current = false
    exercise.current = test?.exercise ? new ExerciseEngine(test.exercise) : null
    crossing.current = null
    elapsedMs.current = 0
    stats.current = {
      analysed: 0,
      tracked: 0,
      inferenceMs: 0,
      presented: 0,
      callbacks: 0,
      lastPresented: 0,
      intervalSum: 0,
      intervalFrames: 0,
    }
    setElapsed(0)
    setSnapshot(exercise.current?.snapshot())
    setPublished(false)
    clearCanvas()
  }

  async function loadModel() {
    if (model.current) return model.current
    if (!loadingModel.current)
      loadingModel.current = (async () => {
        const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision')
        const fileset = await FilesetResolver.forVisionTasks(asset('pose-runtime'))
        const detector = await PoseLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: asset('models/pose_landmarker_lite.task'), delegate: 'CPU' },
          runningMode: 'VIDEO',
          numPoses: 1,
          minPoseDetectionConfidence: 0.45,
          minPosePresenceConfidence: 0.45,
          minTrackingConfidence: 0.45,
        })
        if (!alive.current) {
          detector.close()
          throw new Error('Assessment closed.')
        }
        connections.current = PoseLandmarker.POSE_CONNECTIONS
        model.current = detector
        return detector
      })().finally(() => {
        loadingModel.current = null
      })
    return loadingModel.current
  }

  function draw(points: Landmark[], media: HTMLVideoElement) {
    const overlay = canvas.current
    const context = overlay?.getContext('2d')
    if (!overlay || !context) return
    if (overlay.width !== media.videoWidth || overlay.height !== media.videoHeight) {
      overlay.width = media.videoWidth
      overlay.height = media.videoHeight
    }
    context.clearRect(0, 0, overlay.width, overlay.height)
    context.strokeStyle = '#a5f2c5'
    context.lineWidth = Math.max(2, overlay.width / 280)
    for (const { start, end } of connections.current) {
      if (start < 11 || end < 11 || confidence(points[start]) < 0.55 || confidence(points[end]) < 0.55)
        continue
      context.beginPath()
      context.moveTo(points[start].x * overlay.width, points[start].y * overlay.height)
      context.lineTo(points[end].x * overlay.width, points[end].y * overlay.height)
      context.stroke()
    }
    context.fillStyle = '#fbdb91'
    points.forEach((point, index) => {
      if (index < 11 || confidence(point) < 0.55) return
      context.beginPath()
      context.arc(
        point.x * overlay.width,
        point.y * overlay.height,
        Math.max(2, overlay.width / 250),
        0,
        Math.PI * 2,
      )
      context.fill()
    })
  }

  function cameraFailure(cause: unknown) {
    const name = cause instanceof DOMException ? cause.name : ''
    if (name === 'NotAllowedError' || name === 'SecurityError')
      return 'Camera access was denied. Allow camera access in site settings or choose a local video.'
    if (name === 'NotFoundError') return 'No camera was found. Choose a prerecorded clip or use manual entry.'
    if (name === 'NotReadableError')
      return 'The camera is busy or unavailable. Close other camera apps or choose a local video.'
    return 'Camera unavailable. Use a supported browser on HTTPS or localhost, or choose a local video.'
  }

  async function select(next: Source, file?: File) {
    if (next === 'camera' && !allowed) {
      setError('Confirm consent before enabling the camera.')
      return
    }
    if (file && file.type && !file.type.startsWith('video/')) {
      setError('Select a video file such as MP4 or WebM.')
      return
    }
    const token = ++request.current
    detach()
    clearMeasurement()
    currentSource.current = next
    setSource(next)
    setError('')
    setStatus('loading')
    const media = video.current
    if (!media) return
    const isCurrent = () => alive.current && token === request.current

    if (next === 'camera') {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('Secure camera API unavailable.')
        const opened = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: facing },
            width: { ideal: 640 },
            height: { ideal: 480 },
            frameRate: { ideal: 30, max: 30 },
          },
        })
        if (!isCurrent()) {
          opened.getTracks().forEach((track) => track.stop())
          return
        }
        stream.current = opened
        opened.getVideoTracks().forEach((track) =>
          track.addEventListener(
            'ended',
            () => {
              if (!isCurrent() || stream.current !== opened) return
              if (active.current) finish('early')
              else {
                detach()
                setStatus('idle')
              }
              setError('The camera stopped. Reopen it or use manual entry.')
            },
            { once: true },
          ),
        )
        media.srcObject = opened
        await media.play()
      } catch (cause) {
        if (isCurrent()) {
          detach()
          setStatus('idle')
          setError(cameraFailure(cause))
        }
        return
      }
    } else {
      const url =
        next === 'sample'
          ? asset(sprint ? 'media/sprint-sample.webm' : 'media/sit-up-sample.webm')
          : URL.createObjectURL(file!)
      if (next === 'upload') blobUrl.current = url
      media.src = url
      media.load()
    }

    try {
      await loadModel()
      if (isCurrent()) setStatus('ready')
    } catch {
      if (isCurrent()) {
        detach()
        setStatus('idle')
        setError(
          'Pose model could not start. Reopen the local build or reload the page, then retry. Manual entry remains available.',
        )
      }
    }
  }

  function finish(reason: 'timed' | 'clip ended' | 'early') {
    if (!active.current && reason !== 'early') return
    const media = video.current
    const selected = currentSource.current
    const time =
      reason === 'timed'
        ? limit
        : selected === 'camera'
          ? elapsedMs.current + (started.current === null ? 0 : performance.now() - started.current)
          : (media?.currentTime ?? 0) * 1000
    elapsedMs.current = Math.min(limit, time)
    stopLoop()
    media?.pause()
    releaseStream()
    setElapsed(elapsedMs.current / 1000)
    setStatus('finished')
    const captured = exercise.current?.snapshot()
    if (!captured || !selected) return
    setSnapshot(captured)
    const performanceStats = stats.current
    setPublished(captured.tracked > 0)
    if (captured.tracked > 0)
      onResult?.({
        snapshot: captured,
        seconds: elapsedMs.current / 1000,
        source: selected,
        practice: selected !== 'camera' || reason !== 'timed' || interrupted.current,
        inferenceMs: performanceStats.inferenceMs / Math.max(1, performanceStats.analysed),
        observations:
          reason === 'timed'
            ? interrupted.current
              ? 'Timed window completed across pauses. Practice only.'
              : 'Timed window completed.'
            : reason === 'clip ended'
              ? 'Video ended before the time limit.'
              : 'Stopped by the operator.',
      })
  }

  function pause() {
    if (!active.current) return
    interrupted.current = true
    const selected = currentSource.current
    if (selected === 'camera' && started.current !== null)
      elapsedMs.current += performance.now() - started.current
    if (selected !== 'camera') video.current?.pause()
    stopLoop()
    exercise.current?.interrupt()
    if (crossing.current) crossing.current.frame(null, (video.current?.currentTime ?? 0) * 1000)
    clearCanvas()
    setStatus('paused')
  }

  useEffect(() => {
    const handleHidden = () => {
      if (document.hidden) pause()
    }
    document.addEventListener('visibilitychange', handleHidden)
    return () => document.removeEventListener('visibilitychange', handleHidden)
  }, [])

  async function start() {
    const media = video.current
    const detector = model.current
    if (!media || !detector || !source || active.current) return
    if (sprint && useStart && (finishLine - startLine) * direction <= 0) {
      setError('Place the finish after the start in the selected running direction.')
      return
    }
    if (sprint && !crossing.current)
      crossing.current = new CrossingEngine(useStart ? startLine / 100 : null, finishLine / 100, direction)
    setError('')
    setStatus('running')
    active.current = true
    const token = request.current
    try {
      await media.play()
    } catch {
      if (token === request.current) {
        stopLoop()
        setStatus('ready')
        setError('This video could not play. Try a compatible MP4 or WebM file.')
      }
      return
    }
    if (!active.current || token !== request.current) return
    started.current = performance.now()
    let lastInferred = -Infinity
    let lastMedia = -1
    let lastFrameTime = -1
    const isCamera = source === 'camera'
    const frameStep = sprint ? 0 : 55

    const runFrame = (wall: number, metadata?: VideoFrameCallbackMetadata) => {
      if (!active.current || !media || !detector) return
      const time = (metadata?.mediaTime ?? media.currentTime) * 1000
      const relative = isCamera ? elapsedMs.current + wall - (started.current ?? wall) : time
      if (relative >= limit) {
        finish('timed')
        return
      }
      const performanceStats = stats.current
      performanceStats.callbacks++
      const presented = metadata?.presentedFrames
      if (presented !== undefined) {
        const frameDelta = performanceStats.lastPresented
          ? Math.max(1, presented - performanceStats.lastPresented)
          : 1
        performanceStats.presented += frameDelta
        if (lastFrameTime >= 0 && time > lastFrameTime) {
          performanceStats.intervalSum += time - lastFrameTime
          performanceStats.intervalFrames += frameDelta
        }
        lastFrameTime = time
        performanceStats.lastPresented = presented
      }
      if (time > lastMedia && time - lastInferred >= frameStep && media.readyState >= 2 && media.videoWidth) {
        try {
          const before = performance.now()
          const points = detector.detectForVideo(media, before).landmarks[0] ?? []
          performanceStats.inferenceMs += performance.now() - before
          performanceStats.analysed++
          draw(points, media)
          if (sprint) {
            const center = torsoX(points)
            if (center !== null) performanceStats.tracked++
            crossing.current?.frame(center, time)
          } else {
            exercise.current?.frame(points, media.videoWidth, media.videoHeight, relative)
            setSnapshot(exercise.current?.snapshot())
          }
          lastInferred = time
        } catch {
          stopLoop()
          media.pause()
          releaseStream()
          setStatus('idle')
          setError('Pose inference stopped unexpectedly. Reopen the source or use manual entry.')
          return
        }
      }
      lastMedia = time
      setElapsed(relative / 1000)
      if (sprint && crossing.current?.finish) {
        finish('early')
        return
      }
      schedule()
    }

    function schedule() {
      if (!media) return
      if (typeof media.requestVideoFrameCallback === 'function') {
        const callback = media.requestVideoFrameCallback(runFrame)
        cancelLoop.current = () => media.cancelVideoFrameCallback(callback)
      } else {
        const callback = requestAnimationFrame((now) => runFrame(now))
        cancelLoop.current = () => cancelAnimationFrame(callback)
      }
    }
    schedule()
    if (isCamera)
      timer.current = setInterval(() => {
        if (!active.current || started.current === null) return
        const current = elapsedMs.current + performance.now() - started.current
        if (current >= limit) finish('timed')
        else setElapsed(current / 1000)
      }, 100)
  }

  function reset() {
    ++request.current
    stopLoop()
    clearMeasurement()
    if (source === 'camera' && !stream.current) {
      detach()
      setSource(null)
      currentSource.current = null
      setStatus('idle')
    } else {
      const media = video.current
      if (media && source !== 'camera') {
        media.pause()
        media.currentTime = 0
      }
      setStatus('ready')
    }
  }

  function closeSource() {
    ++request.current
    detach()
    clearMeasurement()
    currentSource.current = null
    setSource(null)
    setStatus('idle')
    setError('')
  }

  function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (file) void select('upload', file)
    event.target.value = ''
  }

  const tally = test?.exercise === 'plank' ? snapshot?.hold.toFixed(1) : snapshot?.reps
  const remaining = Number.isFinite(limit)
    ? Math.max(0, Math.ceil(limit / 1000 - elapsed))
    : Math.floor(elapsed)
  const stateLabel =
    status === 'loading'
      ? 'Loading pose model'
      : status === 'finished'
        ? 'Attempt ended'
        : status === 'running'
          ? 'Tracking on device'
          : status === 'paused'
            ? 'Paused'
            : 'Local pose analysis'
  const telemetry = stats.current
  const configured = status === 'ready' || status === 'idle'

  return (
    <section
      className="panel studio"
      aria-label={sprint ? 'Experimental sprint analysis' : 'Camera assessment'}
    >
      <div className="panel-head">
        <div>
          <h2>{sprint ? 'Video tracking station' : 'Pose tracking station'}</h2>
          <p>{stateLabel}</p>
        </div>
        <span className="pill experimental">
          <ScanLine size={14} /> Experimental
        </span>
      </div>
      {!sprint && (
        <div className="source-options">
          <label className="check">
            <input
              type="checkbox"
              disabled={status === 'running'}
              checked={allowed}
              onChange={(event) => {
                setAllowed(event.target.checked)
                if (!event.target.checked && source === 'camera') closeSource()
              }}
            />{' '}
            I have permission from the person on camera.
          </label>
          <label className="field inline">
            Camera{' '}
            <select
              value={facing}
              disabled={source === 'camera' && status !== 'idle'}
              onChange={(event) => setFacing(event.target.value as typeof facing)}
            >
              <option value="environment">Rear preferred</option>
              <option value="user">Front preferred</option>
            </select>
          </label>
        </div>
      )}
      <div className="actions source-buttons">
        {!sprint && (
          <button
            className="button secondary"
            onClick={() => void select('camera')}
            disabled={status === 'running' || status === 'loading'}
          >
            <Camera size={17} /> Open camera
          </button>
        )}
        <button
          className="button secondary"
          onClick={() => upload.current?.click()}
          disabled={status === 'running' || status === 'loading'}
        >
          <Upload size={17} /> Open local video
        </button>
        {test?.id === 'situps' && (
          <button
            className="button secondary"
            onClick={() => void select('sample')}
            disabled={status === 'running' || status === 'loading'}
          >
            <Film size={17} /> Load demo footage
          </button>
        )}
        {sprint && (
          <button
            className="button secondary"
            disabled={status === 'running' || status === 'loading'}
            onClick={() => {
              setStartLine(75)
              setFinishLine(28)
              setDirection(-1)
              setUseStart(true)
              void select('sample')
            }}
          >
            <Film size={17} /> Load running footage
          </button>
        )}
        {source && (
          <button className="button quiet" onClick={closeSource}>
            <X size={17} /> Close source
          </button>
        )}
        <input type="file" accept="video/*,.webm,.mp4" ref={upload} onChange={handleUpload} hidden />
      </div>
      {error && (
        <div className="notice error" role="alert">
          {error}
        </div>
      )}
      <div
        className="video-stage"
        style={{ aspectRatio: ratio }}
        onClick={(event) => {
          if (!sprint || !configured || !source) return
          const box = event.currentTarget.getBoundingClientRect()
          const percent = Math.min(
            98,
            Math.max(2, Math.round(((event.clientX - box.left) / box.width) * 100)),
          )
          ;(marker === 'start' ? setStartLine : setFinishLine)(percent)
        }}
      >
        <video
          ref={video}
          muted
          playsInline
          preload="auto"
          hidden={!source || status === 'idle'}
          onLoadedMetadata={(event) => {
            const item = event.currentTarget
            if (item.videoWidth) setRatio(`${item.videoWidth} / ${item.videoHeight}`)
          }}
          onEnded={() => finish('clip ended')}
          onError={() => {
            if (!currentSource.current) return
            request.current++
            stopLoop()
            releaseStream()
            setStatus('idle')
            setError('Could not decode the video source. Try another MP4 or WebM file.')
          }}
        />
        <canvas ref={canvas} aria-hidden="true" />
        {(!source || status === 'idle') && (
          <div className="video-empty">
            <Video size={36} />
            <strong>Connect a video source</strong>
            <span>
              {sprint
                ? 'Use one fixed, side-on clip of a single runner.'
                : 'Use a side-on camera or a prerecorded clip.'}
            </span>
          </div>
        )}
        {status === 'loading' && (
          <div className="video-overlay">Preparing source and MediaPipe pose model…</div>
        )}
        {sprint && source && status !== 'idle' && (
          <>
            {useStart && (
              <span className="track-line start" style={{ left: `${startLine}%` }}>
                <b>START</b>
              </span>
            )}
            <span className="track-line" style={{ left: `${finishLine}%` }}>
              <b>FINISH</b>
            </span>
          </>
        )}
      </div>
      {source === 'sample' &&
        (sprint ? (
          <p className="small sample-credit">
            Prerecorded running drill ·{' '}
            <a href={references.sprintSample} target="_blank" rel="noreferrer">
              Matthew Holfinger, Straight Leg Shuffle to Sprint
            </a>{' '}
            · Example image markers have no calibrated distance.
          </p>
        ) : (
          <p className="small sample-credit">
            Prerecorded practice footage ·{' '}
            <a href={references.sample} target="_blank" rel="noreferrer">
              Nesnad, Situps-tokyoarea-2018
            </a>{' '}
            ·{' '}
            <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
              CC BY 4.0
            </a>{' '}
            · Cropped and brightened
          </p>
        ))}
      {sprint ? (
        <div className="line-settings">
          <label className="check">
            <input
              type="checkbox"
              checked={useStart}
              disabled={!configured}
              onChange={(event) => setUseStart(event.target.checked)}
            />{' '}
            Both lines visible
          </label>
          <label className="field">
            Direction
            <select
              disabled={!configured}
              value={direction}
              onChange={(event) => setDirection(Number(event.target.value) as 1 | -1)}
            >
              <option value={1}>Left to right</option>
              <option value={-1}>Right to left</option>
            </select>
          </label>
          <label className="field">
            Click video to set
            <select
              disabled={!configured}
              value={marker}
              onChange={(event) => setMarker(event.target.value as typeof marker)}
            >
              <option value="finish">Finish line</option>
              {useStart && <option value="start">Start line</option>}
            </select>
          </label>
          {useStart && (
            <label className="field">
              Start line · {startLine}%
              <input
                type="range"
                min="2"
                max="98"
                value={startLine}
                disabled={!configured}
                onChange={(event) => setStartLine(+event.target.value)}
              />
            </label>
          )}
          <label className="field">
            Finish line · {finishLine}%
            <input
              type="range"
              min="2"
              max="98"
              value={finishLine}
              disabled={!configured}
              onChange={(event) => setFinishLine(+event.target.value)}
            />
          </label>
        </div>
      ) : (
        <div className="pose-metrics">
          <div>
            <span>{test?.exercise === 'plank' ? 'Best hold (s)' : 'Repetitions'}</span>
            <strong>{tally ?? '—'}</strong>
          </div>
          <div>
            <span>Time remaining</span>
            <strong>
              {remaining}
              <small> s</small>
            </strong>
          </div>
          <div>
            <span>{snapshot?.angleLabel ?? 'Joint angle'}</span>
            <strong>{snapshot?.angle == null ? '—' : `${snapshot.angle}°`}</strong>
          </div>
          <div>
            <span>Movement phase</span>
            <strong className="phase">{snapshot?.phase ?? '—'}</strong>
          </div>
        </div>
      )}
      {!sprint && (
        <p className="cue" aria-live="polite">
          {snapshot?.cue}
        </p>
      )}
      <div className="actions studio-actions">
        {(status === 'ready' || status === 'paused') && (
          <button className="button primary" onClick={() => void start()}>
            <Play size={17} />{' '}
            {status === 'paused'
              ? 'Resume'
              : sprint
                ? 'Analyse video'
                : source === 'camera'
                  ? 'Start test'
                  : 'Analyse footage'}
          </button>
        )}
        {status === 'running' && (
          <button className="button secondary" onClick={pause}>
            <Pause size={17} /> Pause
          </button>
        )}
        {(status === 'running' || status === 'paused') && (
          <button className="button secondary" onClick={() => finish('early')}>
            End attempt
          </button>
        )}
        {(status === 'running' || status === 'paused' || status === 'finished') && (
          <button className="button quiet" onClick={reset}>
            <RotateCcw size={17} /> Reset
          </button>
        )}
        {status === 'finished' && !sprint && published && (
          <span className="pill good">
            <CirclePlay size={14} /> Measurement ready for review
          </span>
        )}
      </div>
      {status === 'finished' && !sprint && !published && (
        <div className="notice" role="status">
          No usable pose was found. Reframe the camera or record a manual result.
        </div>
      )}
      {sprint && telemetry.analysed > 0 && (
        <div className="sprint-data" aria-live="polite">
          <div className="pose-metrics">
            <div>
              <span>Finish media timestamp</span>
              <strong>
                {display(result?.finish ? result.finish.time / 1000 : null, 2)}
                <small> s</small>
              </strong>
            </div>
            <div>
              <span>Between marked lines</span>
              <strong>
                {display(
                  result?.start && result.finish ? (result.finish.time - result.start.time) / 1000 : null,
                  2,
                )}
                <small> s</small>
              </strong>
            </div>
            <div>
              <span>Finish sampling bracket</span>
              <strong>
                {display(result?.finish?.bracket ?? null, 0)}
                <small> ms</small>
              </strong>
            </div>
            <div>
              <span>Mean model time</span>
              <strong>
                {display(telemetry.inferenceMs / telemetry.analysed, 0)}
                <small> ms</small>
              </strong>
            </div>
          </div>
          <p className="small">
            {telemetry.analysed} analysed · {telemetry.tracked} had a visible torso
            {telemetry.presented > 0
              ? ` · ${telemetry.presented} presented · ${Math.max(0, telemetry.presented - telemetry.analysed)} not analysed`
              : ''}
            . Mean media frame interval{' '}
            {telemetry.intervalFrames
              ? `${display(telemetry.intervalSum / telemetry.intervalFrames)} ms`
              : 'unavailable'}
            . Theoretical intervals at 30 and 60 fps are 33.3 and 16.7 ms.
          </p>
          {status === 'finished' && !result?.finish && (
            <div className="notice">
              No observable finish crossing. Check the line position, direction, camera angle and framing.
            </div>
          )}
        </div>
      )}
      <p className="small local-note">
        <ShieldCheck size={15} /> Video and pose landmarks stay in this browser. Use footage you have
        permission to analyse.
      </p>
    </section>
  )
}
