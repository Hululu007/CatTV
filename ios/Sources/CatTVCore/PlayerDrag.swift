public enum PlayerDrag: Equatable {
    case seek, brightness, volume

    public init(startX: Double, width: Double, dx: Double, dy: Double) {
        if abs(dx) > abs(dy) { self = .seek }
        else { self = startX < width / 2 ? .brightness : .volume }
    }

    public func level(initial: Double, dy: Double, height: Double) -> Double {
        guard self != .seek, height > 0 else { return initial }
        return min(1, max(self == .brightness ? 0.01 : 0, initial - dy / height))
    }
}
