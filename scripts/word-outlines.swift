import CoreText
import CoreGraphics
import Foundation

let url = URL(fileURLWithPath: CommandLine.arguments[1])
let provider = CGDataProvider(url: url as CFURL)!
let font = CTFontCreateWithGraphicsFont(CGFont(provider)!, 1000, nil, nil)
struct Glyph: Decodable {
    let g: UInt16
    let dx, dy, ax, ay: Int
}
struct Word: Decodable {
    let text: String
    let glyphs: [Glyph]
}
let words = try JSONDecoder().decode([Word].self, from: Data(contentsOf: URL(fileURLWithPath: CommandLine.arguments[2])))
let guideName = CommandLine.arguments.count > 3 ? CommandLine.arguments[3] : "WORD_GUIDES"
print("export const \(guideName) = {")
for entry in words {
    let word = entry.text
    let result = CGMutablePath()
    var x = 0
    var y = 0
    for glyph in entry.glyphs {
        // HarfBuzz emits Noto’s invisible NullMark after a combined vowel and nasal mark.
        if glyph.g == 785 && glyph.ax == 0 && glyph.ay == 0 { continue }
        guard glyph.g != 0, let path = CTFontCreatePathForGlyph(font, glyph.g, nil) else {
            fatalError("Missing outline for glyph \(glyph.g) in \(word)")
        }
        result.addPath(path, transform: .init(translationX: CGFloat(x + glyph.dx), y: CGFloat(y + glyph.dy)))
        x += glyph.ax
        y += glyph.ay
    }
    let bounds = result.boundingBox.insetBy(dx: -1, dy: -1)
    precondition(!bounds.isEmpty)
    let scale = 100 / bounds.height
    let aspect = ceil(bounds.width / bounds.height * 1_000_000) / 1_000_000
    func point(_ value: CGPoint) -> String {
        String(format: "%.3f %.3f", (value.x - bounds.minX) * scale, (bounds.maxY - value.y) * scale)
    }
    var commands = [String]()
    result.applyWithBlock { pointer in
        let item = pointer.pointee
        switch item.type {
        case .moveToPoint: commands.append("M" + point(item.points[0]))
        case .addLineToPoint: commands.append("L" + point(item.points[0]))
        case .addQuadCurveToPoint: commands.append("Q" + point(item.points[0]) + " " + point(item.points[1]))
        case .addCurveToPoint: commands.append("C" + point(item.points[0]) + " " + point(item.points[1]) + " " + point(item.points[2]))
        case .closeSubpath: commands.append("Z")
        @unknown default: fatalError("Unknown outline instruction")
        }
    }
    print("  \"\(word)\": {")
    print("    aspectRatio: \(aspect),")
    print("    path: \"\(commands.joined(separator: " "))\",")
    print("  },")
}
print("} satisfies Readonly<Record<string, VectorGuide>>;")
