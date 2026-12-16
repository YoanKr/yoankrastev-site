// Prepares a UGC sample video and its poster frame for /ugc/.
//
//   swift scripts/ugc-video.swift encode "<source.mp4>" public/ugc/<slug>-v1.mp4 [<width>x<height>]
//   swift scripts/ugc-video.swift poster <video-or-source.mp4> <seconds> src/assets/ugc/<slug>-poster.jpg [width]
//   swift scripts/ugc-video.swift caption src/assets/ugc/<slug>-poster.jpg "Product name" <y> <out.jpg> [size]
//   swift scripts/ugc-video.swift heal <base.jpg> <donor.jpg> <x0> <y0> <x1> <y1> <out.jpg>
//
// A poster is a separate image file, so it can be any frame of the clip, a frame of the raw
// footage the clip was cut from, or an image that is not in the video at all. `caption` is for
// the third case: it burns a title into a poster taken from raw footage, in the style of the
// captions the finished clips carry, so a card without one does not look bare next to them.
//
// Why this exists rather than the ffmpeg one-liners: ffmpeg is not installed on this Mac,
// and this needs nothing installed — AVFoundation ships with macOS. It does the same job:
// scales the picture keeping its aspect ratio, re-encodes H.264 + AAC at a bitrate chosen to
// land the file near CONFIG.targetMB, and writes the moov atom first so playback can start
// before the file has finished downloading (ffmpeg's +faststart).
//
// The output frame follows the source: a portrait clip is encoded 720x1280 and a landscape one
// 1280x720, so neither comes out letterboxed. Pass <width>x<height> to override that. Anything
// the frame does not fill is centred and left black, which is what a mismatch looks like.
//
// The bitrate is worked out from the duration rather than fixed, because the budget is a file
// size, not a quality: a 48-second clip at the old flat 1.6 Mbps came to 10 MB. Short clips are
// capped at CONFIG.maxVideoBitrate, which is where the first four samples were encoded.
//
// A straight `avconvert -p Preset1280x720` is simpler but has no bitrate control and
// produced 23 MB for a 37s clip, three times the budget. Hence the explicit settings.
//
// Defaults are in CONFIG. Full notes in docs/ugc-page.md.

import AVFoundation
import AppKit
import CoreImage
import Foundation

enum CONFIG {
    static let portrait = (width: 720, height: 1280)    // 9:16, the vertical card on the page
    static let landscape = (width: 1280, height: 720)   // 16:9, the wide card under it
    static let targetMB = 7.0                 // aim here; a file on the page must stay under 8 MB
    static let maxVideoBitrate = 1_600_000    // the ceiling for a short clip, not a target
    static let audioBitrate = 96_000
    static let posterWidth = 720.0
    static let posterQuality = 0.72
    // Caption styling, matched to the burnt-in titles in the clips themselves: Proxima Nova
    // Extrabold, white with a heavy black outline. Sizes are fractions of the image width, so
    // the same numbers hold whatever CONFIG.posterWidth is.
    static let captionFont = "ProximaNova-Extrabld"
    static let captionFallback = "AvenirNext-Heavy"
    static let captionSize = 0.105       // of the image width
    static let captionStroke = 11.0      // outline weight, as a % of the font size
    static let captionLineGap = 1.04     // line height, as a multiple of the font size
}

func fail(_ message: String) -> Never {
    FileHandle.standardError.write(Data((message + "\n").utf8))
    exit(1)
}

let args = CommandLine.arguments
guard args.count >= 4 else {
    fail("""
    usage:
      swift scripts/ugc-video.swift encode <source> <out.mp4> [<width>x<height>]
      swift scripts/ugc-video.swift poster <video.mp4> <seconds> <out.jpg> [width]
      swift scripts/ugc-video.swift caption <in.jpg> "<text>" <y 0-1> <out.jpg> [size, fraction of width]
      swift scripts/ugc-video.swift heal <base.jpg> <donor.jpg> <x0> <y0> <x1> <y1> <out.jpg>
    """)
}

// MARK: - poster

if args[1] == "poster" {
    guard args.count >= 5, let seconds = Double(args[3]) else { fail("poster needs <video> <seconds> <out.jpg>") }
    // A landscape frame shown nearly twice as wide as a vertical one needs more than 720px to
    // stay sharp, so the width is an argument. It is a maximum: the frame keeps its own shape.
    let posterWidth = args.count >= 6 ? (Double(args[5]) ?? CONFIG.posterWidth) : CONFIG.posterWidth
    let asset = AVURLAsset(url: URL(fileURLWithPath: args[2]))
    let gen = AVAssetImageGenerator(asset: asset)
    gen.appliesPreferredTrackTransform = true   // upright whatever the camera recorded
    gen.requestedTimeToleranceBefore = .zero    // exactly the frame asked for, not the
    gen.requestedTimeToleranceAfter = .zero     // nearest keyframe
    gen.maximumSize = CGSize(width: posterWidth, height: posterWidth * 4)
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

// MARK: - drawing helper

// NSImage.lockFocus() takes its backing scale from the display, so on a Retina Mac it quietly
// renders at 2x and writes a 1440x2560 file where a 720x1280 one was asked for. Drawing into an
// explicit bitmap keeps the output exactly the size of the input.

func render(width: Int, height: Int, _ draw: () -> Void) -> NSBitmapImageRep {
    let rep = NSBitmapImageRep(
        bitmapDataPlanes: nil, pixelsWide: width, pixelsHigh: height,
        bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false,
        colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
    draw()
    NSGraphicsContext.restoreGraphicsState()
    return rep
}

func writeJPEG(_ rep: NSBitmapImageRep, to path: String) {
    guard let data = rep.representation(using: .jpeg, properties: [.compressionFactor: CONFIG.posterQuality])
    else { fail("could not encode the JPEG") }
    guard (try? data.write(to: URL(fileURLWithPath: path))) != nil else { fail("could not write \(path)") }
    print("\(path)  \(rep.pixelsWide)x\(rep.pixelsHigh)  \(data.count / 1024) KB")
}

// MARK: - heal

// Paints a rectangle of `donor` over `base`, with the edges feathered so the seam does not show.
// Both frames must come from the same locked-off take: the point is to cover a burnt-in subtitle
// with the same patch of background from a moment when no subtitle was on screen. Coordinates
// are fractions of the image, counted from the top left.

if args[1] == "heal" {
    guard args.count >= 9,
          let x0 = Double(args[4]), let y0 = Double(args[5]),
          let x1 = Double(args[6]), let y1 = Double(args[7])
    else { fail("heal needs <base.jpg> <donor.jpg> <x0> <y0> <x1> <y1> <out.jpg>") }
    guard let baseImg = NSImage(contentsOfFile: args[2]),
          let base = baseImg.cgImage(forProposedRect: nil, context: nil, hints: nil),
          let donorImg = NSImage(contentsOfFile: args[3]),
          let donor = donorImg.cgImage(forProposedRect: nil, context: nil, hints: nil)
    else { fail("could not read both images") }
    guard base.width == donor.width, base.height == donor.height
    else { fail("base and donor are different sizes") }

    let W = CGFloat(base.width), H = CGFloat(base.height)
    let rect = CGRect(x: x0 * W, y: (1 - y1) * H, width: (x1 - x0) * W, height: (y1 - y0) * H)
    let feather = min(rect.width, rect.height) * 0.12

    // The donor patch gets a blurred alpha edge: a hard-edged paste shows as a faint rectangle
    // wherever the two frames differ at all, even by sensor noise.
    let mask = CIImage(color: .white).cropped(to: rect.insetBy(dx: feather, dy: feather))
        .applyingGaussianBlur(sigma: Double(feather) / 2)
        .cropped(to: CGRect(x: 0, y: 0, width: W, height: H))
    let patched = CIImage(cgImage: donor).applyingFilter("CIBlendWithMask", parameters: [
        kCIInputBackgroundImageKey: CIImage(cgImage: base),
        kCIInputMaskImageKey: mask,
    ])
    guard let merged = CIContext().createCGImage(patched, from: CGRect(x: 0, y: 0, width: W, height: H))
    else { fail("could not blend the two frames") }

    writeJPEG(render(width: base.width, height: base.height) {
        NSImage(cgImage: merged, size: NSSize(width: W, height: H))
            .draw(in: NSRect(x: 0, y: 0, width: W, height: H))
    }, to: args[8])
    exit(0)
}

// MARK: - caption

// Burns a title into a poster. `y` is where the middle of the text block sits, as a fraction of
// the image height: 0.08 is the top of the frame, 0.5 the middle, 0.85 near the bottom. Put a
// line break in the text with \n. Pick a y over an empty part of the picture, not over the
// product, and check it against the other cards before committing it.
//
// `size` is a fraction of the image width, and a landscape frame needs a smaller one than the
// default. CONFIG.captionSize suits a 9:16 poster shown about 320px wide; the same fraction of a
// 16:9 poster shown twice as wide draws letters twice the size of every other card's.

if args[1] == "caption" {
    guard args.count >= 6, let y = Double(args[4]) else {
        fail("caption needs <in.jpg> \"<text>\" <y 0-1> <out.jpg>")
    }
    let captionSize = args.count >= 7 ? (Double(args[6]) ?? CONFIG.captionSize) : CONFIG.captionSize
    guard let src = NSImage(contentsOfFile: args[2]),
          let cg = src.cgImage(forProposedRect: nil, context: nil, hints: nil)
    else { fail("could not read \(args[2])") }

    let W = CGFloat(cg.width), H = CGFloat(cg.height)
    let size = W * captionSize
    let font = NSFont(name: CONFIG.captionFont, size: size)
        ?? NSFont(name: CONFIG.captionFallback, size: size)
        ?? NSFont.systemFont(ofSize: size, weight: .black)

    let paragraph = NSMutableParagraphStyle()
    paragraph.alignment = .center
    paragraph.lineHeightMultiple = CONFIG.captionLineGap
    let shadow = NSShadow()
    shadow.shadowColor = NSColor.black.withAlphaComponent(0.3)
    shadow.shadowBlurRadius = size * 0.1
    shadow.shadowOffset = NSSize(width: 0, height: -size * 0.03)
    let text = args[3].replacingOccurrences(of: "\\n", with: "\n") as NSString
    // Two passes, because a single negative .strokeWidth centres the stroke on the glyph outline
    // and eats half of it: the letters come out looking hollow next to the real burnt-in ones.
    // Pass one is the black outline on its own, pass two the white fill over its inner half.
    let outline: [NSAttributedString.Key: Any] = [
        .font: font,
        .foregroundColor: NSColor.clear,
        .strokeColor: NSColor.black,
        .strokeWidth: CONFIG.captionStroke,
        .paragraphStyle: paragraph,
        .shadow: shadow,
    ]
    let fill: [NSAttributedString.Key: Any] = [
        .font: font,
        .foregroundColor: NSColor.white,
        .paragraphStyle: paragraph,
    ]

    let box = text.boundingRect(with: NSSize(width: W * 0.9, height: H),
                                options: [.usesLineFragmentOrigin], attributes: fill)
    // NSImage's origin is bottom-left; y in the arguments counts down from the top.
    let frame = NSRect(x: W * 0.05, y: H * (1 - y) - box.height / 2, width: W * 0.9, height: box.height)
    writeJPEG(render(width: cg.width, height: cg.height) {
        NSImage(cgImage: cg, size: NSSize(width: W, height: H))
            .draw(in: NSRect(x: 0, y: 0, width: W, height: H))
        text.draw(with: frame, options: [.usesLineFragmentOrigin], attributes: outline)
        text.draw(with: frame, options: [.usesLineFragmentOrigin], attributes: fill)
    }, to: args[5])
    print("   font \(font.fontName)")
    exit(0)
}

guard args[1] == "encode" else { fail("first argument must be 'encode', 'poster', 'caption' or 'heal'") }

// MARK: - encode

let input = URL(fileURLWithPath: args[2]), output = URL(fileURLWithPath: args[3])
try? FileManager.default.removeItem(at: output)

let asset = AVURLAsset(url: input)
guard let vTrack = asset.tracks(withMediaType: .video).first else { fail("no video track in \(args[2])") }
let aTrack = asset.tracks(withMediaType: .audio).first

// sourceImage arrives already through the track's preferredTransform, so rotated phone
// footage is upright here and the aspect maths is on what you actually see.
let shown = vTrack.naturalSize.applying(vTrack.preferredTransform)
let sw = abs(shown.width), sh = abs(shown.height)

// The frame to encode into: the argument if one was given, otherwise the source's own shape.
let (W, H): (Int, Int) = {
    guard args.count >= 5 else { return sw > sh ? CONFIG.landscape : CONFIG.portrait }
    let parts = args[4].lowercased().split(separator: "x").compactMap { Int($0) }
    guard parts.count == 2, parts[0] > 0, parts[1] > 0 else { fail("size must be <width>x<height>, e.g. 1280x720") }
    return (parts[0], parts[1])
}()

// Bitrate from the duration, so the file lands near CONFIG.targetMB however long the clip is.
let seconds = max(asset.duration.seconds, 1)
let videoBitrate = min(CONFIG.maxVideoBitrate,
                       Int(CONFIG.targetMB * 1_048_576 * 8 / seconds) - CONFIG.audioBitrate)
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
            AVVideoAverageBitRateKey: videoBitrate,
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
    print(String(format: "%@  %dx%d  %.0fs  %.0f kbps  %.1f MB", args[3], W, H, seconds, Double(videoBitrate) / 1000, mb))
    if mb > 8 { print("  over the 8 MB budget — lower CONFIG.targetMB and run it again") }
} catch {
    fail("encode failed: \(error.localizedDescription)")
}
