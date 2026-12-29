// 앱의 테마 값을 JSON으로 내보낸다. 앱의 Shared 코드와 함께 컴파일해 실행하므로 앱이 실제로 쓰는 값이다.
import Foundation
import SwiftUI

/// 이펙트 조각 하나 또는 소리의 음 하나. 시간은 ms, 거리는 pt.
nonisolated struct Piece { var type: String, values: [String: Double] }

/// 난수가 섞인 값은 여러 번 뽑아 최솟값과 최댓값으로 적는다. JS 쪽(studio.mjs)의 sample과 같은 방식이다.
func sample(_ make: () -> [Piece]) -> [String: Any] {
    var pieces: [(type: String, range: [String: [Double]])] = []
    var counts = Set<Int>()
    for _ in 0..<400 {
        let made = make()
        counts.insert(made.count)
        for (i, p) in made.enumerated() {
            if i == pieces.count { pieces.append((p.type, p.values.mapValues { [$0, $0] })); continue }
            for (k, v) in p.values { pieces[i].range[k] = [min(pieces[i].range[k]![0], v), max(pieces[i].range[k]![1], v)] }
        }
    }
    return ["counts": counts.sorted(), "pieces": pieces.map { ["type": $0.type, "range": $0.range] }]
}

func rgba(_ c: Color) -> [Double] {
    let r = c.resolve(in: EnvironmentValues())
    return [r.red, r.green, r.blue].map { (Double($0) * 255).rounded() } + [(Double(r.opacity) * 100).rounded() / 100]
}

func dump(_ f: KeyFace) -> [String: Any] {
    var outer: [[Double]] = []
    if f.underHeight > 0 { outer.append(rgba(f.under)) }
    outer.append(rgba(f.halo))
    return ["fill": f.bloom.isEmpty ? [rgba(f.top), rgba(f.bottom)] : f.bloom.map { rgba($0.color) }, "text": rgba(f.text),
            "lip": f.lipHeight > 0 ? rgba(f.lip) : [0, 0, 0, 0], "lipHeight": f.lipHeight, "shine": rgba(f.shine), "stroke": rgba(f.stroke),
            "outer": outer.filter { $0[3] > 0 }]
}

func dump(_ p: Particle) -> Piece {
    let last = p.poses.last!
    return Piece(type: "", values: [
        "w": p.w, "h": p.h, "x": p.at.x + p.poses[0].x, "y": p.at.y + p.poses[0].y,
        "dx": last.x - p.poses[0].x, "dy": last.y - p.poses[0].y, "top": p.poses.map(\.y).min()! - p.poses[0].y,
        "grow": p.poses.map { max(abs($0.sx), abs($0.sy)) }.max()!,
        "delay": p.delay * 1000, "dur": p.dur * 1000,
        "ease25": p.curve.value(at: 0.25), "ease50": p.curve.value(at: 0.5), "ease75": p.curve.value(at: 0.75),
    ])
}

// 스튜디오와 같은 자판 위에서 부른다 (geometry.json)
struct Geometry: Decodable {
    struct Box: Decodable { var x, y, w, h: CGFloat; var rect: CGRect { CGRect(x: x, y: y, width: w, height: h) } }
    var width, height, keysTop, keysBottom: CGFloat
    var letter, space, ret: Box
}
let g = try JSONDecoder().decode(Geometry.self, from: Data(contentsOf: URL(filePath: CommandLine.arguments[1])))
let board = KongEffects.Board(width: g.width, height: g.height, keysTop: g.keysTop, keysBottom: g.keysBottom)
let keys = [g.letter.rect, g.space.rect, g.ret.rect]

var themes: [String: Any] = [:]
for kong in Kong.all {
    guard let id = kong.art else { continue }
    let t = KeyTheme.of(id)
    func tap(_ key: CGRect, _ char: String) -> [Particle] {
        KongEffects.tap(id, key: key, row: 1, previous: nil, keys: keys, char: char, streak: 0, radius: t.radius)
    }
    let sounds: [(String, KeySound, Int)] = [("letter", .letter, 0), ("letterHigh", .letter, 5), ("space", .space, 0), ("delete", .delete, 0), ("mod", .mod, 0), ("return", .ret, 0)]
    themes[id] = [
        "style": [
            "board": rgba(t.board), "pattern": t.pattern.rawValue, "key": dump(t.key), "mod": dump(t.mod), "ret": dump(t.ret),
            "letters": t.letters.map { $0.map(dump) }, "radius": t.radius, "shift": t.legendShift,
            "pop": rgba(t.pop), "bar": rgba(t.bar), "icon": rgba(t.icon), "accent": rgba(t.accent), "press": rgba(t.press),
        ],
        "fx": [
            "letter": sample { tap(g.letter.rect, "g").map(dump) },
            "space": sample { (tap(g.space.rect, " ") + KongEffects.word(id, space: g.space.rect, radius: t.radius)).map(dump) },
            "return": sample { (tap(g.ret.rect, "") + KongEffects.send(id, board: board, keys: keys, radius: t.radius)).map(dump) },
        ],
        "sound": Dictionary(uniqueKeysWithValues: sounds.map { name, kind, note in (name, sample { SoundEngine.shared.dump(id, kind, note: note) }) }),
    ]
}
let kongs = Kong.all.map { ["theme": $0.art ?? "", "name": $0.name, "kongId": $0.id, "label": $0.themeName, "rarity": $0.rarity.rawValue, "starter": $0.starter] as [String: Any] }
let data = try JSONSerialization.data(withJSONObject: ["kongs": kongs, "themes": themes], options: .sortedKeys)
FileHandle.standardOutput.write(data)
