import { ArrayBufferTarget, Muxer } from 'mp4-muxer';
import { getSceneAtTime, getTotalDuration } from '../data/presets';
import { compositeCinematicFrame, createStudioSceneController } from '../engine/sceneEngine';
import {
  ExportCapabilities,
  ExportProgress,
  ExportSettings,
  StudioLanguage,
  StudioProject,
} from '../types/studio';
import { renderMixedAudioBuffer } from './audioEngine';

const H264_CANDIDATES = [
  'avc1.640028', // High Profile Level 4.0 (supports 1080x1920 @ 30fps)
  'avc1.4d002a', // Main Profile Level 4.2
  'avc1.4d0028', // Main Profile Level 4.0
  'avc1.420028', // Baseline Level 4.0
  'avc1.42001f', // Baseline Level 3.1 (720p fallback)
];

const AAC_CANDIDATES = ['mp4a.40.2'];

/**
 * Inspects ISO BMFF top-level boxes inside a generated MP4 ArrayBuffer
 * to prove it is a genuine playable MP4 (ftyp + moov + mdat) and never a disguised container.
 */
function inspectMp4Container(buffer: ArrayBuffer): {
  valid: boolean;
  boxes: string[];
  hasFtyp: boolean;
  hasMoov: boolean;
  hasMdat: boolean;
} {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const boxes: string[] = [];
  let offset = 0;

  while (offset + 8 <= bytes.length) {
    let size = view.getUint32(offset, false);
    const type = String.fromCharCode(
      bytes[offset + 4],
      bytes[offset + 5],
      bytes[offset + 6],
      bytes[offset + 7]
    );
    boxes.push(type);

    if (size === 1 && offset + 16 <= bytes.length) {
      // 64-bit extended size box
      const hi = view.getUint32(offset + 8, false);
      const lo = view.getUint32(offset + 12, false);
      size = hi * 4294967296 + lo;
    }
    if (size < 8) break;
    offset += size;
  }

  const hasFtyp = boxes.includes('ftyp');
  const hasMoov = boxes.includes('moov');
  const hasMdat = boxes.includes('mdat');
  return {
    valid: hasFtyp && hasMoov && hasMdat && bytes.length > 1024,
    boxes,
    hasFtyp,
    hasMoov,
    hasMdat,
  };
}

/**
 * Verifies the exported Blob loads into a real browser <video> element with valid dimensions & duration.
 */
async function verifyVideoBlobPlayable(
  url: string,
  lang: StudioLanguage = 'uz'
): Promise<{ playable: boolean; width: number; height: number; duration: number; error?: string }> {
  return new Promise((resolve) => {
    const vid = document.createElement('video');
    vid.muted = true;
    vid.playsInline = true;
    vid.preload = 'metadata';

    let settled = false;
    const finish = (res: { playable: boolean; width: number; height: number; duration: number; error?: string }) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      vid.removeAttribute('src');
      vid.load();
      resolve(res);
    };

    const timer = setTimeout(() => {
      finish({
        playable: false,
        width: 0,
        height: 0,
        duration: 0,
        error: lang === 'uz' ? 'Video tekshirish vaqti tugadi' : 'Metadata decode timed out',
      });
    }, 4500);

    vid.onloadedmetadata = () => {
      const ok = vid.videoWidth > 0 && vid.videoHeight > 0 && Number.isFinite(vid.duration) && vid.duration > 0;
      finish({
        playable: ok,
        width: vid.videoWidth,
        height: vid.videoHeight,
        duration: vid.duration,
        error: ok
          ? undefined
          : lang === 'uz'
          ? 'Video oʻlchami yoki davomiyligi notoʻgʻri'
          : 'Zero video dimensions or duration',
      });
    };

    vid.onerror = () => {
      finish({
        playable: false,
        width: 0,
        height: 0,
        duration: 0,
        error: lang === 'uz' ? 'Brauzer tayyorlangan videoni oʻqiy olmadi' : 'Browser video decoder rejected file',
      });
    };

    vid.src = url;
  });
}

export async function detectExportCapabilities(lang: StudioLanguage = 'uz'): Promise<ExportCapabilities> {
  const notes: string[] = [];
  const webCodecsSupported =
    typeof window !== 'undefined' &&
    typeof window.VideoEncoder === 'function' &&
    typeof window.VideoFrame === 'function';

  let h264Supported = false;
  let h264CodecString: string | null = null;
  let aacSupported = false;
  let aacCodecString: string | null = null;

  if (webCodecsSupported) {
    for (const codec of H264_CANDIDATES) {
      try {
        const res = await VideoEncoder.isConfigSupported({
          codec,
          width: 1080,
          height: 1920,
          bitrate: 6_000_000,
          framerate: 30,
        });
        if (res.supported) {
          h264Supported = true;
          h264CodecString = codec;
          break;
        }
      } catch {
        // try next profile
      }
    }

    if (!h264Supported) {
      for (const codec of H264_CANDIDATES) {
        try {
          const res = await VideoEncoder.isConfigSupported({
            codec,
            width: 720,
            height: 1280,
            bitrate: 4_000_000,
            framerate: 30,
          });
          if (res.supported) {
            h264Supported = true;
            h264CodecString = codec;
            notes.push(
              lang === 'uz'
                ? 'Qurilmangizda 720×1280 oʻlchami yanada barqaror va tez ishlaydi.'
                : 'Device supports H.264 reliably at 720×1280; use 720×1280 if 1080×1920 fails.'
            );
            break;
          }
        } catch {
          // ignore
        }
      }
    }

    if (typeof window.AudioEncoder === 'function') {
      for (const codec of AAC_CANDIDATES) {
        try {
          const res = await AudioEncoder.isConfigSupported({
            codec,
            sampleRate: 48000,
            numberOfChannels: 2,
            bitrate: 128_000,
          });
          if (res.supported) {
            aacSupported = true;
            aacCodecString = codec;
            break;
          }
        } catch {
          // ignore
        }
      }
    }
  } else {
    notes.push(
      lang === 'uz'
        ? 'Bu brauzerda tezkor MP4 yozish imkoniyati cheklangan.'
        : 'WebCodecs API is not available in this browser.'
    );
  }

  let mediaRecorderSupported = false;
  let mediaRecorderMime: string | null = null;
  if (typeof window !== 'undefined' && typeof window.MediaRecorder === 'function') {
    const mimes = [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
    ];
    for (const m of mimes) {
      if (MediaRecorder.isTypeSupported(m)) {
        mediaRecorderSupported = true;
        mediaRecorderMime = m;
        break;
      }
    }
  }

  let recommendedMode: ExportCapabilities['recommendedMode'] = 'unsupported';
  if (h264Supported) {
    recommendedMode = 'mp4_webcodecs';
    if (!aacSupported) {
      notes.push(
        lang === 'uz'
          ? 'Bu brauzerda ovozli yozish cheklangan — ovozli MP4 uchun Google Chrome ishlating.'
          : 'AAC AudioEncoder unavailable in this browser; MP4 will export video-only unless using Chrome/Edge.'
      );
    }
  } else if (mediaRecorderSupported) {
    recommendedMode = 'webm_fallback';
    notes.push(
      lang === 'uz'
        ? 'MP4 formati bu brauzerda qoʻllab-quvvatlanmadi, video WebM formatida tayyorlanadi.'
        : 'H.264 WebCodecs export is unavailable here. You can export a genuine WebM video (never renamed to MP4).'
    );
  } else {
    notes.push(
      lang === 'uz'
        ? 'Bu brauzer video yozishni qoʻllab-quvvatlamaydi. Iltimos, Google Chrome brauzerida oching.'
        : 'Neither WebCodecs H.264 nor MediaRecorder WebM is supported in this browser. Open in Chrome on Android or desktop.'
    );
  }

  return {
    webCodecsSupported,
    h264Supported,
    h264CodecString,
    aacSupported,
    aacCodecString,
    mediaRecorderSupported,
    mediaRecorderMime,
    recommendedMode,
    notes,
  };
}

function getSafeFileName(title: string, ext: 'mp4' | 'webm'): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-+|-+$/g, '');
  return `${slug || 'nova-roblox-episode'}.${ext}`;
}

async function resolveWorkingH264Codec(
  preferred: string,
  width: number,
  height: number,
  bitrate: number,
  fps: number,
  lang: StudioLanguage = 'uz'
): Promise<string> {
  const ordered = [preferred, ...H264_CANDIDATES.filter((c) => c !== preferred)];
  for (const codec of ordered) {
    try {
      const check = await VideoEncoder.isConfigSupported({ codec, width, height, bitrate, framerate: fps });
      if (!check.supported) continue;
      // Probe actual configure() so Android drivers that lie in isConfigSupported fail fast here
      let probeErr: unknown = null;
      const probe = new VideoEncoder({
        output: () => {},
        error: (e) => {
          probeErr = e;
        },
      });
      probe.configure({ codec, width, height, bitrate, framerate: fps });
      probe.close();
      if (!probeErr) return codec;
    } catch {
      // try next H.264 profile
    }
  }
  throw new Error(
    lang === 'uz'
      ? `Qurilma ${width}×${height} oʻlchamini qabul qilmadi. 720×1280 oʻlchamini tanlab koʻring.`
      : `H.264 encoder rejected ${width}×${height} on this device. Switch to 720×1280 MP4 preset or lower bitrate.`
  );
}

export async function exportProjectVideo(
  project: StudioProject,
  settings: ExportSettings,
  capabilities: ExportCapabilities,
  onProgress: (p: ExportProgress) => void,
  signal: AbortSignal,
  lang: StudioLanguage = 'uz'
): Promise<ExportProgress> {
  const startWall = performance.now();
  const [width, height] = settings.resolution === '1080x1920' ? [1080, 1920] : [720, 1280];
  const fps = 30;
  const totalDuration = getTotalDuration(project.scenes);
  const totalFrames = Math.max(1, Math.round(totalDuration * fps));

  const update = (partial: Partial<ExportProgress>) => {
    const elapsedSec = (performance.now() - startWall) / 1000;
    onProgress({
      phase: 'preparing',
      percent: 0,
      currentFrame: 0,
      totalFrames,
      currentSceneTitle: project.scenes[0]?.title || '',
      elapsedSec,
      etaSec: 0,
      message: '',
      outputUrl: null,
      outputSizeBytes: 0,
      outputFormat: null,
      outputMime: null,
      outputFileName: null,
      verified: false,
      verificationSummary: null,
      ...partial,
    });
  };

  if (capabilities.recommendedMode === 'unsupported') {
    throw new Error(
      lang === 'uz'
        ? 'Bu brauzerda video tayyorlab boʻlmaydi. Iltimos, Google Chrome brauzeridan foydalaning.'
        : 'This browser does not support client-side video encoding. Please use Google Chrome.'
    );
  }

  update({
    phase: 'preparing',
    percent: 2,
    message:
      lang === 'uz'
        ? `${width}×${height} video tayyorlash boshlanmoqda...`
        : `Initializing ${width}×${height} 3D render pipeline...`,
  });

  const controller = createStudioSceneController({
    width,
    height,
    preserveDrawingBuffer: true,
    quality: settings.graphicsQuality ?? 'high',
  });
  controller.setSize(width, height, 1);

  const compCanvas = document.createElement('canvas');
  compCanvas.width = width;
  compCanvas.height = height;
  const compCtx = compCanvas.getContext('2d');
  if (!compCtx) {
    controller.dispose();
    throw new Error(
      lang === 'uz'
        ? 'Video tasvirini yigʻish maydoni ochilmadi.'
        : 'Unable to create 2D compositing canvas.'
    );
  }

  const getActiveSubtitle = (timeSec: number) => {
    return (
      project.subtitles.find((s) => timeSec >= s.startTime && timeSec <= s.endTime) || null
    );
  };

  try {
    if (capabilities.recommendedMode === 'mp4_webcodecs' && capabilities.h264CodecString) {
      const bitrate = Math.round(settings.videoBitrateMbps * 1_000_000);
      const codecToUse = await resolveWorkingH264Codec(
        capabilities.h264CodecString,
        width,
        height,
        bitrate,
        fps,
        lang
      );

      const includeAudio = Boolean(settings.includeAudio && capabilities.aacSupported && capabilities.aacCodecString);
      const target = new ArrayBufferTarget();
      const muxer = new Muxer({
        target,
        video: {
          codec: 'avc',
          width,
          height,
        },
        audio: includeAudio
          ? {
              codec: 'aac',
              sampleRate: 48000,
              numberOfChannels: 2,
            }
          : undefined,
        fastStart: 'in-memory',
      });

      // Step 1: Audio mix & encode
      if (includeAudio && capabilities.aacCodecString) {
        update({
          phase: 'audio',
          percent: 6,
          message:
            lang === 'uz'
              ? 'Ovoz, musiqa va tovush effektlari birlashtirilmoqda...'
              : 'Mixing narration, background music, and SFX (48kHz stereo)...',
        });

        const audioBuffer = await renderMixedAudioBuffer(project.audio, totalDuration, 48000);
        if (signal.aborted) {
          throw new Error(lang === 'uz' ? 'Video yaratish bekor qilindi' : 'Export cancelled');
        }

        let audioError: Error | null = null;
        const audioEncoder = new AudioEncoder({
          output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
          error: (e) => {
            audioError = e instanceof Error ? e : new Error(String(e));
          },
        });

        try {
          audioEncoder.configure({
            codec: capabilities.aacCodecString,
            sampleRate: 48000,
            numberOfChannels: 2,
            bitrate: 128_000,
          });

          const ch0 = audioBuffer.getChannelData(0);
          const ch1 = audioBuffer.numberOfChannels > 1 ? audioBuffer.getChannelData(1) : ch0;
          const chunkFrames = 1024;
          const totalSamples = audioBuffer.length;

          for (let offset = 0; offset < totalSamples; offset += chunkFrames) {
            if (signal.aborted) {
              throw new Error(lang === 'uz' ? 'Video yaratish bekor qilindi' : 'Export cancelled');
            }
            if (audioError) throw audioError;

            const count = Math.min(chunkFrames, totalSamples - offset);
            const planar = new Float32Array(count * 2);
            planar.set(ch0.subarray(offset, offset + count), 0);
            planar.set(ch1.subarray(offset, offset + count), count);

            const audioData = new AudioData({
              format: 'f32-planar',
              sampleRate: 48000,
              numberOfFrames: count,
              numberOfChannels: 2,
              timestamp: Math.round((offset / 48000) * 1_000_000),
              data: planar,
            });
            audioEncoder.encode(audioData);
            audioData.close();
          }

          await audioEncoder.flush();
          if (audioError) throw audioError;
        } finally {
          if (audioEncoder.state !== 'closed') audioEncoder.close();
        }
      }

      // Step 2: Frame-by-frame deterministic H.264 video rendering
      let videoError: Error | null = null;
      const videoEncoder = new VideoEncoder({
        output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
        error: (e) => {
          videoError = e instanceof Error ? e : new Error(String(e));
        },
      });

      try {
        videoEncoder.configure({
          codec: codecToUse,
          width,
          height,
          bitrate,
          framerate: fps,
        });

        const frameDurationUs = Math.round(1_000_000 / fps);
        const renderStart = performance.now();

        for (let f = 0; f < totalFrames; f++) {
          if (signal.aborted) {
            throw new Error(lang === 'uz' ? 'Video yaratish bekor qilindi' : 'Export cancelled');
          }
          if (videoError) throw videoError;

          const timeSec = f / fps;
          const { scene, localTime } = getSceneAtTime(project.scenes, timeSec);
          const activeSub = getActiveSubtitle(timeSec);

          controller.renderFrame(scene, localTime, timeSec, project.character, null, project.castRoster);
          compositeCinematicFrame(compCtx, controller.canvas, width, height, {
            scene,
            localTime,
            subtitle: activeSub,
            subtitleStyle: project.subtitleStyle,
            includeSubtitles: settings.includeSubtitles,
            includeVignette: settings.includeVignette,
            includeLevelBanners: settings.includeLevelBanners,
            heroLevel: scene.heroLevelOverride ?? project.character.level,
          });

          const frame = new VideoFrame(compCanvas, {
            timestamp: Math.round(timeSec * 1_000_000),
            duration: frameDurationUs,
          });

          const keyFrame = f % (fps * 2) === 0;
          videoEncoder.encode(frame, { keyFrame });
          frame.close();

          while (videoEncoder.encodeQueueSize > 6) {
            await new Promise((r) => setTimeout(r, 10));
          }

          if (f % 4 === 0 || f === totalFrames - 1) {
            const elapsedRender = (performance.now() - renderStart) / 1000;
            const rate = (f + 1) / Math.max(0.05, elapsedRender);
            const etaSec = Math.max(0, (totalFrames - (f + 1)) / rate);
            const percent = 10 + Math.round(((f + 1) / totalFrames) * 82);
            update({
              phase: 'rendering',
              percent,
              currentFrame: f + 1,
              totalFrames,
              currentSceneTitle: scene.title,
              etaSec,
              message:
                lang === 'uz'
                  ? `Kadrlar yozilmoqda: ${f + 1} / ${totalFrames}`
                  : `Encoding H.264 (${codecToUse}) frame ${f + 1} / ${totalFrames}`,
            });
            await new Promise((r) => setTimeout(r, 0));
          }
        }

        update({
          phase: 'muxing',
          percent: 94,
          currentFrame: totalFrames,
          totalFrames,
          message:
            lang === 'uz'
              ? 'MP4 video fayli yigʻilmoqda...'
              : 'Finalizing MP4 container with fast-start headers...',
        });

        await videoEncoder.flush();
        if (videoError) throw videoError;
      } finally {
        if (videoEncoder.state !== 'closed') videoEncoder.close();
      }

      muxer.finalize();
      const buffer = target.buffer;

      // Step 3: Real MP4 verification before reporting success
      update({
        phase: 'verifying',
        percent: 98,
        currentFrame: totalFrames,
        totalFrames,
        message:
          lang === 'uz'
            ? 'Video sifati va ijro etilishi tekshirilmoqda...'
            : 'Verifying MP4 atoms (ftyp/moov/mdat) & playback decode...',
      });

      const containerCheck = inspectMp4Container(buffer);
      if (!containerCheck.valid) {
        throw new Error(
          lang === 'uz'
            ? 'Tayyorlangan MP4 fayli tekshiruvdan oʻtmadi.'
            : `Generated MP4 failed container check (boxes: ${containerCheck.boxes.join(', ') || 'none'}).`
        );
      }

      const blob = new Blob([buffer], { type: 'video/mp4' });
      const url = URL.createObjectURL(blob);
      const playbackCheck = await verifyVideoBlobPlayable(url, lang);
      if (!playbackCheck.playable) {
        URL.revokeObjectURL(url);
        throw new Error(
          lang === 'uz'
            ? `Video ijro tekshiruvidan oʻtmadi: ${playbackCheck.error || 'fayl boʻsh'}`
            : `MP4 playback verification failed: ${playbackCheck.error || 'unreadable file'}`
        );
      }

      const fileName = getSafeFileName(project.title, 'mp4');
      const verificationSummary =
        lang === 'uz'
          ? `Tekshirilgan MP4 · ${playbackCheck.width}×${playbackCheck.height} · ${playbackCheck.duration.toFixed(1)} soniya${includeAudio ? ' · Ovoz bilan' : ' · Ovozssiz'}`
          : `Verified MP4 [${containerCheck.boxes.join('→')}] · ${playbackCheck.width}×${playbackCheck.height} · ${playbackCheck.duration.toFixed(1)}s · ${codecToUse}${includeAudio ? ' + AAC' : ' (video-only)'}`;

      return {
        phase: 'done',
        percent: 100,
        currentFrame: totalFrames,
        totalFrames,
        currentSceneTitle: lang === 'uz' ? 'Tayyor' : 'Complete',
        elapsedSec: (performance.now() - startWall) / 1000,
        etaSec: 0,
        message:
          lang === 'uz'
            ? includeAudio
              ? `MP4 video tayyor (${playbackCheck.width}×${playbackCheck.height}, ovozli)`
              : `MP4 video tayyor (${playbackCheck.width}×${playbackCheck.height}, ovozssiz)`
            : includeAudio
            ? `Verified MP4 ready (${playbackCheck.width}×${playbackCheck.height} H.264 + AAC @ 30fps)`
            : `Verified MP4 ready (${playbackCheck.width}×${playbackCheck.height} H.264 video-only @ 30fps)`,
        outputUrl: url,
        outputSizeBytes: blob.size,
        outputFormat: 'mp4',
        outputMime: 'video/mp4',
        outputFileName: fileName,
        verified: true,
        verificationSummary,
      };
    } else {
      // Honest real WebM fallback using MediaRecorder + live Web Audio mix when requested
      const mime = capabilities.mediaRecorderMime || 'video/webm';
      const canvasStream = compCanvas.captureStream(fps);
      let combinedStream = canvasStream;
      let audioCtx: AudioContext | null = null;
      let audioSrc: AudioBufferSourceNode | null = null;

      if (settings.includeAudio) {
        try {
          const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          if (AudioCtx) {
            const mixed = await renderMixedAudioBuffer(project.audio, totalDuration, 48000);
            audioCtx = new AudioCtx({ sampleRate: 48000 });
            const dest = audioCtx.createMediaStreamDestination();
            audioSrc = audioCtx.createBufferSource();
            audioSrc.buffer = mixed;
            audioSrc.connect(dest);
            combinedStream = new MediaStream([
              ...canvasStream.getVideoTracks(),
              ...dest.stream.getAudioTracks(),
            ]);
          }
        } catch {
          // Proceed video-only if audio stream creation fails
        }
      }

      const chunks: BlobPart[] = [];
      const recorder = new MediaRecorder(combinedStream, {
        mimeType: mime,
        videoBitsPerSecond: Math.round(settings.videoBitrateMbps * 1_000_000),
      });

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      const donePromise = new Promise<Blob>((resolve, reject) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: mime }));
        recorder.onerror = () =>
          reject(
            new Error(lang === 'uz' ? 'Video yozishda xatolik yuz berdi.' : 'MediaRecorder encoding failed.')
          );
      });

      recorder.start(250);
      audioSrc?.start();
      const msPerFrame = 1000 / fps;

      try {
        for (let f = 0; f < totalFrames; f++) {
          if (signal.aborted) {
            recorder.stop();
            throw new Error(lang === 'uz' ? 'Video yaratish bekor qilindi' : 'Export cancelled');
          }
          const t0 = performance.now();
          const timeSec = f / fps;
          const { scene, localTime } = getSceneAtTime(project.scenes, timeSec);
          controller.renderFrame(scene, localTime, timeSec, project.character, null, project.castRoster);
          compositeCinematicFrame(compCtx, controller.canvas, width, height, {
            scene,
            localTime,
            subtitle: getActiveSubtitle(timeSec),
            subtitleStyle: project.subtitleStyle,
            includeSubtitles: settings.includeSubtitles,
            includeVignette: settings.includeVignette,
            includeLevelBanners: settings.includeLevelBanners,
            heroLevel: scene.heroLevelOverride ?? project.character.level,
          });

          update({
            phase: 'rendering',
            percent: Math.round(((f + 1) / totalFrames) * 94),
            currentFrame: f + 1,
            totalFrames,
            currentSceneTitle: scene.title,
            message:
              lang === 'uz'
                ? `Video yozilmoqda: ${f + 1} / ${totalFrames}`
                : `Recording WebM frame ${f + 1} / ${totalFrames} (WebCodecs H.264 unavailable)`,
          });

          const spent = performance.now() - t0;
          if (spent < msPerFrame) {
            await new Promise((r) => setTimeout(r, msPerFrame - spent));
          }
        }
      } finally {
        try {
          audioSrc?.stop();
        } catch {
          // ignore
        }
        await audioCtx?.close().catch(() => {});
      }

      if (recorder.state !== 'inactive') recorder.stop();
      const blob = await donePromise;
      const url = URL.createObjectURL(blob);

      update({
        phase: 'verifying',
        percent: 98,
        currentFrame: totalFrames,
        totalFrames,
        message:
          lang === 'uz'
            ? 'Tayyorlangan video fayli tekshirilmoqda...'
            : 'Verifying WebM playback headers...',
      });
      const check = await verifyVideoBlobPlayable(url, lang);
      if (!check.playable) {
        URL.revokeObjectURL(url);
        throw new Error(
          lang === 'uz'
            ? `Video tekshiruvi muvaffaqiyatsiz: ${check.error || 'fayl boʻsh'}`
            : `WebM verification failed: ${check.error || 'empty output'}`
        );
      }

      return {
        phase: 'done',
        percent: 100,
        currentFrame: totalFrames,
        totalFrames,
        currentSceneTitle: lang === 'uz' ? 'Tayyor' : 'Complete',
        elapsedSec: (performance.now() - startWall) / 1000,
        etaSec: 0,
        message:
          lang === 'uz'
            ? `WebM video tayyor (${check.width}×${check.height}). MP4 uchun Google Chrome ishlating.`
            : `Verified WebM ready (${check.width}×${check.height}). Use Chrome on Android/Desktop for H.264 MP4.`,
        outputUrl: url,
        outputSizeBytes: blob.size,
        outputFormat: 'webm',
        outputMime: mime,
        outputFileName: getSafeFileName(project.title, 'webm'),
        verified: true,
        verificationSummary:
          lang === 'uz'
            ? `Tekshirilgan WebM · ${check.width}×${check.height} · ${check.duration.toFixed(1)} soniya`
            : `Verified WebM (${mime}) · ${check.width}×${check.height} · ${check.duration.toFixed(1)}s`,
      };
    }
  } finally {
    controller.dispose();
  }
}

