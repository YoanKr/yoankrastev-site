// Prepares a UGC sample video and its poster frame for /ugc/.
//
//   swift scripts/ugc-video.swift encode "<source.mp4>" public/ugc/<slug>-v1.mp4
//   swift scripts/ugc-video.swift poster public/ugc/<slug>-v1.mp4 <seconds> src/assets/ugc/<slug>-poster.jpg
//
// Why this exists rather than the ffmpeg one-liners: ffmpeg is not installed on this Mac,
// and this needs nothing installed — AVFoundation ships with macOS. It does the same job:
// scales to 720x1280 keeping the aspect ratio, re-encodes H.264 + AAC at a bitrate that
// lands a 30-40s clip around 7 MB, and writes the moov atom first so playback can start
// before the file has finished downloading (ffmpeg's +faststart).
//
// A straight `avconvert -p Preset1280x720` is simpler but has no bitrate control and
// produced 23 MB for a 37s clip, three times the budget. Hence the explicit settings.
//
// Defaults are in CONFIG. Full notes in docs/ugc-page.md.

import AVFoundation
import AppKit
import Foundation

enum CONFIG {
    static let width = 720, height = 1280     // 9:16, matches the frame on the page
    static let videoBitrate = 1_600_000       // ~7 MB for 35s; keep files under 8 MB
    static let audioBitrate = 96_000
    static let posterWidth = 720.0
    static let posterQuality = 0.72
}

func fail(_ message: String) -> Never {
    FileHandle.standardError.write(Data((message + "\n").utf8))
    exit(1)
}

let args = CommandLine.arguments
guard args.count >= 4 else {
    fail("""
    usage:
      swift scripts/ugc-video.swift encode <source> <out.mp4>
      swift scripts/ugc-video.swift poster <video.mp4> <seconds> <out.jpg>
    """)
}

// MARK: - poster

if args[1] == "poster" {
    guard args.count >= 5, let seconds = Double(args[3]) else { fail("poster needs <video> <seconds> <out.jpg>") }
    let asset = AVURLAsset(url: URL(fileURLWithPath: args[2]))
    let gen = AVAssetImageGenerator(asset: asset)
    gen.appliesPreferredTrackTransform = true   // upright whatever the camera recorded
    gen.requestedTimeToleranceBefore = .zero    // exactly the frame asked for, not the
    gen.requestedTimeToleranceAfter = .zero     // nearest keyframe
    gen.maximumSize = CGSize(width: CONFIG.posterWidth, height: CONFIG.posterWidth * 4)
    do {
        let cg = try gen.copyCGImage(at: CMTime(seconds: seconds, preferredTimescale: 600), actualTime: nil)
        let rep = NSBitmapImageRep(cgImage: cg)
        guard let data = rep.representation(using: .jpeg, properties: [.compressionFactor: CONFIG.posterQuality])
        else { fail("could not encode the JPEG") }
        try data.write(to: URL(fileURLWithPath: args[4]))
        print("\(args[4])  \(cg.width)x\(cg.height)  \(data.count / 1024) KB")
    } catch {
        fail("could not read a frame at \(seconds)s: \(error.localizedDescription)")
    }
    exit(0)
}

guard args[1] == "encode" else { fail("first argument must be 'encode' or 'poster'") }

// MARK: - encode

let input = URL(fileURLWithPath: args[2]), output = URL(fileURLWithPath: args[3])
try? FileManager.default.removeItem(at: output)

let asset = AVURLAsset(url: input)
guard let vTrack = asset.tracks(withMediaType: .video).first else { fail("no video track in \(args[2])") }
let aTrack = asset.tracks(withMediaType: .audio).first

let W = CONFIG.width, H = CONFIG.height
// sourceImage arrives already through the track's preferredTransform, so rotated phone
// footage is upright here and the aspect maths is on what you actually see.
let shown = vTrack.naturalSize.applying(vTrack.preferredTransform)
let sw = abs(shown.width), sh = abs(shown.height)
let scale = min(CGFloat(W) / sw, CGFloat(H) / sh)
let dx = (CGFloat(W) - sw * scale) / 2, dy = (CGFloat(H) - sh * scale) / 2

let comp = AVMutableVideoComposition(asset: asset) { req in
    req.finish(with: req.sourceImage
        .transformed(by: CGAffineTransform(scaleX: scale, y: scale))
        .transformed(by: CGAffineTransform(translationX: dx, y: dy)), context: nil)
}
comp.renderSize = CGSize(width: W, height: H)

do {
    let reader = try AVAssetReader(asset: asset)
    let vOut = AVAssetReaderVideoCompositionOutput(
        videoTracks: [vTrack],
        videoSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA])
    vOut.videoComposition = comp
    reader.add(vOut)

    var aOut: AVAssetReaderAudioMixOutput?
    if let aTrack {
        let o = AVAssetReaderAudioMixOutput(audioTracks: [aTrack], audioSettings: [
            AVFormatIDKey: kAudioFormatLinearPCM,
            AVLinearPCMBitDepthKey: 16, AVLinearPCMIsFloatKey: false,
            AVLinearPCMIsBigEndianKey: false, AVLinearPCMIsNonInterleaved: false,
        ])
        reader.add(o); aOut = o
    }

    let writer = try AVAssetWriter(outputURL: output, fileType: .mp4)
    writer.shouldOptimizeForNetworkUse = true   // = ffmpeg's -movflags +faststart

    let vIn = AVAssetWriterInput(mediaType: .video, outputSettings: [
        AVVideoCodecKey: AVVideoCodecType.h264,   // not HEVC: H.264 plays everywhere,
        AVVideoWidthKey: W, AVVideoHeightKey: H,  // in-app browsers included
        AVVideoCompressionPropertiesKey: [
            AVVideoAverageBitRateKey: CONFIG.videoBitrate,
            AVVideoProfileLevelKey: AVVideoProfileLevelH264MainAutoLevel,
            AVVideoMaxKeyFrameIntervalKey: 60,
            AVVideoAllowFrameReorderingKey: true,
        ],
    ])
    vIn.expectsMediaDataInRealTime = false
    writer.add(vIn)

    var aIn: AVAssetWriterInput?
    if aOut != nil {
        let i = AVAssetWriterInput(mediaType: .audio, outputSettings: [
            AVFormatIDKey: kAudioFormatMPEG4AAC,
            AVSampleRateKey: 44100, AVNumberOfChannelsKey: 2,
            AVEncoderBitRateKey: CONFIG.audioBitrate,
        ])
        i.expectsMediaDataInRealTime = false
        writer.add(i); aIn = i
    }

    writer.startWriting()
    writer.startSession(atSourceTime: .zero)
    reader.startReading()

    let group = DispatchGroup()
    func pump(_ input: AVAssetWriterInput, _ out: AVAssetReaderOutput, _ label: String) {
        group.enter()
        input.requestMediaDataWhenReady(on: DispatchQueue(label: label)) {
            while input.isReadyForMoreMediaData {
                guard let sample = out.copyNextSampleBuffer() else {
                    input.markAsFinished(); group.leave(); return
                }
                input.append(sample)
            }
        }
    }
    pump(vIn, vOut, "video")
    if let aIn, let aOut { pump(aIn, aOut, "audio") }
    group.wait()

    let done = DispatchSemaphore(value: 0)
    writer.finishWriting { done.signal() }
    done.wait()

    guard writer.status == .completed else {
        fail("encode failed: \(writer.error?.localizedDescription ?? "unknown")")
    }
    let bytes = (try? FileManager.default.attributesOfItem(atPath: output.path)[.size] as? Int) ?? 0
    let mb = Double(bytes ?? 0) / 1_048_576
    print(String(format: "%@  %dx%d  %.1f MB", args[3], W, H, mb))
    if mb > 8 { print("  over the 8 MB budget — lower CONFIG.videoBitrate and run it again") }
} catch {
    fail("encode failed: \(error.localizedDescription)")
}
