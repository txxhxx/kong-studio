
// tools/sync/app.mjs가 앱의 SoundEngine.swift 사본 뒤에 붙인다. voices와 Voice가 private이라 같은 파일이어야 읽을 수 있다.
nonisolated extension SoundEngine {
    /// 소리 하나를 이루는 음들의 값. 이름과 기본값은 스튜디오의 tone·noise와 맞춘다.
    func dump(_ theme: String, _ kind: KeySound, note: Int) -> [Piece] {
        voices(theme, kind, note).map { v in
            let type: String = switch v.wave {
            case .sine: "sine"
            case .triangle: "triangle"
            case .square: "square"
            case .saw: "sawtooth"
            case nil: switch v.filter { case .low: "lowpass"; case .band: "bandpass"; case .high: "highpass" }
            }
            return Piece(type: type, values: ["f": v.f, "end": v.end ?? v.f, "q": v.wave == nil ? v.q : 0,
                                              "t": v.t * 1000, "dur": v.dur * 1000, "vol": v.vol, "attack": v.attack * 1000])
        }
    }
}
