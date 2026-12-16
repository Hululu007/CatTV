public struct PlaybackDeadline: Equatable, Sendable {
    public let end: ContinuousClock.Instant

    public init?(minutes: Int, now: ContinuousClock.Instant = .now) {
        guard (1...1440).contains(minutes) else { return nil }
        end = now.advanced(by: .seconds(minutes * 60))
    }

    public func remaining(at now: ContinuousClock.Instant = .now) -> Int {
        let duration = now.duration(to: end)
        guard duration > .zero else { return 0 }
        let parts = duration.components
        return Int(parts.seconds) + (parts.attoseconds > 0 ? 1 : 0)
    }
}
